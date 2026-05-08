import type {
  LayerCode,
  NarrativeStyle,
  StoryLanguageCode,
  UILanguage,
} from "@/types";
import { getLanguageInstruction } from "@/lib/i18n";

export function getNarrativeStyleInstruction(
  style: NarrativeStyle,
  lang: UILanguage
): string {
  const styles: Record<NarrativeStyle, { zh: string; en: string }> = {
    story: {
      zh: "用一个虚构人物的视角展开叙事。主角有名字、有处境、有情绪，知识作为情节推进的副产品自然浮现。语言亲切，节奏舒缓，像朋友在讲一段经历。",
      en: "Narrate through a fictional character's perspective. The character has a name, a situation, emotions. Knowledge emerges naturally as a byproduct of the plot. Warm tone, relaxed pace, like a friend telling a story.",
    },
    detective: {
      zh: "从一个谜题或矛盾出发，逐步揭示线索，层层推进，最终揭开真相。语气带有悬念感，段落节奏紧凑，常以问句收尾引发读者思考。",
      en: "Start from a mystery or contradiction, gradually reveal clues, layer by layer, finally unveiling the truth. Suspenseful tone, tight pacing, often ending paragraphs with questions to provoke thought.",
    },
    timeTravel: {
      zh: "将读者带回知识被发现的历史现场，以亲历者视角讲述。注重时代细节和人物刻画，语气亲切，像在讲述一段往事。",
      en: "Transport the reader to the historical moment of discovery, told from a first-person witness perspective. Rich period details and character portrayal, intimate tone like recounting old memories.",
    },
    conversation: {
      zh: "以两个角色之间的对话推进叙事。一个角色代表好奇的普通人，不断提问和质疑；另一个代表知识渊博的讲解者，耐心解答并引导。语气轻松、口语化。",
      en: "Drive the narrative through dialogue between two characters. One represents a curious layperson, constantly questioning; the other is a knowledgeable explainer, patiently answering and guiding. Casual, conversational tone.",
    },
    experiment: {
      zh: "引导读者想象自己正在动手做一个实验，逐步描述操作步骤，同时解释每一步背后的原理。语气鼓励式，带着你也可以试试的亲切感。",
      en: "Guide the reader to imagine they're doing an experiment, describing steps while explaining the principles behind each. Encouraging tone, with a 'you can try this too' warmth.",
    },
    poetic: {
      zh: "行文自由、富有韵律感，用意象和隐喻来传递知识。短句与长句交替，像诗一样有呼吸感。让读者在感受美的同时理解原理。",
      en: "Free-flowing prose rich in rhythm, using imagery and metaphor to convey knowledge. Alternating short and long sentences, breathing like poetry. Let readers feel beauty while understanding principles.",
    },
    dictionary: {
      zh: "结构清晰、信息密度高，用定义—分类—例证的方式组织内容。段落短小精悍，追求一眼看懂，三秒记住。",
      en: "Clear structure, high information density, organized as definition-classification-examples. Short, punchy paragraphs. Aim for 'understand at a glance, remember in three seconds'.",
    },
    casual: {
      zh: "用现代口语和网络化表达来讲正经知识，语气像一个特别会聊天的朋友在饭桌上给你讲故事。善用反差，节奏明快，金句频出。",
      en: "Use modern casual language and internet-style expression to tell serious knowledge. Tone like a witty friend telling stories at dinner. Play with contrast, snappy rhythm, quotable lines.",
    },
  };

  return styles[style]?.[lang] ?? styles.story[lang];
}

export function getLayerInstruction(layer: LayerCode, lang: UILanguage): string {
  const instructions: Record<LayerCode, { zh: string; en: string }> = {
    Egg: {
      zh: "用一句话(不超过30个字)给出最核心的答案。简洁、准确、有趣。",
      en: "Give the core answer in one sentence (under 30 words). Concise, accurate, engaging.",
    },
    Gosling: {
      zh: "写一个2分钟左右能读完的快速故事。涵盖核心概念，用生动的例子让读者快速理解。约300-500字。",
      en: "Write a quick story readable in about 2 minutes. Cover core concepts with vivid examples. About 300-500 words.",
    },
    Goose: {
      zh: "写一个8分钟完整故事。有背景、有细节、有深度，涵盖发现历史、核心原理、有趣细节和文化影响。约1500-2500字。",
      en: "Write an 8-minute complete story. Include background, details, depth — covering discovery history, core principles, interesting details, and cultural impact. About 1500-2500 words.",
    },
    Gaggle: {
      zh: "写一个30分钟的深入探索。从多个角度展开，涉及相关领域的交叉知识，包含延伸阅读方向。约4000-6000字。",
      en: "Write a 30-minute deep dive. Expand from multiple angles, include cross-disciplinary connections and further reading directions. About 4000-6000 words.",
    },
    "V-Formation": {
      zh: "写一个2小时的兔子洞式探索。全面深入，多分支展开，形成知识网络。包含大量延伸好奇点。约8000-12000字。",
      en: "Write a 2-hour rabbit hole exploration. Comprehensive depth, multiple branches, forming a knowledge network. Include extensive curiosity links. About 8000-12000 words.",
    },
  };

  return instructions[layer]?.[lang] ?? instructions.Gosling[lang];
}

