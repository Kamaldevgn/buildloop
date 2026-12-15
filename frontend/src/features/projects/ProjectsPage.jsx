import { Boxes, Plus, Search } from 'lucide-react';
import ProjectCard from './ProjectCard.jsx';

export default function ProjectsPage({
  projects,
  query,
  loading,
  onQueryChange,
  onOpenProject,
  onNewProject,
  hasMore,
  onLoadMore,
}) {
  const filteredProjects = projects.filter((project) => {
    const searchable = `${project.title} ${project.tagline} ${project.description} ${project.owner?.displayName} ${(project.technologies || []).join(' ')}`;
    return searchable.toLowerCase().includes(query.toLowerCase());
  });

  return (
    <>
      <section className="section-heading">
        <div>
          <span className="section-kicker">02 / THE SHOWCASE</span>
          <h2>
            Community projects <span className="count-pill">{projects.length}</span>
          </h2>
        </div>
        <div className="section-controls">
          <label className="search-control">
            <Search size={15} />
            <input
              aria-label="Search projects"
              placeholder="Search projects or tech…"
              value={query}
              onChange={(event) => onQueryChange(event.target.value)}
            />
            <kbd>⌘ K</kbd>
          </label>
        </div>
      </section>
      <div className="feed-meta">
        <span>IDEAS IN EVERY STAGE</span>
        <span>Building is a status. Not a prerequisite.</span>
      </div>
      {loading && projects.length === 0 ? (
        <div className="empty-loading">
          <span className="spinner" />
          Loading the project board…
        </div>
      ) : filteredProjects.length ? (
        <div className="projects-grid">
          {filteredProjects.map((project) => (
            <ProjectCard key={project.id || project._id} project={project} onOpen={onOpenProject} />
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <span>
            <Boxes size={20} />
          </span>
          <strong>{query ? 'No projects match that search.' : 'No projects yet.'}</strong>
          <p>Share the idea, the stack, and the next step.</p>
          <button className="button button-primary" onClick={onNewProject}>
            <Plus size={14} />
            Add a project
          </button>
        </div>
      )}
      {hasMore && (
        <div className="load-more-row">
          <button className="button button-soft" onClick={onLoadMore} disabled={loading}>
            {loading ? 'Loading…' : 'Load more projects'}
          </button>
        </div>
      )}
    </>
  );
}
