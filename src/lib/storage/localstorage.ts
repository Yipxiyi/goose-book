import type { Language, NarrativeStyle, UserPreferences, LLMConfig } from "@/types";

const KEYS = {
  PREFERENCES: "goose-book-preferences",
  LLM_CONFIG: "goose-book-llm-config",
  ENCRYPTION_KEY: "goose-book-enc-key",
} as const;

const DEFAULT_PREFERENCES: UserPreferences = {
  id: "default",
  uiLanguage: "zh",
  storyLanguage: "zh",
  preferredDepth: 2,
  favoriteTopics: [],
  avoidedTopics: [],
  fontSize: 16,
  theme: "system",
  totalStoriesRead: 0,
  totalTimeSpent: 0,
};

// Preferences
export function getPreferences(): UserPreferences {
  if (typeof window === "undefined") return DEFAULT_PREFERENCES;
  try {
    const stored = localStorage.getItem(KEYS.PREFERENCES);
    if (!stored) return DEFAULT_PREFERENCES;
    return { ...DEFAULT_PREFERENCES, ...JSON.parse(stored) };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export function savePreferences(prefs: Partial<UserPreferences>): void {
  const current = getPreferences();
  const updated = { ...current, ...prefs };
  localStorage.setItem(KEYS.PREFERENCES, JSON.stringify(updated));
}

export function setUILanguage(lang: Language): void {
  savePreferences({ uiLanguage: lang });
}

export function setStoryLanguage(lang: Language): void {
  savePreferences({ storyLanguage: lang });
}

export function setFontSize(size: number): void {
  savePreferences({ fontSize: size });
}

export function setNarrativeStylePreference(style?: NarrativeStyle): void {
  savePreferences({ narrativeStylePreference: style });
}

// LLM Config with encryption
export async function getLLMConfig(): Promise<LLMConfig | null> {
  if (typeof window === "undefined") return null;
  try {
    const stored = localStorage.getItem(KEYS.LLM_CONFIG);
    if (!stored) return null;

    const encrypted = JSON.parse(stored);
    const decrypted = await decrypt(encrypted);
    return JSON.parse(decrypted);
  } catch {
    return null;
  }
}

export async function saveLLMConfig(config: LLMConfig): Promise<void> {
  const json = JSON.stringify(config);
  const encrypted = await encrypt(json);
  localStorage.setItem(KEYS.LLM_CONFIG, JSON.stringify(encrypted));
}

export async function testLLMConnection(
  config: LLMConfig
): Promise<{ success: boolean; error?: string }> {
  try {
    const isClaude = config.provider === "claude";
    const url = isClaude
      ? `${config.endpoint}/messages`
      : `${config.endpoint}/chat/completions`;

    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };

    if (isClaude) {
      headers["x-api-key"] = config.apiKey;
      headers["anthropic-version"] = "2023-06-01";
      headers["anthropic-dangerous-direct-browser-access"] = "true";
    } else {
      headers["Authorization"] = `Bearer ${config.apiKey}`;
    }

    const body = isClaude
      ? {
          model: config.model,
          max_tokens: 5,
          messages: [{ role: "user", content: "Hi" }],
        }
      : {
          model: config.model,
          max_tokens: 5,
          messages: [{ role: "user", content: "Hi" }],
        };

    const response = await fetch(url, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      return {
        success: false,
        error: data.error?.message ?? `HTTP ${response.status}`,
      };
    }

    return { success: true };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Unknown error",
    };
  }
}

// Web Crypto API helpers
async function getKey(): Promise<CryptoKey> {
  const stored = localStorage.getItem(KEYS.ENCRYPTION_KEY);
  if (stored) {
    const raw = Uint8Array.from(atob(stored), (c) => c.charCodeAt(0));
    return crypto.subtle.importKey("raw", raw, "AES-GCM", false, [
      "encrypt",
      "decrypt",
    ]);
  }

  const key = await crypto.subtle.generateKey(
    { name: "AES-GCM", length: 256 },
    true,
    ["encrypt", "decrypt"]
  );
  const exported = await crypto.subtle.exportKey("raw", key);
  localStorage.setItem(
    KEYS.ENCRYPTION_KEY,
    btoa(String.fromCharCode(...new Uint8Array(exported)))
  );
  return key;
}

interface EncryptedData {
  iv: string;
  data: string;
}

async function encrypt(plaintext: string): Promise<EncryptedData> {
  const key = await getKey();
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encoded = new TextEncoder().encode(plaintext);

  const encrypted = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    encoded
  );

  return {
    iv: btoa(String.fromCharCode(...iv)),
    data: btoa(String.fromCharCode(...new Uint8Array(encrypted))),
  };
}

async function decrypt(encrypted: EncryptedData): Promise<string> {
  const key = await getKey();
  const iv = Uint8Array.from(atob(encrypted.iv), (c) => c.charCodeAt(0));
  const data = Uint8Array.from(atob(encrypted.data), (c) => c.charCodeAt(0));

  const decrypted = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv },
    key,
    data
  );

  return new TextDecoder().decode(decrypted);
}
