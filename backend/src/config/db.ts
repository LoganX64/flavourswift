import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { Payment } from '../models/Payment.js';
import { logger } from '../utils/logger.js';

dotenv.config({ quiet: true });

export const connectDB = async () => {
  try {
    const mongoUrl = process.env.MongoDB_URL;
    if (!mongoUrl) {
      throw new Error('MongoDB_URL is not defined in the environment variables.');
    }
    await mongoose.connect(mongoUrl);
    // Enforce one open checkout per customer before the HTTP server accepts traffic.
    await Payment.createIndexes();
    logger.info('database.connected');
  } catch (error) {
    logger.error('database.connection_failed', { error });
    process.exit(1);
  }
};
