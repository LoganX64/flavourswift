import bcrypt from 'bcryptjs';
import type { ClientSession } from 'mongoose';
import { User, IUser } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import type { AuditActorContext } from '../utils/audit.js';
import { deleteImage, destroyImage } from '../utils/cloudinary.js';
import { PUBLIC_USER_FIELDS } from '../utils/user.js';
import { escapeRegex } from '../utils/catalog.js';
import { paginationMeta } from '../utils/pagination.js';
import { withDemoCapLock } from '../utils/demo-cap-lock.js';
import {
  DEMO_LIMITS,
  assertWithinDemoLimit,
  customerLimitMessage,
  ownerLimitMessage,
} from '../utils/demo-limits.js';
import { recordAuditLog } from './audit.service.js';

const USER_AUDIT_FIELDS = 'name email phone role isActive';

const userAuditSnapshot = (user: Record<string, any>) => ({
  name: user.name,
  email: user.email,
  phone: user.phone,
  role: user.role,
  isActive: Boolean(user.isActive),
});

const changedUserFields = (
  before: Record<string, any>,
  after: Record<string, any>
) =>
  (['name', 'phone', 'role', 'isActive'] as const).filter(
    (field) => String(before[field] ?? '') !== String(after[field] ?? '')
  );

/**
 * Create a new user. Hashes password before storing.
 * Returns the user object without the password field.
 */
export const createUser = async (userData: Partial<IUser>) => {
  const role = userData.role || 'customer';

  const existingUser = await User.findOne({ email: userData.email });
  if (existingUser) {
    throw new AppError('User with this email already exists', 409);
  }

  // Hash before opening the transaction: bcrypt is deliberately slow and must
  // not extend the cap lock window.
  const salt = await bcrypt.genSalt(10);
  const hashedPassword = await bcrypt.hash(userData.password as string, salt);

  const insert = async (session: ClientSession | null) => {
    if (role === 'customer' || role === 'restaurantOwner') {
      // Re-count inside the lock so concurrent registrations cannot both pass
      // the cap (M-16).
      const roleCount = await User.countDocuments({ role }).session(session);
      assertWithinDemoLimit(
        roleCount,
        role === 'customer' ? DEMO_LIMITS.customers : DEMO_LIMITS.owners,
        role === 'customer' ? customerLimitMessage() : ownerLimitMessage()
      );
    }

    const user = new User({ ...userData, password: hashedPassword });
    await user.save({ session });

    const userObject = user.toObject();
    delete userObject.password;
    return userObject;
  };

  // Admins are seed-provisioned and bypass the lock. Owners self-registering
  // through /auth/register share the owner cap; the onboarding path is capped
  // by the restaurant cap instead.
  if (role !== 'customer' && role !== 'restaurantOwner') {
    return insert(null);
  }

  return withDemoCapLock(role === 'customer' ? 'customers' : 'owners', insert);
};

export interface AdminUserFilters {
  search?: string;
  role?: IUser['role'];
  isActive?: boolean;
}

/**
 * Fetch a page of users with only public fields, newest first. Search matches
 * name or email and is escaped, so a query can never inject a regex. Role and
 * active-status filters are applied server-side so the admin screen no longer
 * downloads the whole user collection (M-11).
 */
export const getAllUsers = async (
  page = 1,
  limit = 10,
  filters: AdminUserFilters = {}
) => {
  const query: Record<string, unknown> = {};

  if (filters.role) {
    query.role = filters.role;
  }

  if (typeof filters.isActive === 'boolean') {
    query.isActive = filters.isActive;
  }

  if (filters.search) {
    const regex = new RegExp(escapeRegex(filters.search), 'i');
    query.$or = [{ name: regex }, { email: regex }];
  }

  const skip = (page - 1) * limit;

  const [users, total] = await Promise.all([
    User.find(query)
      .select(PUBLIC_USER_FIELDS)
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    User.countDocuments(query),
  ]);

  return { users, ...paginationMeta(total, page, limit) };
};

