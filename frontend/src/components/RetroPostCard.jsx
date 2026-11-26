import React, { useState } from 'react';
import { 
  Heart, 
  MessageCircle, 
  Share2, 
  Trash2, 
  Send, 
  CornerDownRight, 
  Clock,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import confetti from 'canvas-confetti';

export function RetroPostCard({ post, currentUser, onLike, onDelete, onCommentAdded, onRequireAuth, onNavigateToProfile }) {
  const [commentsExpanded, setCommentsExpanded] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [replyParentId, setReplyParentId] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const author = post.author_info || {};
  const isMine = currentUser && post.author === currentUser.username;
  const commentCount = post.comments ? post.comments.length : 0;

  const handleLike = () => {
    if (!currentUser) {
      if (onRequireAuth) onRequireAuth('Log in to like posts and engage with university scholars.');
      return;
    }
    if (!post.liked_by_me) {
      confetti({
        particleCount: 30,
        spread: 50,
        origin: { y: 0.8 },
        colors: ['#ed4956', '#f43f5e', '#ff3040']
      });
    }
    onLike(post.post_id);
  };

  const handleCommentSubmit = async (e, parentId = null) => {
    e.preventDefault();
    if (!currentUser) {
      if (onRequireAuth) onRequireAuth('Log in or sign up to post comments and join campus discussions.');
      return;
    }
    const text = parentId ? replyText : commentText;
    if (!text.trim()) return;

    setIsSubmitting(true);
    await onCommentAdded(post.post_id, text.trim(), parentId);
    setIsSubmitting(false);
    setCommentsExpanded(true);

    if (parentId) {
      setReplyText('');
      setReplyParentId(null);
    } else {
      setCommentText('');
    }
  };

  const formatTime = (ts) => {
    const diff = Math.floor((Date.now() / 1000) - ts);
    if (diff < 60) return 'Just now';
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    return `${Math.floor(diff / 86400)}d ago`;
  };

  return (
    <article className="retro-card overflow-hidden mb-5 bg-white shadow-xs">
      {/* 1. Post Author Header */}
      <div className="flex items-center justify-between px-4 py-3 retro-header bg-white">
        <div 
          onClick={() => onNavigateToProfile && onNavigateToProfile(post.author)}
          className={`flex items-center gap-3 min-w-0 ${onNavigateToProfile ? 'cursor-pointer group' : ''}`}
        >
          <img 
            src={author.avatar_url || `https://api.dicebear.com/7.x/identicon/svg?seed=${post.author}`} 
            alt={author.full_name} 
            className="w-9 h-9 rounded-full object-cover border border-neutral-300 shrink-0 group-hover:border-[#0095f6] transition"
          />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 leading-tight flex-wrap">
              <span className="font-bold text-sm text-neutral-900 truncate group-hover:text-[#0095f6] group-hover:underline transition">
                {author.full_name || post.author}
              </span>
              <span className="text-xs text-neutral-500 font-normal">@{post.author}</span>
            </div>
            <div className="text-[11px] text-neutral-500">
              <span>{author.programme || 'Chanakya University'}</span>
              <span className="mx-1">•</span>
              <span>{formatTime(post.created_at)}</span>
            </div>
          </div>
        </div>

        {isMine && (
          <button 
            onClick={() => onDelete(post.post_id)}
            className="text-neutral-400 hover:text-red-600 p-1 rounded transition shrink-0 ml-2"
            title="Delete post"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* 2. Post Text Content */}
      <div className="px-4 py-3 text-sm text-neutral-900 leading-relaxed break-words">
        {post.content}
      </div>

      {/* 3. Attached Campus Photo (if present) */}
      {post.image_url && (
        <div className="w-full bg-neutral-100 flex items-center justify-center border-y border-neutral-200">
          <img 
            src={post.image_url} 
            alt="Campus moment" 
            className="w-full max-h-[580px] object-cover"
            loading="lazy"
          />
        </div>
      )}

      {/* 4. Action Row */}
      <div className="px-4 py-2.5 bg-white border-t border-neutral-100 flex items-center justify-between">
        <div className="flex items-center gap-4">
          {/* Like Button */}
          <button 
            onClick={handleLike}
            className="group flex items-center gap-1.5 text-xs font-semibold text-neutral-700 hover:text-black transition"
            title="Like"
          >
            <Heart 
              className={`w-5 h-5 transition transform active:scale-125 ${
                post.liked_by_me 
                  ? 'fill-[#ed4956] text-[#ed4956]' 
                  : 'text-neutral-700 hover:text-neutral-500'
              }`} 
            />
            <span>{post.likes_count || 0}</span>
          </button>

          {/* Comment Toggle Button (Single clear button) */}
          <button 
            onClick={() => setCommentsExpanded(!commentsExpanded)}
            className={`group flex items-center gap-1.5 text-xs font-semibold transition ${
              commentsExpanded ? 'text-[#0095f6]' : 'text-neutral-700 hover:text-black'
            }`}
            title={commentsExpanded ? "Hide comments" : "View comments"}
          >
            <MessageCircle className={`w-5 h-5 ${commentsExpanded ? 'fill-[#0095f6]/10 text-[#0095f6]' : ''}`} />
            <span>{commentCount}</span>
          </button>
        </div>

        <span className="text-[11px] font-mono text-neutral-400">
          ID: #{post.post_id}
        </span>
      </div>

      {/* 5. Retractable Threaded Discussion Section (Default: Collapsed) */}
      {commentsExpanded && (
        <div className="border-t border-neutral-100 bg-neutral-50/40">
          {/* Threaded Discussion List */}
          {post.comments && post.comments.length > 0 ? (
            <div className="px-4 py-3 space-y-2 border-b border-neutral-100">
              {post.comments.map(comm => (
                <div 
                  key={comm.comment_id}
                  style={{ marginLeft: `${Math.min(comm.depth * 10, 30)}px` }}
                  className="text-xs leading-snug py-1 break-words"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <span className="font-bold text-neutral-900 mr-1.5">@{comm.author}</span>
                      <span className="text-neutral-800 break-words">{comm.content}</span>
                      <div className="flex items-center gap-2 text-[10px] text-neutral-400 mt-0.5">
                        <span>{formatTime(comm.timestamp)}</span>
                        <button 
                          onClick={() => setReplyParentId(replyParentId === comm.comment_id ? null : comm.comment_id)}
                          className="font-bold hover:underline text-neutral-500"
                        >
                          Reply
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Nested Reply Input */}
                  {replyParentId === comm.comment_id && (
                    <form onSubmit={(e) => handleCommentSubmit(e, comm.comment_id)} className="mt-2 flex gap-2">
                      <input 
                        type="text" 
                        value={replyText} 
                        onChange={(e) => setReplyText(e.target.value)}
                        placeholder={`Reply to @${comm.author}...`}
                        className="flex-1 min-w-0 bg-white border border-neutral-300 rounded px-2.5 py-1 text-xs text-neutral-900 focus:outline-none focus:border-neutral-500"
                        autoFocus
                      />
                      <button 
                        type="submit" 
                        disabled={isSubmitting || !replyText.trim()}
                        className="text-xs font-bold text-[#0095f6] hover:text-[#1877f2] disabled:opacity-40 shrink-0"
                      >
                        Post
                      </button>
                    </form>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="px-4 py-3 text-xs text-neutral-400 text-center border-b border-neutral-100">
              No discussions yet. Be the first to share your thoughts!
            </div>
          )}

          {/* Add Comment Input Form */}
          {currentUser ? (
            <form 
              onSubmit={(e) => handleCommentSubmit(e, null)}
              className="px-4 py-3 bg-white flex items-center gap-3"
            >
              <input 
                type="text" 
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Add a comment on this post..."
                className="flex-1 min-w-0 text-xs bg-transparent text-neutral-900 placeholder-neutral-400 focus:outline-none"
              />
              <button 
                type="submit" 
                disabled={isSubmitting || !commentText.trim()}
                className="text-xs font-bold text-[#0095f6] hover:text-[#1877f2] disabled:opacity-40 shrink-0"
              >
                Post
              </button>
            </form>
          ) : (
            <div className="px-4 py-3 bg-white flex items-center justify-between text-xs text-neutral-500">
              <span>Sign in to participate in threaded campus discussions.</span>
              <button
                type="button"
                onClick={() => onRequireAuth?.('Log in or sign up to leave a comment.')}
                className="font-bold text-[#0095f6] hover:underline shrink-0 ml-2"
              >
                Log In
              </button>
            </div>
          )}
        </div>
      )}
    </article>
  );
}
