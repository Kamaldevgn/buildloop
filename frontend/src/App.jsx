import { useEffect, useMemo, useState } from 'react';
import { Code2, Plus } from 'lucide-react';
import AuthScreen from './features/auth/AuthScreen.jsx';
import FeedPage from './features/feed/FeedPage.jsx';
import PostComposer from './features/feed/PostComposer.jsx';
import ProjectsPage from './features/projects/ProjectsPage.jsx';
import ProjectComposer from './features/projects/ProjectComposer.jsx';
import ProjectDetails from './features/projects/ProjectDetails.jsx';
import DevelopersPanel from './features/profile/DevelopersPanel.jsx';
import ProfileEditor from './features/profile/ProfileEditor.jsx';
import WorkspaceHeader from './features/dashboard/WorkspaceHeader.jsx';
import WorkspaceHero from './features/dashboard/WorkspaceHero.jsx';
import WorkspaceSidebar from './features/dashboard/WorkspaceSidebar.jsx';
import WorkbenchPanel from './features/dashboard/WorkbenchPanel.jsx';
import DashboardPage from './features/dashboard/DashboardPage.jsx';
import AdminPage from './features/admin/AdminPage.jsx';
import { api } from './lib/api.js';

const TOKEN_KEY = 'buildloop-token';
const USER_KEY = 'buildloop-user';

