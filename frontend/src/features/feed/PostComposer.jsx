import { useState } from 'react';
import { ArrowRight, Code2, Send, X } from 'lucide-react';
import { api } from '../../lib/api.js';

const postKinds = ['Progress', 'Launch', 'Question'];

export default function PostComposer({ projects, userId, onClose, onCreated }) {
  const mine = projects.filter(
    (project) => String(project.owner?.id || project.owner?._id) === String(userId),
  );
  const [body, setBody] = useState('');
  const [kind, setKind] = useState('Progress');
  const [projectId, setProjectId] = useState('');
  const [topics, setTopics] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const topicList = topics
        .split(',')
        .map((topic) => topic.trim())
        .filter(Boolean);
      const { post } = await api('/api/posts', {
        method: 'POST',
        body: JSON.stringify({ body, kind, projectId: projectId || null, topics: topicList }),
      });
      onCreated(post);
      onClose();
    } catch (problem) {
      setError(problem.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className="dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="post-dialog-title"
      >
        <header className="dialog-head">
          <div>
            <span className="overline muted">A NOTE FROM THE WORKBENCH</span>
            <h2 id="post-dialog-title">Share what you're working on</h2>
          </div>
          <button className="icon-button" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </header>
        <p className="dialog-intro">
          Progress, a launch, or a question. The in-between is worth sharing too.
        </p>
        <form className="dialog-form" onSubmit={submit}>
          <label>
            Update
            <textarea
              rows="5"
              maxLength="800"
              required
              value={body}
              onChange={(event) => setBody(event.target.value)}
              placeholder="What did you make, learn, or get stuck on?"
            />
            <span className="character-count">{body.length}/800</span>
          </label>
          <div className="form-row">
            <label>
              Post type
              <select value={kind} onChange={(event) => setKind(event.target.value)}>
                {postKinds.map((option) => (
                  <option key={option}>{option}</option>
                ))}
              </select>
            </label>
            <label>
              Project <span className="optional-label">(optional)</span>
              <select value={projectId} onChange={(event) => setProjectId(event.target.value)}>
                <option value="">No project attached</option>
                {mine.map((project) => (
                  <option key={project.id || project._id} value={project.id || project._id}>
                    {project.title}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label>
            Topics <span className="optional-label">(comma separated)</span>
            <input
              maxLength="140"
              value={topics}
              onChange={(event) => setTopics(event.target.value)}
              placeholder="react, learning-in-public"
            />
          </label>
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <footer>
            <span>
              <Code2 size={14} /> Posted to the developer feed
            </span>
            <button className="button button-primary" disabled={busy}>
              {busy ? (
                'Sharing…'
              ) : (
                <>
                  Share update <Send size={14} />
                </>
              )}
            </button>
          </footer>
        </form>
      </section>
    </div>
  );
}
