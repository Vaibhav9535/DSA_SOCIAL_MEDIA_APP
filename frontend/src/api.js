const API_BASE = '/api';

export async function fetchUsers() {
  const res = await fetch(`${API_BASE}/users`);
  return res.json();
}

export async function fetchUserProfile(username) {
  const res = await fetch(`${API_BASE}/users/${username}`);
  return res.json();
}

export async function updateUserProfile(data) {
  const res = await fetch(`${API_BASE}/users/profile`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return res.json();
}

export async function loginUser(username, password) {
  const res = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.detail || 'Login failed');
  }
  return data;
}

export async function signupUser(formData) {
  const res = await fetch(`${API_BASE}/auth/signup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(formData),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.detail || 'Signup failed');
  }
  return data;
}

export async function fetchFeed(username) {
  const url = username 
    ? `${API_BASE}/feed?username=${encodeURIComponent(username)}`
    : `${API_BASE}/feed`;
  const res = await fetch(url);
  return res.json();
}

export async function createPost(author, content, imageUrl) {
  const res = await fetch(`${API_BASE}/posts`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ author, content, image_url: imageUrl || null }),
  });
  return res.json();
}

export async function deletePost(postId, username) {
  const res = await fetch(`${API_BASE}/posts/${postId}?username=${encodeURIComponent(username)}`, {
    method: 'DELETE',
  });
  return res.json();
}

export async function toggleLike(postId, username) {
  const res = await fetch(`${API_BASE}/posts/${postId}/like?username=${encodeURIComponent(username)}`, {
    method: 'POST',
  });
  return res.json();
}

export async function addComment(postId, author, content, parentId = null) {
  const res = await fetch(`${API_BASE}/posts/${postId}/comments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ author, content, parent_id: parentId }),
  });
  return res.json();
}

export async function fetchConnections(username) {
  const res = await fetch(`${API_BASE}/graph/connections/${encodeURIComponent(username)}`);
  return res.json();
}

export async function fetchRecommendations(username) {
  const res = await fetch(`${API_BASE}/graph/recommendations/${encodeURIComponent(username)}`);
  return res.json();
}

export async function fetchRequests(username) {
  const res = await fetch(`${API_BASE}/graph/requests/${encodeURIComponent(username)}`);
  return res.json();
}

export async function sendConnectionRequest(sender, receiver) {
  const res = await fetch(`${API_BASE}/graph/requests`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sender, receiver }),
  });
  return res.json();
}

export async function acceptConnection(receiver, sender) {
  const res = await fetch(`${API_BASE}/graph/accept`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ receiver, sender }),
  });
  return res.json();
}

export async function rejectConnection(receiver, sender) {
  const res = await fetch(`${API_BASE}/graph/reject`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ receiver, sender }),
  });
  return res.json();
}

export async function cancelConnectionRequest(sender, receiver) {
  const res = await fetch(`${API_BASE}/graph/cancel`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sender, receiver }),
  });
  return res.json();
}

export async function removeConnection(userA, userB) {
  const res = await fetch(`${API_BASE}/graph/connections?user_a=${encodeURIComponent(userA)}&user_b=${encodeURIComponent(userB)}`, {
    method: 'DELETE',
  });
  return res.json();
}

export async function fetchShortestPath(source, target) {
  const res = await fetch(`${API_BASE}/graph/path?source=${encodeURIComponent(source)}&target=${encodeURIComponent(target)}`);
  return res.json();
}

export async function fetchGraphVisual() {
  const res = await fetch(`${API_BASE}/graph/visual`);
  return res.json();
}

export async function searchTrie(prefix) {
  const res = await fetch(`${API_BASE}/search?q=${encodeURIComponent(prefix)}`);
  return res.json();
}

export async function searchGrep(query) {
  const res = await fetch(`${API_BASE}/search/grep?q=${encodeURIComponent(query)}`);
  return res.json();
}

export async function fetchCommunities() {
  const res = await fetch(`${API_BASE}/communities`);
  return res.json();
}

export async function fetchNotifications(username) {
  const res = await fetch(`${API_BASE}/notifications/${encodeURIComponent(username)}`);
  return res.json();
}

export async function markNotificationsRead(username) {
  const res = await fetch(`${API_BASE}/notifications/${encodeURIComponent(username)}/read`, {
    method: 'POST',
  });
  return res.json();
}

export async function checkCanUndo() {
  const res = await fetch(`${API_BASE}/undo/can-undo`);
  return res.json();
}

export async function triggerUndo() {
  const res = await fetch(`${API_BASE}/undo`, { method: 'POST' });
  return res.json();
}

export async function fetchDsaStats() {
  const res = await fetch(`${API_BASE}/dsa/stats`);
  return res.json();
}
