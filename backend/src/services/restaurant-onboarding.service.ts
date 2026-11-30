import bcrypt from 'bcryptjs';
import type { HydratedDocument } from 'mongoose';
import { User, IUser } from '../models/User.js';
import type { IRestaurant } from '../models/Restaurant.js';
import { Restaurant } from '../models/Restaurant.js';
import { AppError } from '../utils/AppError.js';
import { withDemoCapLock } from '../utils/demo-cap-lock.js';
import { insertRestaurantWithinCap } from './restaurant.service.js';

export interface RestaurantOwnerOnboardingInput {
  owner: {
    name: string;
    email: string;
    password: string;
    phone?: string;
  };
  restaurant: Partial<IRestaurant>;
}

const OWNER_ROLE = 'restaurantOwner' as const;

const DUPLICATE_EMAIL_MESSAGE = 'An account with this email already exists';
const ALREADY_HAS_RESTAURANT_MESSAGE =
  'You already have a restaurant. Please log in.';

const isDuplicateKey = (error: unknown): boolean =>
  Boolean(error) &&
  typeof error === 'object' &&
  (error as { code?: number }).code === 11000;

const hashPassword = async (password: string) => {
  const salt = await bcrypt.genSalt(10);
  return bcrypt.hash(password, salt);
};

/**
 * Finish onboarding for an owner account that was created before its
 * restaurant. The previous frontend flow registered, logged in, created the
 * restaurant and logged out as separate requests, so a failure after
 * registration left an owner without a restaurant. Retrying with the
 * same email and password now completes setup instead of failing with
 * "email already exists".
 */
const finishExistingAccount = async (
  existingUser: HydratedDocument<IUser>,
  input: RestaurantOwnerOnboardingInput
) => {
  if (existingUser.role !== OWNER_ROLE) {
    throw new AppError(DUPLICATE_EMAIL_MESSAGE, 409);
  }

  const passwordMatches = await bcrypt.compare(
    input.owner.password,
    existingUser.password as string
  );
  if (!passwordMatches) {
    throw new AppError(DUPLICATE_EMAIL_MESSAGE, 409);
  }

  const existingRestaurant = await Restaurant.findOne({
    ownerId: existingUser._id,
  }).lean();
  if (existingRestaurant) {
    throw new AppError(ALREADY_HAS_RESTAURANT_MESSAGE, 409);
  }

  try {
    const restaurant = await withDemoCapLock('restaurants', (session) =>
      insertRestaurantWithinCap(existingUser._id, input.restaurant, session)
    );

    return {
      user: existingUser.toObject(),
      restaurant: restaurant.toObject(),
      resumed: true,
    };
  } catch (error) {
    // Two retries for the same partial account can race the unique `ownerId`
    // index. Treat the loser as an idempotent retry.
    if (isDuplicateKey(error)) {
      throw new AppError(ALREADY_HAS_RESTAURANT_MESSAGE, 409);
    }
    throw error;
  }
};

/**
 * Atomically create a restaurant owner account and its restaurant.
 *
 * With a replica set (production and tests) the account and restaurant inserts
 * run in one transaction, so a cap failure, a duplicate email or any write error
 * leaves neither document behind. Standalone development MongoDB cannot run
 * transactions, so the account insert is compensated explicitly if the
 * restaurant insert fails.
 *
 * The restaurant starts unapproved, exactly like the authenticated owner route
 * and the demo seed, so an admin still moderates every new partner.
 */
export const registerRestaurantOwner = async (
  input: RestaurantOwnerOnboardingInput
) => {
  const email = input.owner.email.trim().toLowerCase();

  const existingUser = await User.findOne({ email }).select('+password');
  if (existingUser) {
    return finishExistingAccount(existingUser, input);
  }

  const passwordHash = await hashPassword(input.owner.password);

  try {
    return await withDemoCapLock('restaurants', async (session) => {
      // Re-check inside the transaction: a concurrent registration may have
      // taken the email after the lookup above.
      const duplicate = await User.findOne({ email }).session(session).lean();
      if (duplicate) {
        throw new AppError(DUPLICATE_EMAIL_MESSAGE, 409);
      }

      const user = new User({
        name: input.owner.name,
        email,
        password: passwordHash,
        role: OWNER_ROLE,
        phone: input.owner.phone,
        isActive: true,
      });

      let userCreated = false;
      try {
        await user.save({ session });
        userCreated = true;

        const restaurant = await insertRestaurantWithinCap(
          user._id,
          input.restaurant,
          session
        );

        return {
          user: user.toObject(),
          restaurant: restaurant.toObject(),
          resumed: false,
        };
      } catch (error) {
        // Standalone MongoDB cannot roll back the account insert, so remove it
        // explicitly. Inside a transaction the abort handles the rollback.
        if (!session && userCreated) {
          await User.deleteOne({ _id: user._id });
        }
        throw error;
      }
    });
  } catch (error) {
    // Concurrent first attempts can bypass the in-transaction lookup and lose
    // on the unique email index. Present that as the same conflict.
    if (isDuplicateKey(error)) {
      throw new AppError(DUPLICATE_EMAIL_MESSAGE, 409);
    }
    throw error;
  }
};
