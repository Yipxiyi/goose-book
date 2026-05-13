"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { KnowledgeEdge, KnowledgeGraphSnapshot, KnowledgeNode } from "@/types";

interface KnowledgeGraphCanvasProps {
  snapshot: KnowledgeGraphSnapshot;
  highlightStoryIds?: string[];
  onSelectNode?: (node: KnowledgeNode) => void;
  labels: {
    legend: string;
    hover: string;
    hoverEmpty: string;
    topNodes: string;
    topic: string;
    story: string;
    tag: string;
    reset: string;
    linkedStories: string;
    aggregatedSuffix: string;
  };
}

interface RenderNode extends KnowledgeNode {
  x: number;
  y: number;
  radius: number;
  fill: string;
}

const TYPE_COLORS = {
  topic: "#FBB929",
  story: "#E89B00",
  tag: "#7D746D",
} as const;
const WARM_PANEL_CLASS =
  "rounded-2xl border border-[#E8DED8] bg-[#F6F1EE] p-4 dark:border-gray-700 dark:bg-gray-900/50";
const GRAPH_BUTTON_CLASS =
  "rounded-full border border-[#E8DED8] bg-white font-sans font-black text-[#7D746D] transition-colors hover:border-[#FBB929] hover:bg-[#FFF5D6] hover:text-[#2F2B28] dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 dark:hover:bg-gray-800";

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function buildRenderableNodes(nodes: KnowledgeNode[]): {
  nodes: RenderNode[];
  hiddenCount: number;
} {
  const maxVisible = 96;
  const visible = nodes.slice(0, maxVisible);
  const hiddenCount = Math.max(0, nodes.length - visible.length);
  const centers = {
    topic: { x: 190, y: 160 },
    story: { x: 360, y: 330 },
    tag: { x: 530, y: 160 },
  } as const;
  const typeOffsets = {
    topic: 0,
    story: 0.7,
    tag: 1.4,
  } as const;

  const grouped = {
    topic: visible.filter((node) => node.type === "topic"),
    story: visible.filter((node) => node.type === "story"),
    tag: visible.filter((node) => node.type === "tag"),
  };

  const positioned: RenderNode[] = [];
  (Object.keys(grouped) as Array<keyof typeof grouped>).forEach((type) => {
    grouped[type].forEach((node, index) => {
      const ring = Math.floor(index / 8);
      const angle = typeOffsets[type] + index * 0.72;
      const radiusBase = 42 + ring * 32;
      positioned.push({
        ...node,
        x: centers[type].x + Math.cos(angle) * radiusBase,
        y: centers[type].y + Math.sin(angle) * radiusBase,
        radius: clamp(10 + node.weight * 1.8, 10, 24),
        fill: TYPE_COLORS[type],
      });
    });
  });

  return {
    nodes: positioned,
    hiddenCount,
  };
}

function edgeOpacity(edge: KnowledgeEdge): number {
  return clamp(0.18 + edge.weight * 0.06, 0.2, 0.65);
}

function edgeWidth(edge: KnowledgeEdge): number {
  return clamp(1 + edge.weight * 0.3, 1, 4);
}

function clipText(value: string, limit: number): string {
  return value.length > limit ? `${value.slice(0, limit - 1)}...` : value;
}