/**
 * Fetch a single user by ID. Throws 404 if not found.
 */
export const getUserById = async (id: string) => {
  const user = await User.findById(id).select(PUBLIC_USER_FIELDS).lean();
  if (!user) throw new AppError('User not found', 404);
  return user;
};

/**
 * Update a user by ID. Only whitelisted fields are accepted.
 * Password and role updates are NOT allowed through this endpoint; role changes
 * are a dedicated, re-authenticated admin action (`updateUserRoleByAdmin`).
 */
export const updateUser = async (id: string, updates: Partial<IUser>) => {
  const ALLOWED_FIELDS: (keyof IUser)[] = ['name', 'phone', 'isActive'];

  const safeUpdates: Partial<IUser> = {};
  for (const key of ALLOWED_FIELDS) {
    if (updates[key] !== undefined) {
      (safeUpdates as any)[key] = updates[key];
    }
  }

  const shouldRevokeSessions = safeUpdates.isActive === false;
  const updateDocument = shouldRevokeSessions
    ? { $set: safeUpdates, $inc: { tokenVersion: 1 } }
    : safeUpdates;

  const user = await User.findByIdAndUpdate(id, updateDocument, {
    returnDocument: 'after',
    runValidators: true,
  })
    .select(PUBLIC_USER_FIELDS)
    .lean();

  if (!user) throw new AppError('User not found', 404);
  return user;
};

/**
 * Verify the acting admin's own password before a privilege-plane change.
 * A stolen session cookie alone must not be enough to grant or revoke admin.
 */
const verifyActorPassword = async (
  actorId: string,
  currentPassword?: string
) => {
  if (!currentPassword) {
    throw new AppError(
      'Current password is required to change a role or account status',
      400
    );
  }

  const actor = await User.findById(actorId).select('+password').lean();
  if (!actor?.password) {
    throw new AppError('Authentication required', 401);
  }

  const matches = await bcrypt.compare(currentPassword, actor.password);
  if (!matches) {
    throw new AppError('Current password is incorrect', 400);
  }
};

/**
 * The admin plane must always keep at least one active admin. Self-changes are
 * blocked before this runs, so the invariant holds structurally; encoding it
 * keeps the guarantee explicit and survives future changes to the self-guard.
 */
const assertNotLastActiveAdmin = async (targetId: string) => {
  const remaining = await User.countDocuments({
    _id: { $ne: targetId },
    role: 'admin',
    isActive: true,
  });

  if (remaining === 0) {
    throw new AppError('At least one active admin account must remain', 409);
  }
};

export interface AdminUserUpdateInput {
  name?: string;
  phone?: string;
  isActive?: boolean;
  currentPassword?: string;
}

export interface AdminUserRoleInput {
  role: IUser['role'];
  currentPassword: string;
}

/**
 * Update a user as an administrator. Prevents an admin from changing their own
 * active status, and requires the acting admin's password for any status change
 * (deactivation also evicts every session of the target via `tokenVersion`).
 *
 * Role changes are deliberately not accepted here; they go through
 * `updateUserRoleByAdmin`.
 *
 * The before snapshot is read explicitly so the audit entry records the exact
 * values that changed. Failed attempts (self-lockout, wrong password, unknown
 * target) are audited too; audit writes never alter the action's own outcome.
 */
