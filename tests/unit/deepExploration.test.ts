import {
  collectVFormationGraphTopics,
  createGaggleLayer,
  createVFormationLayer,
  getNextPendingGaggleChapter,
  getVisibleVFormationBranches,
  setVFormationActivePath,
  updateGaggleChapter,
  updateVFormationBranch,
} from "@/lib/services";
import type { Story } from "@/types";

const DEEP_PREFERENCES = {
  lowCostMode: true,
  autoContinue: false,
  maxTokensPerRequest: 2200,
  dailyTokenWarning: 12000,
};

const BASE_STORY: Story = {
  id: "story-1",
  createdAt: "2026-05-08T00:00:00.000Z",
  topic: "How do tunnels get built?",
  title: "How do tunnels get built?",
  language: "en",
  layers: [],
  currentLayer: 2,
  narrativeStyle: "story",
  estimatedReadTime: 120,
  tags: ["engineering"],
  curiosityLinks: [],
  isFavorited: false,
  readProgress: 0,
  sourceReferences: [],
  sourceType: "manual",
  suggestedLayer: 2,
  feedback: [],
};

describe("deep exploration helpers", () => {
  it("creates a Gaggle layer, then advances chapter-by-chapter", () => {
    const layer = createGaggleLayer(BASE_STORY, DEEP_PREFERENCES, {
      title: "Tunnel Deep Dive",
      summary: "Start with structure, then deepen chapter by chapter.",
    });
    const deep = layer.deepExploration;

    expect(deep?.mode).toBe("gaggle");
    if (deep?.mode !== "gaggle") {
      return;
    }

    const chapter = getNextPendingGaggleChapter(deep);
    expect(chapter?.order).toBe(1);

    const updatedLayer = updateGaggleChapter(
      layer,
      chapter!.id,
      "## Opening Story\n\nWorkers measure geology first."
    );
    const updatedDeep = updatedLayer.deepExploration;

    expect(updatedDeep?.mode).toBe("gaggle");
    if (updatedDeep?.mode !== "gaggle") {
      return;
    }

    expect(updatedDeep.chapters[0]?.status).toBe("complete");
    expect(updatedLayer.content).toContain("Workers measure geology first.");
  });

  it("creates a V-Formation map and expands a branch with child branches", () => {
    const layer = createVFormationLayer(BASE_STORY, DEEP_PREFERENCES, {
      title: "Tunnel Rabbit Hole",
      summary: "Follow one branch at a time.",
    });
    const deep = layer.deepExploration;

    expect(deep?.mode).toBe("v-formation");
    if (deep?.mode !== "v-formation") {
      return;
    }

    const rootBranch = deep.branches[0]!;
    const expandedLayer = updateVFormationBranch(
      layer,
      rootBranch.id,
      "## History Trail\n\nTunnel boring went from hand tools to giant machines.",
      [
        {
          title: "Roman tunnels",
          question: "How did ancient builders survey underground?",
          whyItMatters: "It shows how much of tunneling is really about control.",
        },
        {
          title: "Modern TBMs",
          question: "Why can tunnel boring machines stay so accurate?",
          whyItMatters: "Precision is what makes modern tunneling scalable.",
        },
      ]
    );
    const expandedDeep = expandedLayer.deepExploration;

    expect(expandedDeep?.mode).toBe("v-formation");
    if (expandedDeep?.mode !== "v-formation") {
      return;
    }

    expect(expandedDeep.visitedBranchIds).toContain(rootBranch.id);
    expect(expandedDeep.branches.some((branch) => branch.parentId === rootBranch.id)).toBe(
      true
    );

    const focusedLayer = setVFormationActivePath(expandedLayer, rootBranch.id);
    const focusedDeep = focusedLayer.deepExploration;
    expect(focusedDeep?.mode).toBe("v-formation");
    if (focusedDeep?.mode !== "v-formation") {
      return;
    }

    const visibleBranches = getVisibleVFormationBranches(focusedDeep);
    expect(visibleBranches).toHaveLength(2);
  });

  it("extracts visited V-Formation branches for the knowledge graph", () => {
    const initialLayer = createVFormationLayer(BASE_STORY, DEEP_PREFERENCES);
    const initialDeep = initialLayer.deepExploration;
    expect(initialDeep?.mode).toBe("v-formation");
    if (initialDeep?.mode !== "v-formation") {
      return;
    }

    const layer = updateVFormationBranch(
      initialLayer,
      initialDeep.branches[0]!.id,
      "## History Trail\n\nBranch content.",
      [
        {
          title: "Roman tunnels",
          question: "How did ancient builders survey underground?",
          whyItMatters: "It shows how much of tunneling is really about control.",
        },
      ]
    );
    const story: Story = {
      ...BASE_STORY,
      layers: [layer],
    };

    const topics = collectVFormationGraphTopics(story);
    expect(topics[0]?.label).toBeTruthy();
    expect(topics[0]?.parentId).toContain("story:");
  });
});
