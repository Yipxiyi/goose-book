"use client";

import Link from "next/link";
import type { StoryGraphCacheEntry } from "@/types";

interface StoryGraphProps {
  graph: StoryGraphCacheEntry;
  lang: "zh" | "en";
}

function getNodePosition(index: number, total: number) {
  if (index === 0) {
    return { x: 50, y: 50 };
  }
  const angle = ((index - 1) / Math.max(1, total - 1)) * Math.PI * 2 - Math.PI / 2;
  const radius = index % 3 === 0 ? 34 : 28;
  return {
    x: 50 + Math.cos(angle) * radius,
    y: 50 + Math.sin(angle) * radius,
  };
}

function clipNodeLabel(label: string) {
  return label.length > 28 ? `${label.slice(0, 28)}...` : label;
}

export function StoryGraph({ graph, lang }: StoryGraphProps) {
  const orderedNodes = [...graph.nodes].sort((left, right) => {
    if (left.active) return -1;
    if (right.active) return 1;
    return left.label.localeCompare(right.label);
  });
  const positions = new Map(
    orderedNodes.map((node, index) => [
      node.id,
      getNodePosition(index, orderedNodes.length),
    ])
  );

  return (
    <div className="rounded-[2rem] border border-[#E8DED8] bg-[#2F2B28] p-4 text-white shadow-[0_18px_38px_rgba(47,43,40,0.16)]">
      <div className="relative aspect-[16/10] min-h-[24rem] overflow-hidden rounded-[1.5rem] bg-[radial-gradient(circle_at_50%_44%,rgba(251,185,41,0.18),rgba(47,43,40,0)_42%),linear-gradient(140deg,#2F2B28,#3D3530)]">
        <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100">
          {graph.edges.map((edge) => {
            const source = positions.get(edge.source);
            const target = positions.get(edge.target);
            if (!source || !target) return null;
            return (
              <line
                key={edge.id}
                x1={source.x}
                y1={source.y}
                x2={target.x}
                y2={target.y}
                stroke={edge.active ? "#FBB929" : "rgba(255,255,255,0.18)"}
                strokeWidth={edge.active ? 0.42 : 0.22}
              />
            );
          })}
        </svg>

        {orderedNodes.map((node) => {
          const position = positions.get(node.id) ?? { x: 50, y: 50 };
          const nodeContent = (
            <span
              className={`absolute max-w-[9rem] -translate-x-1/2 -translate-y-1/2 rounded-full border px-3 py-2 text-center font-sans text-xs font-black shadow-[0_12px_24px_rgba(0,0,0,0.22)] transition-transform hover:scale-105 ${
                node.active
                  ? "border-[#FBB929] bg-[#FBB929] text-[#2F2B28]"
                  : node.type === "story"
                  ? "border-white/30 bg-white text-[#2F2B28]"
                  : "border-white/20 bg-white/10 text-white backdrop-blur"
              }`}
              style={{ left: `${position.x}%`, top: `${position.y}%` }}
            >
              {clipNodeLabel(node.label)}
            </span>
          );

          if (node.storyId) {
            return (
              <Link key={node.id} href={`/reader?id=${node.storyId}`}>
                {nodeContent}
              </Link>
            );
          }

          if (node.topic) {
            return (
              <Link
                key={node.id}
                href={`/explore?topic=${encodeURIComponent(node.topic)}&source=curiosity-link`}
              >
                {nodeContent}
              </Link>
            );
          }

          return <span key={node.id}>{nodeContent}</span>;
        })}
      </div>
      <div className="mt-4 flex flex-wrap gap-2 text-xs font-sans text-white/70">
        <span>{orderedNodes.length} {lang === "zh" ? "个节点" : "nodes"}</span>
        <span>{graph.edges.length} {lang === "zh" ? "条关系" : "links"}</span>
      </div>
    </div>
  );
}
