import { useEffect, useState } from 'react';
import { AlertTriangle, Boxes, MessageSquare, RefreshCw, ShieldCheck, Users } from 'lucide-react';
import Avatar from '../../components/Avatar.jsx';
import { api } from '../../lib/api.js';

const sections = [
  ['overview', 'Overview'],
  ['users', 'Users'],
  ['posts', 'Posts'],
  ['projects', 'Projects'],
  ['reports', 'Reports'],
];

export default function AdminPage() {
  const [section, setSection] = useState('overview');
  const [overview, setOverview] = useState(null);
  const [rows, setRows] = useState([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function load(nextPage = 1, append = false) {
    setLoading(true);
    setError('');
    try {
      const data = await api(
        section === 'overview' ? '/api/admin/overview' : `/api/admin/${section}?page=${nextPage}`,
      );
      if (section === 'overview') setOverview(data.stats);
      else {
        setRows((currentRows) =>
          append ? [...currentRows, ...(data[section] || [])] : data[section] || [],
        );
        setPage(data.page);
        setHasMore(data.hasMore);
      }
    } catch (problem) {
      setError(problem.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, [section]);

  async function performAction(path, options, message) {
    setError('');
    setNotice('');
    try {
      await api(path, options);
      setNotice(message);
      await load();
      const summary = await api('/api/admin/overview');
      setOverview(summary.stats);
    } catch (problem) {
      setError(problem.message);
    }
  }

  function removeContent(kind, item) {
    const label = kind === 'posts' ? 'post' : 'project';
    const title = item.title || item.body?.slice(0, 80) || label;
    if (!window.confirm(`Permanently remove this ${label}?\n\n${title}`)) return;
    performAction(
      `/api/admin/${kind}/${item._id}`,
      { method: 'DELETE' },
      `${label[0].toUpperCase()}${label.slice(1)} removed.`,
    );
  }

  return (
    <div className="admin-page">
      <header className="admin-heading">
        <span className="section-kicker">
          <ShieldCheck size={14} /> COMMUNITY ADMINISTRATION
        </span>
        <h2>Manage Buildloop</h2>
        <p>Review accounts, shared work, and community reports.</p>
      </header>
      <nav className="admin-tabs" aria-label="Admin sections">
        {sections.map(([key, label]) => (
          <button
            key={key}
            className={section === key ? 'admin-tab active' : 'admin-tab'}
            onClick={() => setSection(key)}
          >
            {label}
          </button>
        ))}
        <button className="admin-refresh" onClick={load} aria-label="Refresh this section">
          <RefreshCw size={14} />
        </button>
      </nav>
      {error && (
        <div className="error-banner" role="alert">
          {error}
        </div>
      )}
      {notice && (
        <div className="success-banner" role="status">
          {notice}
        </div>
      )}
      {loading ? (
        <div className="admin-loading">
          <span className="spinner" /> Loading administration data…
        </div>
      ) : section === 'overview' ? (
        <div className="admin-metrics">
          {[
            ['users', 'Accounts', Users],
            ['projects', 'Projects', Boxes],
            ['posts', 'Posts', MessageSquare],
            ['openReports', 'Open reports', AlertTriangle],
            ['suspended', 'Suspended accounts', ShieldCheck],
            ['totalReports', 'All reports', AlertTriangle],
          ].map(([key, label, Icon]) => (
            <article className="admin-metric" key={key}>
              <Icon size={17} />
              <strong>{overview?.[key] ?? 0}</strong>
              <span>{label}</span>
            </article>
          ))}
        </div>
      ) : rows.length === 0 ? (
        <div className="dashboard-empty admin-empty">No {section} to show.</div>
      ) : (
        <div className="admin-list">
          {section === 'users' &&
            rows.map((person) => (
              <article className="admin-row" key={person._id}>
                <Avatar user={person} size="small" />
                <div className="admin-row-copy">
                  <strong>
                    {person.displayName} <small>@{person.username}</small>
                  </strong>
                  <span>
                    {person.role} · {person.accountType}
                    {person.isSuspended ? ' · suspended' : ''}
                  </span>
                </div>
                {person.accountType !== 'admin' && (
                  <button
                    className="button button-soft admin-action"
                    onClick={() =>
                      performAction(
                        `/api/admin/users/${person._id}/suspension`,
                        {
                          method: 'PATCH',
                          body: JSON.stringify({ suspended: !person.isSuspended }),
                        },
                        person.isSuspended ? 'Account reinstated.' : 'Account suspended.',
                      )
                    }
                  >
                    {person.isSuspended ? 'Reinstate' : 'Suspend'}
                  </button>
                )}
              </article>
            ))}
          {section === 'posts' &&
            rows.map((post) => (
              <article className="admin-row admin-row-content" key={post._id}>
                <div className="admin-row-copy">
                  <strong>
                    {post.kind} · {post.author?.displayName || 'Unknown user'}
                  </strong>
                  <p>{post.body}</p>
                  <span>{new Date(post.createdAt).toLocaleString()}</span>
                </div>
                <button
                  className="button button-danger admin-action"
                  onClick={() => removeContent('posts', post)}
                >
                  Remove post
                </button>
              </article>
            ))}
          {section === 'projects' &&
            rows.map((project) => (
              <article className="admin-row admin-row-content" key={project._id}>
                <div className="admin-row-copy">
                  <strong>
                    {project.title} · {project.owner?.displayName || 'Unknown user'}
                  </strong>
                  <p>{project.tagline}</p>
                  <span>
                    {project.status} · {project.technologies?.join(', ')}
                  </span>
                </div>
                <button
                  className="button button-danger admin-action"
                  onClick={() => removeContent('projects', project)}
                >
                  Remove project
                </button>
              </article>
            ))}
          {section === 'reports' &&
            rows.map((report) => (
              <article className="admin-row admin-row-content" key={report._id}>
                <div className="admin-row-copy">
                  <strong>
                    {report.targetType} report · {report.status}
                  </strong>
                  <p>{report.reason}</p>
                  <span>
                    Submitted by {report.reporter?.displayName || 'unknown user'} · item{' '}
                    {String(report.targetId)}
                  </span>
                </div>
                <div className="admin-action-group">
                  <button
                    className="button button-soft admin-action"
                    onClick={() =>
                      performAction(
                        `/api/admin/reports/${report._id}`,
                        { method: 'PATCH', body: JSON.stringify({ status: 'reviewed' }) },
                        'Report marked reviewed.',
                      )
                    }
                  >
                    Reviewed
                  </button>
                  <button
                    className="button button-soft admin-action"
                    onClick={() =>
                      performAction(
                        `/api/admin/reports/${report._id}`,
                        { method: 'PATCH', body: JSON.stringify({ status: 'closed' }) },
                        'Report closed.',
                      )
                    }
                  >
                    Close
                  </button>
                </div>
              </article>
            ))}
        </div>
      )}
      {section !== 'overview' && hasMore && !loading && (
        <button className="button button-soft admin-load-more" onClick={() => load(page + 1, true)}>
          Load more {section}
        </button>
      )}
      <p className="admin-note">
        Actions are checked by the server. Removing a project also removes its uploaded files and
        linked posts.
      </p>
    </div>
  );
}
