import { ArrowDown, Plus, Search } from 'lucide-react';
import PostCard from './PostCard.jsx';

export default function FeedPage({
  posts,
  query,
  loading,
  onQueryChange,
  onOpenProject,
  onPostChange,
  feedScope,
  onFeedScopeChange,
  userId,
  onDeletePost,
  hasMore,
  onLoadMore,
  onNewPost,
}) {
  const filteredPosts = posts.filter((post) => {
    const searchable = `${post.body} ${post.kind} ${post.author?.displayName} ${post.author?.username} ${post.project?.title} ${(post.topics || []).join(' ')}`;
    return searchable.toLowerCase().includes(query.toLowerCase());
  });

  return (
    <>
      <section className="section-heading">
        <div>
          <span className="section-kicker">01 / THE COMMUNITY</span>
          <h2>
            Latest from the workbench <span className="count-pill">{posts.length}</span>
          </h2>
        </div>
        <div className="section-controls">
          <label className="search-control">
            <Search size={15} />
            <input
              aria-label="Search posts"
              placeholder="Search people, projects, topics…"
              value={query}
              onChange={(event) => onQueryChange(event.target.value)}
            />
            <kbd>⌘ K</kbd>
          </label>
          <button
            className="sort-control"
            onClick={() =>
              onFeedScopeChange(
                feedScope === 'latest'
                  ? 'following'
                  : feedScope === 'following'
                    ? 'bookmarks'
                    : 'latest',
              )
            }
          >
            {feedScope === 'latest' ? 'Newest' : feedScope === 'following' ? 'Following' : 'Saved'}{' '}
            <ArrowDown size={13} />
          </button>
        </div>
      </section>
      <div className="feed-meta">
        <span>
          {feedScope === 'latest'
            ? 'BUILD LOGS FROM YOUR COMMUNITY'
            : feedScope === 'following'
              ? 'POSTS FROM PEOPLE YOU FOLLOW'
              : 'YOUR SAVED UPDATES'}
        </span>
        <span>A work-in-progress is still progress.</span>
      </div>
      {loading && posts.length === 0 ? (
        <div className="empty-loading">
          <span className="spinner" />
          Gathering projects and updates…
        </div>
      ) : filteredPosts.length ? (
        <div className="post-list">
          {filteredPosts.map((post) => (
            <PostCard
              key={post.id || post._id}
              post={post}
              userId={userId}
              onOpenProject={onOpenProject}
              onChange={onPostChange}
              onDelete={onDeletePost}
            />
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <span>
            <Search size={20} />
          </span>
          <strong>{query ? 'No updates match that search.' : 'The workbench is quiet.'}</strong>
          <p>
            {query
              ? 'Try a different project, person, or topic.'
              : 'Start the conversation with a progress update.'}
          </p>
          <button className="button button-primary" onClick={onNewPost}>
            <Plus size={14} />
            Share the first update
          </button>
        </div>
      )}
      {hasMore && (
        <div className="load-more-row">
          <button className="button button-soft" onClick={onLoadMore} disabled={loading}>
            {loading ? 'Loading…' : 'Load more updates'}
          </button>
        </div>
      )}
    </>
  );
}