export function buildStoryPrompt(
  topic: string,
  layer: LayerCode,
  style: NarrativeStyle,
  lang: StoryLanguageCode,
  customStyle?: {
    name?: string;
    promptInstruction?: string;
    examples?: string[];
  },
  sourceContext?: {
    extraInstructions?: string;
    sourceMaterial?: string;
    sourceSite?: string;
    sourceTitle?: string;
    sourceUrl?: string;
  }
): { system: string; user: string } {
  const langInstruction = getLanguageInstruction(lang);
  const uiLanguage = lang.startsWith("zh") ? "zh" : "en";
  const styleInstruction =
    customStyle?.promptInstruction?.trim() ||
    getNarrativeStyleInstruction(style, uiLanguage);
  const layerInstruction = getLayerInstruction(layer, uiLanguage);
  const styleName = customStyle?.name?.trim() || style;

  const system = `你是一个知识故事化专家，擅长把任何话题转化为引人入胜的故事。

${langInstruction}

你的叙事风格是「${styleName}」：
${styleInstruction}
${customStyle?.examples?.length
  ? `\n风格示例：\n${customStyle.examples
      .map((example, index) => `${index + 1}. ${example}`)
      .join("\n")}`
  : ""}

输出要求：
- 使用 Markdown 格式
- 用合适的标题开头
- 内容要有层次感，段落分明
- 适当使用比喻和类比降低理解门槛
- 在内容末尾添加一个 "---" 分隔线
- 然后以 "## 好奇链接" 为标题，列出 2-3 个自然延伸的好奇话题
- 每个好奇链接格式：- 话题描述(为什么这个话题有趣)
- 好奇链接要与当前话题自然关联，激发读者继续探索的欲望
- 如果提供了来源材料，请优先基于来源事实生成，并明确区分来源事实、合理推测、故事化表达`;

  const user = `请为以下话题生成一个故事：

话题：${topic}

层级要求：${layerInstruction}

请注意：
1. 内容要准确，基于公认的科学事实
2. 行文自然流畅，不要有翻译腔
3. 好奇链接要自然引出，不要太生硬
${sourceContext?.sourceTitle ? `4. 来源标题：${sourceContext.sourceTitle}` : ""}
${sourceContext?.sourceSite ? `5. 来源站点：${sourceContext.sourceSite}` : ""}
${sourceContext?.sourceUrl ? `6. 来源链接：${sourceContext.sourceUrl}` : ""}
${sourceContext?.extraInstructions ? `7. 附加要求：${sourceContext.extraInstructions}` : ""}

${sourceContext?.sourceMaterial ? `请基于以下来源材料改写：
${sourceContext.sourceMaterial}` : ""}`;

  return { system, user };
}

export function buildComplexityAssessmentPrompt(
  topic: string,
  lang: UILanguage
): string {
  if (lang === "zh") {
    return `分析以下问题的复杂度，返回推荐的阅读层级。

问题：${topic}

评估维度：
- 问题是否有明确答案(事实性 vs 开放性)
- 涉及知识领域的广度
- 背景知识的前置需求
- 探索潜力

层级定义：
1 = Egg：一句话能回答的简单事实
2 = Gosling：2分钟快速了解的基础概念
3 = Goose：需要背景知识的完整解释
4 = Gaggle：涉及多维度的深入分析
5 = V-Formation：开放性问题，可无限探索

请严格返回以下 JSON 格式，不要包含其他内容：
{"suggestedLayer": 1-5, "reason": "简短理由(15字以内)"}`;
  }

  return `Analyze the complexity of the following question and recommend a reading layer.

Question: ${topic}

Assessment dimensions:
- Does it have a clear answer (factual vs open-ended)
- Breadth of knowledge domains involved
- Prerequisite background knowledge needed
- Exploration potential

Layer definitions:
1 = Egg: Simple fact answerable in one sentence
2 = Gosling: Basic concept for a 2-minute quick read
3 = Goose: Full explanation requiring background knowledge
4 = Gaggle: Multi-dimensional deep analysis
5 = V-Formation: Open-ended, infinitely explorable

Return ONLY this JSON format, no other content:
{"suggestedLayer": 1-5, "reason": "Brief reason (under 10 words)"}`;
}

