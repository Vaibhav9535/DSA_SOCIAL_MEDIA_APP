"""
services/network_service.py
===========================
The Core Coordination Service of ChanakyaLink.

Holds all in-memory Data Structures:
- SocialGraph (Adjacency Lists, BFS degree/paths, Jaccard similarity)
- UserTrie (Prefix Autocomplete Search)
- BinaryHeap / KWayFeedMerger (Chronological k-way merge of connection timelines)
- TrendingPostsRanker (Max-Heap engagement ranking)
- CommentTree (Threaded N-ary comments)
- CustomQueue (FIFO Notifications and Request queues)
- UndoStack / NavigationStack (LIFO undo and back navigation)
- DisjointSetUnion (Community and Cluster detection)
- Hash Tables (Dicts for O(1) user and post record access)

Database acts purely as persistence on startup/shutdown/writes.
All graph and search logic executes 100% in-memory on our custom data structures.
"""

from typing import Dict, List, Set, Optional, Tuple, Any, Union
from pathlib import Path
import time
import uuid
import hashlib
import secrets

import config
from engine.graph import SocialGraph
from engine.trie import UserTrie
from engine.heap import KWayFeedMerger, TrendingPostsRanker
from engine.comment_tree import CommentTree, CommentNode
from engine.queue_ds import CustomQueue, Notification
from engine.stack_ds import UndoStack, NavigationStack
from engine.dsu import CommunityDetector
from storage.db import Database


class AuthService:
    """Handles secure password hashing, salting, and cryptographic verification."""

    ITERATIONS = 100_000

    @classmethod
    def hash_password(cls, password: str, salt: str = None) -> Tuple[str, str]:
        if salt is None:
            salt = secrets.token_hex(16)
        key = hashlib.pbkdf2_hmac(
            "sha256",
            password.encode("utf-8"),
            salt.encode("utf-8"),
            cls.ITERATIONS
        )
        return key.hex(), salt

    @classmethod
    def verify_password(cls, plain_password: str, salt: str, stored_hash: str) -> bool:
        derived_hash, _ = cls.hash_password(plain_password, salt=salt)
        return secrets.compare_digest(derived_hash, stored_hash)


class User:
    """In-memory User Entity."""

    def __init__(
        self,
        username: str,
        password_hash: str,
        salt: str,
        full_name: str,
        programme: str,
        year: int,
        bio: str = "",
        skills: Optional[List[str]] = None,
        avatar_url: str = "",
        created_at: Optional[float] = None
    ):
        self.username = username
        self.password_hash = password_hash
        self.salt = salt
        self.full_name = full_name
        self.programme = programme
        self.year = year
        self.bio = bio
        self.skills = skills or []
        self.avatar_url = avatar_url or f"https://api.dicebear.com/7.x/bottts/svg?seed={username}"
        self.created_at = created_at if created_at is not None else time.time()

    def to_dict(self) -> Dict[str, Any]:
        return {
            "username": self.username,
            "password_hash": self.password_hash,
            "salt": self.salt,
            "full_name": self.full_name,
            "programme": self.programme,
            "year": self.year,
            "bio": self.bio,
            "skills": ", ".join(self.skills) if isinstance(self.skills, list) else self.skills,
            "avatar_url": self.avatar_url,
            "created_at": self.created_at,
        }


class Post:
    """In-memory Post Entity."""

    def __init__(
        self,
        post_id: str,
        author: str,
        content: str,
        image_url: Optional[str] = None,
        created_at: Optional[float] = None
    ):
        self.post_id = post_id
        self.author = author
        self.content = content
        self.image_url = image_url
        self.created_at = created_at if created_at is not None else time.time()
        self.timestamp = self.created_at  # Alias for heap merger
        self.likes: Set[str] = set()
        self.comments: List[Any] = []  # References to loaded comments

    def to_dict(self) -> Dict[str, Any]:
        return {
            "post_id": self.post_id,
            "author": self.author,
            "content": self.content,
            "image_url": self.image_url,
            "created_at": self.created_at,
            "likes_count": len(self.likes),
            "comments_count": len(self.comments),
        }


