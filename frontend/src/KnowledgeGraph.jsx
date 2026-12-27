import { useMemo } from 'react';

function KnowledgeGraph({ discoveries, activeTitle, onSelectTopic }) {
  const { nodes, edges } = useMemo(() => {
    if (!discoveries || discoveries.length === 0) {
      return { nodes: [], edges: [] };
    }

    const width = 840;
    const height = 480;
    const cx = width / 2;
    const cy = height / 2;

    const nodeMap = new Map();
    const edgeList = [];

    // 1. Place primary (saved in MongoDB) discoveries in a well-spaced ring
    const savedRadius =
      discoveries.length === 1 ? 0 : Math.min(135, 75 + discoveries.length * 10);

    discoveries.forEach((doc, i) => {
      const angle = (2 * Math.PI * i) / discoveries.length - Math.PI / 2;
      const x = cx + savedRadius * Math.cos(angle);
      const y = cy + savedRadius * Math.sin(angle);

      nodeMap.set(doc.title.toLowerCase(), {
        id: doc.title.toLowerCase(),
        title: doc.title,
        x,
        y,
        angle,
        isSaved: true,
        originYear: doc.originYear,
      });
    });

    // 2. Add related concepts as outer nodes with wider spread
    const edgeSeen = new Set();

    discoveries.forEach((doc) => {
      const sourceNode = nodeMap.get(doc.title.toLowerCase());
      const relatedList = (doc.related || []).slice(0, 4);

      relatedList.forEach((relTitle, rIdx) => {
        const key = relTitle.toLowerCase();

        if (!nodeMap.has(key)) {
          const baseAngle = Math.atan2(sourceNode.y - cy, sourceNode.x - cx);
          const spread = (rIdx - (relatedList.length - 1) / 2) * 0.58;
          const dist = discoveries.length === 1 ? 145 : 98;
          const angle =
            discoveries.length === 1
              ? (2 * Math.PI * rIdx) / relatedList.length - Math.PI / 2
              : baseAngle + spread;

          const x = Math.max(85, Math.min(width - 85, sourceNode.x + dist * Math.cos(angle)));
          const y = Math.max(45, Math.min(height - 45, sourceNode.y + dist * Math.sin(angle)));

          nodeMap.set(key, {
            id: key,
            title: relTitle,
            x,
            y,
            angle,
            isSaved: false,
            originYear: null,
          });
        }

        const edgeKey = [sourceNode.id, key].sort().join('||');
        if (!edgeSeen.has(edgeKey)) {
          edgeSeen.add(edgeKey);
          edgeList.push({
            source: sourceNode.id,
            target: key,
            isPrimaryEdge: nodeMap.get(key)?.isSaved,
          });
        }
      });
    });

    return { nodes: Array.from(nodeMap.values()), edges: edgeList };
  }, [discoveries]);

  if (nodes.length === 0) return null;

  const nodeById = Object.fromEntries(nodes.map((n) => [n.id, n]));

  return (
    <div className="rounded-2xl bg-slate-900/70 border border-slate-800 p-4 sm:p-6 mb-10 overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-widest text-indigo-400">
            Knowledge Graph
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Click any node to jump to its origin. Indigo nodes are saved in your database.
          </p>
        </div>
        <div className="flex items-center gap-3 text-[11px] text-slate-400">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-indigo-500 inline-block" />
            Saved
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-slate-600 inline-block" />
            Connected
          </span>
        </div>
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox="0 0 840 480"
          className="w-full h-auto min-w-[600px] select-none"
        >
          {/* Edges */}
          {edges.map((edge) => {
            const a = nodeById[edge.source];
            const b = nodeById[edge.target];
            if (!a || !b) return null;
            return (
              <line
                key={`${edge.source}-${edge.target}`}
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                stroke={edge.isPrimaryEdge ? '#6366f1' : '#334155'}
                strokeWidth={edge.isPrimaryEdge ? 2 : 1.2}
                strokeOpacity={edge.isPrimaryEdge ? 0.75 : 0.6}
              />
            );
          })}

          {/* Nodes */}
          {nodes.map((node) => {
            const isActive =
              activeTitle && activeTitle.toLowerCase() === node.title.toLowerCase();
            const radius = node.isSaved ? (isActive ? 11 : 9) : 5.5;

            // Smart label positioning so text never collides at the top/bottom
            let labelX = node.x;
            let labelY = node.y - radius - 8;
            let textAnchor = 'middle';

            if (!node.isSaved) {
              const cos = Math.cos(node.angle);
              const sin = Math.sin(node.angle);
              labelX = node.x + cos * (radius + 10);
              labelY = node.y + sin * (radius + 12) + 3;
              if (cos > 0.35) textAnchor = 'start';
              else if (cos < -0.35) textAnchor = 'end';
            }

            const shortLabel =
              node.title.length > 20 ? `${node.title.slice(0, 18)}…` : node.title;

            return (
              <g
                key={node.id}
                onClick={() => onSelectTopic(node.title)}
                className="cursor-pointer group"
              >
                <title>{node.title}</title>
                {isActive && (
                  <circle
                    cx={node.x}
                    cy={node.y}
                    r={18}
                    fill="#6366f1"
                    fillOpacity="0.22"
                  />
                )}
                <circle
                  cx={node.x}
                  cy={node.y}
                  r={radius}
                  fill={isActive ? '#a5b4fc' : node.isSaved ? '#6366f1' : '#475569'}
                  stroke={isActive ? '#ffffff' : node.isSaved ? '#818cf8' : '#64748b'}
                  strokeWidth={isActive ? 2 : 1.5}
                  className="transition-all duration-150"
                />
                <text
                  x={labelX}
                  y={labelY}
                  textAnchor={textAnchor}
                  className={`text-[10px] font-medium pointer-events-none ${
                    isActive
                      ? 'fill-white font-bold'
                      : node.isSaved
                      ? 'fill-indigo-200'
                      : 'fill-slate-400'
                  }`}
                >
                  {shortLabel}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

export default KnowledgeGraph;