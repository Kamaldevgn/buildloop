import { Router } from 'express';
import multer from 'multer';
import { GridFSBucket } from 'mongodb';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { User, publicUser } from '../../db/models/User.js';
import { requireAuth } from '../../middleware/requireAuth.js';
import { authRateLimit, writeRateLimit } from '../../middleware/rateLimits.js';
import { createSession } from './auth.utils.js';

const router = Router();
const avatarUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024 },
});

function avatarsBucket() {
  return new GridFSBucket(mongoose.connection.db, { bucketName: 'avatars' });
}

function avatarMimeType(buffer) {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff)
    return 'image/jpeg';
  if (
    buffer.length >= 8 &&
    buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
  )
    return 'image/png';
  if (
    buffer.length >= 12 &&
    buffer.toString('ascii', 0, 4) === 'RIFF' &&
    buffer.toString('ascii', 8, 12) === 'WEBP'
  )
    return 'image/webp';
  return null;
}

router.post('/register', authRateLimit, async (req, res, next) => {
  try {
    const { displayName, username, email, password } = req.body ?? {};
    if (![displayName, username, email, password].every((value) => typeof value === 'string')) {
      return res.status(400).json({ error: 'Please complete every field.' });
    }

    const profile = {
      displayName: displayName.trim(),
      username: username.trim().toLowerCase(),
      email: email.trim().toLowerCase(),
    };
    if (profile.displayName.length < 2 || profile.displayName.length > 50)
      return res.status(400).json({ error: 'Name must be 2–50 characters.' });
    if (!/^[a-z0-9_]{3,24}$/.test(profile.username))
      return res
        .status(400)
        .json({ error: 'Username must be 3–24 letters, numbers, or underscores.' });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profile.email) || profile.email.length > 254)
      return res.status(400).json({ error: 'Enter a valid email address.' });
    if (password.length < 8 || password.length > 72)
      return res.status(400).json({ error: 'Password must be 8–72 characters.' });
    if (await User.exists({ $or: [{ username: profile.username }, { email: profile.email }] })) {
      return res.status(409).json({ error: 'That username or email is already registered.' });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({ ...profile, passwordHash });
    return res.status(201).json(createSession(user));
  } catch (error) {
    return next(error);
  }
});

router.post('/login', authRateLimit, async (req, res, next) => {
  try {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const user = await User.findOne({ email }).select('+passwordHash');
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({ error: 'Email or password is incorrect.' });
    }
    return res.json(createSession(user));
  } catch (error) {
    return next(error);
  }
});

router.get('/me', requireAuth, (req, res) =>
  res.json({ user: { ...publicUser(req.user), isAdmin: req.user.accountType === 'admin' } }),
);

router.post(
  '/me/avatar',
  requireAuth,
  writeRateLimit,
  avatarUpload.single('avatar'),
  async (req, res, next) => {
    let uploadedId;
    try {
      if (!req.file) return res.status(400).json({ error: 'Choose a JPEG, PNG, or WebP image.' });
      const detectedType = avatarMimeType(req.file.buffer);
      if (!detectedType || detectedType !== req.file.mimetype)
        return res.status(400).json({ error: 'Avatar must be a valid JPEG, PNG, or WebP image.' });
      const bucket = avatarsBucket();
      const uploadStream = bucket.openUploadStream(`avatar-${req.user.username}`, {
        metadata: { userId: String(req.user._id), contentType: detectedType },
      });
      uploadedId = uploadStream.id;
      const uploadComplete = new Promise((resolve, reject) => {
        uploadStream.once('finish', resolve);
        uploadStream.once('error', reject);
      });
      uploadStream.end(req.file.buffer);
      await uploadComplete;
      const previousId = req.user.avatarFileId;
      req.user.avatarFileId = uploadedId;
      await req.user.save();
      if (previousId) await bucket.delete(previousId).catch(() => {});
      return res.json({
        user: { ...publicUser(req.user), isAdmin: req.user.accountType === 'admin' },
      });
    } catch (error) {
      if (uploadedId)
        await avatarsBucket()
          .delete(uploadedId)
          .catch(() => {});
      return next(error);
    }
  },
);

router.patch('/me', requireAuth, writeRateLimit, async (req, res, next) => {
  try {
    const { displayName, username, bio = '', role = 'Developer', skills = [] } = req.body ?? {};
    if (
      typeof displayName !== 'string' ||
      displayName.trim().length < 2 ||
      displayName.trim().length > 50
    )
      return res.status(400).json({ error: 'Name must be 2–50 characters.' });
    if (typeof username !== 'string' || !/^[a-z0-9_]{3,24}$/.test(username.trim().toLowerCase()))
      return res
        .status(400)
        .json({ error: 'Username must be 3–24 letters, numbers, or underscores.' });
    if (typeof bio !== 'string' || bio.trim().length > 180)
      return res.status(400).json({ error: 'Bio must be 180 characters or fewer.' });
    if (typeof role !== 'string' || role.trim().length < 2 || role.trim().length > 60)
      return res.status(400).json({ error: 'Role must be 2–60 characters.' });
    if (
      !Array.isArray(skills) ||
      skills.length > 8 ||
      skills.some(
        (skill) => typeof skill !== 'string' || skill.trim().length < 1 || skill.trim().length > 24,
      )
    )
      return res.status(400).json({ error: 'Add up to eight skills, each 1–24 characters.' });
    const normalizedUsername = username.trim().toLowerCase();
    if (await User.exists({ username: normalizedUsername, _id: { $ne: req.user._id } }))
      return res.status(409).json({ error: 'That username is already in use.' });
    req.user.displayName = displayName.trim();
    req.user.username = normalizedUsername;
    req.user.bio = bio.trim();
    req.user.role = role.trim();
    req.user.skills = skills.map((skill) => skill.trim());
    await req.user.save();
    return res.json({
      user: { ...publicUser(req.user), isAdmin: req.user.accountType === 'admin' },
    });
  } catch (error) {
    return next(error);
  }
});

export default router;
