import { getNarrativeStyleName } from "@/constants";
import type { NarrativeStylePreset } from "@/types";

describe("getNarrativeStyleName", () => {
  it("returns translated names for system styles", () => {
    expect(getNarrativeStyleName("story", "zh")).toBe("故事式");
    expect(getNarrativeStyleName("poetic", "en")).toBe("Poetic");
  });

  it("returns preset names for custom styles", () => {
    const presets: NarrativeStylePreset[] = [
      {
        id: "custom:guide",
        name: "Calm Museum Guide",
        description: "Steady and visual.",
        promptInstruction: "Write like a museum guide.",
        source: "custom",
        createdAt: "2026-05-06T00:00:00.000Z",
        updatedAt: "2026-05-06T00:00:00.000Z",
      },
    ];

    expect(
      getNarrativeStyleName("custom:guide", "en", presets)
    ).toBe("Calm Museum Guide");
  });
});
