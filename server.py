"""
server.py
=========
Production-grade FastAPI REST API for ChanakyaLink.
Exposes the pure in-memory DSA engine:
- Graph (BFS shortest path, mutual connections, Jaccard recommendations)
- K-Way Max-Heap Timeline Feed Merger
- N-ary Comment Tree DFS Traversal
- Prefix Trie instant search autocomplete
- DSU Community Detection
- FIFO Notification Queue
- LIFO Undo Stack
- User and Profile Management
Also serves the compiled frontend single-page application.
"""

import os
from typing import List, Optional, Dict, Any
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pydantic import BaseModel

import config
from services.network_service import NetworkService

app = FastAPI(title="ChanakyaLink API", version="2.0.0")

# CORS for local dev & production
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize in-memory DSA service
service = NetworkService()


# ---------------------------------------------------------------------
# Pydantic Schemas
# ---------------------------------------------------------------------
class LoginRequest(BaseModel):
    username: str
    password: str

class SignupRequest(BaseModel):
    username: str
    password: str
    full_name: str
    programme: str
    year: int
    bio: Optional[str] = ""
    skills: Optional[List[str]] = []

class PostCreateRequest(BaseModel):
    author: str
    content: str
    image_url: Optional[str] = None

class CommentCreateRequest(BaseModel):
    author: str
    content: str
    parent_id: Optional[str] = None

class ConnectionRequest(BaseModel):
    sender: str
    receiver: str

class AcceptRequest(BaseModel):
    receiver: str
    sender: str

class ProfileUpdateRequest(BaseModel):
    username: str
    full_name: str
    programme: str
    year: int
    bio: str
    skills: List[str]


# ---------------------------------------------------------------------
# User & Auth Endpoints
# ---------------------------------------------------------------------
@app.get("/api/users")
def get_all_users():
    return [u.to_dict() for u in service.users.values()]

@app.get("/api/users/{username}")
def get_user_profile(username: str):
    u = service.users.get(username)
    if not u:
        raise HTTPException(status_code=404, detail="User not found")
    data = u.to_dict()
    connections = service.get_connections(username)
    posts = service.get_user_posts(username)
    data["connections_count"] = len(connections)
    data["posts_count"] = len(posts)
    return data

@app.post("/api/auth/login")
def login(req: LoginRequest):
    ok, user, msg = service.login_user(req.username, req.password)
    if not ok:
        raise HTTPException(status_code=401, detail=msg)
    return {"status": "ok", "user": user.to_dict()}

@app.post("/api/auth/signup")
def signup(req: SignupRequest):
    avatar_url = f"https://api.dicebear.com/7.x/initials/svg?seed={req.full_name.replace(' ', '+')}&backgroundColor=1d4ed8&textColor=ffffff&fontSize=38&fontWeight=700"
    ok, msg = service.signup_user(
        username=req.username,
        password=req.password,
        full_name=req.full_name,
        programme=req.programme,
        year=req.year,
        bio=req.bio or "",
        skills=req.skills or [],
        avatar_url=avatar_url
    )
    if not ok:
        raise HTTPException(status_code=400, detail=msg)
    user = service.users[req.username.strip().lower()]
    return {"status": "ok", "user": user.to_dict()}

@app.put("/api/users/profile")
def update_profile(req: ProfileUpdateRequest):
    ok = service.update_user_profile(
        req.username, req.full_name, req.programme, req.year, req.bio, req.skills
    )
    if not ok:
        raise HTTPException(status_code=400, detail="Failed to update profile")
    return {"status": "ok", "user": service.users[req.username].to_dict()}


