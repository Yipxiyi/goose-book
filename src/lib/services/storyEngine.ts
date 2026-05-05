import { v4 as uuid } from "uuid";
import type {
  Story,
  StoryLayer,
  CuriosityLink,
  Language,
  NarrativeStyle,
  LayerCode,
  StoryInput,
} from "@/types";
import { LAYERS } from "@/constants";
import { LLMService, type LLMResponse } from "./llm";
import {
  buildStoryPrompt,
  buildComplexityAssessmentPrompt,
  buildCuriosityLinksPrompt,
} from "./prompts";
import type { LLMConfig } from "@/types";

interface ComplexityResult {
  suggestedLayer: number;
  reason: string;
}

interface CuriosityLinksResult {
  links: Array<{
    topic: string;
    linkText: string;
    relationType: string;
  }>;
}

export class StoryEngine {
  private llmService: LLMService;

  constructor(config: LLMConfig) {
    this.llmService = new LLMService(config);
  }

  async assessComplexity(
    topic: string,
    lang: Language
  ): Promise<{ layer: number; reason: string }> {
    const prompt = buildComplexityAssessmentPrompt(topic, lang);
    try {
      const result = await this.llmService.parse<ComplexityResult>(prompt);
      const layer = Math.max(1, Math.min(5, result.suggestedLayer));
      return { layer, reason: result.reason };
    } catch {
      return { layer: 2, reason: lang === "zh" ? "默认推荐" : "Default" };
    }
  }

  selectNarrativeStyle(topic: string): NarrativeStyle {
    const topicLower = topic.toLowerCase();

    // Simple keyword-based matching
    if (
      /为什么|怎么|原理|机制|how|why|mechanism|principle/.test(topicLower)
    ) {
      return "detective";
    }
    if (
      /历史|发明|发现|起源|history|invention|discovery|origin/.test(topicLower)
    ) {
      return "timeTravel";
    }
    if (
      /区别|对比|比较|vs|difference|compare|contrast/.test(topicLower)
    ) {
      return "conversation";
    }
    if (
      /实验|物理|化学|定律|experiment|physics|chemistry|law/.test(topicLower)
    ) {
      return "experiment";
    }
    if (
      /宇宙|星|自然|地球|生命|universe|star|nature|earth|life/.test(
        topicLower
      )
    ) {
      return "poetic";
    }
    if (
      /什么是|定义|术语|what is|definition|term/.test(topicLower)
    ) {
      return "dictionary";
    }
    if (
      /人物|传记|冷知识|biography|trivia|fun fact/.test(topicLower)
    ) {
      return "casual";
    }

    return "story";
  }

  async generateLayer(
    topic: string,
    layer: LayerCode,
    style: NarrativeStyle,
    lang: Language,
    onToken?: (token: string) => void
  ): Promise<{ content: string; inputTokens: number; outputTokens: number }> {
    const { system, user } = buildStoryPrompt(topic, layer, style, lang);

    if (onToken) {
      return new Promise((resolve, reject) => {
        this.llmService.stream(
          user,
          undefined,
          {
            onToken,
            onComplete: (response) => {
              // Parse the content to separate story from curiosity links
              resolve({
                content: response.content,
                inputTokens: response.inputTokens,
                outputTokens: response.outputTokens,
              });
            },
            onError: (error) => reject(error),
          },
          system
        );
      });
    }

    const response = await this.llmService.generate(user, undefined, system);
    return {
      content: response.content,
      inputTokens: response.inputTokens,
      outputTokens: response.outputTokens,
    };
  }

  async generateCuriosityLinks(
    topic: string,
    storyId: string,
    lang: Language
  ): Promise<CuriosityLink[]> {
    const prompt = buildCuriosityLinksPrompt(topic, lang);
    try {
      const result = await this.llmService.parse<CuriosityLinksResult>(prompt);
      return result.links.map((link) => ({
        id: uuid(),
        fromStoryId: storyId,
        toTopic: link.topic,
        linkText: link.linkText,
        relationType: link.relationType,
      }));
    } catch {
      return [];
    }
  }

