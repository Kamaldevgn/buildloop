import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    displayName: { type: String, required: true, trim: true, maxlength: 50 },
    username: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 24,
    },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    accountType: { type: String, enum: ['user', 'admin'], default: 'user' },
    isSuspended: { type: Boolean, default: false },
    avatarFileId: { type: mongoose.Schema.Types.ObjectId, default: null },
    bio: { type: String, default: '', maxlength: 180 },
    avatarColor: { type: String, default: '#39624c' },
    role: { type: String, default: 'Developer', trim: true, maxlength: 60 },
    skills: { type: [String], default: [], validate: (value) => value.length <= 8 },
  },
  { timestamps: true },
);

export const User = mongoose.model('User', userSchema);

export function publicUser(user) {
  return {
    id: user._id,
    displayName: user.displayName,
    username: user.username,
    bio: user.bio,
    avatarColor: user.avatarColor,
    role: user.role,
    skills: user.skills,
    avatarFileId: user.avatarFileId?.toString() || null,
    avatarUrl: user.avatarFileId ? `/api/users/avatar/${user.avatarFileId}` : '',
  };
}
