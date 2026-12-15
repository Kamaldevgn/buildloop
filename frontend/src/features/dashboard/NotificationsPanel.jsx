import { useEffect, useState } from 'react';
import { Bell, Check, X } from 'lucide-react';
import Avatar from '../../components/Avatar.jsx';
import { api } from '../../lib/api.js';

export default function NotificationsPanel() {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);
  const [error, setError] = useState('');

  async function load() {
    setError('');
    try {
      const data = await api('/api/notifications');
      setItems(data.notifications);
      setUnread(data.unread);
    } catch (problem) {
      setError(problem.message);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function toggle() {
    const next = !open;
    setOpen(next);
    if (next) {
      await load();
      await api('/api/notifications/read-all', { method: 'PATCH' }).catch(() => {});
      setUnread(0);
    }
  }

  const labels = {
    follow: 'started following you',
    reaction: 'reacted to your update',
    comment: 'commented on your update',
  };

  return (
    <div className="notification-wrap">
      <button
        className="help-button notification-button"
        aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`}
        onClick={toggle}
      >
        <Bell size={16} />
        {unread > 0 && <i>{unread > 9 ? '9+' : unread}</i>}
      </button>
      {open && (
        <section className="notification-popover" aria-label="Notifications">
          <header>
            <strong>Notifications</strong>
            <span>{items.length} recent</span>
            <button
              className="icon-button"
              aria-label="Close notifications"
              onClick={() => setOpen(false)}
            >
              <X size={14} />
            </button>
          </header>
          {error && <p className="inline-error">{error}</p>}
          {items.length ? (
            items.map((item) => (
              <article className="notification-item" key={item._id}>
                <Avatar user={item.actor} size="tiny" />
                <p>
                  <strong>{item.actor?.displayName || 'A developer'}</strong>{' '}
                  {labels[item.kind] || 'interacted with you'}
                  <small>{new Date(item.createdAt).toLocaleString()}</small>
                </p>
                {item.readAt && <Check size={12} aria-label="Read" />}
              </article>
            ))
          ) : (
            <p className="project-files-empty">You are all caught up.</p>
          )}
        </section>
      )}
    </div>
  );
}
