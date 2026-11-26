# ChanakyaLink — Chanakya University Student Social Engine
> **Formative Assessment: Mini - Project | Data Structures and Algorithms**  
> **Evaluator:** Nitish Hegde | **Institution:** Chanakya University, Bangalore  
> **Course:** Data Structures and Algorithms (CSAI-EVE-EECS)  

---

## 🌟 Quick Overview
**ChanakyaLink** is a university networking platform built in the spirit of LinkedIn and GitHub for Chanakya University engineering students to publish technical projects, exchange research ideas, and explore their academic social graph.

### 🎯 Key Engineering Highlights:
- **100% In-Memory DSA Core:** All graph algorithms, shortest-path BFS traversals, $k$-way feed merges, and search algorithms run on custom pure-Python data structures. Secondary storage (SQLite) is used strictly for persistence snapshotting across restarts.
- **Modern Full-Stack Architecture:** Powered by a FastAPI REST API and an interactive React Single Page Application featuring 3D spatial graph visualization, responsive retro design, threaded discussions, and authentication.
- **Formal Academic Report:** Comprehensive documentation in `REPORT.md` complete with mathematical formulations and Big-O complexity tables.

---

## 🏗️ Data Structures & Algorithms Mapping

| Project Requirement | Data Structure & Algorithm | Implementation File | Time Complexity |
| :--- | :--- | :--- | :--- |
| **Social Graph Topology** | Adjacency List (G = (V, E)) | `engine/graph.py` | $O(1)$ edge access |
| **Connection Degree & Shortest Chain** | Breadth-First Search (BFS) | `engine/graph.py` | $O(V + E)$ |
| **People You May Know** | Jaccard Topological Similarity | `engine/graph.py` | $O(\min(\text{deg}(u), \text{deg}(v)))$ |
| **Search Autocomplete** | Prefix Trie (Prefix Tree) | `engine/trie.py` | $O(L + K)$ |
| **Chronological Feed** | $k$-Way Merge with Binary Max-Heap | `engine/heap.py` | $O(k + M \log k)$ |
| **Trending Posts** | Binary Max-Heap Ranker | `engine/heap.py` | $O(N \log K)$ |
| **Threaded Comments & Replies** | N-ary Hierarchical Tree (DFS) | `engine/comment_tree.py`| $O(C)$ traversal |
| **Student Communities / Clusters**| Disjoint Set Union (DSU with Path Compression) | `engine/dsu.py` | $O(\alpha(V))$ amortized |
| **Requests & Notifications** | Custom FIFO Linked Queue | `engine/queue_ds.py` | $O(1)$ enqueue/dequeue |
| **Undo Last Action** | Custom LIFO Linked Stack | `engine/stack_ds.py` | $O(1)$ push/pop |
| **Password Security** | PBKDF2 SHA-256 with Unique Salt | `services/network_service.py`| Cryptographic standard |

---

## 🚀 Getting Started

### 1. Installation
Install minimal dependencies:
```bash
pip install -r requirements.txt
```

### 2. Seed Initial University Data
Populate realistic Chanakya University student profiles, cross-discipline connections, project posts, and threaded comments and create frontend elements:
```bash
python3 seed_data.py
cd frontend                                                                                                                 
npm install                                                                                                                 
npm run build                                                                                                               
cd ..
```
> *Default password for seeded accounts:* `password123`  
> *Sample accounts to explore:* `@aravind_n`, `@ananya_s`, `@rohit_v`, `@meera_k`, `@dev_menon`

### 3. Launch Full-Stack Web Application
Run the one-click launcher:
```bash
python3 run.py
```
Or directly:
```bash
python3 server.py
```
Open **[http://127.0.0.1:8000](http://127.0.0.1:8000)** in your browser.  
Interactive API docs are available at **[http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs)**.

---

## 📁 Repository Structure
```
dsa_proj/
├── engine/                       # Pure Data Structures & Algorithms Core
│   ├── graph.py                  # Adjacency List, BFS degree/paths, Jaccard
│   ├── trie.py                   # Prefix Trie autocomplete search
│   ├── heap.py                   # Binary Heap, K-Way Feed Merger, Trending
│   ├── comment_tree.py           # N-ary Comment Tree & DFS traversal
│   ├── queue_ds.py               # Custom FIFO Queue
│   ├── stack_ds.py               # Custom LIFO Stack
│   └── dsu.py                    # Disjoint Set Union & Community Clustering
├── storage/                      # Persistence Layer
│   └── db.py                     # SQLite engine & sync routines
├── services/                     # In-Memory Coordination Service Layer
│   └── network_service.py        # Central in-memory state & PBKDF2 auth coordinator
├── frontend/                     # Interactive React Single Page App
│   ├── src/                      # UI components, views, and 3D visualization
│   └── dist/                     # Optimized static assets served by FastAPI
├── server.py                     # FastAPI REST API & Static Single Page App Server
├── run.py                        # One-click application launcher
├── seed_data.py                  # Chanakya University student population script
├── requirements.txt              # Minimal project dependencies
├── REPORT.md                     # Academic Report with Big-O & Mathematical proofs
└── README.md                     # Project documentation
```
