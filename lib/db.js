import mongoose from 'mongoose';
import dotenv from 'dotenv';

// Load environment variables from .env file at the very beginning
dotenv.config();

const connectDB = async () => {
  try {
    if (!process.env.MONGODB_URI) {
      console.error('Error: MONGODB_URI environment variable is not set.');
      process.exit(1);
    }

    console.log('Mongo URI:', process.env.MONGODB_URI);

    // Add connection event listeners for better debugging
    mongoose.connection.on('connected', () => {
      console.log('MongoDB connected successfully');
    });

    mongoose.connection.on('error', (err) => {
      console.error('MongoDB connection error:', err);
    });

    mongoose.connection.on('disconnected', () => {
      console.warn('MongoDB connection lost');
    });

    // Connect to MongoDB with recommended options
    await mongoose.connect(process.env.MONGODB_URI, {
      
      serverSelectionTimeoutMS: 10000, // 10 seconds timeout
    });

  } catch (error) {
    console.error('Error connecting to MongoDB:', error);
    process.exit(1);
  }
};

export { connectDB };
