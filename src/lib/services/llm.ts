import type { LLMConfig } from "@/types";

export interface LLMResponse {
  content: string;
  inputTokens: number;
  outputTokens: number;
}

export interface StreamCallbacks {
  onToken: (token: string) => void;
  onComplete: (response: LLMResponse) => void;
  onError: (error: Error) => void;
}

export class LLMService {
  private config: LLMConfig;
  private signal?: AbortSignal;

  constructor(config: LLMConfig, signal?: AbortSignal) {
    this.config = config;
    this.signal = signal;
  }

  private get isClaude(): boolean {
    return this.config.provider === "claude";
  }

  get provider(): LLMConfig["provider"] {
    return this.config.provider;
  }

  get model(): string {
    return this.config.model;
  }

  private get headers(): Record<string, string> {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };

    if (this.isClaude) {
      headers["x-api-key"] = this.config.apiKey;
      headers["anthropic-version"] = "2023-06-01";
      headers["anthropic-dangerous-direct-browser-access"] = "true";
    } else {
      headers["Authorization"] = `Bearer ${this.config.apiKey}`;
    }

    return headers;
  }

  private get endpoint(): string {
    if (this.isClaude) {
      return `${this.config.endpoint}/messages`;
    }
    return `${this.config.endpoint}/chat/completions`;
  }

  private buildBody(
    prompt: string,
    maxTokens: number,
    system?: string
  ): object {
    if (this.isClaude) {
      const body: Record<string, unknown> = {
        model: this.config.model,
        max_tokens: maxTokens,
        messages: [{ role: "user", content: prompt }],
      };
      if (system) body.system = system;
      return body;
    }

    const messages: Array<{ role: string; content: string }> = [];
    if (system) messages.push({ role: "system", content: system });
    messages.push({ role: "user", content: prompt });

    return {
      model: this.config.model,
      max_tokens: maxTokens,
      messages,
    };
  }

  async generate(
    prompt: string,
    maxTokens?: number,
    system?: string
  ): Promise<LLMResponse> {
    const response = await fetch(this.endpoint, {
      method: "POST",
      headers: this.headers,
      body: JSON.stringify(
        this.buildBody(prompt, maxTokens ?? this.config.maxTokens, system)
      ),
      signal: this.signal,
    });

    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      throw new Error(
        data.error?.message ?? `LLM API error: ${response.status}`
      );
    }

    const data = await response.json();

    if (this.isClaude) {
      return {
        content: data.content?.[0]?.text ?? "",
        inputTokens: data.usage?.input_tokens ?? 0,
        outputTokens: data.usage?.output_tokens ?? 0,
      };
    }

    return {
      content: data.choices?.[0]?.message?.content ?? "",
      inputTokens: data.usage?.prompt_tokens ?? 0,
      outputTokens: data.usage?.completion_tokens ?? 0,
    };
  }

  async parse<T>(prompt: string, system?: string): Promise<T> {
    const { data } = await this.parseWithMetadata<T>(prompt, system);
    return data;
  }

  async parseWithMetadata<T>(
    prompt: string,
    system?: string
  ): Promise<{ data: T; response: LLMResponse }> {
    const response = await this.generate(
      prompt,
      this.config.maxTokens,
      system
    );

    // Try to extract JSON from response
    const jsonMatch = response.content.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      return {
        data: JSON.parse(jsonMatch[0]) as T,
        response,
      };
    }
    return {
      data: JSON.parse(response.content) as T,
      response,
    };
  }

  stream(
    prompt: string,
    maxTokens: number | undefined,
    callbacks: StreamCallbacks,
    system?: string
  ): () => void {
    const controller = new AbortController();
    const abortFromExternalSignal = () => controller.abort();
    this.signal?.addEventListener("abort", abortFromExternalSignal, {
      once: true,
    });

    const doStream = async () => {
      try {
        const body = {
          ...this.buildBody(
            prompt,
            maxTokens ?? this.config.maxTokens,
            system
          ),
          stream: true,
        };

        const response = await fetch(this.endpoint, {
          method: "POST",
          headers: this.headers,
          body: JSON.stringify(body),
          signal: controller.signal,
        });

        if (!response.ok) {
          const data = await response.json().catch(() => ({}));
          throw new Error(
            data.error?.message ?? `LLM API error: ${response.status}`
          );
        }

        const reader = response.body?.getReader();
        if (!reader) throw new Error("No response body");

        const decoder = new TextDecoder();
        let buffer = "";
        let fullContent = "";
        let inputTokens = 0;
        let outputTokens = 0;

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";

          for (const line of lines) {
            if (!line.startsWith("data: ")) continue;
            const data = line.slice(6).trim();
            if (data === "[DONE]") continue;

            try {
              const parsed = JSON.parse(data);

              if (this.isClaude) {
                if (parsed.type === "content_block_delta") {
                  const text = parsed.delta?.text ?? "";
                  fullContent += text;
                  callbacks.onToken(text);
                }
                if (parsed.type === "message_delta" && parsed.usage) {
                  outputTokens = parsed.usage.output_tokens ?? 0;
                }
                if (parsed.type === "message_start" && parsed.message?.usage) {
                  inputTokens = parsed.message.usage.input_tokens ?? 0;
                }
              } else {
                const delta = parsed.choices?.[0]?.delta?.content;
                if (delta) {
                  fullContent += delta;
                  callbacks.onToken(delta);
                }
                if (parsed.usage) {
                  inputTokens = parsed.usage.prompt_tokens ?? inputTokens;
                  outputTokens =
                    parsed.usage.completion_tokens ?? outputTokens;
                }
              }
            } catch {
              // Skip malformed JSON
            }
          }
        }

        callbacks.onComplete({
          content: fullContent,
          inputTokens,
          outputTokens,
        });
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") return;
        callbacks.onError(
          err instanceof Error ? err : new Error("Stream failed")
        );
      } finally {
        this.signal?.removeEventListener("abort", abortFromExternalSignal);
      }
    };

    doStream();

    return () => controller.abort();
  }
}
