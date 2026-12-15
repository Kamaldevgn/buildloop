import jwt from 'jsonwebtoken';
import { publicUser } from '../../db/models/User.js';

export function createToken(user) {
  return jwt.sign({ userId: user._id.toString() }, process.env.JWT_SECRET, { expiresIn: '7d' });
}

export function createSession(user) {
  return {
    token: createToken(user),
    user: { ...publicUser(user), isAdmin: user.accountType === 'admin' },
  };
}
