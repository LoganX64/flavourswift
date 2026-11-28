import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { Payment } from '../models/Payment.js';

dotenv.config();

export const connectDB = async () => {
  try {
    const mongoUrl = process.env.MongoDB_URL;
    if (!mongoUrl) {
      throw new Error('MongoDB_URL is not defined in the environment variables.');
    }
    await mongoose.connect(mongoUrl);
    // Enforce one open checkout per customer before the HTTP server accepts traffic.
    await Payment.createIndexes();
    console.log('MongoDB connected successfully');
  } catch (error) {
    console.error('Failed to connect to MongoDB');
    console.error(error);
    process.exit(1);
  }
};
