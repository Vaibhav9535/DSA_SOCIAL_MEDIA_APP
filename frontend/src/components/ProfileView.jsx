import React, { useState, useEffect, useCallback } from 'react';
import { 
  User, 
  Award, 
  BookOpen, 
  Save, 
  Edit3, 
  Heart, 
  MessageCircle, 
  FileText,
  Users,
  CheckCircle2,
  LogOut,
  Zap,
  Network,
  Share2,
  UserPlus,
  UserMinus,
  UserCheck,
  X,
  Check,
  Clock,
  ArrowRight,
  Inbox,
  Send
} from 'lucide-react';
import { 
  updateUserProfile, 
  fetchConnections, 
  fetchFeed, 
  fetchGraphVisual, 
  sendConnectionRequest,
  acceptConnection,
  rejectConnection,
  cancelConnectionRequest,
  removeConnection,
  fetchRequests
} from '../api';

export function ProfileView({ 
  currentUser, 
  allUsers = [], 
  onProfileUpdated, 
  onLogout, 
  onRequireAuth,
  onGraphChange,
  targetUsername
}) {
  const [selectedUsername, setSelectedUsername] = useState(
    targetUsername || currentUser?.username || allUsers?.[0]?.username || 'aravind_n'
  );

  useEffect(() => {
    if (targetUsername) {
      setSelectedUsername(targetUsername);
    } else if (currentUser?.username) {
      setSelectedUsername(currentUser.username);
    }
  }, [targetUsername, currentUser?.username]);

  // Determine active scholar to display
  const activeUser = (currentUser && currentUser.username === selectedUsername)
    ? currentUser
    : (allUsers?.find(u => u.username === selectedUsername) || currentUser || allUsers?.[0] || {
        username: 'aravind_n',
        full_name: 'Aravind Narasimhan',
        programme: 'B.Tech CSAI',
        year: 3,
        bio: 'Systems programmer & parallel computing nerd. Working on our 3D graph visualizer and in-memory heap engines.',
        skills: ['C++', 'Python', 'CUDA', 'Graph Algorithms', 'Distributed Systems'],
        avatar_url: 'https://api.dicebear.com/7.x/initials/svg?seed=Aravind+N&backgroundColor=1d4ed8&textColor=ffffff&fontSize=38&fontWeight=700'
      });

  const isOwnProfile = Boolean(currentUser && activeUser && currentUser.username === activeUser.username);

  // Edit Profile States
  const [fullName, setFullName] = useState(activeUser?.full_name || '');
  const [programme, setProgramme] = useState(activeUser?.programme || 'B.Tech CSAI');
  const [year, setYear] = useState(activeUser?.year || 3);
  const [bio, setBio] = useState(activeUser?.bio || '');
  const [skillsStr, setSkillsStr] = useState(
    Array.isArray(activeUser?.skills) ? activeUser.skills.join(', ') : (activeUser?.skills || '')
  );

  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);

  // Content & Connections State
  const [userPosts, setUserPosts] = useState([]);
  const [connectionsCount, setConnectionsCount] = useState(0);
  const [twoHopReach, setTwoHopReach] = useState(0);

  // Requests & Connections for currentUser
  const [incomingRequests, setIncomingRequests] = useState([]);
  const [outgoingRequests, setOutgoingRequests] = useState([]);
  const [myConnections, setMyConnections] = useState([]);
  const [activeProfileTab, setActiveProfileTab] = useState('posts'); // 'posts' | 'incoming' | 'outgoing' | 'connections'
  const [actionLoading, setActionLoading] = useState(false);

  const reloadNetworkState = useCallback(async () => {
    if (!currentUser?.username) {
      setIncomingRequests([]);
      setOutgoingRequests([]);
      setMyConnections([]);
      return;
    }
    try {
      const [reqData, connsData] = await Promise.all([
        fetchRequests(currentUser.username),
        fetchConnections(currentUser.username)
      ]);
      setIncomingRequests(reqData?.incoming || []);
      setOutgoingRequests(reqData?.outgoing || []);
      setMyConnections(connsData || []);
    } catch (e) {
      console.warn("Failed to load requests / connections:", e);
    }
  }, [currentUser?.username]);

  // Load active user's posts, direct connections count, and 2-hop reach
  useEffect(() => {
    if (!activeUser?.username) return;
    async function loadUserContent() {
      try {
        const [feed, conns, gData] = await Promise.all([
          fetchFeed(activeUser.username),
          fetchConnections(activeUser.username),
          fetchGraphVisual()
        ]);
        const myPosts = (feed || []).filter(p => p.author === activeUser.username);
        setUserPosts(myPosts);
        const direct = conns || [];
        setConnectionsCount(direct.length);

        // Compute 2-hop reach from graph edges
        if (gData && gData.edges) {
          const adj = new Map();
          gData.edges.forEach(e => {
            if (!adj.has(e.source)) adj.set(e.source, new Set());
            if (!adj.has(e.target)) adj.set(e.target, new Set());
            adj.get(e.source).add(e.target);
            adj.get(e.target).add(e.source);
          });
          const reach = new Set([activeUser.username]);
          (adj.get(activeUser.username) || []).forEach(n1 => {
            reach.add(n1);
            (adj.get(n1) || []).forEach(n2 => reach.add(n2));
          });
          setTwoHopReach(Math.max(0, reach.size - 1));
        }
      } catch (e) {
        console.warn("Error loading user content:", e);
      }
    }

    loadUserContent();
    reloadNetworkState();

    setFullName(activeUser.full_name || '');
    setProgramme(activeUser.programme || 'B.Tech CSAI');
    setYear(activeUser.year || 3);
    setBio(activeUser.bio || '');
    setSkillsStr(Array.isArray(activeUser.skills) ? activeUser.skills.join(', ') : (activeUser.skills || ''));
  }, [activeUser?.username, reloadNetworkState]);

  // Handlers for Connections & Requests
  const handleSendRequest = async (targetUsername) => {
    if (!currentUser) {
      onRequireAuth?.(`Sign in to connect with @${targetUsername}.`);
      return;
    }
    setActionLoading(true);
    try {
      await sendConnectionRequest(currentUser.username, targetUsername);
      await reloadNetworkState();
      onGraphChange?.();
    } finally {
      setActionLoading(false);
    }
  };

  const handleAcceptRequest = async (senderUsername) => {
    if (!currentUser) return;
    setActionLoading(true);
    try {
      await acceptConnection(currentUser.username, senderUsername);
      await reloadNetworkState();
      setConnectionsCount(prev => prev + 1);
      onGraphChange?.();
    } finally {
      setActionLoading(false);
    }
  };

  const handleRejectRequest = async (senderUsername) => {
    if (!currentUser) return;
    setActionLoading(true);
    try {
      await rejectConnection(currentUser.username, senderUsername);
      await reloadNetworkState();
      onGraphChange?.();
    } finally {
      setActionLoading(false);
    }
  };

  const handleCancelRequest = async (receiverUsername) => {
    if (!currentUser) return;
    setActionLoading(true);
    try {
      await cancelConnectionRequest(currentUser.username, receiverUsername);
      await reloadNetworkState();
      onGraphChange?.();
    } finally {
      setActionLoading(false);
    }
  };

  const handleRemoveConnection = async (peerUsername) => {
    if (!currentUser) return;
    setActionLoading(true);
    try {
      await removeConnection(currentUser.username, peerUsername);
      await reloadNetworkState();
      setConnectionsCount(prev => Math.max(0, prev - 1));
      onGraphChange?.();
    } finally {
      setActionLoading(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!isOwnProfile) return;
    setIsSaving(true);
    setSavedSuccess(false);

    const skills = skillsStr.split(',').map(s => s.trim()).filter(Boolean);
    const updated = await updateUserProfile({
      username: currentUser.username,
      full_name: fullName,
      programme,
      year: parseInt(year),
      bio,
      skills
    });

    setIsSaving(false);
    if (updated.status === 'ok') {
      setSavedSuccess(true);
      setIsEditing(false);
      onProfileUpdated?.(updated.user);
      setTimeout(() => setSavedSuccess(false), 3000);
    }
  };

  // Relationship check between currentUser and activeUser (when looking at another scholar)
  const isFriend = myConnections.some(u => u.username === activeUser.username);
  const hasSentRequest = outgoingRequests.some(u => u.username === activeUser.username);
  const hasReceivedRequest = incomingRequests.some(u => u.username === activeUser.username);

  const totalLikes = userPosts.reduce((acc, p) => acc + (p.likes_count || 0), 0);
  const skillsList = Array.isArray(activeUser.skills) 
    ? activeUser.skills 
    : (activeUser.skills ? activeUser.skills.split(',').map(s => s.trim()) : []);

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      {/* Guest Mode Banner */}
      {!currentUser && (
        <div className="retro-card p-3.5 bg-blue-50/70 border border-blue-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs shadow-xs">
          <div className="flex items-center gap-2">
            <span className="font-bold text-[#0095f6]">Browsing Campus Scholar Profiles</span>
            <span className="text-neutral-500 hidden sm:inline">• Sign in to manage your connections and profile</span>
          </div>
          <button
            onClick={() => onRequireAuth?.('Log in or sign up to manage your own profile.')}
            className="retro-button-primary text-xs px-3 py-1 font-bold shadow-xs shrink-0"
          >
            Log In / Sign Up
          </button>
        </div>
      )}

      {/* Scholar Directory Switcher Dropdown */}
      <div className="flex items-center justify-between gap-3 px-1">
        <span className="text-xs font-bold uppercase tracking-wider text-neutral-500">
          {isOwnProfile ? 'Your Scholar Profile' : `Viewing Scholar Profile (@${activeUser.username})`}
        </span>
        {allUsers.length > 0 && (
          <select
            value={activeUser.username}
            onChange={(e) => setSelectedUsername(e.target.value)}
            className="text-xs bg-white border border-neutral-300 rounded-lg px-2.5 py-1 font-semibold text-neutral-800 shadow-xs max-w-[200px] truncate"
          >
            {allUsers.map(u => (
              <option key={u.username} value={u.username}>
                {u.full_name} (@{u.username})
              </option>
            ))}
          </select>
        )}
      </div>

      {/* Header Profile Badge */}
      <div className="retro-card p-6 bg-white shadow-xs">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
          <div className="flex items-center gap-4 min-w-0">
            <img 
              src={activeUser.avatar_url || `https://api.dicebear.com/7.x/initials/svg?seed=${activeUser.username}`} 
              alt={activeUser.full_name} 
              className="w-16 h-16 sm:w-20 sm:h-20 rounded-full object-cover border-2 border-neutral-300 shadow-xs shrink-0"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-lg sm:text-xl font-bold text-neutral-900 truncate">{activeUser.full_name}</h2>
                {isOwnProfile && (
                  <span className="text-[10px] bg-blue-100 text-[#0095f6] font-bold px-1.5 py-0.5 rounded">
                    You
                  </span>
                )}
              </div>
              <p className="text-xs text-neutral-500 font-medium">@{activeUser.username}</p>
              
              <div className="flex items-center gap-2 text-xs text-neutral-600 mt-1.5 flex-wrap">
                <span className="bg-neutral-100 px-2 py-0.5 rounded font-medium">
                  {activeUser.programme}
                </span>
                <span>•</span>
                <span className="font-medium text-neutral-500">
                  Year {activeUser.year}
                </span>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2 self-stretch sm:self-auto justify-end flex-wrap">
            {isOwnProfile ? (
              <>
                <button
                  onClick={() => setIsEditing(!isEditing)}
                  className="retro-button px-3 py-1.5 text-xs font-semibold flex items-center gap-1.5 shrink-0"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>{isEditing ? 'Cancel' : 'Edit Profile'}</span>
                </button>
                <button
                  onClick={onLogout}
                  className="px-3 py-1.5 text-xs font-bold text-red-600 bg-red-50 hover:bg-red-100 border border-red-200 rounded-lg flex items-center gap-1.5 transition shrink-0"
                  title="Sign out of your account"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Log Out</span>
                </button>
              </>
            ) : (
              /* When viewing another scholar's profile */
              <div className="flex items-center gap-2">
                {isFriend ? (
                  <div className="flex items-center gap-2">
                    <span className="text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1">
                      <UserCheck className="w-3.5 h-3.5 text-emerald-600" /> Connected
                    </span>
                    <button
                      onClick={() => handleRemoveConnection(activeUser.username)}
                      disabled={actionLoading}
                      className="text-xs text-red-600 hover:bg-red-50 px-2.5 py-1.5 rounded border border-red-200 font-semibold transition"
                      title="Disconnect from scholar"
                    >
                      Remove
                    </button>
                  </div>
                ) : hasSentRequest ? (
                  <div className="flex items-center gap-2">
                    <span className="text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-amber-500" /> Pending
                    </span>
                    <button
                      onClick={() => handleCancelRequest(activeUser.username)}
                      disabled={actionLoading}
                      className="text-xs text-neutral-600 hover:bg-neutral-100 px-2.5 py-1.5 rounded border border-neutral-300 font-semibold transition"
                    >
                      Cancel Request
                    </button>
                  </div>
                ) : hasReceivedRequest ? (
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleAcceptRequest(activeUser.username)}
                      disabled={actionLoading}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 shadow-xs transition"
                    >
                      <Check className="w-3.5 h-3.5" /> Accept
                    </button>
                    <button
                      onClick={() => handleRejectRequest(activeUser.username)}
                      disabled={actionLoading}
                      className="retro-button px-2.5 py-1.5 text-xs font-semibold text-neutral-600"
                    >
                      Decline
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => handleSendRequest(activeUser.username)}
                    disabled={actionLoading}
                    className="retro-button-primary px-4 py-1.5 text-xs font-bold flex items-center gap-1.5 shadow-xs"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>Connect</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Bio */}
        <p className="text-xs sm:text-sm text-neutral-800 mt-4 pt-3 border-t border-neutral-100 leading-relaxed">
          {activeUser.bio || 'Scholar at Chanakya University.'}
        </p>

        {/* Skills Tag Cloud */}
        {skillsList.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mt-3">
            {skillsList.map(s => (
              <span key={s} className="bg-neutral-100 text-neutral-700 text-[11px] font-medium px-2 py-0.5 rounded">
                #{s}
              </span>
            ))}
          </div>
        )}

        {/* 4-Column Algorithmic Stats Row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-5 pt-4 border-t border-neutral-100 text-center">
          <div className="p-2.5 bg-neutral-50 rounded-lg border border-neutral-200/60">
            <div className="text-lg font-bold text-neutral-900">{connectionsCount}</div>
            <div className="text-[11px] text-neutral-500 font-medium">1st Degree Connections</div>
          </div>
          <div className="p-2.5 bg-neutral-50 rounded-lg border border-neutral-200/60">
            <div className="text-lg font-bold text-emerald-600">{twoHopReach}</div>
            <div className="text-[11px] text-neutral-500 font-medium">2-Hop Network Reach</div>
          </div>
          <div className="p-2.5 bg-neutral-50 rounded-lg border border-neutral-200/60">
            <div className="text-lg font-bold text-neutral-900">{userPosts.length}</div>
            <div className="text-[11px] text-neutral-500 font-medium">Posts Published</div>
          </div>
          <div className="p-2.5 bg-neutral-50 rounded-lg border border-neutral-200/60">
            <div className="text-lg font-bold text-[#0095f6]">{totalLikes}</div>
            <div className="text-[11px] text-neutral-500 font-medium">Karma / Total Likes</div>
          </div>
        </div>
      </div>

      {/* Edit Profile Form (Drawer) */}
      {isEditing && isOwnProfile && (
        <div className="retro-card p-5 bg-white shadow-xs animate-in fade-in duration-150">
          <h3 className="text-xs font-bold uppercase text-neutral-600 mb-3 border-b border-neutral-100 pb-2">
            Update Academic Information
          </h3>

          <form onSubmit={handleSave} className="space-y-3.5 text-xs">
            <div>
              <label className="block text-neutral-600 font-semibold mb-1">Full Name</label>
              <input 
                type="text" 
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full bg-neutral-50 border border-neutral-300 rounded p-2 text-neutral-900 focus:outline-none focus:border-neutral-500"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-neutral-600 font-semibold mb-1">Programme</label>
                <input 
                  type="text" 
                  value={programme}
                  onChange={(e) => setProgramme(e.target.value)}
                  className="w-full bg-neutral-50 border border-neutral-300 rounded p-2 text-neutral-900 focus:outline-none focus:border-neutral-500"
                  required
                />
              </div>
              <div>
                <label className="block text-neutral-600 font-semibold mb-1">Year</label>
                <select 
                  value={year}
                  onChange={(e) => setYear(e.target.value)}
                  className="w-full bg-neutral-50 border border-neutral-300 rounded p-2 text-neutral-900 focus:outline-none focus:border-neutral-500"
                >
                  <option value={1}>Year 1</option>
                  <option value={2}>Year 2</option>
                  <option value={3}>Year 3</option>
                  <option value={4}>Year 4</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-neutral-600 font-semibold mb-1">Bio</label>
              <textarea 
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                rows={2}
                className="w-full bg-neutral-50 border border-neutral-300 rounded p-2 text-neutral-900 focus:outline-none focus:border-neutral-500"
              />
            </div>

            <div>
              <label className="block text-neutral-600 font-semibold mb-1">Skills (comma separated)</label>
              <input 
                type="text" 
                value={skillsStr}
                onChange={(e) => setSkillsStr(e.target.value)}
                placeholder="e.g. C++, Python, PyTorch, ROS2"
                className="w-full bg-neutral-50 border border-neutral-300 rounded p-2 text-neutral-900 focus:outline-none focus:border-neutral-500"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button 
                type="button" 
                onClick={() => setIsEditing(false)}
                className="retro-button px-3 py-1.5 font-semibold text-neutral-600"
              >
                Cancel
              </button>
              <button 
                type="submit" 
                disabled={isSaving}
                className="retro-button-primary px-4 py-1.5 font-bold disabled:opacity-40"
              >
                {isSaving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Profile Section Tabs (Posts vs Connection Management) */}
      <div className="space-y-4">
        {isOwnProfile ? (
          <div className="w-full flex items-center justify-between gap-1 sm:gap-2 border-b border-neutral-200 pb-2">
            <button
              onClick={() => setActiveProfileTab('posts')}
              title={`Posts (${userPosts.length})`}
              className={`flex-1 sm:flex-initial px-2 sm:px-3 py-2 sm:py-1.5 rounded-lg text-xs font-semibold transition flex items-center justify-center gap-1.5 ${
                activeProfileTab === 'posts'
                  ? 'bg-neutral-900 text-white shadow-xs'
                  : 'text-neutral-600 hover:text-black hover:bg-neutral-100'
              }`}
            >
              <FileText className="w-4 h-4 sm:w-3.5 sm:h-3.5 shrink-0" />
              <span className="hidden sm:inline">Posts ({userPosts.length})</span>
              <span className="sm:hidden text-[10px] font-mono">({userPosts.length})</span>
            </button>

            <button
              onClick={() => setActiveProfileTab('incoming')}
              title={`Incoming Requests (${incomingRequests.length})`}
              className={`flex-1 sm:flex-initial px-2 sm:px-3 py-2 sm:py-1.5 rounded-lg text-xs font-semibold transition flex items-center justify-center gap-1.5 ${
                activeProfileTab === 'incoming'
                  ? 'bg-neutral-900 text-white shadow-xs'
                  : 'text-neutral-600 hover:text-black hover:bg-neutral-100'
              }`}
            >
              <div className="relative flex items-center shrink-0">
                <Inbox className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                {incomingRequests.length > 0 && (
                  <span className="absolute -top-1.5 -right-2 bg-red-500 text-white text-[9px] font-bold px-1 rounded-full sm:hidden">
                    {incomingRequests.length}
                  </span>
                )}
              </div>
              <span className="hidden sm:inline">Incoming Requests</span>
              {incomingRequests.length > 0 && (
                <span className="hidden sm:inline-block bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.2 rounded-full">
                  {incomingRequests.length}
                </span>
              )}
            </button>

            <button
              onClick={() => setActiveProfileTab('outgoing')}
              title={`Sent Requests (${outgoingRequests.length})`}
              className={`flex-1 sm:flex-initial px-2 sm:px-3 py-2 sm:py-1.5 rounded-lg text-xs font-semibold transition flex items-center justify-center gap-1.5 ${
                activeProfileTab === 'outgoing'
                  ? 'bg-neutral-900 text-white shadow-xs'
                  : 'text-neutral-600 hover:text-black hover:bg-neutral-100'
              }`}
            >
              <Send className="w-4 h-4 sm:w-3.5 sm:h-3.5 shrink-0" />
              <span className="hidden sm:inline">Sent Requests ({outgoingRequests.length})</span>
              {outgoingRequests.length > 0 && (
                <span className="sm:hidden text-[10px] font-mono">({outgoingRequests.length})</span>
              )}
            </button>

            <button
              onClick={() => setActiveProfileTab('connections')}
              title={`My Connections (${myConnections.length})`}
              className={`flex-1 sm:flex-initial px-2 sm:px-3 py-2 sm:py-1.5 rounded-lg text-xs font-semibold transition flex items-center justify-center gap-1.5 ${
                activeProfileTab === 'connections'
                  ? 'bg-neutral-900 text-white shadow-xs'
                  : 'text-neutral-600 hover:text-black hover:bg-neutral-100'
              }`}
            >
              <Users className="w-4 h-4 sm:w-3.5 sm:h-3.5 shrink-0" />
              <span className="hidden sm:inline">My Connections ({myConnections.length})</span>
              <span className="sm:hidden text-[10px] font-mono">({myConnections.length})</span>
            </button>
          </div>
        ) : (
          <h3 className="font-bold text-xs uppercase tracking-wide text-neutral-500 px-1">
            Campus Timeline Posts ({userPosts.length})
          </h3>
        )}

        {/* Tab 1: Timeline Posts */}
        {(activeProfileTab === 'posts' || !isOwnProfile) && (
          userPosts.length > 0 ? (
            <div className="space-y-4">
              {userPosts.map(post => (
                <div key={post.post_id} className="retro-card overflow-hidden bg-white shadow-xs">
                  {post.image_url && (
                    <div className="max-h-80 bg-neutral-100 border-b border-neutral-200 flex items-center justify-center">
                      <img src={post.image_url} alt="" className="w-full max-h-80 object-cover" />
                    </div>
                  )}
                  <div className="p-4">
                    <p className="text-xs sm:text-sm text-neutral-900 leading-relaxed">
                      {post.content}
                    </p>
                    <div className="flex items-center justify-between text-xs text-neutral-400 mt-3 pt-2 border-t border-neutral-100">
                      <div className="flex items-center gap-3">
                        <span className="flex items-center gap-1 font-semibold text-neutral-700">
                          <Heart className="w-3.5 h-3.5 fill-red-500 text-red-500" /> {post.likes_count}
                        </span>
                        <span className="flex items-center gap-1 text-neutral-500">
                          <MessageCircle className="w-3.5 h-3.5" /> {post.comments?.length || 0}
                        </span>
                      </div>
                      <span>{new Date(post.created_at * 1000).toLocaleDateString([], { month: 'short', day: 'numeric' })}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="retro-card p-12 text-center text-xs text-neutral-500 bg-white shadow-xs">
              {isOwnProfile ? "You haven't posted any updates or campus photos yet." : "This scholar hasn't posted any updates yet."}
            </div>
          )
        )}

        {/* Tab 2: Incoming Requests (Accept / Reject) */}
        {isOwnProfile && activeProfileTab === 'incoming' && (
          <div className="space-y-3">
            {incomingRequests.length > 0 ? (
              incomingRequests.map(reqUser => (
                <div key={reqUser.username} className="retro-card p-4 bg-white flex items-center justify-between shadow-xs">
                  <div className="flex items-center gap-3 min-w-0">
                    <img 
                      src={reqUser.avatar_url || `https://api.dicebear.com/7.x/initials/svg?seed=${reqUser.username}`} 
                      alt="" 
                      className="w-10 h-10 rounded-full object-cover border border-neutral-300 shrink-0" 
                    />
                    <div className="min-w-0">
                      <div className="font-bold text-xs text-neutral-900 truncate">{reqUser.full_name}</div>
                      <div className="text-[11px] text-neutral-500">@{reqUser.username} • {reqUser.programme} (Year {reqUser.year})</div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 ml-3">
                    <button
                      onClick={() => handleAcceptRequest(reqUser.username)}
                      disabled={actionLoading}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 rounded-md text-xs font-bold flex items-center gap-1 transition shadow-xs"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Accept</span>
                    </button>
                    <button
                      onClick={() => handleRejectRequest(reqUser.username)}
                      disabled={actionLoading}
                      className="retro-button px-2.5 py-1.5 text-xs font-semibold text-neutral-600 hover:text-red-600 flex items-center gap-1"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Decline</span>
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <div className="retro-card p-10 text-center text-xs text-neutral-500 bg-white shadow-xs">
                <Inbox className="w-8 h-8 text-neutral-300 mx-auto mb-2" />
                <p className="font-semibold text-neutral-700">No pending incoming requests</p>
                <p className="text-[11px] text-neutral-400 mt-0.5">When scholars send you connection requests, they will appear here for you to accept or decline.</p>
              </div>
            )}
          </div>
        )}

        {/* Tab 3: Outgoing Requests (Cancel) */}
        {isOwnProfile && activeProfileTab === 'outgoing' && (
          <div className="space-y-3">
            {outgoingRequests.length > 0 ? (
              outgoingRequests.map(reqUser => (
                <div key={reqUser.username} className="retro-card p-4 bg-white flex items-center justify-between shadow-xs">
                  <div className="flex items-center gap-3 min-w-0">
                    <img 
                      src={reqUser.avatar_url || `https://api.dicebear.com/7.x/initials/svg?seed=${reqUser.username}`} 
                      alt="" 
                      className="w-10 h-10 rounded-full object-cover border border-neutral-300 shrink-0" 
                    />
                    <div className="min-w-0">
                      <div className="font-bold text-xs text-neutral-900 truncate">{reqUser.full_name}</div>
                      <div className="text-[11px] text-neutral-500">@{reqUser.username} • {reqUser.programme}</div>
                    </div>
                  </div>

                  <div className="shrink-0 ml-2">
                    <button
                      onClick={() => handleCancelRequest(reqUser.username)}
                      disabled={actionLoading}
                      className="retro-button px-2.5 py-1.5 text-xs font-semibold text-neutral-600 hover:text-red-600 flex items-center gap-1"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Cancel Request</span>
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <div className="retro-card p-10 text-center text-xs text-neutral-500 bg-white shadow-xs">
                <Send className="w-8 h-8 text-neutral-300 mx-auto mb-2" />
                <p className="font-semibold text-neutral-700">No pending sent requests</p>
                <p className="text-[11px] text-neutral-400 mt-0.5">You haven't sent any pending connection requests. Browse the Network or Search to connect with peers.</p>
              </div>
            )}
          </div>
        )}

        {/* Tab 4: My Connections (Remove / View) */}
        {isOwnProfile && activeProfileTab === 'connections' && (
          <div className="space-y-3">
            {myConnections.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {myConnections.map(peer => (
                  <div key={peer.username} className="retro-card p-3.5 bg-white flex items-center justify-between shadow-xs">
                    <div 
                      onClick={() => setSelectedUsername(peer.username)}
                      className="flex items-center gap-3 min-w-0 cursor-pointer group"
                    >
                      <img 
                        src={peer.avatar_url || `https://api.dicebear.com/7.x/initials/svg?seed=${peer.username}`} 
                        alt="" 
                        className="w-10 h-10 rounded-full object-cover border border-neutral-300 shrink-0 group-hover:border-[#0095f6] transition" 
                      />
                      <div className="min-w-0">
                        <div className="font-bold text-xs text-neutral-900 group-hover:text-[#0095f6] truncate transition">
                          {peer.full_name}
                        </div>
                        <div className="text-[11px] text-neutral-500">@{peer.username}</div>
                      </div>
                    </div>

                    <button
                      onClick={() => handleRemoveConnection(peer.username)}
                      disabled={actionLoading}
                      className="text-[11px] text-neutral-500 hover:text-red-600 hover:bg-red-50 border border-neutral-200 hover:border-red-200 px-2.5 py-1 rounded transition shrink-0 ml-2"
                      title="Remove connection"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="retro-card p-10 text-center text-xs text-neutral-500 bg-white shadow-xs">
                <Users className="w-8 h-8 text-neutral-300 mx-auto mb-2" />
                <p className="font-semibold text-neutral-700">No connections yet</p>
                <p className="text-[11px] text-neutral-400 mt-0.5">Start sending connection requests to fellow scholars across engineering departments.</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
