import { ArrowRight, Code2, Sparkles } from 'lucide-react';

export default function WorkspaceHero({ ownProjectCount, onNewPost }) {
  return (
    <section className="hero-panel">
      <div className="hero-copy">
        <span className="hero-label">
          <Code2 size={13} /> BUILD IN PUBLIC
        </span>
        <h2>
          Not just what you shipped.
          <br />
          <em>How you got there.</em>
        </h2>
        <p>
          Projects get better when we share the messy middle: the breakthroughs, the blockers, and
          the lessons worth keeping.
        </p>
        <button onClick={onNewPost}>
          Post a progress update <ArrowRight size={14} />
        </button>
      </div>
      <div className="hero-art" aria-hidden="true">
        <div className="hero-grid" />
        <div className="hero-orbit orbit-a" />
        <div className="hero-orbit orbit-b" />
        <div className="terminal-card">
          <div className="terminal-top">
            <i />
            <i />
            <i />
            <span>buildloop / latest.log</span>
          </div>
          <div className="terminal-body">
            <span>
              <b>01</b> idea → first commit
            </span>
            <span>
              <b>02</b> test → learn → repeat
            </span>
            <span>
              <b>03</b> <i>share the progress_</i>
            </span>
          </div>
        </div>
        <span className="floating-tag tag-one">{ownProjectCount} YOUR PROJECTS</span>
        <span className="floating-tag tag-two">
          <Sparkles size={12} /> KEEP SHIPPING
        </span>
        <span className="hero-code-mark">{'{ }'}</span>
      </div>
    </section>
  );
}
