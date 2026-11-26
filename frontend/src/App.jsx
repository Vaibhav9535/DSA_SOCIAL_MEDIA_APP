import React, { useState, useEffect, useRef } from 'react';
import { 
  Home, 
  Users, 
  Search, 
  Layers, 
  Bell, 
  User, 
  Cpu, 
  RotateCcw, 
  Camera, 
  Compass, 
  ChevronDown, 
  LogOut, 
  Lock,
  Volume2,
  X
} from 'lucide-react';
import { playNotificationDing } from './utils/audio';
import { 
  fetchUsers, 
  fetchFeed, 
  createPost, 
  deletePost, 
  toggleLike, 
  addComment, 
  fetchNotifications, 
  markNotificationsRead, 
  checkCanUndo, 
  triggerUndo,
  fetchGraphVisual,
  fetchRecommendations,
  sendConnectionRequest
} from './api';
import { RetroPostCard } from './components/RetroPostCard';
import { RetroCreateBox } from './components/RetroCreateBox';
import { NetworkView } from './components/NetworkView';
import { SearchView } from './components/SearchView';
import { CommunitiesView } from './components/CommunitiesView';
import { DsaInspectorView } from './components/DsaInspectorView';
import { ProfileView } from './components/ProfileView';
import { Graph3DModal } from './components/Graph3DModal';
import { AuthModal } from './components/AuthModal';
import { ErrorBoundary } from './components/ErrorBoundary';

const VALID_TABS = ['feed', 'network', 'search', 'communities', 'notifications', 'profile'];

