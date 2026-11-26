import React, { useState, useEffect } from 'react';
import { Star, Users, Network, Sparkles, Award } from 'lucide-react';
import { fetchCommunities } from '../api';

export function CommunitiesView() {
  const [communities, setCommunities] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const data = await fetchCommunities();
        setCommunities(data || []);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const cohortTitles = [
    { title: 'Systems & Parallel Computing Cohort', desc: 'Specializing in C++, CUDA, compilers, and low-latency in-memory engines.' },
    { title: 'Robotics & Autonomous Avionics Circle', desc: 'Focusing on ROS2, PX4 flight controllers, drone telemetries, and SLAM.' },
    { title: 'Silicon Design & VLSI Architecture Group', desc: 'Tinkering with custom RISC-V cores, FPGA synthesis, and Cadence circuits.' },
    { title: 'Applied Vision & Geospatial AI Lab', desc: 'Researching multi-modal transformers, YOLOv8 edge models, and spatial AI.' },
  ];

  return (
    <div className="space-y-5 max-w-4xl mx-auto">
      {loading && (
        <div className="text-center py-12 text-xs text-neutral-400">
          Calculating disjoint set partitions...
        </div>
      )}

      {/* Community Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {communities.map((comm, idx) => {
          const meta = cohortTitles[idx % cohortTitles.length];

          return (
            <div key={idx} className="retro-card p-5 bg-white shadow-xs flex flex-col justify-between">
              <div>
                {/* Cohort Header */}
                <div className="flex items-start justify-between border-b border-neutral-100 pb-3 mb-3">
                  <div>
                    <span className="text-[10px] font-mono uppercase tracking-wider text-neutral-400">
                      Partition Cluster #{idx + 1}
                    </span>
                    <h3 className="font-bold text-sm text-neutral-900 mt-0.5">{meta.title}</h3>
                    <p className="text-[11px] text-neutral-500 mt-0.5 leading-snug">{meta.desc}</p>
                  </div>
                  <span className="bg-neutral-100 text-neutral-700 text-xs font-bold px-2.5 py-0.5 rounded-full shrink-0 ml-2">
                    {comm.size} Members
                  </span>
                </div>

                {/* Hub Ambassador Node */}
                {comm.hub_user && (
                  <div className="bg-neutral-50 border border-neutral-200/80 rounded-xl p-3 mb-4 flex items-center justify-between">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <img 
                        src={comm.hub_user.avatar_url} 
                        alt="" 
                        className="w-10 h-10 rounded-full border border-neutral-300 shrink-0" 
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-bold text-xs text-neutral-900 truncate">{comm.hub_user.full_name}</span>
                          <span className="inline-flex items-center gap-0.5 text-[9px] font-bold text-amber-800 bg-amber-100 border border-amber-300 px-1.5 py-0.2 rounded">
                            <Star className="w-2.5 h-2.5 fill-amber-500" /> Hub Node
                          </span>
                        </div>
                        <p className="text-[11px] text-neutral-500">
                          @{comm.hub_user.username} • {comm.hub_connections} direct connections
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Cohort Members */}
                <div>
                  <div className="text-[11px] font-bold text-neutral-400 uppercase tracking-wide mb-2">
                    Cohort Scholars ({comm.members?.length || 0})
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {comm.members?.slice(0, 6).map(m => (
                      <div key={m.username} className="flex items-center gap-2 p-1.5 rounded hover:bg-neutral-50 text-xs">
                        <img src={m.avatar_url} alt="" className="w-6 h-6 rounded-full border border-neutral-200 shrink-0" />
                        <div className="min-w-0">
                          <div className="font-semibold text-neutral-900 truncate text-[11px]">{m.full_name.split(' ')[0]}</div>
                          <div className="text-[10px] text-neutral-400 truncate">@{m.username}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Cluster Footer */}
              <div className="mt-4 pt-3 border-t border-neutral-100 flex items-center justify-between text-[11px] text-neutral-400">
                <span>DSU Disjoint Component</span>
                <span className="font-mono text-emerald-600 font-semibold">O(α(V))</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
