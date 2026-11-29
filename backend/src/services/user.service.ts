import bcrypt from 'bcryptjs';
import { User, IUser } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { deleteImage, destroyImage } from '../utils/cloudinary.js';
import { PUBLIC_USER_FIELDS } from '../utils/user.js';
import {
  DEMO_LIMITS,
  assertWithinDemoLimit,
  customerLimitMessage,
} from '../utils/demo-limits.js';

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

  const user = await User.findByIdAndUpdate(id, safeUpdates, { returnDocument: 'after', runValidators: true })
    .select(PUBLIC_USER_FIELDS)
    .lean();

  if (!user) throw new AppError('User not found', 404);
  return user;
};

/**
 * Update a user as an administrator. Prevents an admin from changing their
 * own role or active status, which would otherwise lock them out.
 */
export const updateUserByAdmin = async (
  actorId: string,
  targetId: string,
  updates: Partial<IUser>
) => {
  if (
    actorId === targetId &&
    (updates.role !== undefined || updates.isActive !== undefined)
  ) {
    throw new AppError('You cannot change your own role or active status', 400);
  }

  return updateUser(targetId, updates);
};

/**
 * Soft-delete a user by setting isActive = false.
 * Does NOT remove the document from the database.
 */
export const deleteUser = async (id: string) => {
    const user = await User.findByIdAndUpdate(id, { isActive: false }, { returnDocument: 'after' });
  if (!user) throw new AppError('User not found', 404);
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

