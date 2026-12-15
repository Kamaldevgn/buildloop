import { Router } from 'express';
import mongoose from 'mongoose';
import { GridFSBucket, ObjectId } from 'mongodb';
import { User, publicUser } from '../../db/models/User.js';
import { Follow } from '../../db/models/Follow.js';
import { Block } from '../../db/models/Block.js';
import { Notification } from '../../db/models/Notification.js';
import { requireAuth } from '../../middleware/requireAuth.js';
import { writeRateLimit } from '../../middleware/rateLimits.js';
import { getHiddenUserIds } from '../../utils/blockedUsers.js';

const router = Router();

router.get('/avatar/:fileId', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.fileId)) return res.status(404).end();
    const bucket = new GridFSBucket(mongoose.connection.db, { bucketName: 'avatars' });
    const [file] = await bucket.find({ _id: new ObjectId(req.params.fileId) }).toArray();
    if (!file) return res.status(404).end();
    res.set({
      'Content-Type': file.metadata?.contentType || 'application/octet-stream',
      'Cache-Control': 'private, max-age=3600',
      'X-Content-Type-Options': 'nosniff',
      'Content-Length': String(file.length),
    });
    const image = bucket.openDownloadStream(file._id);
    image.on('error', next);
    return image.pipe(res);
  } catch (error) {
    return next(error);
  }
});

router.use(requireAuth);

router.get('/search', async (req, res, next) => {
  try {
    const query = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 60) : '';
    if (query.length < 2) return res.json({ users: [] });
    const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const hiddenIds = await getHiddenUserIds(req.user._id);
    const users = await User.find({
      _id: { $ne: req.user._id, $nin: hiddenIds },
      $or: [
        { username: { $regex: escaped, $options: 'i' } },
        { displayName: { $regex: escaped, $options: 'i' } },
        { role: { $regex: escaped, $options: 'i' } },
      ],
    })
      .select('displayName username avatarColor avatarFileId role skills bio')
      .limit(12)
      .lean();
    const following = await Follow.find({
      follower: req.user._id,
      following: { $in: users.map((user) => user._id) },
    })
      .select('following')
      .lean();
    const followingIds = new Set(following.map((item) => String(item.following)));
    return res.json({
      users: users.map((user) => ({
        ...publicUser(user),
        isFollowing: followingIds.has(String(user._id)),
      })),
    });
  } catch (error) {
    return next(error);
  }
});

router.get('/me/following', async (req, res, next) => {
  try {
    const follows = await Follow.find({ follower: req.user._id }).select('following').lean();
    return res.json({ following: follows.map((item) => String(item.following)) });
  } catch (error) {
    return next(error);
  }
});

router.post('/:userId/follow', writeRateLimit, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.userId) || String(req.user._id) === req.params.userId)
      return res.status(400).json({ error: 'Choose another valid account to follow.' });
    const target = await User.findById(req.params.userId).select('_id');
    if (!target) return res.status(404).json({ error: 'Account not found.' });
    const blocked = await Block.exists({
      $or: [
        { blocker: req.user._id, blocked: target._id },
        { blocker: target._id, blocked: req.user._id },
      ],
    });
    if (blocked) return res.status(404).json({ error: 'Account not found.' });
    const result = await Follow.updateOne(
      { follower: req.user._id, following: target._id },
      { $setOnInsert: { follower: req.user._id, following: target._id } },
      { upsert: true },
    );
    if (result.upsertedCount && String(target._id) !== String(req.user._id))
      await Notification.create({ recipient: target._id, actor: req.user._id, kind: 'follow' });
    return res.json({ success: true });
  } catch (error) {
    return next(error);
  }
});

router.delete('/:userId/follow', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.userId))
      return res.status(400).json({ error: 'Choose a valid account.' });
    await Follow.deleteOne({ follower: req.user._id, following: req.params.userId });
    return res.json({ success: true });
  } catch (error) {
    return next(error);
  }
});

router.post('/:userId/block', writeRateLimit, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.userId) || String(req.user._id) === req.params.userId)
      return res.status(400).json({ error: 'Choose another valid account to block.' });
    if (!(await User.exists({ _id: req.params.userId })))
      return res.status(404).json({ error: 'Account not found.' });
    await Block.updateOne(
      { blocker: req.user._id, blocked: req.params.userId },
      { $setOnInsert: { blocker: req.user._id, blocked: req.params.userId } },
      { upsert: true },
    );
    await Follow.deleteMany({
      $or: [
        { follower: req.user._id, following: req.params.userId },
        { follower: req.params.userId, following: req.user._id },
      ],
    });
    return res.json({ success: true });
  } catch (error) {
    return next(error);
  }
});

router.delete('/:userId/block', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.userId))
      return res.status(400).json({ error: 'Choose a valid account.' });
    await Block.deleteOne({ blocker: req.user._id, blocked: req.params.userId });
    return res.json({ success: true });
  } catch (error) {
    return next(error);
  }
});

export default router;