const getSavedTab = () => {
  try {
    // 1. Hash e.g. #/network or #network
    const hash = window.location.hash.replace(/^#\/?/, '').toLowerCase();
    if (VALID_TABS.includes(hash)) return hash;

    // 2. Path e.g. /network
    const path = window.location.pathname.replace(/^\//, '').toLowerCase();
    if (VALID_TABS.includes(path)) return path;

    // 3. LocalStorage
    const stored = localStorage.getItem('chanakyalink_active_tab');
    if (VALID_TABS.includes(stored)) return stored;
  } catch (e) {}
  return 'feed';
};

export default function App() {
  const [allUsers, setAllUsers] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const [currentTab, setCurrentTab] = useState(getSavedTab);
  const [feedPosts, setFeedPosts] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [canUndo, setCanUndo] = useState(false);
  const [show3DModal, setShow3DModal] = useState(false);
  const [graphData, setGraphData] = useState({ nodes: [], links: [] });
  const [loading, setLoading] = useState(true);
  const [selectedProfileUsername, setSelectedProfileUsername] = useState(null);
  const [activeToast, setActiveToast] = useState(null);
  const initialNotifSyncRef = useRef(false);
  const knownNotifIdsRef = useRef(new Set());

  // Real-time Notification Polling with Sound Hierarchy
  // - Likes: In-app visual notification only (silent toast + activity badge)
  // - Comments & Connection Requests: Priority alert with audible Web Audio "ding" chime!
  useEffect(() => {
    initialNotifSyncRef.current = false;
    knownNotifIdsRef.current = new Set();
  }, [currentUser?.username]);

  useEffect(() => {
    if (!currentUser?.username) return;

    let isMounted = true;

    async function pollNotifications() {
      try {
        const notifs = await fetchNotifications(currentUser.username);
        if (!isMounted || !Array.isArray(notifs)) return;

        if (!initialNotifSyncRef.current) {
          // First pass: silently index all historical notifications
          notifs.forEach(n => knownNotifIdsRef.current.add(n.notif_id));
          initialNotifSyncRef.current = true;
          setNotifications(notifs);
          return;
        }

        // Detect newly arrived notifications
        const incomingNew = notifs.filter(n => !knownNotifIdsRef.current.has(n.notif_id));
        if (incomingNew.length > 0) {
          incomingNew.forEach(n => knownNotifIdsRef.current.add(n.notif_id));
          setNotifications(notifs);

          const latest = incomingNew[0];
          setActiveToast(latest);

          // Hierarchy check:
          // 'like' -> silent in-app notify only
          // 'comment', 'connection_request', etc. -> audible DING chime!
          if (latest.notif_type !== 'like') {
            playNotificationDing();
          }

          // Auto-dismiss toast after 4.5 seconds
          setTimeout(() => {
            setActiveToast(prev => (prev?.notif_id === latest.notif_id ? null : prev));
          }, 4500);
        } else {
          setNotifications(notifs);
        }
      } catch (e) {
        console.warn("Notification poll error:", e);
      }
    }

    pollNotifications();
    const interval = setInterval(pollNotifications, 3000);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [currentUser?.username]);

  const handleNavigateToProfile = (username) => {
    if (!username) return;
    setSelectedProfileUsername(username);
    handleTabChange('profile');
  };

  // Auth Modal State
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState('login');
  const [authModalMessage, setAuthModalMessage] = useState('');

  const openAuthModal = (mode = 'login', message = '') => {
    setAuthModalMode(mode === 'signup' ? 'signup' : 'login');
    setAuthModalMessage(typeof message === 'string' ? message : '');
    setAuthModalOpen(true);
  };

  const handleAuthSuccess = (user) => {
    setCurrentUser(user);
    try {
      localStorage.setItem('chanakyalink_current_user', user.username);
    } catch (e) {}
  };

  const handleLogout = () => {
    setCurrentUser(null);
    try {
      localStorage.setItem('chanakyalink_current_user', 'guest');
    } catch (e) {}
    handleTabChange('feed');
  };

  // Sync tab changes to URL hash and localStorage for full reload persistence
  const handleTabChange = (tabId) => {
    if (!VALID_TABS.includes(tabId)) return;
    if (tabId === 'profile') {
      setSelectedProfileUsername(null);
    }
    setCurrentTab(tabId);
    try {
      localStorage.setItem('chanakyalink_active_tab', tabId);
      window.location.hash = `#/${tabId}`;
    } catch (e) {}
    if (tabId === 'notifications' && currentUser) {
      markNotificationsRead(currentUser.username);
    }
  };

  // Listen to browser Back/Forward & hash updates
  useEffect(() => {
    const handlePopState = () => {
      const tab = getSavedTab();
      if (tab !== currentTab) {
        setCurrentTab(tab);
      }
    };
    window.addEventListener('hashchange', handlePopState);
    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('hashchange', handlePopState);
      window.removeEventListener('popstate', handlePopState);
    };
  }, [currentTab]);

  // Initial Load with saved user persistence (or default to campus scholar)
  useEffect(() => {
    async function init() {
      const users = await fetchUsers();
      setAllUsers(users || []);
      const savedUser = localStorage.getItem('chanakyalink_current_user');
      if (savedUser && savedUser !== 'guest') {
        const foundUser = users?.find(u => u.username === savedUser);
        if (foundUser) {
          setCurrentUser(foundUser);
        }
      } else if (savedUser !== 'guest') {
        // Default to aravind_n so profile and 3D graph are active out-of-the-box
        const defaultUser = users?.find(u => u.username === 'aravind_n') || users?.[0];
        if (defaultUser) {
          setCurrentUser(defaultUser);
        }
      }
      setLoading(false);
    }
    init();
  }, []);

  const loadUserData = async () => {
    if (currentUser) {
      const [posts, recs, notifs, undoState, gData] = await Promise.all([
        fetchFeed(currentUser.username),
        fetchRecommendations(currentUser.username, 5),
        fetchNotifications(currentUser.username),
        checkCanUndo(),
        fetchGraphVisual()
      ]);
      setFeedPosts(posts || []);
      setRecommendations(recs || []);
      setNotifications(notifs || []);
      setCanUndo(undoState?.can_undo || false);

      const links = (gData?.edges || []).map(e => ({ source: e.source, target: e.target }));
      setGraphData({ nodes: gData?.nodes || [], links });
    } else {
      // Guest Mode: fetch top performing posts & visual graph
      const [posts, gData] = await Promise.all([
        fetchFeed(),
        fetchGraphVisual()
      ]);
      setFeedPosts(posts || []);
      setRecommendations([]);
      setNotifications([]);
      setCanUndo(false);

      const links = (gData?.edges || []).map(e => ({ source: e.source, target: e.target }));
      setGraphData({ nodes: gData?.nodes || [], links });
    }
  };

  useEffect(() => {
    loadUserData();
  }, [currentUser?.username, currentTab]);

  const handlePostCreated = async (content, imageUrl) => {
    if (!currentUser) {
      openAuthModal('login', 'Please log in to post updates.');
      return;
    }
    await createPost(currentUser.username, content, imageUrl);
    await loadUserData();
  };

  const handleDeletePost = async (postId) => {
    if (!currentUser) return;
    await deletePost(postId, currentUser.username);
    await loadUserData();
  };

  const handleLikePost = async (postId) => {
    if (!currentUser) {
      openAuthModal('login', 'Please log in to like posts.');
      return;
    }
    const res = await toggleLike(postId, currentUser.username);
    setFeedPosts(prev => prev.map(p => {
      if (p.post_id === postId) {
        return {
          ...p,
          liked_by_me: res.is_liked,
          likes_count: res.likes_count
        };
      }
      return p;
    }));
  };

  const handleCommentAdded = async (postId, content, parentId) => {
    if (!currentUser) {
      openAuthModal('login', 'Please log in to comment.');
      return;
    }
    await addComment(postId, currentUser.username, content, parentId);
    await loadUserData();
  };

  const handleUndo = async () => {
    if (!currentUser) return;
    const res = await triggerUndo();
    if (res.ok) {
      alert(`Undone: ${res.message}`);
      await loadUserData();
    }
  };

  const handleSendReq = async (username) => {
    if (!currentUser) {
      openAuthModal('login', 'Log in to connect with peers.');
      return;
    }
    await sendConnectionRequest(currentUser.username, username);
    await loadUserData();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f7f6f2] flex items-center justify-center font-mono text-sm text-neutral-600">
        Loading ChanakyaLink...
      </div>
    );
  }

  const navItems = [
    { id: 'feed', label: 'Feed', icon: Home },
    { id: 'network', label: 'Network Graph', icon: Compass },
    { id: 'search', label: 'Search Everything', icon: Search },
    { id: 'communities', label: 'Communities', icon: Layers },
    { id: 'notifications', label: 'Activity', icon: Bell, count: notifications.filter(n => !n.is_read).length },
    { id: 'profile', label: 'Profile', icon: User },
  ];

  return (
    <div className="min-h-screen bg-[#f7f6f2] text-neutral-900 flex flex-col font-sans">
      {/* Retro Navigation Header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-neutral-300 shadow-xs">
        <div className="max-w-5xl mx-auto px-3 sm:px-4 h-14 flex items-center justify-between gap-3">
          {/* Logo */}
          <div className="flex items-center gap-2 shrink-0">
            <h1 className="font-bold text-base sm:text-lg tracking-tight text-neutral-900 cursor-pointer" onClick={() => handleTabChange('feed')}>
              Chanakya<span className="text-[#0095f6]">Link</span>
            </h1>
          </div>

          {/* Icon Tabs Strip */}
          <nav className="hidden md:flex items-center gap-1 sm:gap-2 md:gap-3.5">
            {navItems.map(item => {
              const Icon = item.icon;
              const active = currentTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleTabChange(item.id)}
                  title={item.label}
                  className={`relative p-2 rounded-xl transition duration-150 ${
                    active 
                      ? 'text-[#0095f6] bg-blue-50/80 ring-1 ring-blue-200/60 shadow-xs' 
                      : 'text-neutral-500 hover:text-neutral-900 hover:bg-neutral-100/70'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  {item.count ? (
                    <span className="absolute -top-0.5 -right-0.5 bg-red-500 text-white text-[9px] font-bold px-1.5 py-0.2 rounded-full ring-2 ring-white">
                      {item.count}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </nav>

          {/* Right Action Icons & User / Guest Switcher */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Auth Area: Logged In Scholar vs Guest */}
            {currentUser ? (
              <div className="flex items-center gap-2 min-w-0">
                <button
                  onClick={() => handleTabChange('profile')}
                  className="flex items-center gap-1.5 min-w-0 hover:opacity-85 transition"
                  title="View your scholar profile"
                >
                  <img 
                    src={currentUser.avatar_url} 
                    alt="" 
                    className="w-7 h-7 rounded-full object-cover border border-neutral-300 shrink-0"
                  />
                  <span className="text-xs font-bold text-neutral-800 hidden sm:inline max-w-[110px] truncate">
                    @{currentUser.username}
                  </span>
                </button>
                <button
                  onClick={handleLogout}
                  className="p-1.5 rounded-lg text-neutral-500 hover:text-red-600 hover:bg-red-50 border border-neutral-200 transition"
                  title="Log out of account"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-1.5">
                <span className="hidden sm:inline-block text-[10px] font-mono font-medium bg-neutral-100 text-neutral-600 px-2 py-0.5 rounded border border-neutral-200">
                  Guest
                </span>
                <button
                  onClick={() => openAuthModal('login')}
                  className="retro-button-primary text-xs px-2.5 sm:px-3 py-1 font-bold shadow-xs"
                >
                  Log In
                </button>
                <button
                  onClick={() => openAuthModal('signup')}
                  className="retro-button text-xs px-2 sm:px-2.5 py-1 font-bold hidden sm:inline-block"
                >
                  Sign Up
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Content Area: Full-Bleed 100% Screen for 3D Graph, Centered 5XL Container for Feeds */}
      {currentTab === 'network' ? (
        currentUser ? (
          <main className="w-full flex-1 relative h-[calc(100dvh-3.5rem)] overflow-hidden">
            <NetworkView currentUser={currentUser} onGraphChange={loadUserData} />
          </main>
        ) : (
          <main className="max-w-md mx-auto flex-1 w-full flex items-center justify-center p-4">
            <div className="retro-card p-8 bg-white shadow-xs text-center w-full">
              <div className="w-14 h-14 mx-auto rounded-full bg-blue-50 border border-blue-200 flex items-center justify-center text-2xl mb-4">
                🔒
              </div>
              <h2 className="font-bold text-lg text-neutral-900">3D Campus Graph Requires Login</h2>
              <p className="text-xs text-neutral-500 mt-2 mb-6 leading-relaxed">
                Explore spatial 3D graph connections, physical GPU blobs, and BFS shortest-path degrees between verified university scholars. Log in or create your account to enter.
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => openAuthModal('login', 'Sign in to explore the 3D spatial network.')}
                  className="retro-button-primary flex-1 py-2 text-xs font-bold shadow-xs"
                >
                  Log In
                </button>
                <button
                  onClick={() => openAuthModal('signup', 'Join ChanakyaLink to navigate the graph.')}
                  className="retro-button flex-1 py-2 text-xs font-bold"
                >
                  Create Account
                </button>
              </div>
            </div>
          </main>
        )
      ) : (
        <main className="max-w-5xl mx-auto px-3 sm:px-4 py-4 sm:py-6 flex-1 w-full pb-20 md:pb-8">
          <ErrorBoundary>
          {currentTab === 'feed' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
              {/* Left Feed Stream (Top performing posts for guests, personal timeline for scholars) */}
              <div className="lg:col-span-8 min-w-0">
                <RetroCreateBox 
                  currentUser={currentUser} 
                  onPostCreated={handlePostCreated} 
                  onRequireAuth={(msg) => openAuthModal('login', msg)}
                />

                {feedPosts.length > 0 ? (
                  feedPosts.map(p => (
                    <RetroPostCard
                      key={p.post_id}
                      post={p}
                      currentUser={currentUser}
                      onLike={handleLikePost}
                      onDelete={handleDeletePost}
                      onCommentAdded={handleCommentAdded}
                      onRequireAuth={(msg) => openAuthModal('login', msg)}
                      onNavigateToProfile={handleNavigateToProfile}
                    />
                  ))
                ) : (
                  <div className="retro-card p-8 sm:p-12 text-center text-neutral-500 bg-white">
                    No posts yet in timeline. Be the first to share an update from campus!
                  </div>
                )}
              </div>

              {/* Right Retro Sidebar (Suggestions & Profile Snippet for logged-in, Welcome card for guests) - Sticky */}
              <aside className="hidden lg:block lg:col-span-4 space-y-5 min-w-0 sticky top-[4.5rem] self-start max-h-[calc(100dvh-5.5rem)] overflow-y-auto no-scrollbar pb-6">
                {currentUser ? (
                  <>
                    {/* Logged-In Profile Card */}
                    <div className="retro-card p-4 bg-white">
                      <div className="flex items-center gap-3">
                        <img src={currentUser.avatar_url} alt="" className="w-12 h-12 rounded-full border border-neutral-300 shrink-0" />
                        <div className="min-w-0">
                          <div className="font-bold text-sm text-neutral-900 truncate">{currentUser.full_name}</div>
                          <div className="text-xs text-neutral-500">@{currentUser.username}</div>
                          <div className="text-[11px] text-neutral-600 mt-0.5">{currentUser.programme} • Year {currentUser.year}</div>
                        </div>
                      </div>
                      <p className="text-xs text-neutral-700 mt-3 pt-2 border-t border-neutral-100">{currentUser.bio}</p>
                    </div>

                    {/* Suggestions For You (Jaccard Rank) */}
                    <div className="retro-card p-4 bg-white">
                      <div className="flex items-center justify-between mb-3 border-b border-neutral-100 pb-2">
                        <span className="font-bold text-xs text-neutral-600 uppercase">Suggested Peers</span>
                        <span className="text-[10px] text-neutral-400 font-mono">Jaccard Score</span>
                      </div>

                      <div className="space-y-3">
                        {recommendations.slice(0, 5).map(r => (
                          <div key={r.user.username} className="flex items-center justify-between text-xs">
                            <div 
                              onClick={() => handleNavigateToProfile(r.user.username)}
                              className="flex items-center gap-2 min-w-0 cursor-pointer group"
                            >
                              <img src={r.user.avatar_url} alt="" className="w-8 h-8 rounded-full border border-neutral-200 shrink-0 group-hover:border-[#0095f6] transition" />
                              <div className="min-w-0">
                                <div className="font-bold text-neutral-900 group-hover:text-[#0095f6] group-hover:underline truncate transition">
                                  {r.user.full_name}
                                </div>
                                <div className="text-[11px] text-neutral-500">
                                  {r.mutual_count} mutual connections
                                </div>
                              </div>
                            </div>

                            <button
                              onClick={() => handleSendReq(r.user.username)}
                              className="text-xs font-bold text-[#0095f6] hover:text-[#1877f2] shrink-0 ml-2"
                            >
                              Follow
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  </>
                ) : (
                  <>
                    {/* Guest Hub Card */}
                    <div className="retro-card p-5 bg-white shadow-xs">
                      <div className="w-10 h-10 rounded-full bg-blue-50 border border-blue-200 flex items-center justify-center text-lg mb-3">
                        🎓
                      </div>
                      <div className="font-bold text-sm text-neutral-900 mb-1">Welcome to ChanakyaLink</div>
                      <p className="text-xs text-neutral-600 mb-4 leading-relaxed">
                        Browsing top performing campus discussions as a guest. Create an account or log in to connect with scholars, explore 3D graph orbits, and join academic communities.
                      </p>
                      <div className="flex flex-col gap-2">
                        <button
                          onClick={() => openAuthModal('login', 'Sign in to access your scholar feed & network.')}
                          className="retro-button-primary w-full py-2 text-xs font-bold shadow-xs"
                        >
                          Log In
                        </button>
                        <button
                          onClick={() => openAuthModal('signup', 'Create your Chanakya University scholar account.')}
                          className="retro-button w-full py-2 text-xs font-bold"
                        >
                          Create Account
                        </button>
                      </div>
                    </div>

                    {/* Featured Scholars Preview */}
                    <div className="retro-card p-4 bg-white shadow-xs">
                      <div className="font-bold text-xs text-neutral-700 uppercase mb-3 border-b border-neutral-100 pb-2">
                        Featured Scholars
                      </div>
                      <div className="space-y-3">
                        {allUsers.slice(0, 4).map(u => (
                          <div 
                            key={u.username} 
                            onClick={() => handleNavigateToProfile(u.username)}
                            className="flex items-center gap-2.5 text-xs cursor-pointer group hover:bg-neutral-50 p-1 rounded transition"
                          >
                            <img src={u.avatar_url} alt="" className="w-8 h-8 rounded-full border border-neutral-200 shrink-0 group-hover:border-[#0095f6] transition" />
                            <div className="min-w-0">
                              <div className="font-bold text-neutral-900 group-hover:text-[#0095f6] truncate transition">{u.full_name}</div>
                              <div className="text-[11px] text-neutral-500">@{u.username} • {u.programme}</div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </>
                )}

                {/* Footer */}
                <div className="text-[11px] text-neutral-400 leading-relaxed px-1">
                  Chanakya University Student Social Platform • Pure In-Memory DSA Engine (Graph, Max-Heap, Trie, DSU, DFS Tree).
                </div>
              </aside>
            </div>
          )}

          {currentTab === 'search' && (
            <div className="min-w-0">
              <SearchView 
                currentUser={currentUser} 
                onGraphChange={loadUserData} 
                onRequireAuth={(msg) => openAuthModal('login', msg)}
              />
            </div>
          )}

          {currentTab === 'communities' && (
            currentUser ? (
              <div className="min-w-0">
                <CommunitiesView />
              </div>
            ) : (
              <div className="max-w-md mx-auto text-center py-16 px-4">
                <div className="retro-card p-8 bg-white shadow-xs">
                  <div className="w-14 h-14 mx-auto rounded-full bg-blue-50 border border-blue-200 flex items-center justify-center text-2xl mb-4">
                    🔒
                  </div>
                  <h2 className="font-bold text-lg text-neutral-900">Academic Communities Require Login</h2>
                  <p className="text-xs text-neutral-500 mt-2 mb-6 leading-relaxed">
                    View Disjoint Set Union (DSU) partitions and academic cluster ambassadors across departments. Log in or create an account to view and join communities.
                  </p>
                  <div className="flex gap-2">
                    <button
                      onClick={() => openAuthModal('login', 'Log in to view academic communities.')}
                      className="retro-button-primary flex-1 py-2 text-xs font-bold shadow-xs"
                    >
                      Log In
                    </button>
                    <button
                      onClick={() => openAuthModal('signup', 'Join ChanakyaLink to participate in communities.')}
                      className="retro-button flex-1 py-2 text-xs font-bold"
                    >
                      Create Account
                    </button>
                  </div>
                </div>
              </div>
            )
          )}

          {currentTab === 'notifications' && (
            currentUser ? (
              <div className="max-w-2xl mx-auto space-y-2.5 min-w-0">
                {notifications.length > 0 ? (
                  <div className="space-y-2.5">
                    {notifications.map(n => (
                      <div key={n.notif_id} className="retro-card p-3.5 flex items-center justify-between text-xs bg-white shadow-xs hover:border-neutral-300 transition">
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="text-sm p-1.5 bg-neutral-50 rounded-full border border-neutral-200 shrink-0">
                            {n.notif_type === 'like' ? '❤️' : n.notif_type === 'comment' ? '💬' : '🤝'}
                          </span>
                          <div className="min-w-0">
                            <span className="text-neutral-900 font-semibold leading-snug">{n.message}</span>
                            <div className="text-[10px] text-neutral-400 mt-0.5">
                              {new Date(n.timestamp * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} • Event #{n.notif_id}
                            </div>
                          </div>
                        </div>
                        {!n.is_read && (
                          <span className="w-2 h-2 rounded-full bg-[#0095f6] shrink-0 ml-3" />
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="retro-card p-12 text-center text-xs text-neutral-500 bg-white shadow-xs">
                    No recent activity notifications.
                  </div>
                )}
              </div>
            ) : (
              <div className="max-w-md mx-auto text-center py-16 px-4">
                <div className="retro-card p-8 bg-white shadow-xs">
                  <div className="w-14 h-14 mx-auto rounded-full bg-blue-50 border border-blue-200 flex items-center justify-center text-2xl mb-4">
                    🔒
                  </div>
                  <h2 className="font-bold text-lg text-neutral-900">Activity Queue Requires Login</h2>
                  <p className="text-xs text-neutral-500 mt-2 mb-6 leading-relaxed">
                    Personal notification queues are maintained in strict first-in-first-out (FIFO) order for registered scholars. Log in or create an account to view your dispatches.
                  </p>
                  <div className="flex gap-2">
                    <button
                      onClick={() => openAuthModal('login', 'Log in to view your activity notifications.')}
                      className="retro-button-primary flex-1 py-2 text-xs font-bold shadow-xs"
                    >
                      Log In
                    </button>
                    <button
                      onClick={() => openAuthModal('signup', 'Join ChanakyaLink to get peer notifications.')}
                      className="retro-button flex-1 py-2 text-xs font-bold"
                    >
                      Create Account
                    </button>
                  </div>
                </div>
              </div>
            )
          )}

          {currentTab === 'profile' && (
            <div className="min-w-0">
              <ProfileView 
                currentUser={currentUser} 
                allUsers={allUsers}
                targetUsername={selectedProfileUsername}
                onProfileUpdated={(updated) => {
                  setCurrentUser(updated);
                  setAllUsers(prev => prev.map(u => u.username === updated.username ? updated : u));
                }} 
                onLogout={handleLogout}
                onRequireAuth={(msg) => openAuthModal('login', msg)}
                onGraphChange={loadUserData}
              />
            </div>
          )}
          </ErrorBoundary>
        </main>
      )}

      {/* Mobile/Tablet Responsive Bottom Navigation Bar */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 bg-white/95 backdrop-blur-md border-t border-neutral-300 z-40 flex items-center justify-around h-14 px-1 shadow-lg">
        {navItems.map(item => {
          const Icon = item.icon;
          const active = currentTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => handleTabChange(item.id)}
              className={`flex flex-col items-center justify-center flex-1 py-1 transition relative ${
                active ? 'text-[#0095f6] font-bold' : 'text-neutral-500 hover:text-neutral-900'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] mt-0.5 tracking-tight">{item.label.split(' ')[0]}</span>
              {item.count ? (
                <span className="absolute top-1 right-2 bg-red-500 text-white text-[9px] font-bold px-1 rounded-full">
                  {item.count}
                </span>
              ) : null}
            </button>
          );
        })}
      </nav>

      {/* Real-Time Floating Notification Toast Banner */}
      {activeToast && (
        <div 
          onClick={() => {
            handleTabChange('notifications');
            setActiveToast(null);
          }}
          className="fixed top-16 right-3 sm:right-6 z-50 max-w-sm w-[calc(100%-1.5rem)] bg-white/95 backdrop-blur-md border border-neutral-300 rounded-xl p-3 shadow-2xl flex items-start gap-2.5 cursor-pointer animate-in slide-in-from-top-3 duration-200 hover:border-neutral-400"
        >
          <div className="p-1.5 rounded-full bg-neutral-100 border border-neutral-200 text-sm shrink-0">
            {activeToast.notif_type === 'like' ? '❤️' : activeToast.notif_type === 'comment' ? '💬' : '🤝'}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-1">
              <span className="text-[9px] font-bold uppercase tracking-wider text-neutral-400 font-mono">
                {activeToast.notif_type === 'like' ? 'In-App Notification (Silent)' : 'Priority Alert (Dinged)'}
              </span>
              <span className="text-[9px] text-neutral-400">Just now</span>
            </div>
            <p className="text-xs font-semibold text-neutral-900 mt-0.5 leading-snug">
              {activeToast.message}
            </p>
          </div>
          <button
            onClick={(e) => {
              e.stopPropagation();
              setActiveToast(null);
            }}
            className="text-neutral-400 hover:text-black p-0.5 rounded"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Auth Modal for Log In and Sign Up */}
      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={handleAuthSuccess}
        initialMode={authModalMode}
        message={authModalMessage}
      />

      {/* 3D Spatial Graph Modal */}
      {show3DModal && (
        <Graph3DModal
          currentUser={currentUser}
          allUsers={allUsers}
          graphData={graphData}
          onClose={() => setShow3DModal(false)}
        />
      )}
    </div>
  );
}
