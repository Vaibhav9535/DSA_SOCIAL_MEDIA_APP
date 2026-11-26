"""
engine/comment_tree.py
======================
Hierarchical N-ary Comment Tree for Nested / Threaded Post Discussions.

Each comment is a node in an N-ary tree:
- Top-level comments have parent_id = None.
- Replies point to their parent comment's comment_id.
- Fast O(1) lookup via node index map.
- Pre-order DFS traversal produces structured indentation for UI display.
"""

from typing import List, Dict, Optional, Tuple, Any
import time
import uuid


class CommentNode:
    """Represents a single comment or reply in the discussion tree."""

    def __init__(
        self,
        comment_id: str,
        post_id: str,
        author: str,
        content: str,
        parent_id: Optional[str] = None,
        timestamp: Optional[float] = None,
        is_deleted: bool = False
    ):
        self.comment_id = comment_id
        self.post_id = post_id
        self.author = author
        self.content = content
        self.parent_id = parent_id
        self.timestamp = timestamp if timestamp is not None else time.time()
        self.is_deleted = is_deleted
        # N-ary children list for threaded replies
        self.children: List["CommentNode"] = []

    def to_dict(self) -> Dict[str, Any]:
        return {
            "comment_id": self.comment_id,
            "post_id": self.post_id,
            "author": self.author,
            "content": self.content,
            "parent_id": self.parent_id,
            "timestamp": self.timestamp,
            "is_deleted": self.is_deleted,
        }


class CommentTree:
    """
    Manages the discussion hierarchy for a single post.
    """

    def __init__(self, post_id: str):
        self.post_id = post_id
        self.root_comments: List[CommentNode] = []
        self.nodes_by_id: Dict[str, CommentNode] = {}

    @property
    def nodes(self) -> Dict[str, CommentNode]:
        return self.nodes_by_id

    def add_comment(
        self,
        author: str,
        content: str,
        parent_id: Optional[str] = None,
        comment_id: Optional[str] = None,
        timestamp: Optional[float] = None
    ) -> CommentNode:
        """
        Attaches a comment either as a top-level comment (parent_id is None)
        or as a reply to an existing comment.
        Time Complexity: O(1) using the hash map index.
        """
        if comment_id is None:
            comment_id = str(uuid.uuid4())[:8]

        node = CommentNode(
            comment_id=comment_id,
            post_id=self.post_id,
            author=author,
            content=content,
            parent_id=parent_id,
            timestamp=timestamp
        )

        self.nodes_by_id[comment_id] = node

        if parent_id and parent_id in self.nodes_by_id:
            parent_node = self.nodes_by_id[parent_id]
            parent_node.children.append(node)
        else:
            # Top-level comment
            self.root_comments.append(node)

        return node

    def delete_comment(self, comment_id: str) -> bool:
        """
        Marks comment as deleted. If it has replies, content is replaced with
        '[comment deleted]' to preserve tree structure.
        """
        if comment_id not in self.nodes_by_id:
            return False

        node = self.nodes_by_id[comment_id]
        node.is_deleted = True
        node.content = "[comment deleted by author]"
        return True

    def get_threaded_view(self) -> List[Tuple[CommentNode, int]]:
        """
        Pre-order Depth-First Search (DFS) traversal.
        Yields (CommentNode, depth_level) for indented rendering.
        Depth level 0 = root comments, 1 = direct replies, 2 = nested replies, etc.
        """
        result: List[Tuple[CommentNode, int]] = []

        def _dfs(node: CommentNode, depth: int):
            result.append((node, depth))
            # Sort children chronologically (oldest first for natural conversation flow)
            for child in sorted(node.children, key=lambda c: c.timestamp):
                _dfs(child, depth + 1)

        # Sort root comments chronologically
        for root in sorted(self.root_comments, key=lambda c: c.timestamp):
            _dfs(root, 0)

        return result

    def get_total_count(self) -> int:
        """Returns the total number of comments and replies."""
        return len(self.nodes_by_id)
