import { Router } from 'express';
import { Notification } from '../../db/models/Notification.js';
import { requireAuth } from '../../middleware/requireAuth.js';

const router = Router();
router.use(requireAuth);

router.get('/', async (req, res, next) => {
  try {
    const notifications = await Notification.find({ recipient: req.user._id })
      .sort({ createdAt: -1 })
      .limit(30)
      .populate('actor', 'displayName username avatarColor avatarFileId')
      .populate('post', 'body project')
      .lean();
    const unread = await Notification.countDocuments({ recipient: req.user._id, readAt: null });
    return res.json({ notifications, unread });
  } catch (error) {
    return next(error);
  }
});

router.patch('/read-all', async (req, res, next) => {
  try {
    await Notification.updateMany(
      { recipient: req.user._id, readAt: null },
      { $set: { readAt: new Date() } },
    );
    return res.json({ success: true });
  } catch (error) {
    return next(error);
  }
});

export default router;
