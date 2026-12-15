import { useMemo, useState } from 'react';
import { ArrowUpRight, Bookmark, Braces, Code2, Heart, MessageCircle, Send, X } from 'lucide-react';
import Avatar from '../../components/Avatar.jsx';
import ReportDialog from '../../components/ReportDialog.jsx';
import { api, coverClass } from '../../lib/api.js';

export default function PostCard({ post, onOpenProject, onChange, onDelete, userId }) {
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [comments, setComments] = useState([]);
  const [commentDraft, setCommentDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [reportOpen, setReportOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editBody, setEditBody] = useState(post.body);
  const ageLabel = useMemo(() => {
    const days = Math.max(
      0,
      Math.floor((Date.now() - new Date(post.createdAt).getTime()) / 86400000),
    );
    return days === 0 ? 'Today' : days === 1 ? 'Yesterday' : `${days} days ago`;
  }, [post.createdAt]);

  const postId = post.id || post._id;
  const authorId = post.author?.id || post.author?._id;
  const isOwner = String(authorId) === String(userId);

  async function toggleReaction() {
    setBusy(true);
    setError('');
    try {
      if (post.myReaction) {
        await api(`/api/posts/${postId}/reaction`, { method: 'DELETE' });
        onChange(postId, {
          myReaction: null,
          reactionCount: Math.max(0, (post.reactionCount || 0) - 1),
        });
      } else {
        await api(`/api/posts/${postId}/reaction`, {
          method: 'PUT',
          body: JSON.stringify({ kind: 'like' }),
        });
        onChange(postId, { myReaction: 'like', reactionCount: (post.reactionCount || 0) + 1 });
      }
    } catch (problem) {
      setError(problem.message);
    } finally {
      setBusy(false);
    }
  }

  async function toggleComments() {
    setCommentsOpen((open) => !open);
    if (!commentsOpen && comments.length === 0) {
      try {
        const data = await api(`/api/posts/${postId}/comments`);
        setComments(data.comments);
      } catch (problem) {
        setError(problem.message);
      }
    }
  }

  async function submitComment(event) {
    event.preventDefault();
    const body = commentDraft.trim();
    if (!body || busy) return;
    setBusy(true);
    setError('');
    try {
      const data = await api(`/api/posts/${postId}/comments`, {
        method: 'POST',
        body: JSON.stringify({ body }),
      });
      setComments((items) => [...items, data.comment]);
      setCommentDraft('');
      onChange(postId, { commentCount: (post.commentCount || 0) + 1 });
    } catch (problem) {
      setError(problem.message);
    } finally {
      setBusy(false);
    }
  }

  async function toggleBookmark() {
    try {
      const next = !post.isBookmarked;
      await api(`/api/posts/${postId}/bookmark`, { method: next ? 'PUT' : 'DELETE' });
      onChange(postId, { isBookmarked: next });
    } catch (problem) {
      setError(problem.message);
    }
  }

  async function saveEdit(event) {
    event.preventDefault();
    try {
      const data = await api(`/api/posts/${postId}`, {
        method: 'PATCH',
        body: JSON.stringify({ body: editBody, kind: post.kind, topics: post.topics || [] }),
      });
      onChange(postId, { body: data.post.body });
      setEditing(false);
    } catch (problem) {
      setError(problem.message);
    }
  }

  async function removePost() {
    if (!window.confirm('Delete this update? This will also remove its comments and reactions.'))
      return;
    try {
      await api(`/api/posts/${postId}`, { method: 'DELETE' });
      onDelete(postId);
    } catch (problem) {
      setError(problem.message);
    }
  }

  return (
    <article className="post-card">
      <header className="post-author">
        <Avatar user={post.author} />
        <div className="post-author-meta">
          <strong>{post.author.displayName}</strong>
          <span>
            @{post.author.username} <i>·</i> {post.author.role || 'Developer'}
          </span>
        </div>
        <span className="post-age">{ageLabel}</span>
      </header>
      <div className="post-type">
        <i className={`type-dot type-${post.kind?.toLowerCase()}`} />
        {post.kind || 'Progress'} update
        {post.project && (
          <>
            {' '}
            <span>·</span>{' '}
            <button onClick={() => onOpenProject(post.project)}>{post.project.title}</button>
          </>
        )}
      </div>
      {editing ? (
        <form className="post-edit-form" onSubmit={saveEdit}>
          <textarea
            aria-label="Edit update"
            minLength={1}
            maxLength={800}
            required
            value={editBody}
            onChange={(event) => setEditBody(event.target.value)}
          />
          <button className="button button-primary">Save update</button>
          <button type="button" className="button button-soft" onClick={() => setEditing(false)}>
            Cancel
          </button>
        </form>
      ) : (
        <p className="post-body">{post.body}</p>
      )}
      {post.project && (
        <button className="post-project" onClick={() => onOpenProject(post.project)}>
          <span className={`post-project-icon ${coverClass(post.project)}`}>
            <Braces size={17} />
          </span>
          <span>
            <small>PROJECT LOG</small>
            <strong>{post.project.title}</strong>
            <em>{post.project.tagline}</em>
          </span>
          <ArrowUpRight size={15} />
        </button>
      )}
      {post.topics?.length > 0 && (
        <div className="post-topics">
          {post.topics.map((topic) => (
            <span key={topic}>#{topic}</span>
          ))}
        </div>
      )}
      <div className="post-actions">
        <button
          className={post.myReaction ? 'post-action post-action-active' : 'post-action'}
          onClick={toggleReaction}
          disabled={busy}
          aria-pressed={Boolean(post.myReaction)}
        >
          <Heart size={15} fill={post.myReaction ? 'currentColor' : 'none'} />{' '}
          {post.reactionCount || 0} Like
        </button>
        <button className="post-action" onClick={toggleComments} aria-expanded={commentsOpen}>
          <MessageCircle size={15} /> {post.commentCount || 0} Comment
        </button>
        <button
          className={post.isBookmarked ? 'post-action post-action-active' : 'post-action'}
          onClick={toggleBookmark}
          aria-pressed={Boolean(post.isBookmarked)}
        >
          <Bookmark size={15} fill={post.isBookmarked ? 'currentColor' : 'none'} /> Save
        </button>
        <button className="post-action post-report-action" onClick={() => setReportOpen(true)}>
          Report
        </button>
        {isOwner && (
          <button className="post-action" onClick={() => setEditing(true)}>
            Edit
          </button>
        )}
        {isOwner && (
          <button className="post-action" onClick={removePost}>
            Delete
          </button>
        )}
      </div>
      {commentsOpen && (
        <section className="comments-panel" aria-label="Comments">
          {comments.map((comment) => (
            <div className="comment-row" key={comment._id || comment.id}>
              <Avatar user={comment.author} size="tiny" />
              <p>
                <strong>{comment.author.displayName}</strong>
                <span>{comment.body}</span>
              </p>
            </div>
          ))}
          {!comments.length && (
            <p className="project-files-empty">No comments yet. Start the discussion.</p>
          )}
          <form className="comment-form" onSubmit={submitComment}>
            <input
              aria-label="Write a comment"
              maxLength={500}
              value={commentDraft}
              onChange={(event) => setCommentDraft(event.target.value)}
              placeholder="Add a useful thought…"
            />
            <button
              className="icon-button"
              aria-label="Post comment"
              disabled={busy || !commentDraft.trim()}
            >
              <Send size={14} />
            </button>
          </form>
        </section>
      )}
      {error && (
        <div className="inline-error" role="alert">
          {error}
          <button className="icon-button" onClick={() => setError('')} aria-label="Dismiss error">
            <X size={12} />
          </button>
        </div>
      )}
      <footer className="post-footer">
        <span>
          <Code2 size={13} /> BUILDLOOP UPDATE
        </span>
        <span>WORK IN PROGRESS</span>
      </footer>
      {reportOpen && (
        <ReportDialog
          targetType="post"
          targetId={postId}
          label="post"
          onClose={() => setReportOpen(false)}
        />
      )}
    </article>
  );
}