export default function App() {
  const [user, setUser] = useState(null);
  const [checkingSession, setCheckingSession] = useState(true);
  const [posts, setPosts] = useState([]);
  const [projects, setProjects] = useState([]);
  const [dashboard, setDashboard] = useState(null);
  const [feedHasMore, setFeedHasMore] = useState(false);
  const [projectsHasMore, setProjectsHasMore] = useState(false);
  const [feedPage, setFeedPage] = useState(1);
  const [projectsPage, setProjectsPage] = useState(1);
  const [view, setView] = useState('dashboard');
  const [feedScope, setFeedScope] = useState('latest');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPostComposer, setShowPostComposer] = useState(false);
  const [showProjectComposer, setShowProjectComposer] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const [activeProject, setActiveProject] = useState(null);
  const [showDevelopers, setShowDevelopers] = useState(false);
  const [showProfileEditor, setShowProfileEditor] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) {
      setCheckingSession(false);
      return;
    }

    api('/api/auth/me')
      .then(({ user: currentUser }) => {
        setUser(currentUser);
        localStorage.setItem(USER_KEY, JSON.stringify(currentUser));
      })
      .catch(() => {
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(USER_KEY);
      })
      .finally(() => setCheckingSession(false));
  }, []);

  useEffect(() => {
    if (!user) return;

    setLoading(true);
    setError('');
    Promise.all([
      api(`/api/posts?page=1${feedScope === 'latest' ? '' : `&scope=${feedScope}`}`),
      api('/api/projects?page=1'),
    ])
      .then(([postData, projectData]) => {
        setPosts(postData.posts);
        setProjects(projectData.projects);
        setFeedPage(postData.page);
        setProjectsPage(projectData.page);
        setFeedHasMore(postData.hasMore);
        setProjectsHasMore(projectData.hasMore);
      })
      .catch((problem) => setError(problem.message))
      .finally(() => setLoading(false));
  }, [user, feedScope]);

  useEffect(() => {
    if (!user) return;
    api('/api/dashboard')
      .then(setDashboard)
      .catch((problem) => setError(problem.message));
  }, [user, posts, projects]);

  async function loadMorePosts() {
    if (loading || !feedHasMore) return;
    setLoading(true);
    try {
      const nextPage = feedPage + 1;
      const scope = feedScope === 'latest' ? '' : `&scope=${feedScope}`;
      const data = await api(`/api/posts?page=${nextPage}${scope}`);
      setPosts((items) => [...items, ...data.posts]);
      setFeedPage(data.page);
      setFeedHasMore(data.hasMore);
    } catch (problem) {
      setError(problem.message);
    } finally {
      setLoading(false);
    }
  }

  async function loadMoreProjects() {
    if (loading || !projectsHasMore) return;
    setLoading(true);
    try {
      const nextPage = projectsPage + 1;
      const data = await api(`/api/projects?page=${nextPage}`);
      setProjects((items) => [...items, ...data.projects]);
      setProjectsPage(data.page);
      setProjectsHasMore(data.hasMore);
    } catch (problem) {
      setError(problem.message);
    } finally {
      setLoading(false);
    }
  }

  async function authenticate(mode, form) {
    const isLogin = mode === 'login';
    const body = isLogin ? { email: form.email, password: form.password } : form;
    const { token, user: signedInUser } = await api(
      isLogin ? '/api/auth/login' : '/api/auth/register',
      {
        method: 'POST',
        body: JSON.stringify(body),
      },
    );

    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(signedInUser));
    setUser(signedInUser);
  }

  function signOut() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setUser(null);
    setPosts([]);
    setProjects([]);
  }

  function navigate(nextView) {
    setView(nextView);
    setQuery('');
    setMobileMenuOpen(false);
  }

  function addPost(post) {
    setPosts((currentPosts) => [post, ...currentPosts]);
  }

  function addProject(project) {
    setProjects((currentProjects) => [project, ...currentProjects]);
  }

  function openProject(project) {
    setActiveProject(project);
  }

  const ownProjects = useMemo(
    () =>
      projects.filter((project) => {
        const ownerId = project.owner?.id || project.owner?._id;
        return String(ownerId) === String(user?.id || user?._id);
      }),
    [projects, user],
  );

  const ownPostCount = useMemo(
    () =>
      posts.filter((post) => {
        const authorId = post.author?.id || post.author?._id;
        return String(authorId) === String(user?.id || user?._id);
      }).length,
    [posts, user],
  );

  if (checkingSession) {
    return (
      <div className="app-loading">
        <span className="spinner" />
        Loading your workspace…
      </div>
    );
  }

  if (!user) return <AuthScreen onAuthenticate={authenticate} />;

  const heading =
    view === 'feed'
      ? {
          first: 'Good work is ',
          emphasis: 'in progress.',
          detail: 'See what people are making, and share the steps between idea and launch.',
        }
      : {
          first: 'Projects worth ',
          emphasis: 'showing.',
          detail: 'A living portfolio of experiments, side projects, and things shipped.',
        };

  return (
    <div className="app-shell">
      <WorkspaceSidebar
        user={user}
        postsCount={posts.length}
        projectsCount={projects.length}
        isAdmin={user.isAdmin}
        activeView={view}
        mobileOpen={mobileMenuOpen}
        onNavigate={navigate}
        onNewPost={() => setShowPostComposer(true)}
        onNewProject={() => setShowProjectComposer(true)}
        onFindDevelopers={() => setShowDevelopers(true)}
        onSignOut={signOut}
      />

      <main className="main-column">
        <WorkspaceHeader
          user={user}
          view={view}
          onOpenMenu={() => setMobileMenuOpen((open) => !open)}
          onEditProfile={() => setShowProfileEditor(true)}
        />
        <div className="main-content">
          {(view === 'feed' || view === 'projects') && (
            <div className="welcome-heading">
              <div>
                <span className="overline">
                  <i /> THE DEVELOPER WORKBENCH
                </span>
                <h1>
                  {heading.first}
                  <em>{heading.emphasis}</em>
                </h1>
                <p>{heading.detail}</p>
              </div>
              <button
                className="button button-primary new-post-button"
                onClick={() =>
                  view === 'projects' ? setShowProjectComposer(true) : setShowPostComposer(true)
                }
              >
                <Plus size={15} />
                {view === 'projects' ? 'Add project' : 'Share update'}
              </button>
            </div>
          )}

          {(view === 'feed' || view === 'projects') && (
            <WorkspaceHero
              ownProjectCount={ownProjects.length}
              onNewPost={() => setShowPostComposer(true)}
            />
          )}

          {error && (
            <div className="error-banner" role="alert">
              {error} <button onClick={() => window.location.reload()}>Reload</button>
            </div>
          )}
          {view === 'dashboard' ? (
            <DashboardPage
              user={user}
              data={dashboard}
              loading={!dashboard}
              onNewProject={() => setShowProjectComposer(true)}
              onNewPost={() => setShowPostComposer(true)}
              onOpenProject={openProject}
              onFindDevelopers={() => setShowDevelopers(true)}
              onEditProfile={() => setShowProfileEditor(true)}
            />
          ) : view === 'admin' ? (
            <AdminPage />
          ) : view === 'feed' ? (
            <FeedPage
              posts={posts}
              query={query}
              loading={loading}
              onQueryChange={setQuery}
              onOpenProject={openProject}
              feedScope={feedScope}
              onFeedScopeChange={setFeedScope}
              userId={user.id || user._id}
              onDeletePost={(postId) =>
                setPosts((items) =>
                  items.filter((post) => String(post.id || post._id) !== String(postId)),
                )
              }
              hasMore={feedHasMore}
              onLoadMore={loadMorePosts}
              onPostChange={(postId, changes) =>
                setPosts((items) =>
                  items.map((post) =>
                    String(post.id || post._id) === String(postId) ? { ...post, ...changes } : post,
                  ),
                )
              }
              onNewPost={() => setShowPostComposer(true)}
            />
          ) : (
            <ProjectsPage
              projects={projects}
              query={query}
              loading={loading}
              onQueryChange={setQuery}
              onOpenProject={openProject}
              onNewProject={() => setShowProjectComposer(true)}
              hasMore={projectsHasMore}
              onLoadMore={loadMoreProjects}
            />
          )}

          <footer className="main-footer">
            <span>
              <Code2 size={13} /> Build in public. Build at your pace.
            </span>
            <span>BUILT FOR THE WORK IN PROGRESS.</span>
          </footer>
        </div>
      </main>

      <WorkbenchPanel
        user={user}
        projects={projects}
        ownProjects={ownProjects}
        ownPostCount={ownPostCount}
        onViewProjects={() => navigate('projects')}
        onNewProject={() => setShowProjectComposer(true)}
        onOpenProject={openProject}
      />

      {showPostComposer && (
        <PostComposer
          projects={projects}
          userId={user.id || user._id}
          onClose={() => setShowPostComposer(false)}
          onCreated={addPost}
        />
      )}
      {showProjectComposer && (
        <ProjectComposer
          project={editingProject}
          onClose={() => {
            setShowProjectComposer(false);
            setEditingProject(null);
          }}
          onCreated={(project) => {
            if (editingProject) {
              setProjects((items) =>
                items.map((item) =>
                  String(item.id || item._id) === String(project.id || project._id)
                    ? project
                    : item,
                ),
              );
              setActiveProject(project);
            } else addProject(project);
          }}
        />
      )}
      {activeProject && (
        <ProjectDetails
          project={activeProject}
          userId={user.id || user._id}
          onClose={() => setActiveProject(null)}
          onEdit={(project) => {
            setEditingProject(project);
            setShowProjectComposer(true);
          }}
          onDeleted={(projectId) => {
            setProjects((items) =>
              items.filter((project) => String(project.id || project._id) !== String(projectId)),
            );
            setPosts((items) =>
              items.filter(
                (post) => String(post.project?.id || post.project?._id) !== String(projectId),
              ),
            );
          }}
        />
      )}
      {showDevelopers && (
        <DevelopersPanel
          onClose={() => setShowDevelopers(false)}
          onBlocked={(userId) => {
            setPosts((items) =>
              items.filter(
                (post) => String(post.author?.id || post.author?._id) !== String(userId),
              ),
            );
            setProjects((items) =>
              items.filter(
                (project) => String(project.owner?.id || project.owner?._id) !== String(userId),
              ),
            );
          }}
        />
      )}
      {showProfileEditor && (
        <ProfileEditor user={user} onClose={() => setShowProfileEditor(false)} onSaved={setUser} />
      )}
      {mobileMenuOpen && (
        <button
          className="mobile-scrim"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Close navigation"
        />
      )}
    </div>
  );
}
