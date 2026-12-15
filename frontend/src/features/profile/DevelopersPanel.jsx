import { useState } from 'react';
import { Search, UserRoundCheck, UserRoundPlus, X } from 'lucide-react';
import Avatar from '../../components/Avatar.jsx';
import { api } from '../../lib/api.js';
import ReportDialog from '../../components/ReportDialog.jsx';

export default function DevelopersPanel({ onClose, onBlocked }) {
  const [query, setQuery] = useState('');
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [reporting, setReporting] = useState(null);

  async function search(event) {
    event.preventDefault();
    if (query.trim().length < 2) return;
    setLoading(true);
    setError('');
    try {
      const data = await api(`/api/users/search?q=${encodeURIComponent(query.trim())}`);
      setUsers(data.users);
    } catch (problem) {
      setError(problem.message);
    } finally {
      setLoading(false);
    }
  }

  async function toggleFollow(person) {
    const personId = person.id;
    try {
      await api(`/api/users/${personId}/follow`, {
        method: person.isFollowing ? 'DELETE' : 'POST',
      });
      setUsers((items) =>
        items.map((item) =>
          item.id === personId ? { ...item, isFollowing: !item.isFollowing } : item,
        ),
      );
    } catch (problem) {
      setError(problem.message);
    }
  }

  async function block(person) {
    if (
      !window.confirm(
        `Block @${person.username}? Their posts and projects will be hidden from your account.`,
      )
    )
      return;
    try {
      await api(`/api/users/${person.id}/block`, { method: 'POST' });
      setUsers((items) => items.filter((item) => item.id !== person.id));
      onBlocked(person.id);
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
        className="dialog developers-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="developers-title"
      >
        <header className="dialog-head">
          <div>
            <span className="overline muted">BUILD YOUR NETWORK</span>
            <h2 id="developers-title">Find developers</h2>
          </div>
          <button className="icon-button" onClick={onClose} aria-label="Close developer search">
            <X size={18} />
          </button>
        </header>
        <p className="dialog-intro">
          Search by name, username, or role, then follow builders whose work you want to keep up
          with.
        </p>
        <form className="developer-search" onSubmit={search}>
          <Search size={15} />
          <input
            aria-label="Search developers"
            minLength={2}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="e.g. Arjun, frontend, Python"
          />
          <button className="button button-primary" disabled={loading || query.trim().length < 2}>
            {loading ? 'Searching…' : 'Search'}
          </button>
        </form>
        {error && (
          <div className="error-banner" role="alert">
            {error}
          </div>
        )}
        <div className="developer-results">
          {users.map((person) => (
            <article className="developer-result" key={person.id}>
              <Avatar user={person} />
              <div className="developer-result-info">
                <strong>{person.displayName}</strong>
                <span>
                  @{person.username} · {person.role}
                </span>
                <small>{person.bio}</small>
              </div>
              <div className="developer-actions">
                <button className="button button-soft" onClick={() => toggleFollow(person)}>
                  {person.isFollowing ? <UserRoundCheck size={13} /> : <UserRoundPlus size={13} />}
                  {person.isFollowing ? 'Following' : 'Follow'}
                </button>
                <button className="text-button" onClick={() => block(person)}>
                  Block
                </button>
                <button className="text-button" onClick={() => setReporting(person)}>
                  Report
                </button>
              </div>
            </article>
          ))}
          {!users.length && query.length >= 2 && !loading && (
            <p className="project-files-empty">
              No developers found. Try a username or technology.
            </p>
          )}
        </div>
      </section>
      {reporting && (
        <ReportDialog
          targetType="user"
          targetId={reporting.id}
          label="account"
          onClose={() => setReporting(null)}
        />
      )}
    </div>
  );
}
