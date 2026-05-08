import type { DeepGenerationMode, LLMConfig, TokenUsageRecord } from "@/types";

interface CreateTokenUsageRecordInput {
  config: LLMConfig;
  storyId?: string;
  layerLevel?: number;
  mode: DeepGenerationMode;
  inputTokens?: number;
  outputTokens?: number;
  inputText?: string;
  outputText?: string;
}

export interface TokenUsageSummaryView {
  currentRequest: TokenUsageRecord | null;
  today: TokenUsageSummaryBucket;
  month: TokenUsageSummaryBucket;
  total: TokenUsageSummaryBucket;
  deepMode: TokenUsageSummaryBucket;
}

export interface TokenUsageSummaryBucket {
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  estimatedCost: number;
  estimatedCount: number;
}

const CHARS_PER_TOKEN = 4;

function estimateTokenCount(text?: string): number {
  if (!text) {
    return 0;
  }

  return Math.max(1, Math.ceil(text.length / CHARS_PER_TOKEN));
}

export function createTokenUsageRecord(
  input: CreateTokenUsageRecordInput
): Omit<TokenUsageRecord, "id"> {
  const inputTokens =
    input.inputTokens && input.inputTokens > 0
      ? input.inputTokens
      : estimateTokenCount(input.inputText);
  const outputTokens =
    input.outputTokens && input.outputTokens > 0
      ? input.outputTokens
      : estimateTokenCount(input.outputText);
  const estimated =
    !input.inputTokens ||
    input.inputTokens <= 0 ||
    !input.outputTokens ||
    input.outputTokens <= 0;

  return {
    provider: input.config.provider,
    model: input.config.model,
    storyId: input.storyId,
    layerLevel: input.layerLevel,
    mode: input.mode,
    inputTokens,
    outputTokens,
    totalTokens: inputTokens + outputTokens,
    estimatedCost: estimateCost(input.config.provider, inputTokens, outputTokens),
    estimated,
    createdAt: new Date().toISOString(),
  };
}

function estimateCost(
  _provider: LLMConfig["provider"],
  inputTokens: number,
  outputTokens: number
): number {
  return (inputTokens * 0.15 + outputTokens * 0.6) / 1_000_000;
}

function makeBucket(records: TokenUsageRecord[]): TokenUsageSummaryBucket {
  return records.reduce<TokenUsageSummaryBucket>(
    (summary, record) => ({
      inputTokens: summary.inputTokens + record.inputTokens,
      outputTokens: summary.outputTokens + record.outputTokens,
      totalTokens: summary.totalTokens + record.totalTokens,
      estimatedCost: summary.estimatedCost + record.estimatedCost,
      estimatedCount: summary.estimatedCount + (record.estimated ? 1 : 0),
    }),
    {
      inputTokens: 0,
      outputTokens: 0,
      totalTokens: 0,
      estimatedCost: 0,
      estimatedCount: 0,
    }
  );
}

export function summarizeTokenUsage(
  records: TokenUsageRecord[]
): TokenUsageSummaryView {
  const sorted = [...records].sort((left, right) =>
    left.createdAt.localeCompare(right.createdAt)
  );
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

  const today = sorted.filter(
    (record) => new Date(record.createdAt).getTime() >= todayStart.getTime()
  );
  const month = sorted.filter(
    (record) => new Date(record.createdAt).getTime() >= monthStart.getTime()
  );
  const deepMode = sorted.filter((record) =>
    ["deep-outline", "deep-chapter", "deep-branch"].includes(record.mode)
  );

  return {
    currentRequest: sorted.at(-1) ?? null,
    today: makeBucket(today),
    month: makeBucket(month),
    total: makeBucket(sorted),
    deepMode: makeBucket(deepMode),
  };
}
