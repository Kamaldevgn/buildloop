import { ArrowUpRight, Boxes, Code2, ExternalLink } from 'lucide-react';
import Avatar from '../../components/Avatar.jsx';
import { coverClass } from '../../lib/api.js';

export default function ProjectCard({ project, onOpen }) {
  const owner = project.owner || {};
  const updatedAt = new Date(project.updatedAt || project.createdAt);

  return (
    <article className="project-card">
      <div className={`project-cover ${coverClass(project)}`}>
        <span className="cover-grid" />
        <span className="cover-bracket">&lt;/&gt;</span>
        <span className="project-mark">
          <Boxes size={19} />
        </span>
        <span className="project-status">
          <i className={`status-dot ${project.status === 'Shipped' ? 'status-shipped' : ''}`} />
          {project.status}
        </span>
      </div>
      <div className="project-info">
        <div className="project-owner">
          <Avatar user={owner} size="tiny" />
          <span>
            {owner.displayName || 'Builder'} <small>@{owner.username || 'builder'}</small>
          </span>
          <span className="project-updated">
            UPDATED{' '}
            {updatedAt.toLocaleDateString('en', { month: 'short', day: 'numeric' }).toUpperCase()}
          </span>
        </div>
        <button className="project-title" onClick={() => onOpen(project)}>
          {project.title}
          <ArrowUpRight size={14} />
        </button>
        <p>{project.tagline}</p>
        <p className="project-description">{project.description}</p>
        <div className="tech-list">
          {project.technologies?.map((technology) => (
            <span key={technology}>{technology}</span>
          ))}
        </div>
        {(project.repositoryUrl || project.demoUrl) && (
          <div className="project-links">
            {project.repositoryUrl && (
              <a href={project.repositoryUrl} target="_blank" rel="noreferrer">
                <Code2 size={13} /> Repository <ExternalLink size={11} />
              </a>
            )}
            {project.demoUrl && (
              <a href={project.demoUrl} target="_blank" rel="noreferrer">
                <ArrowUpRight size={13} /> Live demo
              </a>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
