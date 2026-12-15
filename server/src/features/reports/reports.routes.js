import { Router } from 'express';
import mongoose from 'mongoose';
import { Report } from '../../db/models/Report.js';
import { requireAuth } from '../../middleware/requireAuth.js';
import { writeRateLimit } from '../../middleware/rateLimits.js';
import { User } from '../../db/models/User.js';
import { Post } from '../../db/models/Post.js';
import { Project } from '../../db/models/Project.js';

const router = Router();
router.use(requireAuth);

router.post('/', writeRateLimit, async (req, res, next) => {
  try {
    const { targetType, targetId, reason } = req.body ?? {};
    if (!['user', 'post', 'project'].includes(targetType) || !mongoose.isValidObjectId(targetId)) {
      return res.status(400).json({ error: 'Choose a valid account, post, or project to report.' });
    }
    if (typeof reason !== 'string' || reason.trim().length < 5 || reason.trim().length > 500) {
      return res.status(400).json({ error: 'Explain the concern in 5–500 characters.' });
    }
    const targetModels = { user: User, post: Post, project: Project };
    if (!(await targetModels[targetType].exists({ _id: targetId })))
      return res.status(404).json({ error: 'That account or content could not be found.' });
    await Report.create({ reporter: req.user._id, targetType, targetId, reason: reason.trim() });
    return res.status(201).json({ success: true });
  } catch (error) {
    return next(error);
  }
});

export default router;
