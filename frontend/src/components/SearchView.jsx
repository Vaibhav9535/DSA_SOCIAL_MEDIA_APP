import React, { useState, useEffect } from 'react';
import { 
  Search, 
  Sparkles, 
  UserPlus, 
  Heart, 
  MessageCircle, 
  FileText, 
  Users, 
  Clock,
  Compass,
  ArrowRight
} from 'lucide-react';
import { searchGrep, sendConnectionRequest, fetchConnections, fetchRequests } from '../api';

export function SearchView({ currentUser, onGraphChange, onRequireAuth }) {
  const [query, setQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('all'); // 'all' | 'users' | 'posts' | 'comments'
  const [results, setResults] = useState({ query: '', total_matches: 0, users: [], posts: [], comments: [] });
  const [connections, setConnections] = useState(new Set());
  const [pending, setPending] = useState(new Set());
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    async function loadMeta() {
      if (!currentUser?.username) return;
      try {
        const [cData, reqData] = await Promise.all([
          fetchConnections(currentUser.username),
          fetchRequests(currentUser.username)
        ]);
        setConnections(new Set((Array.isArray(cData) ? cData : []).map(u => u.username)));
        setPending(new Set((Array.isArray(reqData?.outgoing) ? reqData.outgoing : []).map(u => u.username)));
      } catch (e) {
        console.warn("Failed to load user connections for search view:", e);
      }
    }
    loadMeta();
  }, [currentUser?.username]);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setResults({ query: '', total_matches: 0, users: [], posts: [], comments: [] });
      setLoading(false);
      return;
    }

    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const data = await searchGrep(trimmed);
        setResults({
          query: data?.query || trimmed,
          total_matches: typeof data?.total_matches === 'number' ? data.total_matches : (
            (data?.users?.length || 0) + (data?.posts?.length || 0) + (data?.comments?.length || 0)
          ),
          users: Array.isArray(data?.users) ? data.users : [],
          posts: Array.isArray(data?.posts) ? data.posts : [],
          comments: Array.isArray(data?.comments) ? data.comments : []
        });
      } catch (err) {
        console.error("Search grep failed:", err);
        setResults({ query: trimmed, total_matches: 0, users: [], posts: [], comments: [] });
      } finally {
        setLoading(false);
      }
    }, 150);

    return () => clearTimeout(timer);
  }, [query]);

  const handleConnect = async (targetUsername) => {
    if (!currentUser) {
      if (onRequireAuth) onRequireAuth('Log in to connect with scholars.');
      return;
    }
    try {
      await sendConnectionRequest(currentUser.username, targetUsername);
      setPending(prev => new Set([...prev, targetUsername]));
      if (onGraphChange) onGraphChange();
    } catch (e) {
      console.error("Connection request failed:", e);
    }
  };

  const popularSearches = [
    'Cloud', 'Sunset', 'CSAI', 'Robotics', 'DSA', 'Library', 'FPGA', 'Engineering Lab', 'Amphitheatre'
  ];

  const totalMatches = results?.total_matches || 0;
  const userResults = results?.users || [];
  const postResults = results?.posts || [];
  const commentResults = results?.comments || [];

  return (
    <div className="space-y-5 max-w-4xl mx-auto">
      {/* Universal Search Bar */}
      <div className="retro-card p-4 bg-white shadow-xs">
        <div className="relative">
          <Search className="absolute left-3.5 top-3 w-4 h-4 text-neutral-400" />
          <input 
            type="text" 
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Universal Grep: search across scholars, posts, captions & comments..."
            className="w-full bg-neutral-50 border border-neutral-300 rounded-lg pl-10 pr-24 py-2.5 text-xs text-neutral-900 placeholder-neutral-400 focus:outline-none focus:border-neutral-500 transition"
            autoFocus
          />
          <div className="absolute right-2.5 top-2.5 flex items-center gap-1 text-[11px] text-neutral-400 font-mono bg-neutral-200/60 px-2 py-0.5 rounded">
            <span>Grep All</span>
          </div>
        </div>

        {/* Popular Tags when query is empty */}
        {!query.trim() && (
          <div className="mt-3 pt-3 border-t border-neutral-100 flex items-center gap-2 flex-wrap text-xs">
            <span className="text-neutral-500 font-semibold text-[11px]">Popular tags:</span>
            {popularSearches.map(tag => (
              <button
                key={tag}
                onClick={() => setQuery(tag)}
                className="bg-neutral-100 hover:bg-neutral-200 text-neutral-700 text-[11px] px-2 py-0.5 rounded transition"
              >
                #{tag}
              </button>
            ))}
          </div>
        )}

        {/* Results Category Filters */}
        {query.trim() && (
          <div className="mt-3 pt-3 border-t border-neutral-100 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {[
              { id: 'all', label: `All (${totalMatches})` },
              { id: 'users', label: `Scholars (${userResults.length})` },
              { id: 'posts', label: `Posts (${postResults.length})` },
              { id: 'comments', label: `Comments (${commentResults.length})` },
            ].map(f => (
              <button
                key={f.id}
                onClick={() => setActiveFilter(f.id)}
                className={`px-3 py-1 rounded-md text-xs font-semibold shrink-0 transition ${
                  activeFilter === f.id
                    ? 'bg-neutral-900 text-white'
                    : 'text-neutral-600 hover:text-black hover:bg-neutral-100'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Results Feed */}
      {query.trim() && (
        <div className="space-y-4">
          {loading && (
            <div className="text-center py-6 text-xs text-neutral-400 font-mono animate-pulse">
              Searching across in-memory structures...
            </div>
          )}

          {!loading && totalMatches === 0 && (
            <div className="retro-card p-12 text-center text-xs text-neutral-500 bg-white">
              No results found matching "{query}". Try searching for "cloud", "sunset", "csai", "robotics", etc.
            </div>
          )}

          {/* 1. Scholars Section */}
          {(activeFilter === 'all' || activeFilter === 'users') && userResults.length > 0 && (
            <div className="space-y-3">
              <div className="font-bold text-xs uppercase text-neutral-500 tracking-wide px-1 flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5" /> Scholars ({userResults.length})
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {userResults.map(u => {
                  const isFriend = currentUser ? connections.has(u.username) : false;
                  const isPending = currentUser ? pending.has(u.username) : false;
                  const isSelf = Boolean(currentUser && u.username === currentUser.username);

                  const skillsList = Array.isArray(u.skills) 
                    ? u.skills 
                    : (typeof u.skills === 'string' ? u.skills.split(',') : []);

                  return (
                    <div key={u.username} className="retro-card p-3.5 bg-white flex items-center justify-between shadow-xs">
                      <div className="flex items-center gap-3 min-w-0">
                        <img 
                          src={u.avatar_url || `https://api.dicebear.com/7.x/initials/svg?seed=${u.username}`} 
                          alt="" 
                          className="w-10 h-10 rounded-full object-cover border border-neutral-300 shrink-0" 
                        />
                        <div className="min-w-0">
                          <div className="font-bold text-xs text-neutral-900 truncate">{u.full_name || u.username}</div>
                          <div className="text-[11px] text-neutral-500">@{u.username} • {u.programme || 'Scholar'}</div>
                          {skillsList.length > 0 && (
                            <div className="flex flex-wrap gap-1 mt-1">
                              {skillsList.slice(0, 2).map((s, idx) => (
                                <span key={`${u.username}-sk-${idx}`} className="bg-neutral-100 text-neutral-600 text-[9px] px-1.5 py-0.2 rounded">
                                  {typeof s === 'string' ? s.trim() : s}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>

                      {!isSelf && (
                        <div className="shrink-0 ml-2">
                          {isFriend ? (
                            <span className="text-[10px] text-emerald-600 font-semibold bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
                              Connected
                            </span>
                          ) : isPending ? (
                            <span className="text-[10px] text-neutral-400 font-mono bg-neutral-100 px-2 py-0.5 rounded">
                              Requested
                            </span>
                          ) : (
                            <button
                              onClick={() => handleConnect(u.username)}
                              className="retro-button-primary px-2.5 py-1 text-xs font-bold"
                            >
                              Follow
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 2. Posts Section */}
          {(activeFilter === 'all' || activeFilter === 'posts') && postResults.length > 0 && (
            <div className="space-y-3">
              <div className="font-bold text-xs uppercase text-neutral-500 tracking-wide px-1 flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5" /> Campus Posts ({postResults.length})
              </div>

              <div className="space-y-3">
                {postResults.map(p => {
                  const authorInfo = p.author_info || {};
                  return (
                    <div key={p.post_id} className="retro-card p-4 bg-white shadow-xs">
                      <div className="flex items-center gap-2.5 mb-2">
                        <img 
                          src={p.author_avatar || authorInfo.avatar_url || `https://api.dicebear.com/7.x/identicon/svg?seed=${p.author}`} 
                          alt="" 
                          className="w-8 h-8 rounded-full border border-neutral-300"
                        />
                        <div>
                          <div className="font-bold text-xs text-neutral-900">
                            {p.author_full_name || authorInfo.full_name || p.author}
                          </div>
                          <div className="text-[10px] text-neutral-400">
                            @{p.author} • {p.author_programme || authorInfo.programme || 'Scholar'}
                          </div>
                        </div>
                      </div>

                      <p className="text-xs text-neutral-800 leading-relaxed mb-3">
                        {p.content}
                      </p>

                      {p.image_url && (
                        <div className="mb-3 rounded overflow-hidden max-h-52 bg-neutral-100 flex items-center justify-center border border-neutral-200">
                          <img src={p.image_url} alt="Attached campus media" className="w-full max-h-52 object-cover" />
                        </div>
                      )}

                      <div className="flex items-center gap-4 text-xs text-neutral-500 pt-2 border-t border-neutral-100">
                        <span className="flex items-center gap-1">
                          <Heart className="w-3.5 h-3.5 text-neutral-400" /> {p.likes_count || 0} likes
                        </span>
                        <span className="flex items-center gap-1">
                          <MessageCircle className="w-3.5 h-3.5 text-neutral-400" /> {p.comments_count || p.comments?.length || 0} comments
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 3. Comments / Discussions Section */}
          {(activeFilter === 'all' || activeFilter === 'comments') && commentResults.length > 0 && (
            <div className="space-y-3">
              <div className="font-bold text-xs uppercase text-neutral-500 tracking-wide px-1 flex items-center gap-1.5">
                <MessageCircle className="w-3.5 h-3.5" /> Thread Discussions ({commentResults.length})
              </div>

              <div className="space-y-2">
                {commentResults.map(c => {
                  let formattedTime = '';
                  try {
                    const ts = typeof c.timestamp === 'number' ? c.timestamp : Date.now() / 1000;
                    formattedTime = new Date(ts * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                  } catch (e) {
                    formattedTime = '';
                  }

                  return (
                    <div key={c.comment_id} className="retro-card p-3 bg-white text-xs shadow-xs">
                      <div className="flex items-center justify-between mb-1 text-[11px] text-neutral-500">
                        <div className="flex items-center gap-1.5 font-bold text-neutral-900">
                          <span>@{c.author}</span>
                          <span className="font-normal text-neutral-400">• on Post #{c.post_id}</span>
                        </div>
                        {formattedTime && (
                          <span className="text-[10px] font-mono text-neutral-400">
                            {formattedTime}
                          </span>
                        )}
                      </div>
                      <div className="text-neutral-800 bg-neutral-50 p-2 rounded border border-neutral-200 mt-1">
                        "{c.content}"
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
