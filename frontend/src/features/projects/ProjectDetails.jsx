import { useEffect, useState } from 'react';
import { Archive, Download, FileUp, X } from 'lucide-react';
import { api, downloadFile } from '../../lib/api.js';
import ReportDialog from '../../components/ReportDialog.jsx';

function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export default function ProjectDetails({ project, userId, onClose, onEdit, onDeleted }) {
  const [files, setFiles] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [reportOpen, setReportOpen] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const projectId = project.id || project._id;
  const ownerId = project.owner?.id || project.owner?._id;
  const isOwner = String(ownerId) === String(userId);

  async function refreshFiles() {
    try {
      const data = await api(`/api/projects/${projectId}/files`);
      setFiles(data.files);
    } catch (problem) {
      setError(problem.message);
    }
  }

  useEffect(() => {
    refreshFiles();
  }, [projectId]);

  async function upload(event) {
    const selected = Array.from(event.target.files || []);
    if (!selected.length) return;
    setBusy(true);
    setError('');
    const body = new FormData();
    selected.forEach((file) => body.append('files', file));
    try {
      const data = await api(`/api/projects/${projectId}/files`, { method: 'POST', body });
      setFiles(data.files);
      event.target.value = '';
    } catch (problem) {
      setError(problem.message);
    } finally {
      setBusy(false);
    }
  }

  async function download(path, name) {
    try {
      setError('');
      await downloadFile(path, name);
    } catch (problem) {
      setError(problem.message);
    }
  }

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <section
        className="dialog project-details"
        role="dialog"
        aria-modal="true"
        aria-labelledby="project-detail-title"
      >
        <header className="dialog-head">
          <div>
            <span className="overline muted">COMMUNITY PROJECT</span>
            <h2 id="project-detail-title">{project.title}</h2>
          </div>
          <button className="icon-button" onClick={onClose} aria-label="Close project details">
            <X size={18} />
          </button>
        </header>
        {isOwner && (
          <div className="project-owner-controls">
            <button className="text-button" onClick={() => onEdit(project)}>
              Edit project
            </button>
            <button
              className="text-button"
              onClick={async () => {
                if (!window.confirm('Delete this project and its uploaded files?')) return;
                try {
                  await api(`/api/projects/${projectId}`, { method: 'DELETE' });
                  onDeleted(projectId);
                  onClose();
                } catch (problem) {
                  setDeleteError(problem.message);
                }
              }}
            >
              Delete project
            </button>
          </div>
        )}
        {deleteError && (
          <div className="error-banner" role="alert">
            {deleteError}
          </div>
        )}
        <p className="dialog-intro">{project.tagline}</p>
        <p className="project-detail-description">{project.description}</p>
        <button className="text-button project-report-button" onClick={() => setReportOpen(true)}>
          Report this project
        </button>
        <div className="project-file-heading">
          <div>
            <strong>Project files</strong>
            <span>Any file type · 25 MB per file · 100 MB per project</span>
          </div>
          {files.length > 0 && (
            <button
              className="button button-soft"
              onClick={() => download(`/api/projects/${projectId}/download`, 'project-files.zip')}
            >
              <Archive size={14} /> Download all
            </button>
          )}
        </div>
        {isOwner && (
          <label className="file-upload-button button button-primary">
            <FileUp size={14} /> {busy ? 'Uploading…' : 'Upload files'}
            <input type="file" multiple disabled={busy} onChange={upload} />
          </label>
        )}
        {error && (
          <div className="error-banner" role="alert">
            {error}
          </div>
        )}
        {files.length ? (
          <ul className="project-file-list">
            {files.map((file) => (
              <li key={file.id}>
                <span>
                  <strong>{file.name}</strong>
                  <small>{formatSize(file.size)}</small>
                </span>
                <button
                  className="icon-button"
                  aria-label={`Download ${file.name}`}
                  onClick={() =>
                    download(`/api/projects/${projectId}/files/${file.id}/download`, file.name)
                  }
                >
                  <Download size={15} />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="project-files-empty">
            {isOwner
              ? 'Add source files, assets, or a zip so others can try your project.'
              : 'The owner has not uploaded project files yet.'}
          </p>
        )}
      </section>
      {reportOpen && (
        <ReportDialog
          targetType="project"
          targetId={projectId}
          label="project"
          onClose={() => setReportOpen(false)}
        />
      )}
    </div>
  );
}
