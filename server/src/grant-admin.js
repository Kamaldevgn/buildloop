import './config/env.js';
import mongoose from 'mongoose';
import { connectDatabase } from './db/connect.js';
import { User } from './db/models/User.js';

const username = process.argv[2]?.trim().toLowerCase();

if (!username) {
  console.error('Usage: npm run admin:grant -- <username>');
  process.exitCode = 1;
} else {
  try {
    await connectDatabase();
    const user = await User.findOneAndUpdate(
      { username },
      { $set: { accountType: 'admin', isSuspended: false } },
      { returnDocument: 'after' },
    );
    if (!user) throw new Error(`No account was found for @${username}.`);
    console.log(
      `Administrator access enabled for @${user.username}. Reload the app or sign out and back in to refresh the interface.`,
    );
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}
