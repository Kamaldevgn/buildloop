import { Router } from 'express';
import mongoose from 'mongoose';
import { GridFSBucket } from 'mongodb';
import { User } from '../../db/models/User.js';
import { Project } from '../../db/models/Project.js';
import { Post } from '../../db/models/Post.js';
import { Report } from '../../db/models/Report.js';
import { Comment } from '../../db/models/Comment.js';
import { Reaction } from '../../db/models/Reaction.js';
import { Bookmark } from '../../db/models/Bookmark.js';
import { Notification } from '../../db/models/Notification.js';
import { requireAuth, requireAdmin } from '../../middleware/requireAuth.js';
import { writeRateLimit } from '../../middleware/rateLimits.js';

const router = Router();
router.use(requireAuth, requireAdmin);

function pageNumber(value) {
  return Math.max(1, Math.min(1000, Number.parseInt(value, 10) || 1));
}

router.get('/overview', async (_req, res, next) => {
  try {
    const [users, suspended, projects, posts, openReports, totalReports] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ isSuspended: true }),
      Project.countDocuments(),
      Post.countDocuments(),
      Report.countDocuments({ status: 'open' }),
      Report.countDocuments(),
    ]);
    return res.json({ stats: { users, suspended, projects, posts, openReports, totalReports } });
  } catch (error) {
    return next(error);
  }
});

router.get('/users', async (req, res, next) => {
  try {
    const page = pageNumber(req.query.page);
    const limit = 25;
    const users = await User.find()
      .select(
        'displayName username role avatarColor avatarFileId accountType isSuspended createdAt',
      )
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean();
    const total = await User.countDocuments();
    return res.json({ users, page, hasMore: page * limit < total });
  } catch (error) {
    return next(error);
  }
});

router.get('/posts', async (req, res, next) => {
  try {
    const page = pageNumber(req.query.page);
    const limit = 25;
    const posts = await Post.find()
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('author', 'displayName username avatarColor avatarFileId')
      .lean();
    const total = await Post.countDocuments();
    return res.json({ posts, page, hasMore: page * limit < total });
  } catch (error) {
    return next(error);
  }
});

router.get('/projects', async (req, res, next) => {
  try {
    const page = pageNumber(req.query.page);
    const limit = 25;
    const projects = await Project.find()
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('owner', 'displayName username avatarColor avatarFileId')
      .lean();
    const total = await Project.countDocuments();
    return res.json({ projects, page, hasMore: page * limit < total });
  } catch (error) {
    return next(error);
  }
});

router.get('/reports', async (req, res, next) => {
  try {
    const page = pageNumber(req.query.page);
    const limit = 25;
    const reports = await Report.find()
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('reporter', 'displayName username')
      .lean();
    const total = await Report.countDocuments();
    return res.json({ reports, page, hasMore: page * limit < total });
  } catch (error) {
    return next(error);
  }
});

router.patch('/users/:userId/suspension', writeRateLimit, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.userId) || typeof req.body?.suspended !== 'boolean')
      return res.status(400).json({ error: 'Choose a user and a valid suspension state.' });
    if (String(req.user._id) === req.params.userId)
      return res.status(400).json({ error: 'You cannot suspend your own administrator account.' });
    const user = await User.findById(req.params.userId);
    if (!user) return res.status(404).json({ error: 'User not found.' });
    if (user.accountType === 'admin')
      return res.status(403).json({ error: 'Administrator accounts cannot be suspended here.' });
    user.isSuspended = req.body.suspended;
    await user.save();
    return res.json({ success: true, suspended: user.isSuspended });
  } catch (error) {
    return next(error);
  }
});

router.delete('/posts/:postId', writeRateLimit, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.postId))
      return res.status(400).json({ error: 'Choose a valid post.' });
    const post = await Post.findById(req.params.postId);
    if (!post) return res.status(404).json({ error: 'Post not found.' });
    await Promise.all([
      post.deleteOne(),
      Comment.deleteMany({ post: post._id }),
      Reaction.deleteMany({ post: post._id }),
      Bookmark.deleteMany({ post: post._id }),
      Notification.deleteMany({ post: post._id }),
    ]);
    return res.json({ success: true });
  } catch (error) {
    return next(error);
  }
});

router.delete('/projects/:projectId', writeRateLimit, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.projectId))
      return res.status(400).json({ error: 'Choose a valid project.' });
    const project = await Project.findById(req.params.projectId);
    if (!project) return res.status(404).json({ error: 'Project not found.' });
    const bucket = new GridFSBucket(mongoose.connection.db, { bucketName: 'projectFiles' });
    const files = await bucket.find({ 'metadata.projectId': String(project._id) }).toArray();
    await Promise.all(files.map((file) => bucket.delete(file._id)));
    const linkedPosts = await Post.find({ project: project._id }).select('_id').lean();
    const linkedPostIds = linkedPosts.map((post) => post._id);
    await Promise.all([
      project.deleteOne(),
      Post.deleteMany({ _id: { $in: linkedPostIds } }),
      Comment.deleteMany({ post: { $in: linkedPostIds } }),
      Reaction.deleteMany({ post: { $in: linkedPostIds } }),
      Bookmark.deleteMany({ post: { $in: linkedPostIds } }),
      Notification.deleteMany({ post: { $in: linkedPostIds } }),
    ]);
    return res.json({ success: true });
  } catch (error) {
    return next(error);
  }
});

router.patch('/reports/:reportId', writeRateLimit, async (req, res, next) => {
  try {
    if (
      !mongoose.isValidObjectId(req.params.reportId) ||
      !['reviewed', 'closed'].includes(req.body?.status)
    )
      return res.status(400).json({ error: 'Choose a valid report status.' });
    const report = await Report.findByIdAndUpdate(
      req.params.reportId,
      { $set: { status: req.body.status } },
      { returnDocument: 'after' },
    );
    if (!report) return res.status(404).json({ error: 'Report not found.' });
    return res.json({ report });
  } catch (error) {
    return next(error);
  }
});

export default router;
