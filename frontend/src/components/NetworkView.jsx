import React, { useState, useEffect, useRef } from 'react';
import ForceGraph3D from '3d-force-graph';
import * as THREE from 'three';
import { 
  Zap, 
  RotateCcw,
  Sparkles,
  User,
  X,
  Compass,
  Maximize2
} from 'lucide-react';
import { 
  fetchShortestPath, 
  fetchUsers, 
  fetchGraphVisual 
} from '../api';

export function NetworkView({ currentUser, onGraphChange }) {
  const containerRef = useRef(null);
  const graphInstanceRef = useRef(null);
  
  const [allUsers, setAllUsers] = useState([]);
  const [graphData, setGraphData] = useState({ nodes: [], links: [] });
  const [selectedNode, setSelectedNode] = useState(null);
  
  // BFS Shortest Path Traversal State
  const [targetBfsUser, setTargetBfsUser] = useState('');
  const [bfsDetails, setBfsDetails] = useState(null);
  const [bfsPathNodes, setBfsPathNodes] = useState(new Set());
  const [bfsPathLinks, setBfsPathLinks] = useState(new Set());

  // 1. Algorithmic BFS single-source distance map to compute degrees of separation from current user
  const degreesMap = React.useMemo(() => {
    const dist = new Map();
    if (!currentUser || !graphData.nodes.length) return dist;

    const adj = new Map();
    graphData.nodes.forEach(n => adj.set(n.id, []));
    graphData.links.forEach(l => {
      const s = typeof l.source === 'object' ? l.source.id : l.source;
      const t = typeof l.target === 'object' ? l.target.id : l.target;
      if (adj.has(s) && adj.has(t)) {
        adj.get(s).push(t);
        adj.get(t).push(s);
      }
    });

    dist.set(currentUser.username, 0);
    const queue = [currentUser.username];

    while (queue.length > 0) {
      const u = queue.shift();
      const d = dist.get(u);
      for (const v of adj.get(u) || []) {
        if (!dist.has(v)) {
          dist.set(v, d + 1);
          queue.push(v);
        }
      }
    }
    return dist;
  }, [currentUser?.username, graphData]);

  // Load Graph & Users
  useEffect(() => {
    async function init() {
      const [uData, gData] = await Promise.all([
        fetchUsers(),
        fetchGraphVisual()
      ]);
      setAllUsers((uData || []).filter(u => u.username !== currentUser?.username));

      if (gData && gData.nodes) {
        setGraphData({
          nodes: gData.nodes.map(n => ({ ...n })),
          links: gData.edges.map(e => ({ source: e.source, target: e.target }))
        });
      }
    }
    init();
  }, [currentUser?.username]);

  // Three.js ForceGraph3D Initialization
  useEffect(() => {
    if (!containerRef.current || graphData.nodes.length === 0) return;

    if (graphInstanceRef.current) {
      graphInstanceRef.current._destructor?.();
    }

    // Exact website background color #f7f6f2 with bounded physics
    const Graph = new ForceGraph3D(containerRef.current)
      .backgroundColor('#f7f6f2')
      .showNavInfo(false)
      .enableNodeDrag(true)
      .linkDirectionalParticles(2)
      .linkDirectionalParticleSpeed(0.005)
      .linkDirectionalParticleWidth(1.6)
      .linkOpacity(0.55)
      .d3VelocityDecay(0.35)
      .cooldownTicks(90);

    // Confine repulsive force so nodes settle in frame and never drift out of scope
    const charge = Graph.d3Force('charge');
    if (charge) {
      charge.strength(-65);
      charge.distanceMax(380);
    }
    const linkForce = Graph.d3Force('link');
    if (linkForce) {
      linkForce.distance(42);
    }

    // Auto-fit camera framing once physics settles
    Graph.onEngineStop(() => {
      Graph.zoomToFit(600, 60);
    });

    graphInstanceRef.current = Graph;

    // GPU Lighting setup inside Three.js scene
    const scene = Graph.scene();

    // 1. Soft Ambient Fill Light
    const ambientLight = new THREE.AmbientLight(0xffffff, 1.4);
    scene.add(ambientLight);

    // 2. Main Key Directional Light (creates specular glints on the spheres)
    const keyLight = new THREE.DirectionalLight(0xfffdfa, 1.8);
    keyLight.position.set(160, 220, 260);
    scene.add(keyLight);

    // 3. Accent Rim Light (soft sky-blue rim highlight)
    const rimLight = new THREE.PointLight(0x0284c7, 1.2, 450);
    rimLight.position.set(-160, -100, 160);
    scene.add(rimLight);

    // Render 3D Physical Material Blobs with Hierarchical Sizing:
    // Current user big, direct connection a bit small, 2nd order smaller, 3rd order smaller...
    Graph.nodeThreeObject(node => {
      const degree = degreesMap.get(node.id) ?? 99;
      const isCurrent = degree === 0 || (currentUser && node.id === currentUser.username);
      const isBfsPath = bfsPathNodes.has(node.id);
      const isSelected = selectedNode && node.id === selectedNode.id;

      // Hierarchical Radius: Current user big, direct connection a bit small, 2nd order smaller...
      let radius;
      if (isCurrent) {
        radius = 16.0; // Big center scholar
      } else if (degree === 1) {
        radius = 11.5; // Direct connection (1st order)
      } else if (degree === 2) {
        radius = 8.5;  // 2nd order connection
      } else if (degree === 3) {
        radius = 6.5;  // 3rd order connection
      } else {
        radius = 5.0;  // 4th+ order or distant
      }

      if (isSelected) radius += 1.5;

      // Color scheme according to degrees of separation (NO green on regular nodes!)
      let colorHex;
      if (isBfsPath) {
        colorHex = 0x10b981; // Glowing emerald ONLY for the BFS shortest path search
      } else if (isSelected) {
        colorHex = 0xf43f5e; // Rose for selected node
      } else if (isCurrent) {
        colorHex = 0x0095f6; // Royal Blue for current user
      } else if (degree === 1) {
        colorHex = 0xf59e0b; // Warm Golden Amber for direct 1st-degree friends (distinct from search)
      } else if (degree === 2) {
        colorHex = 0x6366f1; // Indigo for 2nd order mutuals
      } else if (degree === 3) {
        colorHex = 0x06b6d4; // Cyan for 3rd order
      } else {
        colorHex = 0x94a3b8; // Slate for outer network
      }

      const group = new THREE.Group();

      // High polygon sphere with physical clearcoat material
      const geometry = new THREE.SphereGeometry(radius, 32, 32);
      const material = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(colorHex),
        roughness: 0.2,
        metalness: 0.12,
        clearcoat: 0.9,
        clearcoatRoughness: 0.1,
        reflectivity: 0.85,
        emissive: new THREE.Color(colorHex),
        emissiveIntensity: isCurrent ? 0.35 : isBfsPath ? 0.45 : isSelected ? 0.25 : 0.08,
      });

      const sphere = new THREE.Mesh(geometry, material);
      group.add(sphere);

      // Clean Light-Themed Floating Label Sprite
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      canvas.width = 380;
      canvas.height = 100;

      // Card pill background
      ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
      ctx.roundRect(0, 0, canvas.width, canvas.height, 22);
      ctx.fill();

      // Border matching node role
      ctx.strokeStyle = isCurrent 
        ? '#0095f6' 
        : isBfsPath 
          ? '#10b981' 
          : isSelected 
            ? '#f43f5e' 
            : degree === 1 
              ? '#f59e0b' 
              : degree === 2 
                ? '#6366f1' 
                : '#cbd5e1';
      ctx.lineWidth = 4;
      ctx.stroke();

      // Degree Subtitle Text
      let subtitleText = '';
      if (isCurrent) {
        subtitleText = 'You • Center Node';
      } else if (degree === 1) {
        subtitleText = '1st Degree Connection (Direct)';
      } else if (degree === 2) {
        subtitleText = '2nd Degree Connection (Mutual)';
      } else if (degree === 3) {
        subtitleText = '3rd Degree Connection';
      } else {
        subtitleText = node.programme || `@${node.id}`;
      }

      // Text styling
      ctx.font = 'bold 30px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
      ctx.fillStyle = '#0f172a';
      ctx.textAlign = 'center';
      ctx.fillText(node.name || node.id, canvas.width / 2, 42);

      ctx.font = '600 20px sans-serif';
      ctx.fillStyle = isCurrent ? '#0095f6' : isBfsPath ? '#10b981' : degree === 1 ? '#d97706' : degree === 2 ? '#6366f1' : '#64748b';
      ctx.fillText(subtitleText, canvas.width / 2, 74);

      const texture = new THREE.CanvasTexture(canvas);
      const spriteMaterial = new THREE.SpriteMaterial({ map: texture, depthWrite: false });
      const sprite = new THREE.Sprite(spriteMaterial);
      sprite.scale.set(radius * 3.8, radius * 0.95, 1);
      sprite.position.set(0, radius + 10, 0);
      group.add(sprite);

      return group;
    });

    // Link Color & Styling
    Graph.linkColor(link => {
      const srcId = typeof link.source === 'object' ? link.source.id : link.source;
      const tgtId = typeof link.target === 'object' ? link.target.id : link.target;
      if (bfsPathLinks.has(`${srcId}->${tgtId}`) || bfsPathLinks.has(`${tgtId}->${srcId}`)) {
        return '#10b981'; // Glowing emerald for shortest path
      }
      return '#cbd5e1'; // Soft subtle slate for general edges
    });

    Graph.linkWidth(link => {
      const srcId = typeof link.source === 'object' ? link.source.id : link.source;
      const tgtId = typeof link.target === 'object' ? link.target.id : link.target;
      if (bfsPathLinks.has(`${srcId}->${tgtId}`) || bfsPathLinks.has(`${tgtId}->${srcId}`)) {
        return 3;
      }
      return 1;
    });

    // Node click
    Graph.onNodeClick(node => {
      setSelectedNode(node);
      Graph.cameraPosition(
        { x: node.x * 1.35, y: node.y * 1.35, z: node.z * 1.35 + 50 },
        node,
        1200
      );
    });

    Graph.graphData(graphData);

    // Initial camera position and fit view
    const fitTimer = setTimeout(() => {
      if (graphInstanceRef.current) {
        graphInstanceRef.current.zoomToFit(700, 60);
      }
    }, 700);

    // ResizeObserver ensures canvas always fills the full screen dynamically
    const ro = new ResizeObserver(entries => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        if (width > 50 && height > 50 && graphInstanceRef.current) {
          graphInstanceRef.current.width(width);
          graphInstanceRef.current.height(height);
        }
      }
    });
    if (containerRef.current) {
      ro.observe(containerRef.current);
    }

    return () => {
      clearTimeout(fitTimer);
      ro.disconnect();
      if (graphInstanceRef.current) {
        graphInstanceRef.current._destructor?.();
      }
    };
  }, [graphData, currentUser?.username, bfsPathNodes, bfsPathLinks, selectedNode, degreesMap]);

  const handleTraverseBfs = async () => {
    if (!targetBfsUser || !currentUser) return;
    const res = await fetchShortestPath(currentUser.username, targetBfsUser);
    setBfsDetails(res);

    if (res.degree !== null && res.path_usernames) {
      const nodesSet = new Set(res.path_usernames);
      const linksSet = new Set();
      for (let i = 0; i < res.path_usernames.length - 1; i++) {
        linksSet.add(`${res.path_usernames[i]}->${res.path_usernames[i+1]}`);
      }
      setBfsPathNodes(nodesSet);
      setBfsPathLinks(linksSet);

      const targetNode = graphData.nodes.find(n => n.id === targetBfsUser);
      if (targetNode && graphInstanceRef.current) {
        graphInstanceRef.current.cameraPosition(
          { x: targetNode.x * 1.4, y: targetNode.y * 1.4, z: targetNode.z * 1.4 + 45 },
          targetNode,
          1400
        );
      }
    }
  };

  const handleClearBfs = () => {
    setBfsDetails(null);
    setBfsPathNodes(new Set());
    setBfsPathLinks(new Set());
    setTargetBfsUser('');
  };

  return (
    <div className="relative w-full h-[calc(100dvh-7rem)] md:h-[calc(100dvh-3.5rem)] overflow-hidden bg-[#f7f6f2]">
      {/* 1. Full-Screen Embedded Three.js WebGL Canvas */}
      <div ref={containerRef} className="absolute inset-0 w-full h-full cursor-grab active:cursor-grabbing" />

      {/* 2. Top-Right Selected Node Inspector (Glass Pill) */}
      {selectedNode && (
        <div className="absolute top-3 right-3 left-3 sm:left-auto sm:max-w-xs z-20 bg-white/95 backdrop-blur-md border border-neutral-300 rounded-xl p-3 shadow-lg text-xs animate-in fade-in duration-150">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="font-bold text-sm text-neutral-900">{selectedNode.name || selectedNode.id}</div>
              <div className="text-[11px] text-neutral-500">@{selectedNode.id}</div>
              <div className="text-[11px] font-medium text-neutral-700 mt-1">{selectedNode.programme}</div>
              {degreesMap.has(selectedNode.id) && (
                <div className="text-[10px] font-semibold text-[#0095f6] mt-1">
                  {degreesMap.get(selectedNode.id) === 0 
                    ? 'Center Scholar (You)' 
                    : `${degreesMap.get(selectedNode.id)} degree(s) of separation`}
                </div>
              )}
            </div>
            <button 
              onClick={() => setSelectedNode(null)}
              className="text-neutral-400 hover:text-black p-0.5 rounded"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* 3. Bottom-Center Floating BFS Path Traversal HUD (Positioned above mobile bottom bar) */}
      <div className="absolute bottom-16 md:bottom-5 inset-x-0 mx-auto w-[calc(100%-1.5rem)] sm:w-[calc(100%-2rem)] max-w-lg z-20">
        <div className="bg-white/95 backdrop-blur-md border border-neutral-300 rounded-2xl p-3 sm:p-3.5 shadow-xl text-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="font-bold flex items-center gap-1.5 text-neutral-800">
              <Zap className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span className="hidden sm:inline">Degrees of Separation (BFS Shortest Path)</span>
              <span className="sm:hidden">BFS Shortest Path</span>
            </span>
            {bfsDetails && (
              <button 
                onClick={handleClearBfs} 
                className="text-[11px] text-neutral-400 hover:text-neutral-700 font-semibold"
              >
                Reset
              </button>
            )}
          </div>

          <div className="flex gap-2">
            <select
              value={targetBfsUser}
              onChange={(e) => setTargetBfsUser(e.target.value)}
              className="flex-1 min-w-0 bg-neutral-50 border border-neutral-300 rounded-lg px-2.5 py-1.5 text-xs text-neutral-900 font-medium focus:outline-none focus:border-[#0095f6] truncate"
            >
              <option value="">Select target scholar...</option>
              {allUsers.map(u => (
                <option key={u.username} value={u.username}>
                  {u.full_name} (@{u.username})
                </option>
              ))}
            </select>
            <button
              onClick={handleTraverseBfs}
              disabled={!targetBfsUser}
              className="bg-emerald-600 hover:bg-emerald-700 text-white px-3 sm:px-4 py-1.5 rounded-lg text-xs font-bold disabled:opacity-40 transition shadow-xs shrink-0"
            >
              Traverse
            </button>
          </div>

          {/* Path Output */}
          {bfsDetails && (
            <div className="mt-2.5 pt-2 border-t border-neutral-100">
              {bfsDetails.degree !== null ? (
                <div>
                  <div className="flex items-center justify-between text-emerald-700 font-bold text-[11px] mb-1">
                    <span>Hops: {bfsDetails.degree} degrees</span>
                    <span className="text-neutral-400 font-normal">O(V + E)</span>
                  </div>
                  <div className="bg-neutral-50 px-2.5 py-1.5 rounded-lg border border-neutral-200 text-[11px] font-mono text-neutral-700 break-words leading-relaxed">
                    {bfsDetails.path_usernames.join(' ➔ ')}
                  </div>
                </div>
              ) : (
                <span className="text-red-500 font-semibold text-[11px]">No connection path found between these scholars.</span>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
