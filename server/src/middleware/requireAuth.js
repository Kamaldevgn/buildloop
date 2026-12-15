import jwt from 'jsonwebtoken';
import { User } from '../db/models/User.js';

export async function requireAuth(req, res, next) {
  const token = req.get('authorization')?.replace(/^Bearer\s+/i, '');
  if (!token) return res.status(401).json({ error: 'Sign in to continue.' });

  try {
    const { userId } = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(userId);
    if (!user) return res.status(401).json({ error: 'Your session is no longer valid.' });
    if (user.isSuspended)
      return res.status(403).json({ error: 'This account has been suspended.' });
    req.user = user;
    next();
  } catch {
    return res.status(401).json({ error: 'Please sign in again.' });
  }
}

export function requireAdmin(req, res, next) {
  if (req.user?.accountType !== 'admin')
    return res.status(403).json({ error: 'Administrator access is required.' });
  return next();
}
