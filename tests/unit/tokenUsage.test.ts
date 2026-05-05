import {
  createTokenUsageRecord,
  summarizeTokenUsage,
} from "@/lib/services/tokenUsage";
import type { LLMConfig, TokenUsageRecord } from "@/types";

const TEST_CONFIG: LLMConfig = {
  provider: "openai",
  apiKey: "test-key",
  endpoint: "https://api.openai.com/v1",
  model: "gpt-4o-mini",
  maxTokens: 4000,
};

describe("token usage service", () => {
  it("falls back to estimated token counts when API usage is absent", () => {
    const record = createTokenUsageRecord({
      config: TEST_CONFIG,
      storyId: "story-1",
      layerLevel: 2,
      mode: "story",
      inputText: "为什么桥能承重？",
      outputText: "因为桥会把受力分散到不同结构上。",
    });

    expect(record.estimated).toBe(true);
    expect(record.totalTokens).toBeGreaterThan(0);
    expect(record.storyId).toBe("story-1");
  });

  it("summarizes current, daily, monthly, and total usage", () => {
    const now = new Date().toISOString();
    const records: TokenUsageRecord[] = [
      {
        id: 1,
        provider: "openai",
        model: "gpt-4o-mini",
        storyId: "story-1",
        layerLevel: 2,
        mode: "story",
        inputTokens: 10,
        outputTokens: 20,
        totalTokens: 30,
        estimatedCost: 0.0001,
        estimated: false,
        createdAt: now,
      },
      {
        id: 2,
        provider: "openai",
        model: "gpt-4o-mini",
        storyId: "story-1",
        layerLevel: 3,
        mode: "layer",
        inputTokens: 5,
        outputTokens: 15,
        totalTokens: 20,
        estimatedCost: 0.00005,
        estimated: true,
        createdAt: now,
      },
    ];

    const summary = summarizeTokenUsage(records);

    expect(summary.currentRequest?.id).toBe(2);
    expect(summary.today.totalTokens).toBe(50);
    expect(summary.month.totalTokens).toBe(50);
    expect(summary.total.estimatedCount).toBe(1);
  });
});
