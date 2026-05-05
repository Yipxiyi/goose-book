import { StoryEngine } from "@/lib/services";
import type { LLMConfig } from "@/types";

const TEST_CONFIG: LLMConfig = {
  provider: "openai",
  apiKey: "test-key",
  endpoint: "https://api.openai.com/v1",
  model: "gpt-4o-mini",
  maxTokens: 4000,
};

describe("StoryEngine", () => {
  it("chooses narrative styles from topic keywords", () => {
    const engine = new StoryEngine(TEST_CONFIG);

    expect(engine.selectNarrativeStyle("为什么天是蓝的？")).toBe("detective");
    expect(engine.selectNarrativeStyle("咖啡的历史")).toBe("timeTravel");
    expect(engine.selectNarrativeStyle("什么是熵")).toBe("dictionary");
  });

  it("splits story content from curiosity links and extracts takeaway", () => {
    const engine = new StoryEngine(TEST_CONFIG);
    const parsed = engine.parseStoryContent(`# 标题

核心要点：先理解空气分子的散射。

天为什么是蓝的？因为短波长蓝光更容易被散射。

## 好奇链接
- 为什么日落是红的(因为散射路径更长)`);

    expect(parsed.storyContent).toContain("天为什么是蓝的");
    expect(parsed.storyContent).not.toContain("## 好奇链接");
    expect(parsed.takeaway).toContain("先理解空气分子的散射");
  });
});
