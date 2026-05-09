import type { DeepGenerationMode, LLMConfig, TokenUsageRecord } from "@/types";
import { saveTokenUsage } from "@/lib/storage";
import { createTokenUsageRecord } from "./tokenUsage";

export const TOKEN_USAGE_UPDATED_EVENT = "goose-book:token-usage-updated";

export interface TrackUsageInput {
  config: LLMConfig;
  storyId?: string;
  layerLevel?: number;
  mode: DeepGenerationMode;
  inputTokens?: number;
  outputTokens?: number;
  inputText?: string;
  outputText?: string;
}

export class LLMUsageTracker {
  static async record(input: TrackUsageInput): Promise<TokenUsageRecord> {
    const record = createTokenUsageRecord(input);
    await saveTokenUsage(record);
    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent(TOKEN_USAGE_UPDATED_EVENT, { detail: record })
      );
    }
    return record;
  }
}