export function KnowledgeGraphCanvas({
  snapshot,
  highlightStoryIds = [],
  onSelectNode,
  labels,
}: KnowledgeGraphCanvasProps) {
  const [selectedNode, setSelectedNode] = useState<KnowledgeNode | null>(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const dragStartRef = useRef<{ x: number; y: number } | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const { nodes, hiddenCount } = useMemo(
    () => buildRenderableNodes(snapshot.nodes),
    [snapshot.nodes]
  );
  const nodeMap = useMemo(
    () => new Map(nodes.map((node) => [node.id, node])),
    [nodes]
  );
  const visibleEdges = useMemo(
    () =>
      snapshot.edges.filter(
        (edge) => nodeMap.has(edge.source) && nodeMap.has(edge.target)
      ),
    [nodeMap, snapshot.edges]
  );

  const highlightedIds = new Set(highlightStoryIds);

  useEffect(() => {
    setSelectedNode(null);
  }, [snapshot.id]);

  return (
    <div className="gb-surface p-4">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div className="text-sm font-sans text-[#7D746D] dark:text-gray-300">
          {snapshot.nodeCount} nodes · {snapshot.edgeCount} edges
          {hiddenCount > 0 ? ` · +${hiddenCount} ${labels.aggregatedSuffix}` : ""}
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setZoom((current) => clamp(current - 0.12, 0.6, 1.8))}
            className={`${GRAPH_BUTTON_CLASS} h-8 w-8 text-sm`}
          >
            -
          </button>
          <button
            type="button"
            onClick={() => {
              setZoom(1);
              setPan({ x: 0, y: 0 });
            }}
            className={`${GRAPH_BUTTON_CLASS} px-3 py-1 text-xs`}
          >
            {labels.reset}
          </button>
          <button
            type="button"
            onClick={() => setZoom((current) => clamp(current + 0.12, 0.6, 1.8))}
            className={`${GRAPH_BUTTON_CLASS} h-8 w-8 text-sm`}
          >
            +
          </button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_220px]">
        <div className="hidden min-h-[440px] overflow-hidden rounded-[1.5rem] border border-[#E8DED8] bg-[#FBF8F4] shadow-inner dark:border-gray-700 dark:bg-gray-900/50 sm:block">
          <svg
            ref={svgRef}
            viewBox="0 0 720 440"
            className="h-full w-full cursor-grab"
            onWheel={(event) => {
              event.preventDefault();
              setZoom((current) =>
                clamp(current + (event.deltaY > 0 ? -0.08 : 0.08), 0.6, 1.8)
              );
            }}
            onPointerDown={(event) => {
              setDragging(true);
              dragStartRef.current = { x: event.clientX, y: event.clientY };
            }}
            onPointerMove={(event) => {
              if (!dragging || !dragStartRef.current) {
                return;
              }
              const deltaX = event.clientX - dragStartRef.current.x;
              const deltaY = event.clientY - dragStartRef.current.y;
              dragStartRef.current = { x: event.clientX, y: event.clientY };
              setPan((current) => ({
                x: current.x + deltaX,
                y: current.y + deltaY,
              }));
            }}
            onPointerUp={() => {
              setDragging(false);
              dragStartRef.current = null;
            }}
            onPointerLeave={() => {
              setDragging(false);
              dragStartRef.current = null;
            }}
          >
            <g transform={`translate(${pan.x} ${pan.y}) scale(${zoom})`}>
              {visibleEdges.map((edge) => {
                const source = nodeMap.get(edge.source);
                const target = nodeMap.get(edge.target);
                if (!source || !target) {
                  return null;
                }

                return (
                  <line
                    key={edge.id}
                    x1={source.x}
                    y1={source.y}
                    x2={target.x}
                    y2={target.y}
                    stroke="#D8C8BD"
                    strokeWidth={edgeWidth(edge)}
                    strokeOpacity={edgeOpacity(edge)}
                  />
                );
              })}

              {nodes.map((node) => {
                const highlighted = node.storyIds.some((storyId) =>
                  highlightedIds.has(storyId)
                );
                return (
                  <g
                    key={node.id}
                    onPointerDown={(event) => event.stopPropagation()}
                    onPointerEnter={() => setSelectedNode(node)}
                    onClick={(event) => {
                      event.stopPropagation();
                      setSelectedNode(node);
                      onSelectNode?.(node);
                    }}
                    className="cursor-pointer"
                  >
                    <circle
                      cx={node.x}
                      cy={node.y}
                      r={node.radius + (highlighted ? 4 : 0)}
                      fill={node.fill}
                      fillOpacity={highlighted ? 0.98 : 0.82}
                      stroke={highlighted ? "#2F2B28" : "#ffffff"}
                      strokeWidth={highlighted ? 3 : 2}
                    />
                    <text
                      x={node.x}
                      y={node.y + node.radius + 12}
                      textAnchor="middle"
                      className="fill-[#5E554F] text-[10px] font-medium dark:fill-gray-200"
                    >
                      {node.label.length > 18
                        ? `${node.label.slice(0, 18)}...`
                        : node.label}
                    </text>
                  </g>
                );
              })}
            </g>
          </svg>
        </div>

        <div className="space-y-3">
          <div className={WARM_PANEL_CLASS}>
            <div className="mb-2 text-sm font-sans font-black text-[#2F2B28] dark:text-gray-100">
              {labels.legend}
            </div>
            <LegendItem color={TYPE_COLORS.topic} label={labels.topic} />
            <LegendItem color={TYPE_COLORS.story} label={labels.story} />
            <LegendItem color={TYPE_COLORS.tag} label={labels.tag} />
          </div>

          <div className={WARM_PANEL_CLASS}>
            <div className="mb-2 text-sm font-sans font-black text-[#2F2B28] dark:text-gray-100">
              {labels.hover}
            </div>
            {selectedNode ? (
              <div className="space-y-2 text-sm text-[#7D746D] dark:text-gray-300">
                <div className="font-semibold text-[#2F2B28] dark:text-gray-100">
                  {clipText(selectedNode.label, 42)}
                </div>
                <div>{selectedNode.type}</div>
                <div>
                  {selectedNode.storyIds.length} {labels.linkedStories}
                </div>
                {selectedNode.summary && (
                  <p className="leading-6">
                    {clipText(selectedNode.summary, 140)}
                  </p>
                )}
              </div>
            ) : (
              <div className="text-sm text-[#7D746D] dark:text-gray-400">
                {labels.hoverEmpty}
              </div>
            )}
          </div>

          <div className={`${WARM_PANEL_CLASS} sm:hidden`}>
            <div className="mb-2 text-sm font-sans font-black text-[#2F2B28] dark:text-gray-100">
              {labels.topNodes}
            </div>
            <div className="space-y-2">
              {nodes.slice(0, 8).map((node) => (
                <button
                  key={node.id}
                  type="button"
                  onClick={() => {
                    setSelectedNode(node);
                    onSelectNode?.(node);
                  }}
                  className="block w-full rounded-xl border border-[#E8DED8] bg-white px-3 py-2 text-left text-sm font-semibold text-[#2F2B28] transition-colors hover:border-[#FBB929] hover:bg-[#FFF5D6] dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200"
                >
                  {node.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function LegendItem({ color, label }: { color: string; label: string }) {
  return (
    <div className="mb-2 flex items-center gap-2 text-sm text-[#7D746D] dark:text-gray-300">
      <span
        className="inline-block h-3 w-3 rounded-full"
        style={{ backgroundColor: color }}
      />
      <span>{label}</span>
    </div>
  );
}
