import { useState } from 'react';
import { X } from 'lucide-react';
import { api } from '../lib/api.js';

export default function ReportDialog({ targetType, targetId, label, onClose }) {
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api('/api/reports', {
        method: 'POST',
        body: JSON.stringify({ targetType, targetId, reason }),
      });
      setSent(true);
    } catch (problem) {
      setError(problem.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div
      className="modal-backdrop report-backdrop"
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <section
        className="dialog report-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="report-title"
      >
        <header className="dialog-head">
          <div>
            <span className="overline muted">COMMUNITY SAFETY</span>
            <h2 id="report-title">Report {label}</h2>
          </div>
          <button className="icon-button" onClick={onClose} aria-label="Close report">
            <X size={18} />
          </button>
        </header>
        {sent ? (
          <>
            <p className="dialog-intro">Thanks. Your report has been saved for review.</p>
            <button className="button button-primary" onClick={onClose}>
              Done
            </button>
          </>
        ) : (
          <form className="dialog-form" onSubmit={submit}>
            <p className="dialog-intro">
              Tell us what is concerning. Reports are saved privately for review.
            </p>
            <label>
              Reason
              <textarea
                required
                minLength={5}
                maxLength={500}
                rows={4}
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                placeholder="Describe the issue…"
              />
            </label>
            {error && (
              <div className="error-banner" role="alert">
                {error}
              </div>
            )}
            <footer>
              <span>5–500 characters</span>
              <button className="button button-primary" disabled={busy}>
                {busy ? 'Sending…' : 'Send report'}
              </button>
            </footer>
          </form>
        )}
      </section>
    </div>
  );
}
