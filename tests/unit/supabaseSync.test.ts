// @vitest-environment jsdom

import {
  createBlankBookProject,
  buildCloudSyncSnapshot,
  mergeRemoteSnapshotIntoLocal,
} from "@/lib/services";
import { saveBookProject, saveStory } from "@/lib/storage";
import {
  getApiProfiles,
  getNarrativeStylePresets,
  getPreferences,
  savePreferences,
  upsertApiProfile,
  upsertNarrativeStylePreset,
} from "@/lib/storage/localstorage";
import type { CloudSyncSnapshot } from "@/lib/services/supabaseSync";
import type { Story } from "@/types";

const LOCAL_STORY: Story = {
  id: "story-sync-1",
  createdAt: "2026-05-07T10:00:00.000Z",
  topic: "How do tunnels get built?",
  title: "How tunnels get built",
  language: "en",
  layers: [],
  currentLayer: 2,
  narrativeStyle: "story",
  estimatedReadTime: 120,
  tags: ["engineering"],
  curiosityLinks: [],
  isFavorited: false,
  readProgress: 0.2,
  sourceReferences: [],
  suggestedLayer: 2,
  feedback: [],
  lastReadAt: "2026-05-07T10:00:00.000Z",
};

describe("supabase sync helpers", () => {
  it("builds a snapshot without uploading plaintext api keys", async () => {
    savePreferences({
      profile: {
        displayName: "Ada",
        avatarDataUrl: "data:image/png;base64,avatar",
      },
    });
    await upsertApiProfile({
      id: "profile-sync",
      name: "Primary",
      provider: "openai",
      apiKey: "secret-key",
      endpoint: "https://api.openai.com/v1",
      model: "gpt-4o-mini",
      maxTokens: 4000,
      isActive: true,
    });

    const snapshot = await buildCloudSyncSnapshot();

    expect(snapshot.apiProfiles[0]?.apiKeyConfigured).toBe(true);
    expect(snapshot.apiProfiles[0]).not.toHaveProperty("apiKey");
    expect(snapshot.preferences.profile.displayName).toBe("Ada");
    expect(snapshot.preferences.profile.avatarDataUrl).toBe(
      "data:image/png;base64,avatar"
    );
  });

  it("does not upload private workspace writer memory in cloud snapshots", async () => {
    const project = {
      ...createBlankBookProject("en", "en"),
      writerMemory: {
        voiceNotes: "private voice",
        continuityNotes: "private continuity",
        stylePreferences: "private style",
        updatedAt: "2026-05-11T00:00:00.000Z",
      },
    };
    await saveBookProject(project);

    const snapshot = await buildCloudSyncSnapshot();

    expect(snapshot.appData.bookProjects).toEqual([]);
  });

  it("merges remote data into local state while preserving local api keys", async () => {
    savePreferences({ uiLanguage: "zh" });
    upsertNarrativeStylePreset({
      id: "custom:local-style",
      name: "Local Style",
      description: "Local narrative voice",
      promptInstruction: "Keep it local.",
      examples: ["本地语气"],
      source: "custom",
    });
    await upsertApiProfile({
      id: "profile-sync",
      name: "Primary",
      provider: "openai",
      apiKey: "secret-key",
      endpoint: "https://api.openai.com/v1",
      model: "gpt-4o-mini",
      maxTokens: 4000,
      isActive: true,
    });
    await saveStory(LOCAL_STORY);

    const remoteSnapshot: CloudSyncSnapshot = {
      version: 1,
      updatedAt: "2026-05-08T12:00:00.000Z",
      preferences: {
        ...getPreferences(),
        uiLanguage: "en",
      },
      apiProfiles: [
        {
          id: "profile-sync",
          name: "Primary",
          provider: "openai",
          endpoint: "https://api.openai.com/v1",
          model: "gpt-4o-mini",
          maxTokens: 4000,
          isActive: true,
          apiKeyConfigured: true,
          createdAt: "2026-05-07T10:00:00.000Z",
          updatedAt: "2026-05-08T12:00:00.000Z",
        },
      ],
      narrativeStylePresets: [
        {
          id: "custom:cloud-style",
          name: "Cloud Style",
          description: "Cloud narrative voice",
          promptInstruction: "Keep it synced.",
          examples: ["Cloud voice"],
          source: "imported",
          createdAt: "2026-05-08T12:00:00.000Z",
          updatedAt: "2026-05-08T12:00:00.000Z",
        },
      ],
      appData: {
        stories: [
          {
            ...LOCAL_STORY,
            title: "How tunnels get built — merged",
            isFavorited: true,
            lastReadAt: "2026-05-08T12:00:00.000Z",
          },
        ],
        history: [
          {
            storyId: LOCAL_STORY.id,
            topic: LOCAL_STORY.topic,
            title: "How tunnels get built — merged",
            language: LOCAL_STORY.language,
            currentLayer: LOCAL_STORY.currentLayer,
            readProgress: 0.8,
            visitedAt: "2026-05-08T12:00:00.000Z",
            estimatedReadTime: LOCAL_STORY.estimatedReadTime,
            narrativeStyle: LOCAL_STORY.narrativeStyle,
          },
        ],
        tokenUsage: [],
        journal: [],
        dailyCuriosities: [],
        topicSubmissions: [],
        knowledgeGraphs: [],
        learningPaths: [],
      },
    };

    const merged = await mergeRemoteSnapshotIntoLocal(remoteSnapshot);
    const apiProfiles = await getApiProfiles();
    const presets = getNarrativeStylePresets();

    expect(merged.preferences.uiLanguage).toBe("en");
    expect(merged.appData.stories[0]?.title).toContain("merged");
    expect(apiProfiles[0]?.apiKey).toBe("secret-key");
    expect(presets.some((preset) => preset.id === "custom:cloud-style")).toBe(
      true
    );
  });

  it("prefers newer story updatedAt over older read timestamps", async () => {
    await saveStory({
      ...LOCAL_STORY,
      title: "Stale local title",
      lastReadAt: "2026-05-09T10:00:00.000Z",
      updatedAt: "2026-05-09T10:00:00.000Z",
    });

    const remoteSnapshot: CloudSyncSnapshot = {
      version: 1,
      updatedAt: "2026-05-10T12:00:00.000Z",
      preferences: getPreferences(),
      apiProfiles: [],
      narrativeStylePresets: [],
      appData: {
        stories: [
          {
            ...LOCAL_STORY,
            title: "New remote title",
            lastReadAt: "2026-05-07T10:00:00.000Z",
            updatedAt: "2026-05-10T12:00:00.000Z",
          },
        ],
        history: [],
        tokenUsage: [],
        journal: [],
        dailyCuriosities: [],
        topicSubmissions: [],
        knowledgeGraphs: [],
        learningPaths: [],
      },
    };

    const merged = await mergeRemoteSnapshotIntoLocal(remoteSnapshot);

    expect(merged.appData.stories[0]?.title).toBe("New remote title");
  });
});
