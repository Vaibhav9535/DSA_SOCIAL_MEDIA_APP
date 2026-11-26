"""
engine/heap.py
==============
Binary Heap Data Structure and Multi-way Merge Algorithms.

Implements:
1. Custom Binary Heap (MaxHeap / MinHeap) with 1-based or 0-based array representation,
   heapify-up (_sift_up) and heapify-down (_sift_down).
2. K-Way Feed Merger:
   Merges k connections' individual chronological post streams in O(N log k) time.
3. Trending Posts Ranker:
   Ranks posts by popularity and engagement using a Max Heap.
"""

from typing import List, Tuple, Any, Optional, Dict
import time


class BinaryHeap:
    """
    Array-backed Binary Heap implementation from first principles.
    Supports custom comparator key function and either min or max mode.
    """

    def __init__(self, is_max: bool = True):
        self.data: List[Any] = []
        self.is_max = is_max

    def _compare(self, a: Any, b: Any) -> bool:
        """
        Returns True if element `a` has higher priority than `b`.
        For MaxHeap: a > b
        For MinHeap: a < b
        """
        if self.is_max:
            return a > b
        return a < b

    def _parent(self, i: int) -> int:
        return (i - 1) // 2

    def _left_child(self, i: int) -> int:
        return 2 * i + 1

    def _right_child(self, i: int) -> int:
        return 2 * i + 2

    def _sift_up(self, i: int) -> None:
        """Restores heap invariant upward from index i."""
        while i > 0:
            parent = self._parent(i)
            if self._compare(self.data[i], self.data[parent]):
                self.data[i], self.data[parent] = self.data[parent], self.data[i]
                i = parent
            else:
                break

    def _sift_down(self, i: int) -> None:
        """Restores heap invariant downward from index i."""
        size = len(self.data)
        while True:
            target = i
            left = self._left_child(i)
            right = self._right_child(i)

            if left < size and self._compare(self.data[left], self.data[target]):
                target = left
            if right < size and self._compare(self.data[right], self.data[target]):
                target = right

            if target != i:
                self.data[i], self.data[target] = self.data[target], self.data[i]
                i = target
            else:
                break

    def push(self, item: Any) -> None:
        """Inserts an element into the heap. O(log N)"""
        self.data.append(item)
        self._sift_up(len(self.data) - 1)

    def pop(self) -> Any:
        """Removes and returns the root (highest priority) element. O(log N)"""
        if not self.data:
            raise IndexError("pop from empty heap")

        root = self.data[0]
        last_item = self.data.pop()
        if self.data:
            self.data[0] = last_item
            self._sift_down(0)
        return root

    def peek(self) -> Optional[Any]:
        """Returns the root element without removing it. O(1)"""
        return self.data[0] if self.data else None

    def __len__(self) -> int:
        return len(self.data)

    def is_empty(self) -> bool:
        return len(self.data) == 0


class KWayFeedMerger:
    """
    Chronological Home Feed Generator.

    Given k connected users, each having a chronologically ordered list of posts
    (from newest to oldest), this class performs a k-way merge using a Max-Heap.

    Time Complexity:
    - Heap initialization with heads of k lists: O(k)
    - Extracting M posts: O(M * log k)
    - Total Time: O(k + M log k), significantly faster than naive sorting O(N log N).
    """

    @staticmethod
    def merge_feeds(user_posts_map: Dict[str, List[Any]], limit: int = 50) -> List[Any]:
        """
        user_posts_map: { username: [post_0, post_1, ... sorted newest to oldest] }
        Returns a single merged list of posts in reverse-chronological order (newest first).
        """
        # Store items as (timestamp, unique_tie_breaker, username, index, post)
        heap = BinaryHeap(is_max=True)
        tie_breaker = 0

        # Push the first (newest) post of each connection into the heap
        for username, posts in user_posts_map.items():
            if posts:
                # Highest timestamp has highest priority in MaxHeap
                post = posts[0]
                heap.push((post.timestamp, tie_breaker, username, 0, post))
                tie_breaker += 1

        merged_feed = []
        while not heap.is_empty() and len(merged_feed) < limit:
            ts, _, username, post_idx, post = heap.pop()
            merged_feed.append(post)

            # If this user has more posts in their list, push their next post
            posts_list = user_posts_map[username]
            next_idx = post_idx + 1
            if next_idx < len(posts_list):
                next_post = posts_list[next_idx]
                heap.push((next_post.timestamp, tie_breaker, username, next_idx, next_post))
                tie_breaker += 1

        return merged_feed


class TrendingPostsRanker:
    """
    Ranks posts by an engagement metric using a Max-Heap.
    Trending score = (likes * 2 + comments * 3) / ((hours_elapsed + 2) ^ 1.2)
    """

    @staticmethod
    def calculate_score(post: Any, now_ts: float = None) -> float:
        if now_ts is None:
            now_ts = time.time()

        hours_elapsed = max(0.0, (now_ts - post.timestamp) / 3600.0)
        raw_engagement = (len(post.likes) * 2.0) + (len(post.comments) * 3.0)
        # Time-decay penalty to favor recent popular discussions
        time_decay = (hours_elapsed + 2.0) ** 1.2
        return (raw_engagement + 1.0) / time_decay

    @classmethod
    def get_top_trending(cls, posts: List[Any], limit: int = 5) -> List[Tuple[float, Any]]:
        """
        Returns top `limit` trending posts using a Max-Heap.
        Time Complexity: O(N log K) or O(N + K log N)
        """
        if not posts:
            return []

        now = time.time()
        heap = BinaryHeap(is_max=True)
        tie_breaker = 0

        for post in posts:
            score = cls.calculate_score(post, now)
            heap.push((score, tie_breaker, post))
            tie_breaker += 1

        trending = []
        while not heap.is_empty() and len(trending) < limit:
            score, _, post = heap.pop()
            trending.append((round(score, 3), post))

        return trending