# ---------------------------------------------------------------------
# Feed & Posts (K-Way Max Heap)
# ---------------------------------------------------------------------
def serialize_post(p, current_username: Optional[str] = None) -> Dict[str, Any]:
    author_user = service.users.get(p.author)
    author_dict = author_user.to_dict() if author_user else {
        "username": p.author,
        "full_name": p.author,
        "avatar_url": "",
        "programme": "Student",
        "year": 1
    }
    
    # Threaded comments tree
    threaded_raw = service.get_threaded_comments(p.post_id)
    comments_list = []
    for node, depth in threaded_raw:
        c_user = service.users.get(node.author)
        comments_list.append({
            "comment_id": node.comment_id,
            "post_id": node.post_id,
            "author": node.author,
            "author_name": c_user.full_name if c_user else node.author,
            "author_avatar": c_user.avatar_url if c_user else "",
            "content": node.content,
            "parent_id": node.parent_id,
            "timestamp": node.timestamp,
            "is_deleted": node.is_deleted,
            "depth": depth
        })

    return {
        "post_id": p.post_id,
        "author": p.author,
        "author_info": author_dict,
        "content": p.content,
        "image_url": p.image_url,
        "created_at": p.created_at,
        "likes_count": len(p.likes),
        "liked_by_me": current_username in p.likes if current_username else False,
        "likes": list(p.likes),
        "comments_count": len(p.comments),
        "comments": comments_list
    }

@app.get("/api/feed")
def get_feed(username: Optional[str] = None, limit: int = 50):
    if not username or username.strip().lower() in ("guest", "null", "undefined"):
        # Guest Mode: Return top performing campus posts ranked by engagement (likes * 2 + comments)
        all_posts = list(service.posts.values())
        top_posts = sorted(all_posts, key=lambda p: (len(p.likes) * 2 + len(p.comments), p.created_at), reverse=True)
        return [serialize_post(p, None) for p in top_posts[:limit]]
    posts = service.get_home_feed(username, limit=limit)
    return [serialize_post(p, username) for p in posts]

@app.get("/api/posts/{post_id}")
def get_post_detail(post_id: str, username: Optional[str] = None):
    p = service.posts.get(post_id)
    if not p:
        raise HTTPException(status_code=404, detail="Post not found")
    return serialize_post(p, username)

@app.post("/api/posts")
def create_post(req: PostCreateRequest):
    ok, post, msg = service.create_post(req.author, req.content, req.image_url)
    if not ok or not post:
        raise HTTPException(status_code=400, detail=msg)
    return serialize_post(post, req.author)

@app.delete("/api/posts/{post_id}")
def delete_post(post_id: str, username: str):
    ok, msg = service.delete_post(post_id, username)
    if not ok:
        raise HTTPException(status_code=400, detail=msg)
    return {"status": "ok", "message": msg}

@app.post("/api/posts/{post_id}/like")
def toggle_like(post_id: str, username: str):
    is_liked, count = service.toggle_like(post_id, username)
    return {"is_liked": is_liked, "likes_count": count}

@app.post("/api/posts/{post_id}/comments")
def add_comment(post_id: str, req: CommentCreateRequest):
    ok, node, msg = service.add_comment(post_id, req.author, req.content, req.parent_id)
    if not ok or not node:
        raise HTTPException(status_code=400, detail=msg)
    return {"status": "ok", "comment_id": node.comment_id}


# ---------------------------------------------------------------------
# Graph, Connections, BFS & Recommendations
# ---------------------------------------------------------------------
@app.get("/api/graph/connections/{username}")
def get_connections(username: str):
    conns = service.get_connections(username)
    return [c.to_dict() for c in conns]

@app.get("/api/graph/recommendations/{username}")
def get_recommendations(username: str, limit: int = 6):
    recs = service.get_people_you_may_know(username, limit=limit)
    result = []
    for r in recs:
        result.append({
            "user": r["user"].to_dict(),
            "score": r["score"],
            "mutual_count": r["mutual_count"],
            "mutual_usernames": r["mutual_usernames"]
        })
    return result

@app.get("/api/graph/requests/{username}")
def get_pending_requests(username: str):
    incoming = [u.to_dict() for u in service.get_pending_incoming(username)]
    outgoing = [u.to_dict() for u in service.get_pending_outgoing(username)]
    return {"incoming": incoming, "outgoing": outgoing}

@app.post("/api/graph/requests")
def send_connection_request(req: ConnectionRequest):
    ok, msg = service.send_connection_request(req.sender, req.receiver)
    if not ok:
        raise HTTPException(status_code=400, detail=msg)
    return {"status": "ok", "message": msg}

