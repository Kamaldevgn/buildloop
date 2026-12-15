import { Router } from 'express';
import mongoose from 'mongoose';
import { Post } from '../../db/models/Post.js';
import { Project } from '../../db/models/Project.js';
import { Reaction } from '../../db/models/Reaction.js';
import { Comment } from '../../db/models/Comment.js';
import { Bookmark } from '../../db/models/Bookmark.js';
import { Notification } from '../../db/models/Notification.js';
import { Block } from '../../db/models/Block.js';
import { Follow } from '../../db/models/Follow.js';
import { requireAuth } from '../../middleware/requireAuth.js';
import { writeRateLimit } from '../../middleware/rateLimits.js';
import { isStringList } from '../../utils/validation.js';

const router = Router();
const postKinds = ['Progress', 'Launch', 'Question'];

router.use(requireAuth);

router.get('/', async (req, res, next) => {
  try {
    const page = Math.max(1, Math.min(1000, Number.parseInt(req.query.page, 10) || 1));
    const pageSize = 12;
    const blocks = await Block.find({ $or: [{ blocker: req.user._id }, { blocked: req.user._id }] })
      .select('blocker blocked')
      .lean();
    const hiddenIds = blocks.map((block) =>
      String(block.blocker) === String(req.user._id) ? block.blocked : block.blocker,
    );
    const visibleQuery = { author: { $nin: hiddenIds } };
    if (req.query.scope === 'following') {
      const follows = await Follow.find({ follower: req.user._id }).select('following').lean();
      visibleQuery.author.$in = [req.user._id, ...follows.map((follow) => follow.following)];
    }
    if (req.query.scope === 'bookmarks') {
      const saved = await Bookmark.find({ user: req.user._id }).select('post').lean();
      visibleQuery._id = { $in: saved.map((item) => item.post) };
    }
    const [posts, total] = await Promise.all([
      Post.find(visibleQuery)
        .sort({ createdAt: -1, _id: -1 })
        .skip((page - 1) * pageSize)
        .limit(pageSize)
        .populate('author', 'displayName username avatarColor avatarFileId role skills')
        .populate({
          path: 'project',
          select: 'title slug tagline status technologies owner',
          populate: { path: 'owner', select: 'displayName username avatarColor avatarFileId' },
        })
        .lean(),
      Post.countDocuments(visibleQuery),
    ]);
    const publicPosts = posts.map((post) => ({
      ...post,
      id: post._id,
      author: post.author && { ...post.author, id: post.author._id },
      project: post.project && {
        ...post.project,
        id: post.project._id,
        owner: post.project.owner && { ...post.project.owner, id: post.project.owner._id },
      },
    }));
    const postIds = posts.map((post) => post._id);
    const [reactionCounts, myReactions, commentCounts, myBookmarks] = await Promise.all([
      Reaction.aggregate([
        { $match: { post: { $in: postIds } } },
        { $group: { _id: '$post', count: { $sum: 1 } } },
      ]),
      Reaction.find({ post: { $in: postIds }, user: req.user._id })
        .select('post kind')
        .lean(),
      Comment.aggregate([
        { $match: { post: { $in: postIds } } },
        { $group: { _id: '$post', count: { $sum: 1 } } },
      ]),
      Bookmark.find({ post: { $in: postIds }, user: req.user._id })
        .select('post')
        .lean(),
    ]);
    const countsByPost = new Map(reactionCounts.map((item) => [String(item._id), item.count]));
    const commentsByPost = new Map(commentCounts.map((item) => [String(item._id), item.count]));
    const reactionByPost = new Map(myReactions.map((item) => [String(item.post), item.kind]));
    const bookmarkedIds = new Set(myBookmarks.map((item) => String(item.post)));
    for (const post of publicPosts) {
      post.reactionCount = countsByPost.get(String(post._id)) || 0;
      post.commentCount = commentsByPost.get(String(post._id)) || 0;
      post.myReaction = reactionByPost.get(String(post._id)) || null;
      post.isBookmarked = bookmarkedIds.has(String(post._id));
    }
    return res.json({ posts: publicPosts, page, hasMore: page * pageSize < total });
  } catch (error) {
    return next(error);
  }
});

