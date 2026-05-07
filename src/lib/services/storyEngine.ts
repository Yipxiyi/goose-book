import { v4 as uuid } from "uuid";
import type {
  Story,
  StoryLayer,
  CuriosityLink,
  NarrativeStyle,
  LayerCode,
  StoryInput,
  StoryLanguageCode,
  UILanguage,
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
    lang: UILanguage
  ): Promise<{ layer: number; reason: string }> {
    const result = await this.assessComplexityDetailed(topic, lang);
    return {
      layer: result.layer,
      reason: result.reason,
    };
  }

  private async assessComplexityDetailed(
    topic: string,
    lang: UILanguage
  ): Promise<{
    layer: number;
    reason: string;
    inputTokens: number;
    outputTokens: number;
  }> {
    const prompt = buildComplexityAssessmentPrompt(topic, lang);
    try {
      const { data, response } =
        await this.llmService.parseWithMetadata<ComplexityResult>(prompt);
      const layer = Math.max(1, Math.min(5, data.suggestedLayer));
      return {
        layer,
        reason: data.reason,
        inputTokens: response.inputTokens,
        outputTokens: response.outputTokens,
      };
    } catch {
      return {
        layer: 2,
        reason: lang === "zh" ? "默认推荐" : "Default",
        inputTokens: 0,
        outputTokens: 0,
      };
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
    },
    onToken?: (token: string) => void
  ): Promise<{ content: string; inputTokens: number; outputTokens: number }> {
    const { system, user } = buildStoryPrompt(
      topic,
      layer,
      style,
      lang,
      customStyle,
      sourceContext
    );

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
    lang: UILanguage
  ): Promise<CuriosityLink[]> {
    const result = await this.generateCuriosityLinksDetailed(topic, storyId, lang);
    return result.links;
  }

  private async generateCuriosityLinksDetailed(
    topic: string,
    storyId: string,
    lang: UILanguage
  ): Promise<{
    links: CuriosityLink[];
    inputTokens: number;
    outputTokens: number;
  }> {
    const prompt = buildCuriosityLinksPrompt(topic, lang);
    try {
      const { data, response } =
        await this.llmService.parseWithMetadata<CuriosityLinksResult>(prompt);
      return {
        links: data.links.map((link) => ({
          id: uuid(),
          fromStoryId: storyId,
          toTopic: link.topic,
          linkText: link.linkText,
          relationType: link.relationType,
        })),
        inputTokens: response.inputTokens,
        outputTokens: response.outputTokens,
      };
    } catch {
      return {
        links: [],
        inputTokens: 0,
        outputTokens: 0,
      };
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
    const storyLanguage = input.language;
    const uiLanguage =
      input.complexityLanguage ??
      (storyLanguage.startsWith("zh") ? "zh" : "en");

    // Assess complexity
    const complexityResult = await this.assessComplexityDetailed(
      input.topic,
      uiLanguage
    );
    const suggestedLayer = complexityResult.layer;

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
      storyLanguage,
      {
        name: input.customStyleName,
        promptInstruction: input.customStylePromptInstruction,
        examples: input.customStyleExamples,
      },
      {
        extraInstructions: input.extraInstructions,
        sourceMaterial: input.sourceMaterial,
        sourceSite: input.sourceSite,
        sourceTitle: input.sourceTitle,
        sourceUrl: input.sourceUrl,
      },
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
    const curiosityResult = await this.generateCuriosityLinksDetailed(
      input.topic,
      storyId,
      uiLanguage
    );
    const curiosityLinks = curiosityResult.links;

    // Calculate estimated cost (rough estimates)
    const totalInputTokens =
      complexityResult.inputTokens + curiosityResult.inputTokens + inputTokens;
    const totalOutputTokens =
      complexityResult.outputTokens + curiosityResult.outputTokens + outputTokens;
    const estimatedCost = this.estimateCost(
      totalInputTokens,
      totalOutputTokens
    );

    const story: Story = {
      id: storyId,
      createdAt: new Date().toISOString(),
      topic: input.topic,
      title: input.topic,
      language: storyLanguage,
      layers: [storyLayer],
      currentLayer: layerConfig.level,
      narrativeStyle: style,
      narrativeStyleName: input.customStyleName,
      narrativeStylePromptInstruction: input.customStylePromptInstruction,
      narrativeStyleExamples: input.customStyleExamples,
      estimatedReadTime: layerConfig.readTime,
      tags: input.seedTags ?? [],
      curiosityLinks,
      isFavorited: false,
      readProgress: 0,
      sourceReferences: input.sourceUrl ? [input.sourceUrl] : [],
      sourceType: input.sourceType,
      sourceUrl: input.sourceUrl,
      sourceTitle: input.sourceTitle,
      sourceSite: input.sourceSite,
      parentStoryId: input.parentStoryId,
      suggestedLayer,
      feedback: [],
      tokenUsage: {
        provider: this.llmService.provider,
        inputTokens: totalInputTokens,
        outputTokens: totalOutputTokens,
        totalTokens: totalInputTokens + totalOutputTokens,
        model: this.llmService.model,
        estimatedCost,
        estimated:
          complexityResult.inputTokens === 0 ||
          complexityResult.outputTokens === 0 ||
          curiosityResult.inputTokens === 0 ||
          curiosityResult.outputTokens === 0 ||
          inputTokens === 0 ||
          outputTokens === 0,
        createdAt: new Date().toISOString(),
      },
    };

    onProgress?.(layerConfig.level, storyContent);

    return story;
  }

  async generateAdditionalLayer(
    story: Story,
    targetLevel: number,
    onToken?: (token: string) => void
  ): Promise<{
    layer: StoryLayer;
    inputTokens: number;
    outputTokens: number;
  }> {
    const layerConfig = LAYERS.find((l) => l.level === targetLevel) ?? LAYERS[0];
    const style = story.narrativeStyle;

    const { content, inputTokens, outputTokens } = await this.generateLayer(
      story.topic,
      layerConfig.code,
      style,
      story.language,
      {
        name: story.narrativeStyleName,
        promptInstruction: story.narrativeStylePromptInstruction,
        examples: story.narrativeStyleExamples,
      },
      {
        sourceSite: story.sourceSite,
        sourceTitle: story.sourceTitle,
        sourceUrl: story.sourceUrl,
      },
      onToken
    );

    const { storyContent, takeaway } = this.parseStoryContent(content);

    return {
      layer: {
        id: uuid(),
        level: layerConfig.level,
        codeName: layerConfig.code,
        title: story.topic,
        content: storyContent,
        readTime: layerConfig.readTime,
        keyTakeaway: takeaway,
      },
      inputTokens,
      outputTokens,
    };
  }

  private estimateCost(inputTokens: number, outputTokens: number): number {
    // Rough estimate: $0.15 per 1M input, $0.60 per 1M output (GPT-4o-mini pricing)
    return (inputTokens * 0.15 + outputTokens * 0.6) / 1_000_000;
  }
}
