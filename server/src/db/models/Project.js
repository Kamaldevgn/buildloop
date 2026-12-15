import mongoose from 'mongoose';

const projectSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 70 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    tagline: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, required: true, trim: true, maxlength: 800 },
    technologies: { type: [String], required: true, validate: (value) => value.length <= 8 },
    status: {
      type: String,
      required: true,
      enum: ['Building', 'Shipped', 'On hold'],
      default: 'Building',
    },
    repositoryUrl: { type: String, default: '', maxlength: 300 },
    demoUrl: { type: String, default: '', maxlength: 300 },
    color: { type: String, default: '#dce8df' },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true },
);

projectSchema.index({ updatedAt: -1 });

export const Project = mongoose.model('Project', projectSchema);
