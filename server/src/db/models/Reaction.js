import mongoose from 'mongoose';

const reactionSchema = new mongoose.Schema(
  {
    post: { type: mongoose.Schema.Types.ObjectId, ref: 'Post', required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    kind: { type: String, enum: ['like', 'celebrate', 'insightful', 'support'], default: 'like' },
  },
  { timestamps: true },
);

reactionSchema.index({ post: 1, user: 1 }, { unique: true });
export const Reaction = mongoose.model('Reaction', reactionSchema);
