import mongoose from 'mongoose';

const postSchema = new mongoose.Schema(
  {
    body: { type: String, required: true, trim: true, maxlength: 800 },
    kind: { type: String, enum: ['Progress', 'Launch', 'Question'], default: 'Progress' },
    topics: { type: [String], default: [], validate: (value) => value.length <= 5 },
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', default: null },
  },
  { timestamps: true },
);

postSchema.index({ createdAt: -1 });

export const Post = mongoose.model('Post', postSchema);
