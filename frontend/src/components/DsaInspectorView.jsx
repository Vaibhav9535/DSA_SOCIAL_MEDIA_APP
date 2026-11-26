import React, { useState, useEffect } from 'react';
import { Cpu, Database, Network, GitBranch, ListFilter, Activity } from 'lucide-react';
import { fetchDsaStats } from '../api';

export function DsaInspectorView() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const data = await fetchDsaStats();
        setStats(data);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="bg-gradient-to-r from-indigo-950/60 via-slate-900 to-violet-950/60 border border-indigo-800/40 rounded-2xl p-6 shadow-2xl">
        <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2 mb-2">
          <Cpu className="w-5 h-5 text-indigo-400" />
          <span>In-Memory Data Structures & Algorithms Inspector</span>
        </h2>
        <p className="text-xs text-slate-300 leading-relaxed max-w-3xl">
          Academic transparency panel for evaluators and viva inspection. All algorithms run 100% in-memory on custom Python data structures (Adjacency Lists, Binary Max-Heaps, Prefix Tries, N-ary Comment Trees, DSU with rank compression, FIFO Queues, and LIFO Stacks). SQLite serves solely as a durable write snapshot.
        </p>
      </div>

      {/* Metrics Row */}
      {stats && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
          {[
            { label: 'Graph Nodes |V|', value: stats.nodes_count, icon: Network, color: 'text-indigo-400' },
            { label: 'Graph Edges |E|', value: stats.edges_count, icon: GitBranch, color: 'text-emerald-400' },
            { label: 'Feed Heap Items', value: stats.posts_count, icon: ListFilter, color: 'text-amber-400' },
            { label: 'Trie Indexed Keys', value: stats.trie_keys, icon: Database, color: 'text-violet-400' },
            { label: 'DSU Clusters', value: stats.dsu_clusters_count, icon: Activity, color: 'text-cyan-400' },
            { label: 'Undo Stack Depth', value: stats.undo_stack_size, icon: Cpu, color: 'text-rose-400' },
          ].map((m, idx) => {
            const Icon = m.icon;
            return (
              <div key={idx} className="bg-slate-900/90 border border-slate-800 rounded-xl p-3.5 text-center shadow-lg">
                <Icon className={`w-4 h-4 mx-auto mb-1.5 ${m.color}`} />
                <div className="text-lg font-bold text-slate-100">{m.value}</div>
                <div className="text-[10px] text-slate-400 font-medium uppercase tracking-wider">{m.label}</div>
              </div>
            );
          })}
        </div>
      )}

      {/* Complexity Matrix */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 shadow-xl">
        <h3 className="text-sm font-semibold text-slate-100 mb-3">
          Asymptotic Time & Space Complexity Reference (Viva Guide)
        </h3>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-950 text-slate-400 font-semibold border-b border-slate-800">
              <tr>
                <th className="py-2.5 px-3">Operation / Feature</th>
                <th className="py-2.5 px-3">Core Data Structure</th>
                <th className="py-2.5 px-3">Time Complexity</th>
                <th className="py-2.5 px-3">Space Complexity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-mono text-slate-300">
              <tr>
                <td className="py-2 px-3 font-sans font-medium text-slate-100">User Profile Lookup</td>
                <td className="py-2 px-3">Hash Map / Dict</td>
                <td className="py-2 px-3 text-emerald-400">O(1) avg</td>
                <td className="py-2 px-3">O(V)</td>
              </tr>
              <tr>
                <td className="py-2 px-3 font-sans font-medium text-slate-100">Add / Remove Connection Edge</td>
                <td className="py-2 px-3">Adjacency List (Dict + Set)</td>
                <td className="py-2 px-3 text-emerald-400">O(1)</td>
                <td className="py-2 px-3">O(V + E)</td>
              </tr>
              <tr>
                <td className="py-2 px-3 font-sans font-medium text-slate-100">Degrees of Separation & Shortest Path</td>
                <td className="py-2 px-3">Breadth-First Search (BFS)</td>
                <td className="py-2 px-3 text-emerald-400">O(V + E)</td>
                <td className="py-2 px-3">O(V)</td>
              </tr>
              <tr>
                <td className="py-2 px-3 font-sans font-medium text-slate-100">Jaccard Recommendation Ranking</td>
                <td className="py-2 px-3">Set Intersection / Union</td>
                <td className="py-2 px-3 text-emerald-400">O(min(deg(u), deg(v)))</td>
                <td className="py-2 px-3">O(deg(u) + deg(v))</td>
              </tr>
              <tr>
                <td className="py-2 px-3 font-sans font-medium text-slate-100">Prefix Autocomplete Search</td>
                <td className="py-2 px-3">Prefix Trie (Radix Tree)</td>
                <td className="py-2 px-3 text-emerald-400">O(L + K)</td>
                <td className="py-2 px-3">O(Σ L)</td>
              </tr>
              <tr>
                <td className="py-2 px-3 font-sans font-medium text-slate-100">Home Timeline Feed Merge</td>
                <td className="py-2 px-3">Binary Max-Heap (k-way merge)</td>
                <td className="py-2 px-3 text-emerald-400">O(M log k)</td>
                <td className="py-2 px-3">O(k)</td>
              </tr>
              <tr>
                <td className="py-2 px-3 font-sans font-medium text-slate-100">Threaded Nested Comments</td>
                <td className="py-2 px-3">N-ary Tree (DFS Traversal)</td>
                <td className="py-2 px-3 text-emerald-400">O(1) insert, O(C) traversal</td>
                <td className="py-2 px-3">O(C)</td>
              </tr>
              <tr>
                <td className="py-2 px-3 font-sans font-medium text-slate-100">Academic Cohort Clustering</td>
                <td className="py-2 px-3">Disjoint Set Union (DSU)</td>
                <td className="py-2 px-3 text-emerald-400">O(α(V)) amortized</td>
                <td className="py-2 px-3">O(V)</td>
              </tr>
              <tr>
                <td className="py-2 px-3 font-sans font-medium text-slate-100">Activity Notifications Dispatch</td>
                <td className="py-2 px-3">Custom FIFO Queue</td>
                <td className="py-2 px-3 text-emerald-400">O(1) enqueue / dequeue</td>
                <td className="py-2 px-3">O(Q)</td>
              </tr>
              <tr>
                <td className="py-2 px-3 font-sans font-medium text-slate-100">Rollback / Undo State Action</td>
                <td className="py-2 px-3">Custom LIFO Stack</td>
                <td className="py-2 px-3 text-emerald-400">O(1) push / pop</td>
                <td className="py-2 px-3">O(S)</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
