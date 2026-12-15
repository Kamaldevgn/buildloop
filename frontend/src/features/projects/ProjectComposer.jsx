import { useState } from 'react';
import { ArrowRight, Layers3, X } from 'lucide-react';
import { api } from '../../lib/api.js';

const statuses = ['Building', 'Shipped', 'On hold'];
const emptyProject = {
  title: '',
  tagline: '',
  description: '',
  technologies: '',
  status: 'Building',
  repositoryUrl: '',
  demoUrl: '',
};

export default function ProjectComposer({ onClose, onCreated, project = null }) {
  const [form, setForm] = useState(() =>
    project ? { ...project, technologies: (project.technologies || []).join(', ') } : emptyProject,
  );
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  function updateField(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const technologies = form.technologies
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean);
      const { project: savedProject } = await api(
        project ? `/api/projects/${project.id || project._id}` : '/api/projects',
        {
          method: project ? 'PATCH' : 'POST',
          body: JSON.stringify({ ...form, technologies }),
        },
      );
      onCreated(savedProject);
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
        aria-labelledby="project-dialog-title"
      >
        <header className="dialog-head">
          <div>
            <span className="overline muted">GIVE YOUR WORK A HOME</span>
            <h2 id="project-dialog-title">{project ? 'Edit project' : 'Add a project'}</h2>
          </div>
          <button className="icon-button" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </header>
        <p className="dialog-intro">
          A project can be half-built. Start with what it is and where you're taking it.
        </p>
        <form className="dialog-form" onSubmit={submit}>
          <label>
            Project name
            <input
              name="title"
              required
              maxLength="70"
              value={form.title}
              onChange={updateField}
              placeholder="e.g. Study Sprint"
            />
          </label>
          <label>
            Short pitch
            <input
              name="tagline"
              required
              maxLength="120"
              value={form.tagline}
              onChange={updateField}
              placeholder="One sentence about what it does"
            />
          </label>
          <label>
            What are you building?
            <textarea
              name="description"
              required
              maxLength="800"
              rows="3"
              value={form.description}
              onChange={updateField}
              placeholder="Who is it for? What problem are you solving?"
            />
          </label>
          <div className="form-row">
            <label>
              Technologies
              <input
                name="technologies"
                required
                value={form.technologies}
                onChange={updateField}
                placeholder="React, Node.js, MongoDB"
              />
            </label>
            <label>
              Status
              <select name="status" value={form.status} onChange={updateField}>
                {statuses.map((status) => (
                  <option key={status}>{status}</option>
                ))}
              </select>
            </label>
          </div>
          <div className="form-row">
            <label>
              Repository link <span className="optional-label">(optional)</span>
              <input
                name="repositoryUrl"
                type="url"
                value={form.repositoryUrl}
                onChange={updateField}
                placeholder="https://github.com/you/project"
              />
            </label>
            <label>
              Demo link <span className="optional-label">(optional)</span>
              <input
                name="demoUrl"
                type="url"
                value={form.demoUrl}
                onChange={updateField}
                placeholder="https://your-demo.dev"
              />
            </label>
          </div>
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <footer>
            <span>
              <Layers3 size={14} /> Your project appears on the public board.
            </span>
            <button className="button button-primary" disabled={busy}>
              {busy ? (
                'Saving…'
              ) : (
                <>
                  Add project <ArrowRight size={14} />
                </>
              )}
            </button>
          </footer>
        </form>
      </section>
    </div>
  );
}
