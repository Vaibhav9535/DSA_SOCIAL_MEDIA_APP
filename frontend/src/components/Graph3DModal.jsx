import React, { useEffect, useRef, useState } from 'react';
import ForceGraph3D from '3d-force-graph';
import * as THREE from 'three';
import { 
  RotateCcw, 
  Zap, 
  Sparkles,
  ChevronRight
} from 'lucide-react';
import { fetchShortestPath } from '../api';

export function Graph3DModal({ currentUser, allUsers, graphData, onClose }) {
  const containerRef = useRef(null);
  const graphInstanceRef = useRef(null);
  const [selectedNode, setSelectedNode] = useState(null);
  const [targetBfsUser, setTargetBfsUser] = useState('');
  const [bfsDetails, setBfsDetails] = useState(null);
  const [bfsPathNodes, setBfsPathNodes] = useState(new Set());
  const [bfsPathLinks, setBfsPathLinks] = useState(new Set());

  useEffect(() => {
    if (!containerRef.current || graphData.nodes.length === 0) return;

    const Graph = new ForceGraph3D(containerRef.current)
      .backgroundColor('#0a0c14')
      .showNavInfo(false)
      .enableNodeDrag(true)
      .linkDirectionalParticles(2)
      .linkDirectionalParticleSpeed(0.005)
      .linkDirectionalParticleWidth(1.8);

    graphInstanceRef.current = Graph;

    // Node 3D Object
    Graph.nodeThreeObject(node => {
      const isCurrent = node.id === currentUser.username;
      const isSelected = selectedNode && node.id === selectedNode.id;
      const isBfsPath = bfsPathNodes.has(node.id);
      
      const group = new THREE.Group();
      const size = isCurrent ? 12 : isSelected ? 10 : isBfsPath ? 9 : 6;
      const color = isCurrent ? '#0095f6' : isBfsPath ? '#10b981' : isSelected ? '#f43f5e' : '#60a5fa';

      const geometry = new THREE.SphereGeometry(size, 24, 24);
      const material = new THREE.MeshStandardMaterial({
        color: color,
        roughness: 0.3,
        metalness: 0.7,
        emissive: color,
        emissiveIntensity: isCurrent ? 0.6 : isBfsPath ? 0.5 : 0.2,
      });

      const sphere = new THREE.Mesh(geometry, material);
      group.add(sphere);

      // Label
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      canvas.width = 384;
      canvas.height = 96;
      ctx.fillStyle = isCurrent ? 'rgba(0, 149, 246, 0.9)' : 'rgba(20, 25, 35, 0.85)';
      ctx.roundRect(10, 10, 364, 76, 16);
      ctx.fill();
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.font = 'bold 28px sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(node.label || node.id, 192, 38);

      ctx.font = '18px sans-serif';
      ctx.fillStyle = '#94a3b8';
      ctx.fillText(`@${node.id}`, 192, 64);

      const texture = new THREE.CanvasTexture(canvas);
      const spriteMaterial = new THREE.SpriteMaterial({ map: texture, depthWrite: false });
      const sprite = new THREE.Sprite(spriteMaterial);
      sprite.scale.set(30, 7.5, 1);
      sprite.position.set(0, size + 8, 0);
      group.add(sprite);

      return group;
    });

    Graph.linkColor(link => {
      const u1 = typeof link.source === 'object' ? link.source.id : link.source;
      const u2 = typeof link.target === 'object' ? link.target.id : link.target;
      const isPath = bfsPathLinks.has(`${u1}->${u2}`) || bfsPathLinks.has(`${u2}->${u1}`);
      const isCurrentLink = u1 === currentUser.username || u2 === currentUser.username;

      if (isPath) return '#10b981';
      if (isCurrentLink) return '#3b82f6';
      return '#334155';
    });

    Graph.linkWidth(link => {
      const u1 = typeof link.source === 'object' ? link.source.id : link.source;
      const u2 = typeof link.target === 'object' ? link.target.id : link.target;
      const isPath = bfsPathLinks.has(`${u1}->${u2}`) || bfsPathLinks.has(`${u2}->${u1}`);
      return isPath ? 3 : 1;
    });

    Graph.onNodeClick(node => {
      setSelectedNode(node);
      const distance = 80;
      const distRatio = 1 + distance / Math.hypot(node.x, node.y, node.z);
      Graph.cameraPosition(
        { x: node.x * distRatio, y: node.y * distRatio, z: node.z * distRatio },
        node,
        1400
      );
    });

    Graph.graphData(graphData);

    // Initial camera position
    const centerNode = graphData.nodes.find(n => n.id === currentUser.username);
    if (centerNode) {
      Graph.cameraPosition({ x: 0, y: 0, z: 240 }, centerNode, 1000);
    }

    return () => {
      if (graphInstanceRef.current) {
        graphInstanceRef.current._destructor?.();
      }
    };
  }, [graphData, currentUser, bfsPathNodes, bfsPathLinks]);

  const handleTraverseBfs = async () => {
    if (!targetBfsUser) return;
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
          { x: targetNode.x * 1.5, y: targetNode.y * 1.5, z: targetNode.z * 1.5 },
          targetNode,
          1500
        );
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex flex-col">
      {/* Top Header */}
      <div className="bg-neutral-900 border-b border-neutral-800 px-3 sm:px-6 py-2.5 sm:py-3 flex items-center justify-between z-10 text-white gap-2">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-blue-600 flex items-center justify-center font-bold text-xs sm:text-sm shrink-0">
            3D
          </div>
          <div className="min-w-0">
            <h2 className="text-xs sm:text-sm font-bold truncate">Chanakya Spatial Universe</h2>
            <p className="hidden sm:block text-[11px] text-neutral-400">Left-Click: Rotate • Right-Click: Pan • Scroll: Zoom</p>
          </div>
        </div>

        <button
          onClick={onClose}
          className="bg-neutral-800 hover:bg-neutral-700 text-white px-2.5 sm:px-3.5 py-1.5 rounded text-xs font-bold transition shrink-0"
        >
          ✕ Close
        </button>
      </div>

      {/* Canvas */}
      <div className="flex-1 relative w-full h-full">
        <div ref={containerRef} className="absolute inset-0 w-full h-full" />

        {/* Floating BFS Box */}
        <div className="absolute bottom-4 left-3 sm:left-5 z-20 bg-neutral-900/90 border border-neutral-700 rounded-lg p-3 text-white text-xs w-[calc(100%-1.5rem)] sm:w-80 max-w-sm shadow-2xl">
          <div className="font-bold flex items-center gap-1.5 mb-2 text-emerald-400">
            <Zap className="w-3.5 h-3.5" /> Shortest Chain Traversal (BFS)
          </div>
          <div className="flex gap-2 mb-2">
            <select
              value={targetBfsUser}
              onChange={(e) => setTargetBfsUser(e.target.value)}
              className="flex-1 bg-neutral-800 border border-neutral-700 rounded px-2 py-1 text-xs text-white focus:outline-none"
            >
              <option value="">Select target...</option>
              {allUsers.filter(u => u.username !== currentUser.username).map(u => (
                <option key={u.username} value={u.username}>
                  {u.full_name} (@{u.username})
                </option>
              ))}
            </select>
            <button
              onClick={handleTraverseBfs}
              disabled={!targetBfsUser}
              className="bg-emerald-600 hover:bg-emerald-500 text-white px-2.5 py-1 rounded text-xs font-bold disabled:opacity-40"
            >
              Path
            </button>
          </div>

          {bfsDetails && (
            <div className="text-[11px] text-neutral-300">
              {bfsDetails.degree !== null ? (
                <div>
                  <span className="text-emerald-400 font-bold">Hops: {bfsDetails.degree}</span>
                  <p className="mt-1 font-mono text-[10px] text-neutral-400">
                    {bfsDetails.path_usernames.join(' ➔ ')}
                  </p>
                </div>
              ) : (
                <span className="text-red-400">No path exists</span>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
