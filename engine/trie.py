"""
engine/trie.py
==============
Prefix Tree (Trie) Data Structure for Search Autocomplete.

Provides O(L) insertion and search (where L is length of prefix).
Used to search students by username, first name, last name, and skills.
"""

from typing import Dict, List, Set, Any, Optional


class TrieNode:
    """A single node in the Prefix Trie."""

    def __init__(self):
        # Character mapping: char -> TrieNode
        self.children: Dict[str, TrieNode] = {}
        # Set of usernames associated with words ending at or passing through this node
        self.usernames: Set[str] = set()
        # Indicates that a complete word token ends here
        self.is_terminal: bool = False


class UserTrie:
    """
    In-memory Trie for instant prefix-based search and suggestions as the user types.
    """

    def __init__(self):
        self.root = TrieNode()

    def insert(self, token: str, username: str) -> None:
        """
        Inserts a normalized token (username, first name, last name, or skill)
        and associates it with the given username.
        Time Complexity: O(L) where L = len(token)
        """
        if not token:
            return

        normalized = token.strip().lower()
        curr = self.root

        for char in normalized:
            if char not in curr.children:
                curr.children[char] = TrieNode()
            curr = curr.children[char]
            # Store username in every node on the path for fast sub-tree query
            curr.usernames.add(username)

        curr.is_terminal = True

    def remove_user(self, username: str) -> None:
        """
        Recursively cleans up references to a deleted user from the Trie.
        """
        def _cleanup(node: TrieNode):
            node.usernames.discard(username)
            for child in list(node.children.values()):
                _cleanup(child)

        _cleanup(self.root)

    def search_prefix(self, prefix: str, limit: int = 10) -> List[str]:
        """
        Finds all usernames matching the given prefix.
        Time Complexity: O(P + K) where P = len(prefix), K = number of matches.
        Returns a deduplicated list of usernames matching the prefix.
        """
        if not prefix:
            return []

        normalized = prefix.strip().lower()
        curr = self.root

        # 1. Walk down the prefix path
        for char in normalized:
            if char not in curr.children:
                return []  # Prefix not found
            curr = curr.children[char]

        # 2. Return matching usernames limited to `limit`
        results = sorted(list(curr.usernames))
        return results[:limit]

    def index_user(self, username: str, full_name: str, skills: List[str] = None) -> None:
        """
        Helper to index all search-friendly tokens for a user:
        - exact username
        - each word in their full name
        - individual skills (e.g. 'Python', 'C++', 'Data Structures')
        """
        # Index username
        self.insert(username, username)

        # Index individual name tokens and full name without spaces
        for part in full_name.split():
            self.insert(part, username)
        self.insert(full_name.replace(" ", ""), username)

        # Index skills
        if skills:
            for skill in skills:
                for part in skill.split():
                    self.insert(part, username)
                self.insert(skill.replace(" ", ""), username)