class NetworkService:
    """Central engine managing in-memory DSA state and persistent syncing."""

    def __init__(self, db_path: Optional[Union[str, Path]] = None):
        self.db = Database(db_path or config.DB_PATH)

        # In-Memory Core Data Structures
        self.graph = SocialGraph()
        self.trie = UserTrie()
        self.users: Dict[str, User] = {}
        self.posts: Dict[str, Post] = {}
        self.user_posts: Dict[str, List[Post]] = {}
        self.comment_trees: Dict[str, CommentTree] = {}
        self.notification_queues: Dict[str, CustomQueue] = {}
        self.undo_stack = UndoStack()
        self.nav_stack = NavigationStack()

        # Hydrate in-memory state from database
        self._hydrate_from_db()

    def _hydrate_from_db(self) -> None:
        """
        Loads all raw persistent records from SQLite into the custom
        in-memory data structures on startup.
        """
        # 1. Hydrate Users
        user_rows = self.db.load_all_users()
        for row in user_rows:
            skills_list = [s.strip() for s in row["skills"].split(",") if s.strip()] if row["skills"] else []
            user = User(
                username=row["username"],
                password_hash=row["password_hash"],
                salt=row["salt"],
                full_name=row["full_name"],
                programme=row["programme"],
                year=row["year"],
                bio=row["bio"] or "",
                skills=skills_list,
                avatar_url=row["avatar_url"],
                created_at=row["created_at"]
            )
            self.users[user.username] = user
            self.graph.add_user(user.username)
            self.trie.index_user(user.username, user.full_name, user.skills)
            self.user_posts[user.username] = []
            self.notification_queues[user.username] = CustomQueue()

        # 2. Hydrate Connections & Pending Requests into SocialGraph
        conn_rows = self.db.load_all_connections()
        for row in conn_rows:
            u, v, status = row["user_a"], row["user_b"], row["status"]
            self.graph.add_user(u)
            self.graph.add_user(v)
            if status == "accepted":
                self.graph.adj[u].add(v)
                self.graph.adj[v].add(u)
            elif status == "pending":
                self.graph.pending_outgoing[u].add(v)
                self.graph.pending_incoming[v].add(u)

        # 3. Hydrate Posts
        post_rows = self.db.load_all_posts()
        for row in post_rows:
            post = Post(
                post_id=row["post_id"],
                author=row["author"],
                content=row["content"],
                image_url=row["image_url"],
                created_at=row["created_at"]
            )
            self.posts[post.post_id] = post
            if post.author not in self.user_posts:
                self.user_posts[post.author] = []
            self.user_posts[post.author].append(post)
            self.comment_trees[post.post_id] = CommentTree(post.post_id)

        # Sort each user's post list newest first for the k-way heap merger
        for u in self.user_posts:
            self.user_posts[u].sort(key=lambda p: p.created_at, reverse=True)

        # 4. Hydrate Likes
        like_rows = self.db.load_all_likes()
        for row in like_rows:
            p_id, u_name = row["post_id"], row["username"]
            if p_id in self.posts:
                self.posts[p_id].likes.add(u_name)

        # 5. Hydrate Comments into CommentTree
        comment_rows = self.db.load_all_comments()
        for row in comment_rows:
            p_id = row["post_id"]
            if p_id not in self.comment_trees:
                self.comment_trees[p_id] = CommentTree(p_id)

            tree = self.comment_trees[p_id]
            node = tree.add_comment(
                author=row["author"],
                content=row["content"],
                parent_id=row["parent_id"],
                comment_id=row["comment_id"],
                timestamp=row["created_at"]
            )
            if row["is_deleted"]:
                node.is_deleted = True
                node.content = "[comment deleted by author]"
            if p_id in self.posts:
                self.posts[p_id].comments.append(node)

        # 6. Hydrate Notifications into FIFO Queues
        notif_rows = self.db.load_all_notifications()
        for row in notif_rows:
            notif = Notification(
                notif_id=row["notif_id"],
                recipient=row["recipient"],
                sender=row["sender"],
                notif_type=row["notif_type"],
                message=row["message"],
                timestamp=row["created_at"],
                is_read=bool(row["is_read"])
            )
            if notif.recipient not in self.notification_queues:
                self.notification_queues[notif.recipient] = CustomQueue()
            self.notification_queues[notif.recipient].enqueue(notif)

    # =========================================================
    # Part 1: Accounts & Authentication
    # =========================================================

    def signup_user(
        self,
        username: str,
        password: str,
        full_name: str,
        programme: str,
        year: int,
        bio: str = "",
        skills: Optional[List[str]] = None,
        avatar_url: str = ""
    ) -> Tuple[bool, str]:
        """Registers a new student account."""
        username = username.strip().lower()
        if not username or not password:
            return False, "Username and password cannot be empty."

        if username in self.users:
            return False, f"Username '{username}' is already taken."

        pwd_hash, salt = AuthService.hash_password(password)
        skills = skills or []

        user = User(
            username=username,
            password_hash=pwd_hash,
            salt=salt,
            full_name=full_name,
            programme=programme,
            year=year,
            bio=bio,
            skills=skills,
            avatar_url=avatar_url,
            created_at=time.time()
        )

        # 1. Update in-memory state
        self.users[username] = user
        self.graph.add_user(username)
        self.trie.index_user(username, full_name, skills)
        self.user_posts[username] = []
        self.notification_queues[username] = CustomQueue()

        # 2. Persist to DB
        self.db.insert_user(user.to_dict())
        return True, "Account registered successfully."

    def login_user(self, username: str, password: str) -> Tuple[bool, Optional[User], str]:
        """Authenticates user with constant-time password hash check."""
        username = username.strip().lower()
        if username not in self.users:
            return False, None, "User not found."

        user = self.users[username]
        if not AuthService.verify_password(password, user.salt, user.password_hash):
            return False, None, "Incorrect password."

        return True, user, "Login successful."

    def get_user_profile(self, username: str) -> Optional[User]:
        return self.users.get(username)

    def update_user_profile(
        self,
        username: str,
        full_name: str,
        programme: str,
        year: int,
        bio: str,
        skills: List[str]
    ) -> bool:
        if username not in self.users:
            return False

        user = self.users[username]
        user.full_name = full_name
        user.programme = programme
        user.year = year
        user.bio = bio
        user.skills = skills

        # Re-index into Trie
        self.trie.index_user(username, full_name, skills)

        # Persist
        skills_str = ", ".join(skills)
        self.db.update_user_profile(username, full_name, programme, year, bio, skills_str)
        return True

    # =========================================================
    # Part 2: Connections & Graph Algorithms
    # =========================================================

    def send_connection_request(self, sender: str, receiver: str) -> Tuple[bool, str]:
        """Sends a connection request (directed pending edge)."""
        if sender == receiver:
            return False, "You cannot send a connection request to yourself."
        if receiver not in self.users:
            return False, "Target student does not exist."

        if self.graph.are_connected(sender, receiver):
            return False, "You are already connected."
        if self.graph.has_pending_request(sender, receiver):
            return False, "Request already pending."

        success = self.graph.send_request(sender, receiver)
        if not success:
            return False, "Failed to send request."

        now = time.time()
        self.db.insert_pending_request(sender, receiver, now)

        # Record on undo stack
        self.undo_stack.record_action("send_request", {"sender": sender, "receiver": receiver})

        # Add notification for receiver
        self._add_notification(
            recipient=receiver,
            sender=sender,
            notif_type="request",
            message=f"{self.users[sender].full_name} (@{sender}) sent you a connection request."
        )

        return True, f"Connection request sent to @{receiver}."

    def accept_connection_request(self, receiver: str, sender: str) -> Tuple[bool, str]:
        """Accepts a pending connection request, creating an undirected edge."""
        if not self.graph.has_pending_request(sender, receiver):
            return False, "No pending request from this user."

        success = self.graph.accept_request(receiver=receiver, sender=sender)
        if not success:
            return False, "Could not accept request."

        now = time.time()
        self.db.insert_accepted_connection(receiver, sender, now)

        # Add notification for sender
        self._add_notification(
            recipient=sender,
            sender=receiver,
            notif_type="accepted",
            message=f"{self.users[receiver].full_name} (@{receiver}) accepted your connection request!"
        )

        return True, f"You are now connected with @{sender}."

    def reject_connection_request(self, receiver: str, sender: str) -> Tuple[bool, str]:
        """Rejects a pending connection request."""
        success = self.graph.reject_request(receiver=receiver, sender=sender)
        if not success:
            return False, "No such request found."

        self.db.delete_pending_request(sender, receiver)
        return True, f"Declined connection request from @{sender}."

    def cancel_connection_request(self, sender: str, receiver: str) -> Tuple[bool, str]:
        """Cancels an outgoing connection request."""
        success = self.graph.cancel_request(sender=sender, receiver=receiver)
        if not success:
            return False, "No pending request found."

        self.db.delete_pending_request(sender, receiver)
        return True, f"Cancelled connection request to @{receiver}."

    def remove_connection(self, u: str, v: str) -> Tuple[bool, str]:
        """Removes an active connection."""
        success = self.graph.remove_connection(u, v)
        if not success:
            return False, "No connection exists between these users."

        self.db.delete_connection(u, v)
        return True, f"Removed connection with @{v}."

    def get_connections(self, username: str) -> List[User]:
        """Returns User objects for all connections of a student."""
        usernames = self.graph.get_connections(username)
        return [self.users[u] for u in usernames if u in self.users]

    def get_pending_incoming(self, username: str) -> List[User]:
        """Returns users who sent connection requests to this user."""
        senders = sorted(list(self.graph.pending_incoming.get(username, set())))
        return [self.users[s] for s in senders if s in self.users]

    def get_pending_outgoing(self, username: str) -> List[User]:
        """Returns users to whom this user has sent pending requests."""
        receivers = sorted(list(self.graph.pending_outgoing.get(username, set())))
        return [self.users[r] for r in receivers if r in self.users]

    def get_mutual_connections(self, u: str, v: str) -> List[User]:
        """Computes mutual connections using set intersection."""
        mutual_usernames = self.graph.get_mutual_connections(u, v)
        return [self.users[m] for m in mutual_usernames if m in self.users]

    def get_degree_and_shortest_path(self, source: str, target: str) -> Tuple[Optional[int], List[str]]:
        """
        Calculates degree of connection and the shortest chain using BFS.
        """
        return self.graph.get_degree_and_shortest_path(source, target)

    def get_people_you_may_know(
        self,
        username: str,
        limit: int = 6,
        metric: str = "jaccard"
    ) -> List[Dict[str, Any]]:
        """
        Returns ranked list of candidate users using Jaccard Similarity / Katz score.
        """
        raw_recs = self.graph.recommend_people_you_may_know(username, limit=limit, metric=metric)
        results = []
        for cand_username, score, mutuals in raw_recs:
            if cand_username in self.users:
                cand_user = self.users[cand_username]
                results.append({
                    "user": cand_user,
                    "score": round(score, 3),
                    "mutual_count": len(mutuals),
                    "mutual_usernames": mutuals
                })
        return results

    # =========================================================
    # Part 3: Posts & Feed (Heap Merge & Trending)
    # =========================================================

    def create_post(
        self,
        author: str,
        content: str,
        image_url: Optional[str] = None
    ) -> Tuple[bool, Optional[Post], str]:
        """Creates a new text/image post."""
        if not content.strip() and not image_url:
            return False, None, "Post cannot be empty."

        post_id = str(uuid.uuid4())[:8]
        now = time.time()
        post = Post(post_id=post_id, author=author, content=content, image_url=image_url, created_at=now)

        # In-memory update
        self.posts[post_id] = post
        if author not in self.user_posts:
            self.user_posts[author] = []
        # Prepend to user's post list
        self.user_posts[author].insert(0, post)
        self.comment_trees[post_id] = CommentTree(post_id)

        # Sync to DB
        self.db.insert_post(post_id, author, content, image_url, now)

        # Record on undo stack
        self.undo_stack.record_action("create_post", {"post_id": post_id, "author": author})

        return True, post, "Post published successfully."

    def delete_post(self, post_id: str, requester: str) -> Tuple[bool, str]:
        """Deletes own post."""
        if post_id not in self.posts:
            return False, "Post not found."

        post = self.posts[post_id]
        if post.author != requester:
            return False, "You can only delete your own posts."

        # Keep copy for undo
        self.undo_stack.record_action("delete_post", {
            "post_id": post.post_id,
            "author": post.author,
            "content": post.content,
            "image_url": post.image_url,
            "created_at": post.created_at,
            "likes": list(post.likes)
        })

        # Remove from memory
        del self.posts[post_id]
        if post in self.user_posts.get(post.author, []):
            self.user_posts[post.author].remove(post)
        if post_id in self.comment_trees:
            del self.comment_trees[post_id]

        # Sync to DB
        self.db.delete_post(post_id)
        return True, "Post deleted successfully."

    def get_user_posts(self, username: str) -> List[Post]:
        """Returns all posts authored by a user, newest first."""
        return self.user_posts.get(username, [])

    def get_home_feed(self, username: str, limit: int = 50) -> List[Post]:
        """
        Generates home feed of posts from the user and their connections
        merged in reverse chronological order using the K-Way Max-Heap Merger.
        """
        connections = self.graph.get_connections(username)
        feed_sources = set(connections)
        feed_sources.add(username)  # Include own posts

        # Build map: { user: sorted_posts_list }
        user_posts_map = {}
        for u in feed_sources:
            posts = self.user_posts.get(u, [])
            if posts:
                user_posts_map[u] = posts

        # Perform k-way heap merge
        return KWayFeedMerger.merge_feeds(user_posts_map, limit=limit)

    def get_trending_posts(self, username: Optional[str] = None, limit: int = 5) -> List[Tuple[float, Post]]:
        """
        Returns trending posts among connections (or network-wide) using Max-Heap ranker.
        """
        candidate_posts: List[Post] = []
        if username and username in self.users:
            connections = set(self.graph.get_connections(username))
            connections.add(username)
            for u in connections:
                candidate_posts.extend(self.user_posts.get(u, []))
        else:
            candidate_posts = list(self.posts.values())

        return TrendingPostsRanker.get_top_trending(candidate_posts, limit=limit)

    def toggle_like(self, post_id: str, username: str) -> Tuple[bool, int]:
        """Toggles like on a post. Returns (is_liked, total_likes)."""
        if post_id not in self.posts:
            return False, 0

        post = self.posts[post_id]
        if username in post.likes:
            post.likes.remove(username)
            self.db.delete_like(post_id, username)
            return False, len(post.likes)
        else:
            post.likes.add(username)
            self.db.insert_like(post_id, username)

            # Notify author if not liking own post
            if post.author != username:
                self._add_notification(
                    recipient=post.author,
                    sender=username,
                    notif_type="like",
                    message=f"{self.users[username].full_name} (@{username}) liked your post."
                )
            return True, len(post.likes)

    # =========================================================
    # Enhancements: Threaded Comments & Discussion Tree
    # =========================================================

    def add_comment(
        self,
        post_id: str,
        author: str,
        content: str,
        parent_id: Optional[str] = None
    ) -> Tuple[bool, Optional[CommentNode], str]:
        """Adds a top-level comment or nested reply using CommentTree."""
        if not content.strip():
            return False, None, "Comment cannot be empty."
        if post_id not in self.posts:
            return False, None, "Post does not exist."

        if post_id not in self.comment_trees:
            self.comment_trees[post_id] = CommentTree(post_id)

        tree = self.comment_trees[post_id]
        comment_id = str(uuid.uuid4())[:8]
        now = time.time()

        node = tree.add_comment(
            author=author,
            content=content,
            parent_id=parent_id,
            comment_id=comment_id,
            timestamp=now
        )
        self.posts[post_id].comments.append(node)

        # Sync to DB
        self.db.insert_comment(comment_id, post_id, author, content, parent_id, now)

        # Notify post author or parent comment author
        post = self.posts[post_id]
        if parent_id and parent_id in tree.nodes_by_id:
            parent_node = tree.nodes_by_id[parent_id]
            if parent_node.author != author:
                self._add_notification(
                    recipient=parent_node.author,
                    sender=author,
                    notif_type="comment",
                    message=f"{self.users[author].full_name} replied to your comment on post {post_id[:6]}."
                )
        elif post.author != author:
            self._add_notification(
                recipient=post.author,
                sender=author,
                notif_type="comment",
                message=f"{self.users[author].full_name} commented on your post."
            )

        return True, node, "Comment posted."

    def delete_comment(self, post_id: str, comment_id: str, requester: str) -> bool:
        """Deletes comment or masks it if it has children in the tree."""
        if post_id not in self.comment_trees:
            return False

        tree = self.comment_trees[post_id]
        if comment_id not in tree.nodes_by_id:
            return False

        node = tree.nodes_by_id[comment_id]
        if node.author != requester:
            return False

        tree.delete_comment(comment_id)
        self.db.mark_comment_deleted(comment_id)
        return True

    def get_threaded_comments(self, post_id: str) -> List[Tuple[CommentNode, int]]:
        """Returns (comment_node, depth) via pre-order DFS tree traversal."""
        if post_id not in self.comment_trees:
            return []
        return self.comment_trees[post_id].get_threaded_view()

    # =========================================================
    # Part 4: Prefix Autocomplete Search (Trie)
    # =========================================================

    def search_users_prefix(self, prefix: str, limit: int = 8) -> List[User]:
        """
        Fast prefix autocomplete using Trie data structure.
        """
        usernames = self.trie.search_prefix(prefix, limit=limit)
        return [self.users[u] for u in usernames if u in self.users]

    # =========================================================
    # Enhancement: Student Communities (DSU)
    # =========================================================

    def get_student_communities(self) -> List[Dict[str, Any]]:
        """
        Partitions the social network into clusters using Disjoint Set Union.
        """
        return CommunityDetector.detect_communities(self.graph.adj)

    # =========================================================
    # Enhancements: Notifications Queue & Undo Stack
    # =========================================================

    def _add_notification(self, recipient: str, sender: str, notif_type: str, message: str) -> None:
        """Enqueues a notification into the user's FIFO queue and persists it."""
        notif_id = str(uuid.uuid4())[:8]
        now = time.time()
        notif = Notification(notif_id, recipient, sender, notif_type, message, now, is_read=False)

        if recipient not in self.notification_queues:
            self.notification_queues[recipient] = CustomQueue()

        self.notification_queues[recipient].enqueue(notif)
        self.db.insert_notification(notif_id, recipient, sender, notif_type, message, now)

    def get_notifications(self, username: str) -> List[Notification]:
        """Returns all queued notifications for user."""
        queue = self.notification_queues.get(username)
        if not queue:
            return []
        # Return newest first for display
        return list(reversed(queue.to_list()))

    def mark_notifications_read(self, username: str) -> None:
        queue = self.notification_queues.get(username)
        if not queue:
            return
        for notif in queue.to_list():
            if not notif.is_read:
                notif.is_read = True
                self.db.mark_notification_read(notif.notif_id)

    def undo_last_action(self) -> Tuple[bool, str]:
        """Undoes the most recent action on the UndoStack."""
        action = self.undo_stack.pop_action()
        if not action:
            return False, "Nothing to undo."

        if action.action_type == "send_request":
            sender = action.payload["sender"]
            receiver = action.payload["receiver"]
            self.graph.cancel_request(sender, receiver)
            self.db.delete_pending_request(sender, receiver)
            return True, f"Undid connection request to @{receiver}."

        elif action.action_type == "create_post":
            post_id = action.payload["post_id"]
            author = action.payload["author"]
            if post_id in self.posts:
                post = self.posts[post_id]
                del self.posts[post_id]
                if post in self.user_posts.get(author, []):
                    self.user_posts[author].remove(post)
                self.db.delete_post(post_id)
            return True, "Undid post publication."

        elif action.action_type == "delete_post":
            p_data = action.payload
            post = Post(
                post_id=p_data["post_id"],
                author=p_data["author"],
                content=p_data["content"],
                image_url=p_data["image_url"],
                created_at=p_data["created_at"]
            )
            for liker in p_data.get("likes", []):
                post.likes.add(liker)
            self.posts[post.post_id] = post
            if post.author not in self.user_posts:
                self.user_posts[post.author] = []
            self.user_posts[post.author].insert(0, post)
            self.comment_trees[post.post_id] = CommentTree(post.post_id)
            self.db.insert_post(post.post_id, post.author, post.content, post.image_url, post.created_at)
            return True, "Restored deleted post."

        return False, "Unknown undo operation."
