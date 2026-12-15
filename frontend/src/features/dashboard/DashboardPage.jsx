import { ArrowRight, Boxes, Code2, MessageCircle, Plus, Users } from 'lucide-react';
import Avatar from '../../components/Avatar.jsx';
import { coverClass } from '../../lib/api.js';

const metricItems = [
  ['projects', 'Your projects', Boxes],
  ['posts', 'Build logs', Code2],
  ['followers', 'Followers', Users],
  ['following', 'Following', Users],
  ['comments', 'Comments', MessageCircle],
];

export default function DashboardPage({
  user,
  data,
  loading,
  onNewProject,
  onNewPost,
  onOpenProject,
  onFindDevelopers,
  onEditProfile,
}) {
  const stats = data?.stats || {};
  return (
    <div className="dashboard-page">
      <section className="dashboard-welcome">
        <div>
          <span className="section-kicker">YOUR DEVELOPER DASHBOARD</span>
          <h2>Welcome back, {user.displayName.split(' ')[0]}.</h2>
          <p>Keep track of the projects, people, and ideas you are building with.</p>
        </div>
        <button className="button button-soft" onClick={onEditProfile}>
          Edit profile
        </button>
      </section>

      <section className="dashboard-metrics" aria-label="Account summary">
        {metricItems.map(([key, label, Icon]) => (
          <article className="dashboard-metric" key={key}>
            <span>
              <Icon size={16} />
            </span>
            <strong>{loading ? '—' : (stats[key] ?? 0)}</strong>
            <small>{label}</small>
          </article>
        ))}
      </section>

      <section className="dashboard-shortcuts">
        <button className="button button-primary" onClick={onNewProject}>
          <Plus size={14} /> Add a project
        </button>
        <button className="button button-soft" onClick={onNewPost}>
          <Code2 size={14} /> Share a build log
        </button>
        <button className="button button-soft" onClick={onFindDevelopers}>
          <Users size={14} /> Find developers
        </button>
      </section>

      <div className="dashboard-columns">
        <section className="dashboard-section">
          <header>
            <div>
              <span className="section-kicker">WHAT YOU ARE MAKING</span>
              <h3>Recent projects</h3>
            </div>
          </header>
          {data?.projects?.length ? (
            data.projects.map((project) => (
              <button
                className="dashboard-project-row"
                key={project._id || project.id}
                onClick={() => onOpenProject(project)}
              >
                <span className={`mini-project-icon ${coverClass(project)}`}>
                  <Boxes size={16} />
                </span>
                <span>
                  <strong>{project.title}</strong>
                  <small>
                    {project.status} · {project.technologies?.slice(0, 3).join(', ')}
                  </small>
                </span>
                <ArrowRight size={14} />
              </button>
            ))
          ) : (
            <p className="dashboard-empty">Create a project to give your work a home.</p>
          )}
        </section>

        <section className="dashboard-section">
          <header>
            <div>
              <span className="section-kicker">YOUR DEVELOPER NETWORK</span>
              <h3>People</h3>
            </div>
            <button className="dashboard-link" onClick={onFindDevelopers}>
              Find people <ArrowRight size={12} />
            </button>
          </header>
          <div className="people-list-block">
            <strong>
              Following <span>{stats.following ?? 0}</span>
            </strong>
            {data?.following?.length ? (
              data.following.slice(0, 6).map((person) => (
                <div className="dashboard-person" key={person._id}>
                  <Avatar user={person} size="tiny" />
                  <span>
                    <b>{person.displayName}</b>
                    <small>@{person.username}</small>
                  </span>
                </div>
              ))
            ) : (
              <p className="dashboard-empty">Search for developers to follow.</p>
            )}
          </div>
          <div className="people-list-block">
            <strong>
              Followers <span>{stats.followers ?? 0}</span>
            </strong>
            {data?.followers?.length ? (
              data.followers.slice(0, 6).map((person) => (
                <div className="dashboard-person" key={person._id}>
                  <Avatar user={person} size="tiny" />
                  <span>
                    <b>{person.displayName}</b>
                    <small>@{person.username}</small>
                  </span>
                </div>
              ))
            ) : (
              <p className="dashboard-empty">Your followers will appear here.</p>
            )}
          </div>
        </section>
      </div>

      <section className="dashboard-section dashboard-recent-posts">
        <header>
          <div>
            <span className="section-kicker">YOUR PROCESS</span>
            <h3>Recent build logs</h3>
          </div>
          <span>
            {stats.reactions ?? 0} reactions · {stats.saved ?? 0} saved
          </span>
        </header>
        {data?.posts?.length ? (
          data.posts.map((post) => (
            <article className="dashboard-post-row" key={post._id}>
              <span className="post-type-label">{post.kind}</span>
              <p>{post.body}</p>
              <small>{new Date(post.createdAt).toLocaleDateString()}</small>
            </article>
          ))
        ) : (
          <p className="dashboard-empty">Share your first update to show your process.</p>
        )}
      </section>
    </div>
  );
}
