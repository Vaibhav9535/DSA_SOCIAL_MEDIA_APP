"""
engine/graph.py
===============
Core Graph Data Structure and Algorithms for ChanakyaLink.

Graph Modelling:
- G = (V, E) where V is the set of registered users.
- E is the set of accepted, undirected edges representing mutual connections.
- Pending connection requests are maintained as directed edges (from sender to receiver)
  until explicitly accepted or rejected.
- Adjacency list representation is used for optimal memory footprint and fast neighbor lookup.

Algorithms implemented:
1. Breadth-First Search (BFS):
   - Computes degrees of separation (1st, 2nd, 3rd, ...).
   - Reconstructs one shortest chain (path) of connections between any two users.
2. Jaccard Similarity Coefficient:
   - Quantifies topological similarity between two unconnected users based on the ratio of
     mutual connections (intersection) to total combined connections (union).
3. Katz Centrality / Path-based Similarity:
   - Measures connection affinity by counting path lengths between nodes with geometric attenuation.
4. Friend Recommendation Engine ("People You May Know"):
   - Ranks candidate users using similarity measures.
"""

from collections import deque
from typing import Dict, List, Set, Tuple, Optional


class SocialGraph:
    """
    Adjacency List representation of the social network graph G = (V, E).
    """

    def __init__(self):
        # adj[u] -> Set[v]: undirected edges for accepted connections
        self.adj: Dict[str, Set[str]] = {}
        # pending_outgoing[sender] -> Set[receiver]: directed edges
        self.pending_outgoing: Dict[str, Set[str]] = {}
        # pending_incoming[receiver] -> Set[sender]: directed edges reverse-index
        self.pending_incoming: Dict[str, Set[str]] = {}

    def add_user(self, username: str) -> None:
        """Adds a user node to the graph if not already present."""
        if username not in self.adj:
            self.adj[username] = set()
            self.pending_outgoing[username] = set()
            self.pending_incoming[username] = set()

    def remove_user(self, username: str) -> None:
        """Removes a user and all incident edges from the network."""
        if username not in self.adj:
            return

        # Remove all active mutual connections
        for neighbor in list(self.adj[username]):
            self.adj[neighbor].discard(username)

        # Remove pending outgoing requests
        for receiver in list(self.pending_outgoing[username]):
            self.pending_incoming[receiver].discard(username)

        # Remove pending incoming requests
        for sender in list(self.pending_incoming[username]):
            self.pending_outgoing[sender].discard(username)

        del self.adj[username]
        del self.pending_outgoing[username]
        del self.pending_incoming[username]

    # ---------------------------------------------------------
    # Connection Request Lifecycle (Directed Edges)
    # ---------------------------------------------------------

    def send_request(self, sender: str, receiver: str) -> bool:
        """
        Sends a connection request from sender to receiver.
        Creates a directed edge from sender to receiver.
        Returns True if successful, False if invalid (e.g. self-edge, already connected).
        """
        if sender == receiver:
            return False  # No self-edges allowed

        self.add_user(sender)
        self.add_user(receiver)

        # Check if already connected or request already pending
        if receiver in self.adj[sender]:
            return False
        if receiver in self.pending_outgoing[sender]:
            return False

        # If receiver already sent a request to sender, accept it automatically!
        if sender in self.pending_outgoing[receiver]:
            return self.accept_request(receiver=sender, sender=receiver)

        self.pending_outgoing[sender].add(receiver)
        self.pending_incoming[receiver].add(sender)
        return True

    def accept_request(self, receiver: str, sender: str) -> bool:
        """
        Accepts a pending connection request.
        Converts directed pending edge into an undirected edge in the connection graph.
        """
        self.add_user(sender)
        self.add_user(receiver)

        if sender not in self.pending_incoming[receiver]:
            return False

        # Remove directed pending edge
        self.pending_incoming[receiver].discard(sender)
        self.pending_outgoing[sender].discard(receiver)

        # Create undirected edge
        self.adj[receiver].add(sender)
        self.adj[sender].add(receiver)
        return True

    def reject_request(self, receiver: str, sender: str) -> bool:
        """Rejects and removes a pending connection request."""
        if receiver not in self.pending_incoming or sender not in self.pending_incoming[receiver]:
            return False

        self.pending_incoming[receiver].discard(sender)
        self.pending_outgoing[sender].discard(receiver)
        return True

    def cancel_request(self, sender: str, receiver: str) -> bool:
        """Cancels an outgoing pending connection request."""
        if sender not in self.pending_outgoing or receiver not in self.pending_outgoing[sender]:
            return False

        self.pending_outgoing[sender].discard(receiver)
        self.pending_incoming[receiver].discard(sender)
        return True

    def remove_connection(self, u: str, v: str) -> bool:
        """Removes an existing undirected connection edge between u and v."""
        if u in self.adj and v in self.adj[u]:
            self.adj[u].discard(v)
            self.adj[v].discard(u)
            return True
        return False

    def are_connected(self, u: str, v: str) -> bool:
        """Returns True if there is an active undirected edge between u and v."""
        return u in self.adj and v in self.adj[u]

    def has_pending_request(self, sender: str, receiver: str) -> bool:
        """Checks if a directed request exists from sender to receiver."""
        return sender in self.pending_outgoing and receiver in self.pending_outgoing[sender]

    def get_connections(self, u: str) -> List[str]:
        """Returns the list of all adjacent neighbors (connections) of user u."""
        return sorted(list(self.adj.get(u, set())))

    def get_mutual_connections(self, u: str, v: str) -> List[str]:
        """
        Returns mutual connections between u and v using set intersection.
        Time Complexity: O(min(deg(u), deg(v))).
        """
        if u not in self.adj or v not in self.adj:
            return []
        return sorted(list(self.adj[u].intersection(self.adj[v])))

    # ---------------------------------------------------------
    # Graph Traversal: BFS for Degrees of Connection & Shortest Path
    # ---------------------------------------------------------

    def get_degree_and_shortest_path(self, source: str, target: str) -> Tuple[Optional[int], List[str]]:
        """
        Uses Breadth-First Search (BFS) to find the degree of connection
        and reconstruct one shortest chain of connections between source and target.

        Returns:
            (degree, path):
            - degree = 1 for direct connections, 2 for mutual/2nd degree, etc.
            - path = [source, ..., target]
            - If disconnected or not found, returns (None, [])
        Time Complexity: O(V + E)
        Space Complexity: O(V)
        """
        if source not in self.adj or target not in self.adj:
            return None, []
        if source == target:
            return 0, [source]

        visited = {source}
        parent: Dict[str, str] = {}
        queue = deque([source])

        found = False
        while queue:
            curr = queue.popleft()
            if curr == target:
                found = True
                break

            for neighbor in sorted(self.adj[curr]):  # Sorted for deterministic path
                if neighbor not in visited:
                    visited.add(neighbor)
                    parent[neighbor] = curr
                    queue.append(neighbor)

        if not found:
            return None, []

        # Reconstruct shortest path by backtracking parent pointers
        path = []
        curr = target
        while curr != source:
            path.append(curr)
            curr = parent[curr]
        path.append(source)
        path.reverse()

        degree = len(path) - 1
        return degree, path

    def get_all_degrees_from(self, source: str) -> Dict[str, Tuple[int, List[str]]]:
        """
        Runs a full BFS from source to determine connection degree and shortest path
        for every reachable user in the network.
        Returns: {user: (degree, path)}
        """
        if source not in self.adj:
            return {}

        distances: Dict[str, int] = {source: 0}
        parent: Dict[str, str] = {}
        queue = deque([source])

        while queue:
            curr = queue.popleft()
            curr_dist = distances[curr]

            for neighbor in self.adj[curr]:
                if neighbor not in distances:
                    distances[neighbor] = curr_dist + 1
                    parent[neighbor] = curr
                    queue.append(neighbor)

        results = {}
        for user, dist in distances.items():
            if user == source:
                continue
            # Reconstruct path
            path = []
            curr = user
            while curr != source:
                path.append(curr)
                curr = parent[curr]
            path.append(source)
            path.reverse()
            results[user] = (dist, path)

        return results

    # ---------------------------------------------------------
    # Recommendation Metrics: Jaccard Similarity & Katz Score
    # ---------------------------------------------------------

    def jaccard_similarity(self, u: str, v: str) -> float:
        """
        Computes Jaccard Similarity Coefficient between user u and user v:
            J(u, v) = |Adj(u) ∩ Adj(v)| / |Adj(u) ∪ Adj(v)|
        Measures overlap of social neighborhoods.
        """
        if u not in self.adj or v not in self.adj:
            return 0.0

        neighbors_u = self.adj[u]
        neighbors_v = self.adj[v]

        intersection_len = len(neighbors_u.intersection(neighbors_v))
        union_len = len(neighbors_u.union(neighbors_v))

        if union_len == 0:
            return 0.0

        return intersection_len / union_len

    def katz_similarity(self, u: str, v: str, beta: float = 0.5, max_depth: int = 3) -> float:
        """
        Computes Katz-like path similarity between u and v:
            Sum of (beta^path_length) over paths of length <= max_depth.
        Dampens the influence of distant connections.
        """
        if u not in self.adj or v not in self.adj or u == v:
            return 0.0

        score = 0.0
        # DFS to count paths of length <= max_depth
        def dfs(curr: str, depth: int, visited: Set[str]):
            nonlocal score
            if depth > max_depth:
                return
            if curr == v:
                score += (beta ** depth)
                return

            for neighbor in self.adj[curr]:
                if neighbor not in visited:
                    visited.add(neighbor)
                    dfs(neighbor, depth + 1, visited)
                    visited.remove(neighbor)

        dfs(u, 0, {u})
        return score

    def recommend_people_you_may_know(
        self,
        source: str,
        limit: int = 10,
        metric: str = "jaccard"
    ) -> List[Tuple[str, float, List[str]]]:
        """
        Recommends candidates for "People You May Know":
        - Excludes self, existing connections, and already pending outgoing requests.
        - Calculates similarity score for all candidate nodes.
        - Returns list of (candidate_username, similarity_score, mutual_connections_list)
          sorted in descending order of score.
        """
        if source not in self.adj:
            return []

        existing_conns = self.adj[source]
        pending_out = self.pending_outgoing.get(source, set())

        candidates = []
        for candidate in self.adj:
            if candidate == source:
                continue
            if candidate in existing_conns:
                continue
            if candidate in pending_out:
                continue

            mutual = self.get_mutual_connections(source, candidate)

            if metric == "jaccard":
                score = self.jaccard_similarity(source, candidate)
            elif metric == "katz":
                score = self.katz_similarity(source, candidate)
            else:
                score = len(mutual)

            # Only include candidates who have a positive score or are at least in the network
            candidates.append((candidate, score, mutual))

        # Sort primarily by score descending, secondarily by number of mutuals descending
        candidates.sort(key=lambda x: (x[1], len(x[2])), reverse=True)
        return candidates[:limit]