@app.post("/api/graph/accept")
def accept_connection(req: AcceptRequest):
    ok, msg = service.accept_connection_request(req.receiver, req.sender)
    if not ok:
        raise HTTPException(status_code=400, detail=msg)
    return {"status": "ok", "message": msg}

@app.post("/api/graph/reject")
def reject_connection(req: AcceptRequest):
    ok, msg = service.reject_connection_request(req.receiver, req.sender)
    if not ok:
        raise HTTPException(status_code=400, detail=msg)
    return {"status": "ok", "message": msg}

@app.post("/api/graph/cancel")
def cancel_connection(req: ConnectionRequest):
    ok, msg = service.cancel_connection_request(req.sender, req.receiver)
    if not ok:
        raise HTTPException(status_code=400, detail=msg)
    return {"status": "ok", "message": msg}

@app.delete("/api/graph/connections")
def remove_connection(user_a: str, user_b: str):
    ok, msg = service.remove_connection(user_a, user_b)
    if not ok:
        raise HTTPException(status_code=400, detail=msg)
    return {"status": "ok", "message": msg}

@app.get("/api/graph/path")
def get_shortest_path(source: str, target: str):
    deg, path = service.get_degree_and_shortest_path(source, target)
    path_users = [service.users[u].to_dict() for u in path if u in service.users]
    return {
        "degree": deg,
        "path_usernames": path,
        "path_users": path_users
    }

@app.get("/api/graph/visual")
def get_graph_visual_data():
    """Returns nodes and edges for 2D/3D force graph visualization."""
    nodes = []
    for username, u in service.users.items():
        nodes.append({
            "id": username,
            "label": u.full_name,
            "programme": u.programme,
            "year": u.year,
            "avatar": u.avatar_url,
            "degree": len(service.graph.adj.get(username, set()))
        })
    
    edges = []
    seen = set()
    for u, nbrs in service.graph.adj.items():
        for v in nbrs:
            edge_key = tuple(sorted([u, v]))
            if edge_key not in seen:
                seen.add(edge_key)
                edges.append({"source": edge_key[0], "target": edge_key[1]})
                
    return {"nodes": nodes, "edges": edges}


# ---------------------------------------------------------------------
# Prefix Trie Search & Universal Grep
# ---------------------------------------------------------------------
@app.get("/api/search")
def search_prefix(q: str = Query(..., min_length=1), limit: int = 10):
    matched_users = service.search_users_prefix(q, limit=limit)
    return [u.to_dict() for u in matched_users]


@app.get("/api/search/grep")
def search_grep(q: str = Query(..., min_length=1), limit: int = 30):
    term = q.strip().lower()

    # 1. Match Users
    matched_users = []
    for u in service.users.values():
        score = 0
        if term in u.username.lower(): score += 5
        if term in u.full_name.lower(): score += 4
        if term in u.programme.lower(): score += 3
        if term in (u.bio or "").lower(): score += 2
        if any(term in s.lower() for s in (u.skills or [])): score += 3
        if score > 0:
            matched_users.append((score, u.to_dict()))
    matched_users.sort(key=lambda x: x[0], reverse=True)
    users_out = [m[1] for m in matched_users[:limit]]

    # 2. Match Posts
    matched_posts = []
    for p in service.posts.values():
        score = 0
        if term in p.content.lower(): score += 4
        if term in p.author.lower(): score += 2
        if score > 0:
            matched_posts.append((score, p.created_at, serialize_post(p)))
    matched_posts.sort(key=lambda x: (x[0], x[1]), reverse=True)
    posts_out = [m[2] for m in matched_posts[:limit]]

    # 3. Match Comments
    matched_comments = []
    for p_id, tree in service.comment_trees.items():
        post = service.posts.get(p_id)
        for c in tree.nodes_by_id.values():
            if term in c.content.lower() or term in c.author.lower():
                author_user = service.users.get(c.author)
                matched_comments.append({
                    "comment_id": c.comment_id,
                    "post_id": p_id,
                    "post_snippet": (post.content[:80] + "...") if post else "",
                    "author": c.author,
                    "author_full_name": author_user.full_name if author_user else c.author,
                    "author_avatar": author_user.avatar_url if author_user else None,
                    "content": c.content,
                    "timestamp": c.timestamp,
                    "depth": getattr(c, "depth", 0)
                })
    matched_comments.sort(key=lambda x: x["timestamp"], reverse=True)
    comments_out = matched_comments[:limit]

    return {
        "query": q,
        "total_matches": len(users_out) + len(posts_out) + len(comments_out),
        "users": users_out,
        "posts": posts_out,
        "comments": comments_out
    }


