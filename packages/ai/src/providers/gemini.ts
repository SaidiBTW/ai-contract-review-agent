import crypto from "crypto";
import { LLMConfig, LLMProvider, LLMResponse, StreamCompletion, StreamResult } from "../index";

export class GeminiProvider implements LLMProvider {
  private apiKey: string;
  private defaultModel: string;

  constructor() {
    this.apiKey = process.env.GEMINI_API_KEY || "";
    this.defaultModel = process.env.GEMINI_MODEL || "gemini-3.5-flash";

    if (!this.apiKey) {
      throw new Error("GEMINI_API_KEY is not set in environment variables");
    }
  }
  streamContent(
    prompt: string,
    config?: LLMConfig,
    onComplete?: (result: StreamCompletion) => Promise<void>
  ): StreamResult {
    const startTime = Date.now();
    const model = config?.model || this.defaultModel;
    const url = this.buildUrl(model, "streamGenerateContent"); // make sure ?alt=sse&key=... is in here
    const body = this.buildRequestBody(prompt, config);

    let resolveCompletion!: (value: StreamCompletion) => void;
    let rejectCompletion!: (reason: any) => void;

    const completion = new Promise<StreamCompletion>((resolve, reject) => {
      resolveCompletion = resolve;
      rejectCompletion = reject;
    });

    async function* generateStream(): AsyncIterable<{ delta: string; index: number }> {
      let fullText = "";
      let usageMetadata: any;
      let index = 0;

      try {
        const response = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });

        if (!response.ok || !response.body) {
          const error = await response.json();
          throw new Error(`Gemini Streaming API error: ${JSON.stringify(error)}`);
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });

          // split on newlines — each SSE line is self-contained
          const lines = buffer.split("\n");

          // last element may be incomplete, hold it in the buffer
          buffer = lines.pop() ?? "";

          for (const line of lines) {
            // SSE data lines start with "data: "
            if (!line.startsWith("data: ")) continue;

            const jsonStr = line.slice(6).trim();
            if (!jsonStr) continue;

            try {
              const chunk = JSON.parse(jsonStr); // always a complete object now

              const token: string | undefined =
                chunk?.candidates?.[0]?.content?.parts?.[0]?.text;

              if (token) {
                fullText += token;
                yield { delta: token, index: index++ };
              }

              // Gemini sends updated usage in every chunk — last one is the final count
              if (chunk?.usageMetadata) {
                usageMetadata = chunk.usageMetadata;
              }

            } catch (e) {
              // a genuinely malformed line — log and skip rather than crash
              console.warn("Failed to parse Gemini SSE line:", jsonStr, e);
            }
          }
        }

        let data: any;
        if (config?.responseMimeType === "application/json") {
          try {
            data = JSON.parse(fullText);
          } catch (e) {
            console.error("Failed to parse JSON response from Gemini stream", e);
          }
        }

        const result: StreamCompletion = {
          text: fullText,
          data,
          metadata: {
            model,
            id: crypto.randomUUID(),
            stopReason: "completed",
            durationMs: Date.now() - startTime,
            usage: usageMetadata
              ? {
                promptTokens: usageMetadata.promptTokenCount ?? 0,
                completionTokens: usageMetadata.candidatesTokenCount ?? 0,
                totalTokens: usageMetadata.totalTokenCount ?? 0,
              }
              : { promptTokens: 0, completionTokens: 0, totalTokens: 0 },
          },
        };

        if (onComplete) await onComplete(result);
        resolveCompletion(result);

      } catch (err) {
        rejectCompletion(err);
        throw err;
      }
    }

    return {
      stream: generateStream(),
      completion,
    };
  }

  private buildRequestBody(prompt: string, config?: LLMConfig): object {
    return {
      contents: [
        {
          parts: [{ text: prompt }],
        },
      ],
      generationConfig: {
        temperature: config?.temperature,
        maxOutputTokens: config?.maxTokens ?? 8192,
        responseMimeType: config?.responseMimeType,
        responseSchema: config?.responseSchema,
      },
    };
  }

  private buildUrl(model: string, endpoint: "generateContent" | "streamGenerateContent"): string {
    switch (endpoint) {
      case "generateContent":
        return `https://generativelanguage.googleapis.com/v1beta/models/${model}:${endpoint}?key=${this.apiKey}`;
      case "streamGenerateContent":
        return `https://generativelanguage.googleapis.com/v1beta/models/${model}:${endpoint}?alt=sse&key=${this.apiKey}`;

    }
  }

  async generateContent<T = any>(
    prompt: string,
    config?: LLMConfig
  ): Promise<LLMResponse<T>> {
    const model = config?.model || this.defaultModel;
    const url = this.buildUrl(model, "generateContent");
    const body = this.buildRequestBody(prompt, config);

    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(`Gemini API error: ${JSON.stringify(error)}`);
    }

    const result = await response.json();
    const text: string = result.candidates[0].content.parts[0].text;

    let data: T | undefined;
    if (config?.responseMimeType === "application/json") {
      try {
        data = JSON.parse(text) as T;
      } catch (e) {
        console.error("Failed to parse JSON response from Gemini", e);
      }
    }

    return {
      text,
      data,
      metadata: {
        model,
        usage: result.usageMetadata
          ? {
            promptTokens: result.usageMetadata.promptTokenCount ?? 0,
            completionTokens: result.usageMetadata.candidatesTokenCount ?? 0,
            totalTokens: result.usageMetadata.totalTokenCount ?? 0,
          }
          : undefined,
      },
    };
  }


}