router.put('/:postId/reaction', writeRateLimit, async (req, res, next) => {
  try {
    const { postId } = req.params;
    const kind = req.body?.kind || 'like';
    if (
      !mongoose.isValidObjectId(postId) ||
      !['like', 'celebrate', 'insightful', 'support'].includes(kind)
    )
      return res.status(400).json({ error: 'Choose a valid reaction.' });
    const post = await Post.findById(postId);
    if (!post) return res.status(404).json({ error: 'Post not found.' });
    const blocked = await Block.exists({
      $or: [
        { blocker: req.user._id, blocked: post.author },
        { blocker: post.author, blocked: req.user._id },
      ],
    });
    if (blocked) return res.status(404).json({ error: 'Post not found.' });
    const existing = await Reaction.findOne({ post: postId, user: req.user._id });
    await Reaction.findOneAndUpdate(
      { post: postId, user: req.user._id },
      { $set: { kind }, $setOnInsert: { post: postId, user: req.user._id } },
      { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true },
    );
    if (!existing && String(post.author) !== String(req.user._id))
      await Notification.create({
        recipient: post.author,
        actor: req.user._id,
        kind: 'reaction',
        post: post._id,
      });
    return res.json({ success: true, kind });
  } catch (error) {
    return next(error);
  }
});

router.delete('/:postId/reaction', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.postId))
      return res.status(400).json({ error: 'Choose a valid post.' });
    const post = await Post.findById(req.params.postId).select('author');
    if (!post) return res.status(404).json({ error: 'Post not found.' });
    const blocked = await Block.exists({
      $or: [
        { blocker: req.user._id, blocked: post.author },
        { blocker: post.author, blocked: req.user._id },
      ],
    });
    if (blocked) return res.status(404).json({ error: 'Post not found.' });
    await Reaction.deleteOne({ post: post._id, user: req.user._id });
    return res.json({ success: true });
  } catch (error) {
    return next(error);
  }
});

router.get('/:postId/comments', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.postId))
      return res.status(400).json({ error: 'Choose a valid post.' });
    const post = await Post.findById(req.params.postId).select('author');
    if (!post) return res.status(404).json({ error: 'Post not found.' });
    const blocked = await Block.exists({
      $or: [
        { blocker: req.user._id, blocked: post.author },
        { blocker: post.author, blocked: req.user._id },
      ],
    });
    if (blocked) return res.status(404).json({ error: 'Post not found.' });
    const comments = await Comment.find({ post: post._id })
      .sort({ createdAt: 1 })
      .limit(50)
      .populate('author', 'displayName username avatarColor avatarFileId')
      .lean();
    return res.json({ comments });
  } catch (error) {
    return next(error);
  }
});

router.post('/:postId/comments', writeRateLimit, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.postId))
      return res.status(400).json({ error: 'Choose a valid post.' });
    const body = typeof req.body?.body === 'string' ? req.body.body.trim() : '';
    if (body.length < 1 || body.length > 500)
      return res.status(400).json({ error: 'Comment must be 1–500 characters.' });
    const post = await Post.findById(req.params.postId);
    if (!post) return res.status(404).json({ error: 'Post not found.' });
    const blocked = await Block.exists({
      $or: [
        { blocker: req.user._id, blocked: post.author },
        { blocker: post.author, blocked: req.user._id },
      ],
    });
    if (blocked) return res.status(404).json({ error: 'Post not found.' });
    const comment = await Comment.create({ post: post._id, author: req.user._id, body });
    await comment.populate('author', 'displayName username avatarColor avatarFileId');
    if (String(post.author) !== String(req.user._id))
      await Notification.create({
        recipient: post.author,
        actor: req.user._id,
        kind: 'comment',
        post: post._id,
      });
    return res.status(201).json({ comment });
  } catch (error) {
    return next(error);
  }
});