# ---------------------------------------------------------------------
# Communities (DSU)
# ---------------------------------------------------------------------
@app.get("/api/communities")
def get_communities():
    raw_comms = service.get_student_communities()
    enriched = []
    for c in raw_comms:
        hub_user = service.users.get(c["hub_user"])
        members_data = [service.users[m].to_dict() for m in c["members"] if m in service.users]
        enriched.append({
            "size": c["size"],
            "hub_user": hub_user.to_dict() if hub_user else {"username": c["hub_user"]},
            "hub_connections": c["hub_connections"],
            "members": members_data
        })
    return enriched


# ---------------------------------------------------------------------
# Notifications (FIFO Queue)
# ---------------------------------------------------------------------
@app.get("/api/notifications/{username}")
def get_notifications(username: str):
    notifs = service.get_notifications(username)
    return [
        {
            "notif_id": n.notif_id,
            "recipient": n.recipient,
            "sender": n.sender,
            "notif_type": n.notif_type,
            "message": n.message,
            "timestamp": n.timestamp,
            "is_read": n.is_read
        }
        for n in notifs
    ]

@app.post("/api/notifications/{username}/read")
def mark_notifications_read(username: str):
    service.mark_notifications_read(username)
    return {"status": "ok"}


# ---------------------------------------------------------------------
# Undo (LIFO Stack)
# ---------------------------------------------------------------------
@app.get("/api/undo/can-undo")
def can_undo():
    return {"can_undo": service.undo_stack.can_undo()}

@app.post("/api/undo")
def undo_action():
    ok, msg = service.undo_last_action()
    return {"ok": ok, "message": msg}


# ---------------------------------------------------------------------
# DSA Inspector & Stats
# ---------------------------------------------------------------------
@app.get("/api/dsa/stats")
def get_dsa_stats():
    total_edges = sum(len(n) for n in service.graph.adj.values()) // 2
    return {
        "nodes_count": len(service.users),
        "edges_count": total_edges,
        "posts_count": len(service.posts),
        "trie_keys": len(service.users),
        "dsu_clusters_count": len(service.get_student_communities()),
        "undo_stack_size": len(service.undo_stack.stack),
        "adjacency_list": {u: sorted(list(nbrs)) for u, nbrs in service.graph.adj.items()}
    }


# ---------------------------------------------------------------------
# Static Single Page App (Frontend) Serving
# ---------------------------------------------------------------------
DIST_DIR = os.path.join(os.path.dirname(__file__), "frontend", "dist")
if os.path.exists(DIST_DIR):
    app.mount("/assets", StaticFiles(directory=os.path.join(DIST_DIR, "assets")), name="assets")
    if os.path.exists(os.path.join(DIST_DIR, "campus")):
        app.mount("/campus", StaticFiles(directory=os.path.join(DIST_DIR, "campus")), name="campus")

    @app.api_route("/{full_path:path}", methods=["GET", "HEAD"])
    def serve_frontend(full_path: str):
        file_path = os.path.join(DIST_DIR, full_path)
        if full_path and os.path.exists(file_path) and os.path.isfile(file_path):
            return FileResponse(file_path)
        return FileResponse(
            os.path.join(DIST_DIR, "index.html"),
            headers={"Cache-Control": "no-cache, no-store, must-revalidate", "Pragma": "no-cache"}
        )


if __name__ == "__main__":
    import uvicorn
    port = int(os.environ.get("PORT", 8000))
    print("=" * 60)
    print("🚀 Launching ChanakyaLink Full-Stack Platform")
    print(f"👉 Local Web App: http://127.0.0.1:{port}")
    print(f"👉 Interactive API Docs: http://127.0.0.1:{port}/docs")
    print("=" * 60)
    uvicorn.run("server:app", host="0.0.0.0", port=port, reload=False)

