import { useState } from 'react';
import { ImagePlus, X } from 'lucide-react';
import { api } from '../../lib/api.js';
import Avatar from '../../components/Avatar.jsx';

export default function ProfileEditor({ user, onClose, onSaved }) {
  const [form, setForm] = useState({
    displayName: user.displayName || '',
    username: user.username || '',
    bio: user.bio || '',
    role: user.role || 'Developer',
    skills: (user.skills || []).join(', '),
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [avatarBusy, setAvatarBusy] = useState(false);
  function update(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  }
  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const skills = form.skills
        .split(',')
        .map((skill) => skill.trim())
        .filter(Boolean);
      const data = await api('/api/auth/me', {
        method: 'PATCH',
        body: JSON.stringify({ ...form, skills }),
      });
      localStorage.setItem('buildloop-user', JSON.stringify(data.user));
      onSaved(data.user);
      onClose();
    } catch (problem) {
      setError(problem.message);
    } finally {
      setBusy(false);
    }
  }

  async function uploadAvatar(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    setAvatarBusy(true);
    setError('');
    const body = new FormData();
    body.append('avatar', file);
    try {
      const data = await api('/api/auth/me/avatar', { method: 'POST', body });
      localStorage.setItem('buildloop-user', JSON.stringify(data.user));
      onSaved(data.user);
    } catch (problem) {
      setError(problem.message);
    } finally {
      setAvatarBusy(false);
      event.target.value = '';
    }
  }
  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <section
        className="dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="profile-editor-title"
      >
        <header className="dialog-head">
          <div>
            <span className="overline muted">YOUR DEVELOPER PROFILE</span>
            <h2 id="profile-editor-title">Edit profile</h2>
          </div>
          <button className="icon-button" onClick={onClose} aria-label="Close profile editor">
            <X size={18} />
          </button>
        </header>
        <p className="dialog-intro">Make it easy for other builders to know what you work on.</p>
        <div className="avatar-upload-row">
          <Avatar user={user} size="large" />
          <div>
            <strong>Profile photo</strong>
            <small>JPEG, PNG, or WebP · up to 2 MB</small>
          </div>
          <label className="button button-soft">
            <ImagePlus size={14} /> {avatarBusy ? 'Uploading…' : 'Choose photo'}
            <input
              className="visually-hidden-file"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              disabled={avatarBusy}
              onChange={uploadAvatar}
            />
          </label>
        </div>
        <form className="dialog-form" onSubmit={submit}>
          <label>
            Display name
            <input
              name="displayName"
              required
              minLength={2}
              maxLength={50}
              value={form.displayName}
              onChange={update}
            />
          </label>
          <label>
            Username
            <input
              name="username"
              required
              minLength={3}
              maxLength={24}
              pattern="[a-zA-Z0-9_]{3,24}"
              value={form.username}
              onChange={update}
            />
            <small>Letters, numbers, and underscores.</small>
          </label>
          <label>
            Role or focus
            <input
              name="role"
              required
              minLength={2}
              maxLength={60}
              value={form.role}
              onChange={update}
              placeholder="e.g. Frontend developer"
            />
          </label>
          <label>
            Bio
            <textarea
              name="bio"
              maxLength={180}
              rows={3}
              value={form.bio}
              onChange={update}
              placeholder="What are you learning or building?"
            />
          </label>
          <label>
            Skills
            <input
              name="skills"
              value={form.skills}
              onChange={update}
              placeholder="React, MongoDB, Python"
            />
            <small>Separate up to eight skills with commas.</small>
          </label>
          {error && (
            <div className="error-banner" role="alert">
              {error}
            </div>
          )}
          <footer>
            <span>Changes save to your account.</span>
            <button className="button button-primary" disabled={busy}>
              {busy ? 'Saving…' : 'Save profile'}
            </button>
          </footer>
        </form>
      </section>
    </div>
  );
}
