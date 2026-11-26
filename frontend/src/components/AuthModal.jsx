import React, { useState } from 'react';
import { X, Lock, User, Sparkles, CheckCircle2, ArrowRight } from 'lucide-react';
import { loginUser, signupUser } from '../api';

export function AuthModal({ isOpen, onClose, onSuccess, initialMode = 'login', message = '' }) {
  const [mode, setMode] = useState(initialMode); // 'login' | 'signup'
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [programme, setProgramme] = useState('B.Tech CSAI');
  const [year, setYear] = useState(3);
  const [bio, setBio] = useState('');
  const [skillsStr, setSkillsStr] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleLogin = async (e, customUser = null, customPass = null) => {
    if (e) e.preventDefault();
    const u = customUser || username;
    const p = customPass || password;

    if (!u.trim() || !p) {
      setError('Please enter username and password.');
      return;
    }

    setError('');
    setLoading(true);
    try {
      const res = await loginUser(u.trim(), p);
      if (res.status === 'ok') {
        onSuccess(res.user);
        onClose();
      }
    } catch (err) {
      setError(err.message || 'Invalid username or password.');
    } finally {
      setLoading(false);
    }
  };

  const handleSignup = async (e) => {
    e.preventDefault();
    if (!username.trim() || !password) {
      setError('Username and password are required.');
      return;
    }
    if (!fullName.trim()) {
      setError('Please provide your full scholar name.');
      return;
    }

    setError('');
    setLoading(true);
    try {
      const skills = skillsStr.split(',').map(s => s.trim()).filter(Boolean);
      const res = await signupUser({
        username: username.trim(),
        password,
        full_name: fullName.trim(),
        programme,
        year: parseInt(year),
        bio: bio.trim(),
        skills
      });
      if (res.status === 'ok') {
        onSuccess(res.user);
        onClose();
      }
    } catch (err) {
      setError(err.message || 'Failed to register account.');
    } finally {
      setLoading(false);
    }
  };

  const demoAccounts = [
    { username: 'aravind_n', name: 'Aravind N', role: 'CSAI Year 3' },
    { username: 'ananya_s', name: 'Ananya S', role: 'CSAI Year 3' },
    { username: 'rohit_v', name: 'Rohit V', role: 'EECS Year 3' },
    { username: 'meera_k', name: 'Meera K', role: 'EECS Year 2' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl border border-neutral-300 shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="p-5 pb-4 border-b border-neutral-200 flex items-start justify-between bg-neutral-50/50">
          <div>
            <h2 className="font-bold text-lg text-neutral-900 flex items-center gap-2">
              <Lock className="w-4 h-4 text-[#0095f6]" />
              <span>{mode === 'login' ? 'Scholar Authentication' : 'Create Scholar Account'}</span>
            </h2>
            <p className="text-xs text-neutral-500 mt-1">
              {(typeof message === 'string' && message.trim()) ? message : (mode === 'login' 
                ? 'Sign in to access your graph connections, timeline feeds, and profile.'
                : 'Join the Chanakya University student social network.'
              )}
            </p>
          </div>
          <button 
            onClick={onClose}
            className="p-1 rounded-lg text-neutral-400 hover:text-neutral-700 hover:bg-neutral-100 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab switch */}
        <div className="flex border-b border-neutral-200 bg-neutral-100/60 p-1">
          <button
            type="button"
            onClick={() => { setMode('login'); setError(''); }}
            className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition ${
              mode === 'login' ? 'bg-white text-neutral-900 shadow-xs' : 'text-neutral-500 hover:text-neutral-900'
            }`}
          >
            Log In
          </button>
          <button
            type="button"
            onClick={() => { setMode('signup'); setError(''); }}
            className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition ${
              mode === 'signup' ? 'bg-white text-neutral-900 shadow-xs' : 'text-neutral-500 hover:text-neutral-900'
            }`}
          >
            Sign Up
          </button>
        </div>

        {/* Form Body */}
        <div className="p-5">
          {error && (
            <div className="mb-4 p-2.5 bg-red-50 border border-red-200 text-red-600 rounded-lg text-xs font-medium">
              {error}
            </div>
          )}

          {mode === 'login' ? (
            <form onSubmit={handleLogin} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-neutral-700 mb-1">Scholar Username</label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="e.g. aravind_n"
                  required
                  className="w-full bg-neutral-50 border border-neutral-300 rounded-lg px-3 py-2 text-xs text-neutral-900 focus:outline-none focus:border-[#0095f6]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-neutral-700 mb-1">Password</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  required
                  className="w-full bg-neutral-50 border border-neutral-300 rounded-lg px-3 py-2 text-xs text-neutral-900 focus:outline-none focus:border-[#0095f6]"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="retro-button-primary w-full py-2.5 text-xs font-bold mt-2 shadow-xs disabled:opacity-50"
              >
                {loading ? 'Authenticating...' : 'Sign In as Scholar'}
              </button>

              {/* 1-Click Demo Login Presets */}
              <div className="mt-5 pt-4 border-t border-neutral-200">
                <div className="text-[11px] font-bold text-neutral-500 uppercase tracking-wider mb-2 flex items-center justify-between">
                  <span>Quick 1-Click Demo Logins</span>
                  <span className="font-normal font-mono text-[10px] text-neutral-400">pwd: password123</span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {demoAccounts.map(acc => (
                    <button
                      key={acc.username}
                      type="button"
                      onClick={(e) => handleLogin(e, acc.username, 'password123')}
                      className="text-left p-2 rounded-lg border border-neutral-200 hover:border-[#0095f6] hover:bg-blue-50/50 transition group"
                    >
                      <div className="font-bold text-xs text-neutral-800 group-hover:text-[#0095f6] truncate">
                        {acc.name}
                      </div>
                      <div className="text-[10px] text-neutral-500 truncate">
                        @{acc.username} • {acc.role}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </form>
          ) : (
            <form onSubmit={handleSignup} className="space-y-3">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-bold text-neutral-700 mb-1">Full Name</label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Diya Sengupta"
                    required
                    className="w-full bg-neutral-50 border border-neutral-300 rounded-lg px-3 py-2 text-xs text-neutral-900 focus:outline-none focus:border-[#0095f6]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-neutral-700 mb-1">Username</label>
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="e.g. diya_s"
                    required
                    className="w-full bg-neutral-50 border border-neutral-300 rounded-lg px-3 py-2 text-xs text-neutral-900 focus:outline-none focus:border-[#0095f6]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-neutral-700 mb-1">Password</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Choose a password"
                  required
                  className="w-full bg-neutral-50 border border-neutral-300 rounded-lg px-3 py-2 text-xs text-neutral-900 focus:outline-none focus:border-[#0095f6]"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-bold text-neutral-700 mb-1">Programme</label>
                  <select
                    value={programme}
                    onChange={(e) => setProgramme(e.target.value)}
                    className="w-full bg-neutral-50 border border-neutral-300 rounded-lg px-2.5 py-2 text-xs text-neutral-900 focus:outline-none focus:border-[#0095f6]"
                  >
                    <option value="B.Tech CSAI">B.Tech CSAI</option>
                    <option value="B.Tech EECS">B.Tech EECS</option>
                    <option value="B.Tech AIML">B.Tech AIML</option>
                    <option value="B.Tech Data Science">B.Tech Data Science</option>
                    <option value="B.Tech Cyber Security">B.Tech Cyber Security</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-neutral-700 mb-1">Academic Year</label>
                  <select
                    value={year}
                    onChange={(e) => setYear(e.target.value)}
                    className="w-full bg-neutral-50 border border-neutral-300 rounded-lg px-2.5 py-2 text-xs text-neutral-900 focus:outline-none focus:border-[#0095f6]"
                  >
                    <option value={1}>Year 1</option>
                    <option value={2}>Year 2</option>
                    <option value={3}>Year 3</option>
                    <option value={4}>Year 4</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-neutral-700 mb-1">Bio (Optional)</label>
                <input
                  type="text"
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="e.g. Distributed algorithms & embedded robotics."
                  className="w-full bg-neutral-50 border border-neutral-300 rounded-lg px-3 py-2 text-xs text-neutral-900 focus:outline-none focus:border-[#0095f6]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-neutral-700 mb-1">Skills (comma-separated)</label>
                <input
                  type="text"
                  value={skillsStr}
                  onChange={(e) => setSkillsStr(e.target.value)}
                  placeholder="Python, C++, PyTorch, React"
                  className="w-full bg-neutral-50 border border-neutral-300 rounded-lg px-3 py-2 text-xs text-neutral-900 focus:outline-none focus:border-[#0095f6]"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="retro-button-primary w-full py-2.5 text-xs font-bold mt-2 shadow-xs disabled:opacity-50"
              >
                {loading ? 'Creating Account...' : 'Register Scholar Account'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
