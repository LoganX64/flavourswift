import bcrypt from 'bcryptjs';
import { User, IUser } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import type { AuditActorContext } from '../utils/audit.js';
import { deleteImage, destroyImage } from '../utils/cloudinary.js';
import { PUBLIC_USER_FIELDS } from '../utils/user.js';
import {
  DEMO_LIMITS,
  assertWithinDemoLimit,
  customerLimitMessage,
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

  if (role === 'customer') {
    const customerCount = await User.countDocuments({ role: 'customer' });
    assertWithinDemoLimit(
      customerCount,
      DEMO_LIMITS.customers,
      customerLimitMessage()
    );
  }

  const existingUser = await User.findOne({ email: userData.email });
  if (existingUser) {
    throw new AppError('User with this email already exists', 409);
  }

  const salt = await bcrypt.genSalt(10);
  const hashedPassword = await bcrypt.hash(userData.password as string, salt);

  const user = new User({ ...userData, password: hashedPassword });
  await user.save();

  const userObject = user.toObject();
  delete userObject.password;
  return userObject;
};

/**
 * Fetch all users with only public fields.
 */
export const getAllUsers = async () => {
  return User.find().select(PUBLIC_USER_FIELDS).lean();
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
 * Password updates are NOT allowed through this endpoint.
 */
export const updateUser = async (id: string, updates: Partial<IUser>) => {
  const ALLOWED_FIELDS: (keyof IUser)[] = ['name', 'phone', 'role', 'isActive'];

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
 * Update a user as an administrator. Prevents an admin from changing their
 * own role or active status, which would otherwise lock them out.
 *
 * The before snapshot is read explicitly so the audit entry records the exact
 * values that changed. Failed attempts (self-lockout, unknown target) are
 * audited too; audit writes never alter the action's own outcome.
 */
export const updateUserByAdmin = async (
  actorId: string,
  targetId: string,
  updates: Partial<IUser>,
  context: AuditActorContext
) => {
  if (
    actorId === targetId &&
    (updates.role !== undefined || updates.isActive !== undefined)
  ) {
    await recordAuditLog({
      ...context,
      action: 'user.update',
      targetType: 'user',
      targetId,
      outcome: 'failure',
      error: 'You cannot change your own role or active status',
    });
    throw new AppError('You cannot change your own role or active status', 400);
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

  let user;
  try {
    user = await updateUser(targetId, updates);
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
 * Soft-delete a user by setting isActive = false.
 * Does NOT remove the document from the database.
 */
export const deleteUser = async (id: string, context: AuditActorContext) => {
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

