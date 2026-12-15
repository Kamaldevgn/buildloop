import { ArrowRight, ArrowUpRight, Braces, Code2, Layers3, Sparkles, Users } from 'lucide-react';
import Avatar from '../../components/Avatar.jsx';
import { coverClass } from '../../lib/api.js';
import ProfileSummary from '../profile/ProfileSummary.jsx';

export default function WorkbenchPanel({
  user,
  projects,
  ownProjects,
  ownPostCount,
  onViewProjects,
  onNewProject,
  onOpenProject,
}) {
  return (
    <aside className="right-rail">
      <div className="rail-title">
        <span>YOUR WORKBENCH</span>
        <span>···</span>
      </div>
      <ProfileSummary user={user} projectCount={ownProjects.length} postCount={ownPostCount} />

      <section className="right-projects">
        <header>
          <span>YOUR PROJECTS</span>
          <button onClick={onViewProjects}>
            View board <ArrowRight size={12} />
          </button>
        </header>
        {ownProjects.length ? (
          ownProjects.slice(0, 3).map((project) => (
            <button
              className="mini-project"
              key={project.id || project._id}
              onClick={() => onOpenProject(project)}
            >
              <span className={`mini-project-icon ${coverClass(project)}`}>
                <Braces size={15} />
              </span>
              <span>
                <b>{project.title}</b>
                <small>
                  {project.status} · {project.technologies?.slice(0, 2).join(', ')}
                </small>
              </span>
              <ArrowUpRight size={13} />
            </button>
          ))
        ) : (
          <p className="rail-empty">Your first project can start as an idea.</p>
        )}
        <button className="add-project-link" onClick={onNewProject}>
          <Layers3 size={14} /> Add a project
        </button>
      </section>

      <section className="loop-card">
        <div className="loop-card-icon">
          <Sparkles size={16} />
        </div>
        <span className="section-kicker">THE BUILDLOOP RULE</span>
        <h3>
          Show the draft.
          <br />
          Share the lesson.
        </h3>
        <p>You don't need a launch to have something worth sharing. The process is the point.</p>
        <div className="loop-card-footer">
          <span>WORK IN PUBLIC, YOUR WAY</span>
          <Code2 size={14} />
        </div>
      </section>
      <div className="rail-community">
        <span>
          <Users size={15} />
        </span>
        <p>
          <b>{projects.length} projects</b>
          <br />
          shared by this community
        </p>
      </div>
      <footer className="rail-footer">
        BUILDLOOP © 2026 <span>MAKE · LEARN · SHARE</span>
      </footer>
    </aside>
  );
}