export const updateUserByAdmin = async (
  actorId: string,
  targetId: string,
  updates: AdminUserUpdateInput,
  context: AuditActorContext
) => {
  if (actorId === targetId && updates.isActive !== undefined) {
    await recordAuditLog({
      ...context,
      action: 'user.update',
      targetType: 'user',
      targetId,
      outcome: 'failure',
      error: 'You cannot change your own active status',
    });
    throw new AppError('You cannot change your own active status', 400);
  }

  const before = await User.findById(targetId).select(USER_AUDIT_FIELDS).lean();
  if (!before) {
    await recordAuditLog({
      ...context,
      action: 'user.update',
      targetType: 'user',
      targetId,
      outcome: 'failure',
      error: 'User not found',
    });
    throw new AppError('User not found', 404);
  }

  if (updates.isActive !== undefined) {
    try {
      await verifyActorPassword(actorId, updates.currentPassword);
      if (updates.isActive === false && before.role === 'admin') {
        await assertNotLastActiveAdmin(targetId);
      }
    } catch (error) {
      await recordAuditLog({
        ...context,
        action: 'user.update',
        targetType: 'user',
        targetId,
        outcome: 'failure',
        before: userAuditSnapshot(before),
        error: error instanceof Error ? error.message : 'User update failed',
      });
      throw error;
    }
  }

  const safeUpdates: Partial<IUser> = {};
  if (updates.name !== undefined) safeUpdates.name = updates.name;
  if (updates.phone !== undefined) safeUpdates.phone = updates.phone;
  if (updates.isActive !== undefined) safeUpdates.isActive = updates.isActive;

  let user;
  try {
    user = await updateUser(targetId, safeUpdates);
  } catch (error) {
    await recordAuditLog({
      ...context,
      action: 'user.update',
      targetType: 'user',
      targetId,
      outcome: 'failure',
      before: userAuditSnapshot(before),
      error: error instanceof Error ? error.message : 'User update failed',
    });
    throw error;
  }

  await recordAuditLog({
    ...context,
    action: 'user.update',
    targetType: 'user',
    targetId,
    outcome: 'success',
    before: userAuditSnapshot(before),
    after: userAuditSnapshot(user),
    changedFields: changedUserFields(before, user),
  });

  return user;
};

/**
 * Grant or revoke the admin role. Requires the acting admin's own password and
 * blocks self-changes, so a single compromised admin session cannot promote an
 * account (a persistent backdoor) or demote the last other admin.
 */
export const updateUserRoleByAdmin = async (
  actorId: string,
  targetId: string,
  input: AdminUserRoleInput,
  context: AuditActorContext
) => {
  if (actorId === targetId) {
    await recordAuditLog({
      ...context,
      action: 'user.role',
      targetType: 'user',
      targetId,
      outcome: 'failure',
      error: 'You cannot change your own role',
    });
    throw new AppError('You cannot change your own role', 400);
  }

  try {
    await verifyActorPassword(actorId, input.currentPassword);
  } catch (error) {
    await recordAuditLog({
      ...context,
      action: 'user.role',
      targetType: 'user',
      targetId,
      outcome: 'failure',
      error: error instanceof Error ? error.message : 'Role change failed',
    });
    throw error;
  }

  const before = await User.findById(targetId).select(USER_AUDIT_FIELDS).lean();
  if (!before) {
    await recordAuditLog({
      ...context,
      action: 'user.role',
      targetType: 'user',
      targetId,
      outcome: 'failure',
      error: 'User not found',
    });
    throw new AppError('User not found', 404);
  }

  if (before.role === 'admin' && input.role !== 'admin') {
    try {
      await assertNotLastActiveAdmin(targetId);
    } catch (error) {
      await recordAuditLog({
        ...context,
        action: 'user.role',
        targetType: 'user',
        targetId,
        outcome: 'failure',
        before: userAuditSnapshot(before),
        error: error instanceof Error ? error.message : 'Role change failed',
      });
      throw error;
    }
  }

  const user = await User.findByIdAndUpdate(
    targetId,
    { $set: { role: input.role } },
    { returnDocument: 'after', runValidators: true }
  )
    .select(PUBLIC_USER_FIELDS)
    .lean();

  if (!user) {
    await recordAuditLog({
      ...context,
      action: 'user.role',
      targetType: 'user',
      targetId,
      outcome: 'failure',
      before: userAuditSnapshot(before),
      error: 'User not found',
    });
    throw new AppError('User not found', 404);
  }

  await recordAuditLog({
    ...context,
    action: 'user.role',
    targetType: 'user',
    targetId,
    outcome: 'success',
    before: userAuditSnapshot(before),
    after: userAuditSnapshot(user),
    changedFields: changedUserFields(before, user),
  });

  return user;
};

