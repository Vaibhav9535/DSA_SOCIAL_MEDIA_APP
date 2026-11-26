"""
storage/db.py
=============
SQLite Persistence Layer for ChanakyaLink.

Strictly follows the project requirement:
- Storage only keeps the persistent raw records.
- All graph algorithms, suggestion metrics, degree/BFS paths, feed merges,
  and trie lookups run 100% on in-memory Python data structures.
"""

import sqlite3
import os
from contextlib import contextmanager
from typing import Dict, List, Any, Optional, Tuple, Union
from pathlib import Path
import config


class Database:
    """
    SQLite database wrapper managing schema creation and CRUD persistence.
    """

    def __init__(self, db_path: Optional[Union[str, Path]] = None):
        self.db_path = str(db_path or config.DB_PATH)
        self._init_db()

    @contextmanager
    def _connection(self):
        conn = sqlite3.connect(self.db_path)
        conn.row_factory = sqlite3.Row
        try:
            yield conn
        finally:
            conn.close()

    def _init_db(self) -> None:
        """Creates table schemas if they do not exist."""
        with self._connection() as conn:
            cursor = conn.cursor()

            # 1. Users
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS users (
                    username TEXT PRIMARY KEY,
                    password_hash TEXT NOT NULL,
                    salt TEXT NOT NULL,
                    full_name TEXT NOT NULL,
                    programme TEXT NOT NULL,
                    year INTEGER NOT NULL,
                    bio TEXT,
                    skills TEXT,
                    avatar_url TEXT,
                    created_at REAL NOT NULL
                )
            """)

            # 2. Connections & Pending Requests
            # status = 'accepted' (undirected) or 'pending' (user_a sent to user_b)
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS connections (
                    user_a TEXT NOT NULL,
                    user_b TEXT NOT NULL,
                    status TEXT NOT NULL,
                    created_at REAL NOT NULL,
                    PRIMARY KEY (user_a, user_b, status)
                )
            """)

            # 3. Posts
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS posts (
                    post_id TEXT PRIMARY KEY,
                    author TEXT NOT NULL,
                    content TEXT NOT NULL,
                    image_url TEXT,
                    created_at REAL NOT NULL
                )
            """)

            # 4. Likes
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS post_likes (
                    post_id TEXT NOT NULL,
                    username TEXT NOT NULL,
                    PRIMARY KEY (post_id, username)
                )
            """)

            # 5. Comments & Threaded Replies
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS comments (
                    comment_id TEXT PRIMARY KEY,
                    post_id TEXT NOT NULL,
                    author TEXT NOT NULL,
                    content TEXT NOT NULL,
                    parent_id TEXT,
                    created_at REAL NOT NULL,
                    is_deleted INTEGER DEFAULT 0
                )
            """)

            # 6. Notifications
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS notifications (
                    notif_id TEXT PRIMARY KEY,
                    recipient TEXT NOT NULL,
                    sender TEXT NOT NULL,
                    notif_type TEXT NOT NULL,
                    message TEXT NOT NULL,
                    created_at REAL NOT NULL,
                    is_read INTEGER DEFAULT 0
                )
            """)

            conn.commit()

    # ---------------------------------------------------------
    # Bulk Fetch for In-Memory Hydration
    # ---------------------------------------------------------

    def load_all_users(self) -> List[Dict[str, Any]]:
        with self._connection() as conn:
            cursor = conn.cursor()
            cursor.execute("SELECT * FROM users")
            return [dict(row) for row in cursor.fetchall()]

    def load_all_connections(self) -> List[Dict[str, Any]]:
        with self._connection() as conn:
            cursor = conn.cursor()
            cursor.execute("SELECT * FROM connections")
            return [dict(row) for row in cursor.fetchall()]

    def load_all_posts(self) -> List[Dict[str, Any]]:
        with self._connection() as conn:
            cursor = conn.cursor()
            cursor.execute("SELECT * FROM posts ORDER BY created_at DESC")
            return [dict(row) for row in cursor.fetchall()]

    def load_all_likes(self) -> List[Dict[str, Any]]:
        with self._connection() as conn:
            cursor = conn.cursor()
            cursor.execute("SELECT * FROM post_likes")
            return [dict(row) for row in cursor.fetchall()]

    def load_all_comments(self) -> List[Dict[str, Any]]:
        with self._connection() as conn:
            cursor = conn.cursor()
            cursor.execute("SELECT * FROM comments ORDER BY created_at ASC")
            return [dict(row) for row in cursor.fetchall()]

    def load_all_notifications(self) -> List[Dict[str, Any]]:
        with self._connection() as conn:
            cursor = conn.cursor()
            cursor.execute("SELECT * FROM notifications ORDER BY created_at ASC")
            return [dict(row) for row in cursor.fetchall()]

    # ---------------------------------------------------------
    # Sync Mutations to SQLite
    # ---------------------------------------------------------

    def insert_user(self, user_dict: Dict[str, Any]) -> None:
        with self._connection() as conn:
            cursor = conn.cursor()
            cursor.execute("""
                INSERT OR REPLACE INTO users
                (username, password_hash, salt, full_name, programme, year, bio, skills, avatar_url, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, (
                user_dict["username"],
                user_dict["password_hash"],
                user_dict["salt"],
                user_dict["full_name"],
                user_dict["programme"],
                user_dict["year"],
                user_dict.get("bio", ""),
                user_dict.get("skills", ""),
                user_dict.get("avatar_url", ""),
                user_dict["created_at"]
            ))
            conn.commit()

    def update_user_profile(self, username: str, full_name: str, programme: str, year: int, bio: str, skills: str) -> None:
        with self._connection() as conn:
            cursor = conn.cursor()
            cursor.execute("""
                UPDATE users
                SET full_name = ?, programme = ?, year = ?, bio = ?, skills = ?
                WHERE username = ?
            """, (full_name, programme, year, bio, skills, username))
            conn.commit()

    def insert_pending_request(self, sender: str, receiver: str, created_at: float) -> None:
        with self._connection() as conn:
            cursor = conn.cursor()
            cursor.execute("""
                INSERT OR REPLACE INTO connections (user_a, user_b, status, created_at)
                VALUES (?, ?, 'pending', ?)
            """, (sender, receiver, created_at))
            conn.commit()

    def delete_pending_request(self, sender: str, receiver: str) -> None:
        with self._connection() as conn:
            cursor = conn.cursor()
            cursor.execute("""
                DELETE FROM connections
                WHERE user_a = ? AND user_b = ? AND status = 'pending'
            """, (sender, receiver))
            conn.commit()

    def insert_accepted_connection(self, u: str, v: str, created_at: float) -> None:
        with self._connection() as conn:
            cursor = conn.cursor()
            u_min, v_max = min(u, v), max(u, v)
            cursor.execute("""
                INSERT OR REPLACE INTO connections (user_a, user_b, status, created_at)
                VALUES (?, ?, 'accepted', ?)
            """, (u_min, v_max, created_at))
            cursor.execute("""
                DELETE FROM connections
                WHERE status = 'pending' AND ((user_a = ? AND user_b = ?) OR (user_a = ? AND user_b = ?))
            """, (u, v, v, u))
            conn.commit()

    def delete_connection(self, u: str, v: str) -> None:
        with self._connection() as conn:
            cursor = conn.cursor()
            u_min, v_max = min(u, v), max(u, v)
            cursor.execute("""
                DELETE FROM connections
                WHERE user_a = ? AND user_b = ? AND status = 'accepted'
            """, (u_min, v_max))
            conn.commit()

    def insert_post(self, post_id: str, author: str, content: str, image_url: Optional[str], created_at: float) -> None:
        with self._connection() as conn:
            cursor = conn.cursor()
            cursor.execute("""
                INSERT INTO posts (post_id, author, content, image_url, created_at)
                VALUES (?, ?, ?, ?, ?)
            """, (post_id, author, content, image_url, created_at))
            conn.commit()

    def delete_post(self, post_id: str) -> None:
        with self._connection() as conn:
            cursor = conn.cursor()
            cursor.execute("DELETE FROM posts WHERE post_id = ?", (post_id,))
            cursor.execute("DELETE FROM post_likes WHERE post_id = ?", (post_id,))
            cursor.execute("DELETE FROM comments WHERE post_id = ?", (post_id,))
            conn.commit()

    def insert_like(self, post_id: str, username: str) -> None:
        with self._connection() as conn:
            cursor = conn.cursor()
            cursor.execute("""
                INSERT OR IGNORE INTO post_likes (post_id, username)
                VALUES (?, ?)
            """, (post_id, username))
            conn.commit()

    def delete_like(self, post_id: str, username: str) -> None:
        with self._connection() as conn:
            cursor = conn.cursor()
            cursor.execute("""
                DELETE FROM post_likes WHERE post_id = ? AND username = ?
            """, (post_id, username))
            conn.commit()

    def insert_comment(self, comment_id: str, post_id: str, author: str, content: str, parent_id: Optional[str], created_at: float) -> None:
        with self._connection() as conn:
            cursor = conn.cursor()
            cursor.execute("""
                INSERT INTO comments (comment_id, post_id, author, content, parent_id, created_at, is_deleted)
                VALUES (?, ?, ?, ?, ?, ?, 0)
            """, (comment_id, post_id, author, content, parent_id, created_at))
            conn.commit()

    def mark_comment_deleted(self, comment_id: str) -> None:
        with self._connection() as conn:
            cursor = conn.cursor()
            cursor.execute("""
                UPDATE comments SET is_deleted = 1, content = '[comment deleted by author]'
                WHERE comment_id = ?
            """, (comment_id,))
            conn.commit()

    def insert_notification(self, notif_id: str, recipient: str, sender: str, notif_type: str, message: str, created_at: float) -> None:
        with self._connection() as conn:
            cursor = conn.cursor()
            cursor.execute("""
                INSERT INTO notifications (notif_id, recipient, sender, notif_type, message, created_at, is_read)
                VALUES (?, ?, ?, ?, ?, ?, 0)
            """, (notif_id, recipient, sender, notif_type, message, created_at))
            conn.commit()

    def mark_notification_read(self, notif_id: str) -> None:
        with self._connection() as conn:
            cursor = conn.cursor()
            cursor.execute("UPDATE notifications SET is_read = 1 WHERE notif_id = ?", (notif_id,))
            conn.commit()

    def clear_all_data(self) -> None:
        """Utility for test suites or resets."""
        with self._connection() as conn:
            cursor = conn.cursor()
            cursor.execute("DELETE FROM notifications")
            cursor.execute("DELETE FROM comments")
            cursor.execute("DELETE FROM post_likes")
            cursor.execute("DELETE FROM posts")
            cursor.execute("DELETE FROM connections")
            cursor.execute("DELETE FROM users")
            conn.commit()
