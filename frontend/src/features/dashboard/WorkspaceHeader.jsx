import { CircleHelp, Menu } from 'lucide-react';
import Avatar from '../../components/Avatar.jsx';
import NotificationsPanel from './NotificationsPanel.jsx';

export default function WorkspaceHeader({ user, view, onOpenMenu, onEditProfile }) {
  return (
    <header className="topbar">
      <button className="mobile-menu icon-button" onClick={onOpenMenu} aria-label="Open navigation">
        <Menu size={19} />
      </button>
      <div className="breadcrumbs">
        <span>Workspace</span>
        <i>/</i>
        <strong>
          {{
            dashboard: 'Your dashboard',
            feed: 'Developer feed',
            projects: 'Project board',
            admin: 'Admin panel',
          }[view] || 'Workspace'}
        </strong>
      </div>
      <div className="topbar-actions">
        <span className="online-indicator">
          <i /> BUILDING TOGETHER
        </span>
        <span className="topbar-rule" />
        <NotificationsPanel />
        <button
          className="help-button"
          aria-label="About Buildloop"
          title="A community for sharing projects and development process"
        >
          <CircleHelp size={17} />
        </button>
        <button className="topbar-profile" onClick={onEditProfile} aria-label="Edit profile">
          <Avatar user={user} size="small" />
        </button>
      </div>
    </header>
  );
}