  parseStoryContent(rawContent: string): {
    storyContent: string;
    takeaway?: string;
  } {
    // Split on curiosity links section
    const parts = rawContent.split(/(?=##\s*(?:好奇链接|Curiosity Links))/i);
    const storyContent = parts[0]?.trim() ?? rawContent;

    // Extract key takeaway if present
    const takeawayMatch = storyContent.match(
      /(?:核心要点|Key Takeaway)[:：]\s*(.+)/i
    );

    return {
      storyContent,
      takeaway: takeawayMatch?.[1],
    };
  }

  async generateStory(
    input: StoryInput,
    onProgress?: (layer: number, content: string) => void,
    onToken?: (token: string) => void
  ): Promise<Story> {
    const storyId = uuid();
    const lang = input.language;

    // Assess complexity
    const { layer: suggestedLayer } = await this.assessComplexity(
      input.topic,
      lang
    );

    // Determine style
    const style = input.narrativeStyle ?? this.selectNarrativeStyle(input.topic);

    // Generate requested layer (default to Gosling for initial generation)
    const targetLayer = input.preferredLayer ?? suggestedLayer;
    const layerConfig = LAYERS.find((l) => l.level === targetLayer) ?? LAYERS[1];
    const layerCode = layerConfig.code;

    const { content, inputTokens, outputTokens } = await this.generateLayer(
      input.topic,
      layerCode,
      style,
      lang,
      onToken
    );

    const { storyContent, takeaway } = this.parseStoryContent(content);

    // Build the story layer
    const storyLayer: StoryLayer = {
      id: uuid(),
      level: layerConfig.level,
      codeName: layerCode,
      title: input.topic,
      content: storyContent,
      readTime: layerConfig.readTime,
      keyTakeaway: takeaway,
    };

    // Generate curiosity links
    const curiosityLinks = await this.generateCuriosityLinks(
      input.topic,
      storyId,
      lang
    );

    // Calculate estimated cost (rough estimates)
    const estimatedCost = this.estimateCost(inputTokens, outputTokens);

    const story: Story = {
      id: storyId,
      createdAt: new Date().toISOString(),
      topic: input.topic,
      title: input.topic,
      language: lang,
      layers: [storyLayer],
      currentLayer: layerConfig.level,
      narrativeStyle: style,
      estimatedReadTime: layerConfig.readTime,
      tags: [],
      curiosityLinks,
      isFavorited: false,
      readProgress: 0,
      sourceReferences: [],
      suggestedLayer,
      tokenUsage: {
        inputTokens,
        outputTokens,
        totalTokens: inputTokens + outputTokens,
        model: "",
        estimatedCost,
        timestamp: new Date().toISOString(),
      },
    };

    onProgress?.(layerConfig.level, storyContent);

    return story;
  }

  async generateAdditionalLayer(
    story: Story,
    targetLevel: number,
    onToken?: (token: string) => void
  ): Promise<StoryLayer> {
    const layerConfig = LAYERS.find((l) => l.level === targetLevel) ?? LAYERS[0];
    const style = story.narrativeStyle;

    const { content, inputTokens, outputTokens } = await this.generateLayer(
      story.topic,
      layerConfig.code,
      style,
      story.language,
      onToken
    );

    const { storyContent, takeaway } = this.parseStoryContent(content);

    return {
      id: uuid(),
      level: layerConfig.level,
      codeName: layerConfig.code,
      title: story.topic,
      content: storyContent,
      readTime: layerConfig.readTime,
      keyTakeaway: takeaway,
    };
  }

  private estimateCost(inputTokens: number, outputTokens: number): number {
    // Rough estimate: $0.15 per 1M input, $0.60 per 1M output (GPT-4o-mini pricing)
    return (inputTokens * 0.15 + outputTokens * 0.6) / 1_000_000;
  }
}