/**
 * Soft-delete a user by setting isActive = false.
 * Does NOT remove the document from the database.
 *
 * Deactivating an account is a privilege-plane change: it bumps `tokenVersion`
 * and evicts every session, so an admin target requires the acting admin's
 * password. Self-deletion is blocked to keep at least one active admin.
 */
export const deleteUser = async (
  actorId: string,
  id: string,
  currentPassword: string | undefined,
  context: AuditActorContext
) => {
  if (actorId === id) {
    await recordAuditLog({
      ...context,
      action: 'user.delete',
      targetType: 'user',
      targetId: id,
      outcome: 'failure',
      error: 'You cannot deactivate your own account',
    });
    throw new AppError('You cannot deactivate your own account', 400);
  }

  const before = await User.findById(id).select(USER_AUDIT_FIELDS).lean();
  if (!before) {
    await recordAuditLog({
      ...context,
      action: 'user.delete',
      targetType: 'user',
      targetId: id,
      outcome: 'failure',
      error: 'User not found',
    });
    throw new AppError('User not found', 404);
  }

  if (before.role === 'admin') {
    try {
      await verifyActorPassword(actorId, currentPassword);
      await assertNotLastActiveAdmin(id);
    } catch (error) {
      await recordAuditLog({
        ...context,
        action: 'user.delete',
        targetType: 'user',
        targetId: id,
        outcome: 'failure',
        before: userAuditSnapshot(before),
        error: error instanceof Error ? error.message : 'User delete failed',
      });
      throw error;
    }
  }

  const user = await User.findByIdAndUpdate(
    id,
    { $set: { isActive: false }, $inc: { tokenVersion: 1 } },
    { returnDocument: 'after' }
  )
    .select(USER_AUDIT_FIELDS)
    .lean();

  if (!user) {
    await recordAuditLog({
      ...context,
      action: 'user.delete',
      targetType: 'user',
      targetId: id,
      outcome: 'failure',
      before: userAuditSnapshot(before),
      error: 'User not found',
    });
    throw new AppError('User not found', 404);
  }

  await recordAuditLog({
    ...context,
    action: 'user.delete',
    targetType: 'user',
    targetId: id,
    outcome: 'success',
    before: userAuditSnapshot(before),
    after: userAuditSnapshot(user),
    changedFields: changedUserFields(before, user),
  });

  return { message: 'User deactivated successfully' };
};

/**
 * Update user's profile image URL.
 *
 * The new image is uploaded by the controller before this runs. The public ID
 * returned by Cloudinary is persisted next to the URL so future replacements
 * can delete the exact asset without parsing the URL. Once the new fields are
 * persisted we remove the previous asset; legacy rows that predate the public
 * ID fall back to URL parsing. `destroyImage`/`deleteImage` are best-effort and
 * never throw, so a failed cleanup can't fail the request.
 */
export const updateUserProfileImage = async (
  id: string,
  imageUrl: string,
  imagePublicId: string
) => {
  const existing = await User.findById(id)
    .select('profileImage profileImagePublicId')
    .lean();
  if (!existing) {
    await destroyImage(imagePublicId);
    throw new AppError('User not found', 404);
  }

  const previousImage = existing.profileImage;
  const previousPublicId = existing.profileImagePublicId;

  const user = await User.findByIdAndUpdate(
    id,
    { profileImage: imageUrl, profileImagePublicId: imagePublicId },
    { returnDocument: 'after' }
  )
    .select(PUBLIC_USER_FIELDS)
    .lean()
    .catch(async (error) => {
      // The DB write failed — remove the freshly uploaded asset so it doesn't orphan.
      await destroyImage(imagePublicId);
      throw error;
    });

  if (!user) {
    await destroyImage(imagePublicId);
    throw new AppError('User not found', 404);
  }

  if (previousPublicId) {
    if (previousPublicId !== imagePublicId) {
      await destroyImage(previousPublicId);
    }
  } else if (previousImage && previousImage !== imageUrl) {
    await deleteImage(previousImage);
  }

  return user;
};