router.put('/:postId/bookmark', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.postId))
      return res.status(400).json({ error: 'Choose a valid post.' });
    const post = await Post.findById(req.params.postId).select('author');
    if (!post) return res.status(404).json({ error: 'Post not found.' });
    const blocked = await Block.exists({
      $or: [
        { blocker: req.user._id, blocked: post.author },
        { blocker: post.author, blocked: req.user._id },
      ],
    });
    if (blocked) return res.status(404).json({ error: 'Post not found.' });
    await Bookmark.updateOne(
      { post: req.params.postId, user: req.user._id },
      { $setOnInsert: { post: req.params.postId, user: req.user._id } },
      { upsert: true },
    );
    return res.json({ success: true });
  } catch (error) {
    return next(error);
  }
});

router.delete('/:postId/bookmark', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.postId))
      return res.status(400).json({ error: 'Choose a valid post.' });
    const post = await Post.findById(req.params.postId).select('author');
    if (!post) return res.status(404).json({ error: 'Post not found.' });
    const blocked = await Block.exists({
      $or: [
        { blocker: req.user._id, blocked: post.author },
        { blocker: post.author, blocked: req.user._id },
      ],
    });
    if (blocked) return res.status(404).json({ error: 'Post not found.' });
    await Bookmark.deleteOne({ post: post._id, user: req.user._id });
    return res.json({ success: true });
  } catch (error) {
    return next(error);
  }
});

router.patch('/:postId', writeRateLimit, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.postId))
      return res.status(400).json({ error: 'Choose a valid post.' });
    const post = await Post.findById(req.params.postId);
    if (!post) return res.status(404).json({ error: 'Post not found.' });
    if (String(post.author) !== String(req.user._id))
      return res.status(403).json({ error: 'You can only edit your own updates.' });
    const { body, kind = post.kind, topics = post.topics } = req.body ?? {};
    if (typeof body !== 'string' || body.trim().length < 1 || body.trim().length > 800)
      return res.status(400).json({ error: 'Update must be 1–800 characters.' });
    if (!postKinds.includes(kind) || !isStringList(topics, { maxItems: 5, maxLength: 24 }))
      return res.status(400).json({ error: 'Choose a valid update type and up to five topics.' });
    post.body = body.trim();
    post.kind = kind;
    post.topics = topics.map((topic) => topic.trim().replace(/^#/, ''));
    await post.save();
    return res.json({ post });
  } catch (error) {
    return next(error);
  }
});

router.delete('/:postId', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.postId))
      return res.status(400).json({ error: 'Choose a valid post.' });
    const post = await Post.findById(req.params.postId);
    if (!post) return res.status(404).json({ error: 'Post not found.' });
    if (String(post.author) !== String(req.user._id))
      return res.status(403).json({ error: 'You can only delete your own updates.' });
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

router.post('/', writeRateLimit, async (req, res, next) => {
  try {
    const { body, kind = 'Progress', topics = [], projectId = null } = req.body ?? {};
    if (typeof body !== 'string' || body.trim().length < 1 || body.trim().length > 800) {
      return res.status(400).json({ error: 'Update must be 1–800 characters.' });
    }
    if (!postKinds.includes(kind))
      return res.status(400).json({ error: 'Choose Progress, Launch, or Question.' });
    if (!isStringList(topics, { maxItems: 5, maxLength: 24 })) {
      return res.status(400).json({ error: 'Add up to five topics, each 1–24 characters.' });
    }

    let project = null;
    if (projectId) {
      if (!mongoose.isValidObjectId(projectId))
        return res.status(400).json({ error: 'Choose a valid project.' });
      project = await Project.findById(projectId);
      if (!project) return res.status(404).json({ error: 'That project could not be found.' });
    }

    const post = await Post.create({
      body: body.trim(),
      kind,
      topics: topics.map((topic) => topic.trim().replace(/^#/, '')),
      project: project?._id ?? null,
      author: req.user._id,
    });
    await post.populate('author', 'displayName username avatarColor avatarFileId role skills');
    if (project) {
      await post.populate({
        path: 'project',
        select: 'title slug tagline status technologies owner',
        populate: { path: 'owner', select: 'displayName username avatarColor avatarFileId' },
      });
    }
    return res.status(201).json({ post: { ...post.toObject(), id: post._id } });
  } catch (error) {
    return next(error);
  }
});

export default router;
