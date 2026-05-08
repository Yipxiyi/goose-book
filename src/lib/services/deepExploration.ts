import { v4 as uuid } from "uuid";
import type {
  DeepExplorationEstimate,
  GaggleChapter,
  GaggleDeepExploration,
  Story,
  StoryLayer,
  UserPreferences,
  VFormationBranch,
  VFormationDeepExploration,
} from "@/types";
import { getLayerByLevel } from "@/constants";

type LocalizedOutlineTemplate = Record<
  "zh" | "en",
  Array<{ title: string; goal: string }>
>;

type LocalizedBranchTemplate = Record<
  "zh" | "en",
  Array<{ title: string; question: string; whyItMatters: string }>
>;

const GAGGLE_OUTLINE_TEMPLATE: LocalizedOutlineTemplate = {
  zh: [
    { title: "开场故事", goal: "用一个具体场景把读者带进这个问题。" },
    { title: "核心概念", goal: "定义最关键的概念与边界。" },
    { title: "历史背景", goal: "交代这个问题是如何被发现或发展起来的。" },
    { title: "关键机制", goal: "拆开核心因果链，说明它如何运作。" },
    { title: "常见误解", goal: "指出读者最容易误会的地方。" },
    { title: "现实应用", goal: "连接到今天真实世界的应用与影响。" },
    { title: "延伸问题", goal: "打开下一步探索的入口。" },
    { title: "小结与学习路径", goal: "总结并给出进一步阅读建议。" },
  ],
  en: [
    { title: "Opening Story", goal: "Use a concrete scene to pull the reader into the topic." },
    { title: "Core Concepts", goal: "Define the most important ideas and boundaries." },
    { title: "Historical Background", goal: "Explain how this topic emerged or evolved." },
    { title: "Key Mechanisms", goal: "Break down the main causal chain behind it." },
    { title: "Common Misunderstandings", goal: "Surface the mistakes readers usually make." },
    { title: "Real-World Applications", goal: "Connect the topic to present-day use and impact." },
    { title: "Further Questions", goal: "Open the door to the next layer of curiosity." },
    { title: "Wrap-up and Learning Path", goal: "Summarize and suggest where to explore next." },
  ],
};

const V_FORMATION_BRANCH_TEMPLATE: LocalizedBranchTemplate = {
  zh: [
    {
      title: "历史线",
      question: "这个主题是如何一步步形成今天的样子的？",
      whyItMatters: "从时间线理解问题，经常能看见关键拐点。",
    },
    {
      title: "科学机制",
      question: "支撑它运作的核心机制到底是什么？",
      whyItMatters: "理解机制，才能真正掌握而不是只记表面结论。",
    },
    {
      title: "现实应用",
      question: "它今天在哪些真实场景里发挥作用？",
      whyItMatters: "应用会把抽象概念变得具体而有温度。",
    },
    {
      title: "争议与误解",
      question: "围绕它最常见的争议和误解是什么？",
      whyItMatters: "争议点往往最能暴露一个问题的复杂度。",
    },
    {
      title: "继续深入",
      question: "如果继续往下追，下一层最值得钻进去的方向是什么？",
      whyItMatters: "兔子洞最迷人的地方，是它总能自然分叉。",
    },
  ],
  en: [
    {
      title: "History Trail",
      question: "How did this topic become what it is today?",
      whyItMatters: "A timeline often reveals the turning points that matter most.",
    },
    {
      title: "Mechanism",
      question: "What are the core mechanisms underneath it?",
      whyItMatters: "Mechanisms turn surface facts into real understanding.",
    },
    {
      title: "Real-world Use",
      question: "Where does this show up in real life today?",
      whyItMatters: "Applications make abstract ideas concrete and memorable.",
    },
    {
      title: "Controversies and Misreadings",
      question: "What are the most common debates or misconceptions around it?",
      whyItMatters: "Disagreement often reveals the topic's real complexity.",
    },
    {
      title: "Go Deeper",
      question: "If we keep digging, what direction is the most promising next branch?",
      whyItMatters: "A rabbit hole stays alive because each branch opens another.",
    },
  ],
};

