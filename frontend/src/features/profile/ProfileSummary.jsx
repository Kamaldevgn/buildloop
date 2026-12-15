import Avatar from '../../components/Avatar.jsx';

export default function ProfileSummary({ user, projectCount, postCount }) {
  return (
    <section className="profile-panel">
      <div className="profile-cover">
        <span className="profile-cover-grid" />
        <span className="profile-cover-glyph">&lt;/&gt;</span>
      </div>
      <div className="profile-body">
        <Avatar user={user} size="large" />
        <span className="profile-role">{user.role || 'Developer'}</span>
        <h3>{user.displayName}</h3>
        <span className="profile-handle">@{user.username}</span>
        <p>{user.bio || 'A developer sharing the work in progress.'}</p>
        <div className="profile-skills">
          {(user.skills || []).slice(0, 4).map((skill) => (
            <span key={skill}>{skill}</span>
          ))}
        </div>
        <div className="profile-stats">
          <div>
            <b>{projectCount}</b>
            <span>projects</span>
          </div>
          <div>
            <b>{postCount}</b>
            <span>updates</span>
          </div>
          <div>
            <b>—</b>
            <span>following</span>
          </div>
        </div>
      </div>
    </section>
  );
}
