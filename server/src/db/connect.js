import mongoose from 'mongoose';

export async function connectDatabase() {
  const connectionString = process.env.MONGODB_URI;
  if (!connectionString) {
    throw new Error(
      'MONGODB_URI is missing. Add your MongoDB Atlas connection string to the root .env file.',
    );
  }

  await mongoose.connect(connectionString, {
    serverSelectionTimeoutMS: 10000,
  });
  console.log('Connected to MongoDB.');
}