function pickLocale(story: Pick<Story, "language">): "zh" | "en" {
  return story.language.startsWith("zh") ? "zh" : "en";
}

function clampNumber(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function createDeepExplorationEstimate(
  mode: "gaggle" | "v-formation",
  preferences: UserPreferences["deepExploration"]
): DeepExplorationEstimate {
  const outlineTokens = mode === "gaggle" ? 700 : 650;
  const nextStepTokens = clampNumber(
    preferences.maxTokensPerRequest,
    400,
    mode === "gaggle" ? 3200 : 2800
  );
  const projectedTotalTokens =
    mode === "gaggle"
      ? outlineTokens + nextStepTokens * 4
      : outlineTokens + nextStepTokens * 3;

  return {
    outlineTokens,
    nextStepTokens,
    projectedTotalTokens,
    dailyWarningThreshold: preferences.dailyTokenWarning,
  };
}

function normalizeGaggleChapters(
  story: Pick<Story, "topic" | "language">,
  chapters?: Array<{ title?: string; goal?: string }>
): GaggleChapter[] {
  const locale = pickLocale(story);
  const fallback = GAGGLE_OUTLINE_TEMPLATE[locale];

  return fallback.map((section, index) => {
    const incoming = chapters?.[index];
    return {
      id: uuid(),
      title: incoming?.title?.trim() || section.title,
      goal: incoming?.goal?.trim() || section.goal,
      order: index + 1,
      status: "pending",
    };
  });
}

export function renderGaggleMarkdown(deep: GaggleDeepExploration): string {
  const lines = [
    `# ${deep.outlineTitle}`,
    "",
    deep.outlineSummary,
    "",
    "## Outline",
    ...deep.chapters.map(
      (chapter) =>
        `- ${chapter.order}. ${chapter.title}${chapter.content ? "" : " _(outline only)_"}`
    ),
  ];

  for (const chapter of deep.chapters) {
    lines.push("");
    lines.push(`## ${chapter.order}. ${chapter.title}`);
    lines.push("");
    lines.push(chapter.content?.trim() || chapter.goal);
  }

  return lines.join("\n");
}

export function createGaggleLayer(
  story: Pick<Story, "topic" | "language">,
  preferences: UserPreferences["deepExploration"],
  outline?: {
    title?: string;
    summary?: string;
    chapters?: Array<{ title?: string; goal?: string }>;
  }
): StoryLayer {
  const chapters = normalizeGaggleChapters(story, outline?.chapters);
  const deepExploration: GaggleDeepExploration = {
    mode: "gaggle",
    status: "ready",
    outlineTitle: outline?.title?.trim() || story.topic,
    outlineSummary:
      outline?.summary?.trim() ||
      (pickLocale(story) === "zh"
        ? "先确认章节结构，再逐章深入，不急着一次写成长文。"
        : "Confirm the chapter structure first, then deepen one chapter at a time instead of generating a single giant essay."),
    chapters,
    currentChapterId: chapters[0]?.id,
    autoContinue: preferences.autoContinue,
    paused: !preferences.autoContinue,
    estimate: createDeepExplorationEstimate("gaggle", preferences),
    updatedAt: new Date().toISOString(),
  };

  const layer = getLayerByLevel(4);
  return {
    id: uuid(),
    level: layer.level,
    codeName: layer.code,
    title: story.topic,
    content: renderGaggleMarkdown(deepExploration),
    readTime: layer.readTime,
    keyTakeaway: deepExploration.outlineSummary,
    deepExploration,
  };
}

export function getNextPendingGaggleChapter(
  deep: GaggleDeepExploration
): GaggleChapter | undefined {
  return deep.chapters.find((chapter) => chapter.status === "pending");
}

export function updateGaggleChapter(
  layer: StoryLayer,
  chapterId: string,
  content: string
): StoryLayer {
  if (layer.deepExploration?.mode !== "gaggle") {
    return layer;
  }

  const deep = layer.deepExploration;
  const chapters = deep.chapters.map((chapter) =>
    chapter.id === chapterId
      ? {
          ...chapter,
          content: content.trim(),
          status: "complete" as const,
          generatedAt: new Date().toISOString(),
        }
      : chapter
  );
  const nextChapter = chapters.find((chapter) => chapter.status === "pending");
  const updatedDeep: GaggleDeepExploration = {
    ...deep,
    chapters,
    currentChapterId: nextChapter?.id,
    status: nextChapter ? "ready" : "complete",
    updatedAt: new Date().toISOString(),
  };

  return {
    ...layer,
    content: renderGaggleMarkdown(updatedDeep),
    keyTakeaway: updatedDeep.outlineSummary,
    deepExploration: updatedDeep,
  };
}

export function setGaggleGenerationMode(
  layer: StoryLayer,
  input: { autoContinue?: boolean; paused?: boolean }
): StoryLayer {
  if (layer.deepExploration?.mode !== "gaggle") {
    return layer;
  }

  return {
    ...layer,
    deepExploration: {
      ...layer.deepExploration,
      autoContinue:
        input.autoContinue ?? layer.deepExploration.autoContinue,
      paused: input.paused ?? layer.deepExploration.paused,
      updatedAt: new Date().toISOString(),
    },
  };
}

function normalizeVFormationBranches(
  story: Pick<Story, "language">,
  branches?: Array<{
    title?: string;
    question?: string;
    whyItMatters?: string;
  }>
): VFormationBranch[] {
  const locale = pickLocale(story);
  const fallback = V_FORMATION_BRANCH_TEMPLATE[locale];

  return fallback.map((branch, index) => {
    const incoming = branches?.[index];
    return {
      id: uuid(),
      title: incoming?.title?.trim() || branch.title,
      question: incoming?.question?.trim() || branch.question,
      whyItMatters: incoming?.whyItMatters?.trim() || branch.whyItMatters,
      depth: 1,
      status: "map",
      childBranchIds: [],
    };
  });
}

export function renderVFormationMarkdown(
  deep: VFormationDeepExploration
): string {
  const lines = [
    `# ${deep.mapTitle}`,
    "",
    deep.mapSummary,
    "",
    "## Branch Map",
    ...deep.branches
      .filter((branch) => branch.depth === 1)
      .map((branch) => `- ${branch.title}: ${branch.question}`),
  ];

  for (const branchId of deep.visitedBranchIds) {
    const branch = deep.branches.find((candidate) => candidate.id === branchId);
    if (!branch?.content) {
      continue;
    }

    lines.push("");
    lines.push(`## ${branch.title}`);
    lines.push("");
    lines.push(branch.content.trim());
  }

  return lines.join("\n");
}

export function createVFormationLayer(
  story: Pick<Story, "topic" | "language">,
  preferences: UserPreferences["deepExploration"],
  map?: {
    title?: string;
    summary?: string;
    branches?: Array<{
      title?: string;
      question?: string;
      whyItMatters?: string;
    }>;
  }
): StoryLayer {
  const branches = normalizeVFormationBranches(story, map?.branches);
  const deepExploration: VFormationDeepExploration = {
    mode: "v-formation",
    status: "ready",
    mapTitle: map?.title?.trim() || story.topic,
    mapSummary:
      map?.summary?.trim() ||
      (pickLocale(story) === "zh"
        ? "先生成探索地图，再沿着你真正感兴趣的分支继续深入。"
        : "Generate the exploration map first, then keep digging only along the branches you care about."),
    branches,
    activePath: [],
    visitedBranchIds: [],
    paused: true,
    estimate: createDeepExplorationEstimate("v-formation", preferences),
    updatedAt: new Date().toISOString(),
  };

  const layer = getLayerByLevel(5);
  return {
    id: uuid(),
    level: layer.level,
    codeName: layer.code,
    title: story.topic,
    content: renderVFormationMarkdown(deepExploration),
    readTime: layer.readTime,
    keyTakeaway: deepExploration.mapSummary,
    deepExploration,
  };
}

export function getVFormationBranch(
  layer: StoryLayer,
  branchId: string
): VFormationBranch | undefined {
  if (layer.deepExploration?.mode !== "v-formation") {
    return undefined;
  }

  return layer.deepExploration.branches.find((branch) => branch.id === branchId);
}

export function updateVFormationBranch(
  layer: StoryLayer,
  branchId: string,
  content: string,
  childBranches: Array<{
    title: string;
    question: string;
    whyItMatters: string;
  }>
): StoryLayer {
  if (layer.deepExploration?.mode !== "v-formation") {
    return layer;
  }

  const deep = layer.deepExploration;
  const target = deep.branches.find((branch) => branch.id === branchId);
  if (!target) {
    return layer;
  }

  const createdChildren = childBranches.slice(0, 3).map((branch) => ({
    id: uuid(),
    parentId: branchId,
    title: branch.title.trim(),
    question: branch.question.trim(),
    whyItMatters: branch.whyItMatters.trim(),
    depth: target.depth + 1,
    status: "map" as const,
    childBranchIds: [],
  }));

  const branches = deep.branches.map((branch) =>
    branch.id === branchId
      ? {
          ...branch,
          content: content.trim(),
          status: "complete" as const,
          childBranchIds: createdChildren.map((child) => child.id),
          generatedAt: new Date().toISOString(),
        }
      : branch
  );

  const updatedDeep: VFormationDeepExploration = {
    ...deep,
    branches: [...branches, ...createdChildren],
    activePath: [...deep.activePath, branchId],
    visitedBranchIds: Array.from(new Set([...deep.visitedBranchIds, branchId])),
    status: "ready",
    updatedAt: new Date().toISOString(),
  };

  return {
    ...layer,
    content: renderVFormationMarkdown(updatedDeep),
    keyTakeaway: updatedDeep.mapSummary,
    deepExploration: updatedDeep,
  };
}

export function setVFormationPaused(
  layer: StoryLayer,
  paused: boolean
): StoryLayer {
  if (layer.deepExploration?.mode !== "v-formation") {
    return layer;
  }

  return {
    ...layer,
    deepExploration: {
      ...layer.deepExploration,
      paused,
      updatedAt: new Date().toISOString(),
    },
  };
}

export function setVFormationActivePath(
  layer: StoryLayer,
  branchId?: string
): StoryLayer {
  if (layer.deepExploration?.mode !== "v-formation") {
    return layer;
  }

  const deep = layer.deepExploration;
  if (!branchId) {
    return {
      ...layer,
      deepExploration: {
        ...deep,
        activePath: [],
        updatedAt: new Date().toISOString(),
      },
    };
  }

  const branchesById = new Map(deep.branches.map((branch) => [branch.id, branch]));
  const path: string[] = [];
  let cursor = branchesById.get(branchId);
  while (cursor) {
    path.unshift(cursor.id);
    cursor = cursor.parentId ? branchesById.get(cursor.parentId) : undefined;
  }

  return {
    ...layer,
    deepExploration: {
      ...deep,
      activePath: path,
      updatedAt: new Date().toISOString(),
    },
  };
}

export function getVisibleVFormationBranches(
  deep: VFormationDeepExploration
): VFormationBranch[] {
  const activeBranchId = deep.activePath.at(-1);
  if (!activeBranchId) {
    return deep.branches.filter((branch) => branch.depth === 1);
  }

  return deep.branches.filter((branch) => branch.parentId === activeBranchId);
}

export function collectVFormationGraphTopics(story: Story): Array<{
  id: string;
  label: string;
  parentId?: string;
}> {
  const layer = story.layers.find(
    (candidate) => candidate.deepExploration?.mode === "v-formation"
  );

  if (layer?.deepExploration?.mode !== "v-formation") {
    return [];
  }

  const deep = layer.deepExploration;
  return deep.visitedBranchIds
    .map((branchId) => deep.branches.find((branch) => branch.id === branchId))
    .filter((branch): branch is VFormationBranch => Boolean(branch))
    .map((branch) => ({
      id: `deep:${story.id}:${branch.id}`,
      label: branch.title,
      parentId: branch.parentId
        ? `deep:${story.id}:${branch.parentId}`
        : `story:${story.id}`,
    }));
}
