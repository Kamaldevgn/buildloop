import { useState } from 'react';
import { ArrowRight, BadgeCheck, Code2, Layers3, Sparkles, Users } from 'lucide-react';

const demoAccount = { email: 'mira@example.com', password: 'buildloop-demo' };

export default function AuthScreen({ onAuthenticate }) {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ displayName: '', username: '', ...demoAccount });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  function updateField(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function submit(event) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      await onAuthenticate(mode, form);
    } catch (problem) {
      setError(problem.message);
    } finally {
      setBusy(false);
    }
  }

  function changeMode(nextMode) {
    setMode(nextMode);
    setError('');
  }

  return (
    <main className="auth-page">
      <section className="auth-story">
        <a className="wordmark wordmark-light" href="#home">
          <span className="brand-icon">
            <Code2 size={18} />
          </span>
          buildloop<span className="wordmark-dot">.</span>
        </a>
        <div className="story-copy">
          <span className="overline">
            <i /> THE INTERNET'S WORKBENCH
          </span>
          <h1>
            Make things.
            <br />
            <em>Show your work.</em>
          </h1>
          <p>
            A home for developers to share what they're building, how they're building it, and what
            they learn along the way.
          </p>
          <div className="story-points">
            <span>
              <Layers3 size={15} /> Your projects, in progress
            </span>
            <span>
              <Users size={15} /> Your people, in the loop
            </span>
          </div>
        </div>
        <div className="story-code">
          <span>~/side-project</span>
          <span className="code-line">
            <b>01</b> git commit -m <i>"one step closer"</i>
          </span>
          <span className="code-line">
            <b>02</b> share what changed <Sparkles size={12} />
          </span>
        </div>
        <div className="story-footer">BUILD IN PUBLIC, AT YOUR OWN PACE.</div>
      </section>

      <section className="auth-panel">
        <div className="auth-card">
          <a className="wordmark mobile-wordmark" href="#home">
            <span className="brand-icon">
              <Code2 size={18} />
            </span>
            buildloop<span className="wordmark-dot">.</span>
          </a>
          <div className="auth-switch">
            <button
              className={mode === 'login' ? 'selected' : ''}
              onClick={() => changeMode('login')}
            >
              Sign in
            </button>
            <button
              className={mode === 'register' ? 'selected' : ''}
              onClick={() => changeMode('register')}
            >
              Create account
            </button>
          </div>
          <span className="overline muted">
            {mode === 'login' ? 'PICK UP WHERE YOU LEFT OFF' : 'MAKE YOURSELF AT HOME'}
          </span>
          <h2>{mode === 'login' ? 'Welcome back.' : 'Start building.'}</h2>
          <p className="auth-subtitle">
            {mode === 'login'
              ? 'Your projects and people are right here.'
              : 'Create a profile and share your first project.'}
          </p>

          <form className="auth-form" onSubmit={submit}>
            {mode === 'register' && (
              <>
                <label>
                  Display name
                  <input
                    name="displayName"
                    autoComplete="name"
                    maxLength="50"
                    required
                    value={form.displayName}
                    onChange={updateField}
                    placeholder="Your name"
                  />
                </label>
                <label>
                  Username
                  <input
                    name="username"
                    autoComplete="username"
                    maxLength="24"
                    required
                    value={form.username}
                    onChange={updateField}
                    placeholder="e.g. buildwithalex"
                  />
                </label>
              </>
            )}
            <label>
              Email address
              <input
                name="email"
                type="email"
                autoComplete="email"
                required
                value={form.email}
                onChange={updateField}
              />
            </label>
            <label>
              Password
              <input
                name="password"
                type="password"
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                minLength="8"
                maxLength="72"
                required
                value={form.password}
                onChange={updateField}
              />
            </label>
            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}
            <button className="button button-primary button-full" disabled={busy}>
              {busy ? (
                'One moment…'
              ) : (
                <>
                  {mode === 'login' ? 'Open your feed' : 'Create your account'}{' '}
                  <ArrowRight size={15} />
                </>
              )}
            </button>
          </form>

          {mode === 'login' && (
            <button
              className="demo-access"
              onClick={() => setForm((current) => ({ ...current, ...demoAccount }))}
            >
              <Sparkles size={14} />
              <span>
                <b>Try the seeded demo</b>
                <small>Sample builders and projects are ready</small>
              </span>
              <ArrowRight size={14} />
            </button>
          )}
          <p className="auth-note">
            <BadgeCheck size={14} /> A quieter place to build in public.
          </p>
        </div>
        <footer className="auth-footer">
          A COMMUNITY FOR THE WORK IN PROGRESS <span>·</span> 2026
        </footer>
      </section>
    </main>
  );
}