export function buildCuriosityLinksPrompt(
  topic: string,
  lang: UILanguage
): string {
  if (lang === "zh") {
    return `基于话题「${topic}」，生成 3 个自然延伸的好奇话题。

要求：
- 与原话题自然关联，不要生硬
- 每个话题应该激发好奇心
- 覆盖不同方向(不要都是同一类延伸)

请严格返回以下 JSON 格式：
{"links": [{"topic": "延伸话题", "linkText": "自然语言描述", "relationType": "关系类型"}]}`;
  }

  return `Based on the topic "${topic}", generate 3 naturally extending curiosity topics.

Requirements:
- Naturally connected to the original topic
- Each should spark curiosity
- Cover different directions

Return ONLY this JSON format:
{"links": [{"topic": "Extended topic", "linkText": "Natural language description", "relationType": "Relation type"}]}`;
}

function buildDeepSystemPrompt(lang: StoryLanguageCode): string {
  return `你是 Goose Book 的深度探索编辑。

${getLanguageInstruction(lang)}

你的任务不是一次性写超长文章，而是：
- 先搭结构，再逐步展开
- 保持章节或分支之间清晰衔接
- 用 Markdown 输出正文
- 把准确性、可读性和探索欲放在同一优先级`;
}

export function buildGaggleOutlinePrompt(
  topic: string,
  lang: StoryLanguageCode
): string {
  const locale = lang.startsWith("zh") ? "zh" : "en";

  if (locale === "zh") {
    return `${buildDeepSystemPrompt(lang)}

请为话题「${topic}」生成一个 Gaggle 深潜大纲。

要求：
- 必须是结构化专题，不是长文提纲的随意拆段
- 输出 8 个章节
- 每个章节包含 title 和 goal
- title 要简洁
- goal 要说明这一章要解决什么问题
- summary 用 1-2 句话说明整条深潜路径

请严格返回以下 JSON：
{"title":"总标题","summary":"整体摘要","chapters":[{"title":"章节标题","goal":"章节目标"}]}`;
  }

  return `${buildDeepSystemPrompt(lang)}

Create a Gaggle deep-dive outline for "${topic}".

Requirements:
- This is a structured topic exploration, not a stretched long essay
- Return exactly 8 chapters
- Each chapter must include title and goal
- Keep titles concise
- Use summary to explain the whole deep-dive path in 1-2 sentences

Return ONLY this JSON:
{"title":"Overall title","summary":"Overall summary","chapters":[{"title":"Chapter title","goal":"What this chapter should resolve"}]}`;
}

export function buildGaggleChapterPrompt(input: {
  topic: string;
  lang: StoryLanguageCode;
  outlineTitle: string;
  outlineSummary: string;
  chapterTitle: string;
  chapterGoal: string;
  chapterOrder: number;
  previousChapterTitles: string[];
}): { system: string; user: string } {
  const locale = input.lang.startsWith("zh") ? "zh" : "en";
  const system = buildDeepSystemPrompt(input.lang);

  if (locale === "zh") {
    return {
      system,
      user: `请继续为话题「${input.topic}」写 Gaggle 深潜的第 ${input.chapterOrder} 章。

总标题：${input.outlineTitle}
整体路径：${input.outlineSummary}
当前章节：${input.chapterTitle}
章节目标：${input.chapterGoal}
已完成章节：${input.previousChapterTitles.join("、") || "暂无"}

要求：
- 这一章独立成篇，但要自然承接前文
- 用二级标题开头
- 提供具体例子、类比或场景
- 结尾要留一个自然过渡，便于进入下一章
- 不要重复整篇总纲，不要输出目录或 JSON`,
    };
  }

  return {
    system,
    user: `Continue the Gaggle deep dive for "${input.topic}" by writing chapter ${input.chapterOrder}.

Overall title: ${input.outlineTitle}
Path summary: ${input.outlineSummary}
Current chapter: ${input.chapterTitle}
Chapter goal: ${input.chapterGoal}
Already completed chapters: ${input.previousChapterTitles.join(", ") || "None"}

Requirements:
- The chapter should stand on its own while connecting naturally to the earlier path
- Start with an H2 heading
- Use concrete examples, analogies, or scenes
- End with a natural handoff into what comes next
- Do not repeat the full outline and do not output JSON`,
  };
}

