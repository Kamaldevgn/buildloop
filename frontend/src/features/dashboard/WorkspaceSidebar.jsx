import {
  Boxes,
  ChevronDown,
  Code2,
  Compass,
  Layers3,
  LogOut,
  Search,
  Plus,
  Sparkles,
  TerminalSquare,
  LayoutDashboard,
  ShieldCheck,
} from 'lucide-react';
import Avatar from '../../components/Avatar.jsx';

export default function WorkspaceSidebar({
  user,
  postsCount,
  projectsCount,
  isAdmin,
  activeView,
  mobileOpen,
  onNavigate,
  onNewPost,
  onNewProject,
  onFindDevelopers,
  onSignOut,
}) {
  return (
    <aside className={`left-sidebar ${mobileOpen ? 'left-sidebar-open' : ''}`}>
      <div className="sidebar-brand">
        <a className="wordmark" href="#home">
          <span className="brand-icon">
            <Code2 size={17} />
          </span>
          buildloop<span className="wordmark-dot">.</span>
        </a>
        <span className="workspace-label">DEVELOPER WORKSPACE</span>
      </div>
      <div className="workspace-switch">
        <span className="workspace-glyph">
          <TerminalSquare size={16} />
        </span>
        <span>
          <small>YOUR SPACE</small>
          <strong>
            Personal workspace <ChevronDown size={13} />
          </strong>
        </span>
      </div>
      <nav className="primary-nav" aria-label="Main navigation">
        <span className="nav-section-label">WORKSPACE</span>
        <button
          className={`nav-link ${activeView === 'dashboard' ? 'nav-link-active' : ''}`}
          onClick={() => onNavigate('dashboard')}
        >
          <span>
            <LayoutDashboard size={17} />
          </span>
          Dashboard
        </button>
        <button
          className={`nav-link ${activeView === 'feed' ? 'nav-link-active' : ''}`}
          onClick={() => onNavigate('feed')}
        >
          <span>
            <Compass size={17} />
          </span>
          Developer feed<i>{postsCount}</i>
        </button>
        {isAdmin && (
          <button
            className={`nav-link ${activeView === 'admin' ? 'nav-link-active' : ''}`}
            onClick={() => onNavigate('admin')}
          >
            <span>
              <ShieldCheck size={17} />
            </span>
            Admin panel
          </button>
        )}
        <button
          className={`nav-link ${activeView === 'projects' ? 'nav-link-active' : ''}`}
          onClick={() => onNavigate('projects')}
        >
          <span>
            <Boxes size={17} />
          </span>
          Project board<i>{projectsCount}</i>
        </button>
        <div className="nav-separator" />
        <span className="nav-section-label">CREATE</span>
        <button className="nav-link" onClick={onNewPost}>
          <span>
            <Plus size={17} />
          </span>
          Share an update<kbd>N</kbd>
        </button>
        <button className="nav-link" onClick={onNewProject}>
          <span>
            <Layers3 size={17} />
          </span>
          Add a project<kbd>P</kbd>
        </button>
        <button className="nav-link" onClick={onFindDevelopers}>
          <span>
            <Search size={17} />
          </span>
          Find developers
        </button>
      </nav>
      <div className="sidebar-callout">
        <span>
          <Sparkles size={15} />
        </span>
        <p>
          <b>Keep the loop open.</b> Small updates help good projects find their people.
        </p>
      </div>
      <div className="sidebar-bottom">
        <div className="signed-in-user">
          <Avatar user={user} size="small" />
          <span>
            <b>{user.displayName}</b>
            <small>@{user.username}</small>
          </span>
          <button title="Sign out" aria-label="Sign out" onClick={onSignOut}>
            <LogOut size={15} />
          </button>
        </div>
        <div className="sidebar-tagline">
          <span>MAKE THINGS. SHARE THE PROCESS.</span>
          <span>⌘</span>
        </div>
      </div>
    </aside>
  );
}
