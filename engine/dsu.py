"""
engine/dsu.py
=============
Disjoint Set Union (DSU) / Union-Find Data Structure with
Path Compression and Union by Rank.

Used for:
- Detecting closely connected student communities and study groups.
- Identifying connected components in the social graph.
- Near-constant O(alpha(V)) time complexity per operation.
"""

from typing import Dict, List, Set, Any, Optional


class DisjointSetUnion:
    """
    DSU / Union-Find with Path Compression and Union by Rank.
    """

    def __init__(self):
        # parent[x]: representative of the set containing x
        self.parent: Dict[str, str] = {}
        # rank[x]: tree depth upper-bound
        self.rank: Dict[str, int] = {}
        # size[x]: number of nodes in component rooted at x
        self.size: Dict[str, int] = {}

    def make_set(self, x: str) -> None:
        """Initializes a singleton set for element x."""
        if x not in self.parent:
            self.parent[x] = x
            self.rank[x] = 0
            self.size[x] = 1

    def find(self, x: str) -> str:
        """
        Finds the representative (root) of the set containing x.
        Applies Path Compression: flattens the tree structure for O(alpha(N)) amortized time.
        """
        if x not in self.parent:
            self.make_set(x)

        if self.parent[x] != x:
            self.parent[x] = self.find(self.parent[x])  # Path compression recursion
        return self.parent[x]

    def union(self, x: str, y: str) -> bool:
        """
        Merges the sets containing x and y using Union by Rank.
        Returns True if a merge occurred (they were previously disjoint),
        False if they were already in the same set.
        """
        root_x = self.find(x)
        root_y = self.find(y)

        if root_x == root_y:
            return False  # Already connected

        # Union by rank: attach smaller tree under root of larger tree
        if self.rank[root_x] < self.rank[root_y]:
            self.parent[root_x] = root_y
            self.size[root_y] += self.size[root_x]
        elif self.rank[root_x] > self.rank[root_y]:
            self.parent[root_y] = root_x
            self.size[root_x] += self.size[root_y]
        else:
            self.parent[root_y] = root_x
            self.size[root_x] += self.size[root_y]
            self.rank[root_x] += 1

        return True

    def are_connected(self, x: str, y: str) -> bool:
        """Checks if x and y belong to the same connected component."""
        return self.find(x) == self.find(y)

    def get_components(self) -> Dict[str, List[str]]:
        """
        Groups all registered users into their respective connected components / communities.
        Returns: { root_rep: [member1, member2, ...] }
        """
        components: Dict[str, List[str]] = {}
        for node in list(self.parent.keys()):
            root = self.find(node)
            if root not in components:
                components[root] = []
            components[root].append(node)
        return components


class CommunityDetector:
    """
    High-level analyzer for student communities based on DSU and degree centrality.
    """

    @staticmethod
    def detect_communities(graph_adj: Dict[str, Set[str]]) -> List[Dict[str, Any]]:
        """
        Partitions the social network into communities using DSU.
        Identifies the community 'Ambassador' / Hub (highest degree within component).
        """
        dsu = DisjointSetUnion()

        # Step 1: Initialize all users
        for user in graph_adj:
            dsu.make_set(user)

        # Step 2: Union all connected pairs
        for user, neighbors in graph_adj.items():
            for neighbor in neighbors:
                dsu.union(user, neighbor)

        # Step 3: Extract components
        components = dsu.get_components()

        # Step 4: Format community information with metadata
        result = []
        for root, members in components.items():
            if not members:
                continue

            # Find member with highest degree in this component (hub)
            hub_user = max(members, key=lambda m: len(graph_adj.get(m, set())))
            hub_degree = len(graph_adj.get(hub_user, set()))

            result.append({
                "community_id": f"comm_{root}",
                "size": len(members),
                "hub_user": hub_user,
                "hub_connections": hub_degree,
                "members": sorted(members),
            })

        # Sort largest communities first
        result.sort(key=lambda c: c["size"], reverse=True)
        return result