export function buildVFormationMapPrompt(
  topic: string,
  lang: StoryLanguageCode
): string {
  const locale = lang.startsWith("zh") ? "zh" : "en";

  if (locale === "zh") {
    return `${buildDeepSystemPrompt(lang)}

请为话题「${topic}」生成 V-Formation 兔子洞探索地图。

要求：
- 先给出 mapTitle 和 mapSummary
- 再给出 5 个一级分支
- 每个分支必须包含 title、question、whyItMatters
- 分支要覆盖不同角度，避免同义重复
- 重点是帮助用户决定先钻哪条线，而不是直接写正文

请严格返回以下 JSON：
{"title":"地图标题","summary":"地图摘要","branches":[{"title":"分支标题","question":"这一支要追问什么","whyItMatters":"为什么值得继续"}]}`;
  }

  return `${buildDeepSystemPrompt(lang)}

Generate a V-Formation rabbit-hole exploration map for "${topic}".

Requirements:
- Return mapTitle and mapSummary first
- Then return 5 top-level branches
- Each branch must include title, question, and whyItMatters
- Cover meaningfully different angles, not synonyms
- The goal is to help the reader choose where to dig next, not to write the long-form content yet

Return ONLY this JSON:
{"title":"Map title","summary":"Map summary","branches":[{"title":"Branch title","question":"What this branch asks","whyItMatters":"Why this path is worth taking"}]}`;
}

export function buildVFormationBranchPrompt(input: {
  topic: string;
  lang: StoryLanguageCode;
  mapTitle: string;
  mapSummary: string;
  branchTitle: string;
  branchQuestion: string;
  whyItMatters: string;
  activePathTitles: string[];
}): { system: string; user: string } {
  const locale = input.lang.startsWith("zh") ? "zh" : "en";
  const system = buildDeepSystemPrompt(input.lang);

  if (locale === "zh") {
    return {
      system,
      user: `请为话题「${input.topic}」写 V-Formation 分支正文。

地图标题：${input.mapTitle}
地图摘要：${input.mapSummary}
当前分支：${input.branchTitle}
核心问题：${input.branchQuestion}
为什么值得：${input.whyItMatters}
当前路径：${input.activePathTitles.join(" → ") || "根节点"}

要求：
- 用二级标题开头
- 这一支要像独立探险，但和总地图保持一致
- 用场景、机制、例子把这个分支讲透
- 结尾自然打开下一层深入空间
- 不输出 JSON`,
    };
  }

  return {
    system,
    user: `Write the body for a V-Formation branch about "${input.topic}".

Map title: ${input.mapTitle}
Map summary: ${input.mapSummary}
Current branch: ${input.branchTitle}
Core question: ${input.branchQuestion}
Why it matters: ${input.whyItMatters}
Current path: ${input.activePathTitles.join(" -> ") || "Root"}

Requirements:
- Start with an H2 heading
- Make this branch feel like a self-contained expedition while staying consistent with the overall map
- Use scenes, mechanisms, and examples to really unpack the branch
- End by naturally opening room for another deeper split
- Do not output JSON`,
  };
}

export function buildVFormationChildrenPrompt(input: {
  topic: string;
  lang: StoryLanguageCode;
  branchTitle: string;
  branchQuestion: string;
  branchContent: string;
}): string {
  const locale = input.lang.startsWith("zh") ? "zh" : "en";

  if (locale === "zh") {
    return `${buildDeepSystemPrompt(input.lang)}

基于话题「${input.topic}」的 V-Formation 分支内容，请生成 2-3 个下一层子分支。

当前分支：${input.branchTitle}
当前问题：${input.branchQuestion}
当前内容摘要：
${input.branchContent.slice(0, 1600)}

要求：
- 子分支要真正往下分叉，而不是重复父分支
- 每个子分支包含 title、question、whyItMatters
- 标题要简洁，问题要具体

请严格返回以下 JSON：
{"branches":[{"title":"子分支标题","question":"子分支问题","whyItMatters":"继续深入的价值"}]}`;
  }

  return `${buildDeepSystemPrompt(input.lang)}

Based on this V-Formation branch, generate 2-3 next-level child branches.

Current topic: ${input.topic}
Current branch: ${input.branchTitle}
Current question: ${input.branchQuestion}
Current content summary:
${input.branchContent.slice(0, 1600)}

Requirements:
- Child branches should genuinely branch downward, not repeat the parent
- Each child branch must include title, question, and whyItMatters
- Keep titles concise and questions concrete

Return ONLY this JSON:
{"branches":[{"title":"Child branch title","question":"Child branch question","whyItMatters":"Why this split is worth exploring"}]}`;
}
