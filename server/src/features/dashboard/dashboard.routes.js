import { Router } from 'express';
import { Comment } from '../../db/models/Comment.js';
import { Follow } from '../../db/models/Follow.js';
import { Post } from '../../db/models/Post.js';
import { Project } from '../../db/models/Project.js';
import { Reaction } from '../../db/models/Reaction.js';
import { Bookmark } from '../../db/models/Bookmark.js';
import { requireAuth } from '../../middleware/requireAuth.js';

const router = Router();
router.use(requireAuth);

router.get('/', async (req, res, next) => {
  try {
    const userId = req.user._id;
    const [
      projects,
      posts,
      followers,
      following,
      comments,
      reactions,
      saved,
      recentProjects,
      recentPosts,
      followingPeople,
      followersPeople,
    ] = await Promise.all([
      Project.countDocuments({ owner: userId }),
      Post.countDocuments({ author: userId }),
      Follow.countDocuments({ following: userId }),
      Follow.countDocuments({ follower: userId }),
      Comment.countDocuments({ author: userId }),
      Reaction.countDocuments({ user: userId }),
      Bookmark.countDocuments({ user: userId }),
      Project.find({ owner: userId }).sort({ updatedAt: -1 }).limit(4).lean(),
      Post.find({ author: userId })
        .sort({ createdAt: -1 })
        .limit(4)
        .populate('project', 'title tagline slug')
        .lean(),
      Follow.find({ follower: userId })
        .sort({ createdAt: -1 })
        .limit(12)
        .populate('following', 'displayName username role avatarColor avatarFileId')
        .lean(),
      Follow.find({ following: userId })
        .sort({ createdAt: -1 })
        .limit(12)
        .populate('follower', 'displayName username role avatarColor avatarFileId')
        .lean(),
    ]);
    return res.json({
      stats: { projects, posts, followers, following, comments, reactions, saved },
      projects: recentProjects,
      posts: recentPosts,
      following: followingPeople.map((item) => item.following).filter(Boolean),
      followers: followersPeople.map((item) => item.follower).filter(Boolean),
    });
  } catch (error) {
    return next(error);
  }
});

export default router;
