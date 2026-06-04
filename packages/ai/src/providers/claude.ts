import { LLMConfig, LLMProvider, LLMResponse, StreamChunk, StreamCompletion, StreamResult } from "../index";

export class ClaudeProvider implements LLMProvider {
  private apiKey: string;
  private defaultModel: string;
  constructor() {
    this.apiKey = process.env.CLAUDE_API_KEY || "";
    if (process.env.CLAUDE_API_KEY == "") {
      throw new Error("Claude API Key not set")
    }
    this.defaultModel = process.env.CLAUDE_MODEL || "claude-opus-4-7"
  }
  streamContent<T = any>(prompt: string, config?: LLMConfig, onComplete?: (result: StreamCompletion) => Promise<void>): StreamResult<T> {
    console.log(`Running in streaming mode`);
    const startTime = Date.now();

    let resolveCompletion !: (value: StreamCompletion) => void;
    let rejectCompletion !: (reason: any) => void;


    const completion = new Promise<StreamCompletion>((resolve, reject) => {
      resolveCompletion = resolve;
      rejectCompletion = reject;
    });
    const model = config?.model || this.defaultModel;
    const url = this.buildUrl(model);
    const body = this.buildRequestBody(prompt, config);
    const headers = this.buildHeaders();

    async function* generateStream(): AsyncIterable<StreamChunk> {
      let fullText = "";
      let finalMessage: Partial<StreamCompletion["metadata"]> = {};
      let index = 0;

      try {
        const response = await fetch(url, {
          method: "POST",
          headers: headers,
          body: JSON.stringify(body)
        });

        if (!response.ok) {
          const err = await response.text();
          throw new Error(`API Error ${response.status}: ${err}`);
        }

        const decoder = new TextDecoder();
        let buffer = "";

        for await (const chunk of response.body as any) {
          buffer += decoder.decode(chunk, { stream: true });
          const events = buffer.split("\n\n");
          buffer = events.pop()!;


          for (const event of events) {
            const dataLine = event.split("\n").find((l) => l.startsWith("data: "));
            if (!dataLine) continue;


            const data = dataLine.slice(6);
            if (data === "[DONE]") continue;

            const parsed = JSON.parse(data);

            switch (parsed.type) {
              case "message_start":
                finalMessage = {
                  id: parsed.message.id,
                  model: parsed.message.model,
                  usage: {
                    promptTokens: parsed.message.usage.input_tokens,
                    completionTokens: 0,
                    totalTokens: 0
                  }
                };
                break;
              case "content_block_delta":
                if (parsed.delta?.type === "text_delta") {
                  fullText += parsed.delta.text;
                  // console.log(parsed.delta.text)

                  yield { delta: parsed.delta.text, index: index++ }
                }
                break;
              case "message_delta":
                finalMessage.stopReason = parsed.delta.stop_reason;

                if (finalMessage.usage) {
                  finalMessage.usage.completionTokens = parsed.usage.output_tokens;
                  finalMessage.usage.promptTokens = finalMessage.usage.promptTokens + parsed.usage.output_tokens;
                }
                break;
            }
          }
        }

        let data: T | undefined;

        try {
          // console.log(fullText)
          data = JSON.parse(fullText) as T;

        } catch (e) {
          console.error(`Error parsing data ${JSON.stringify(data)} from ${JSON.stringify(fullText)}\n: err : ${e}`)
        }

        const result: StreamCompletion = {
          data: JSON.parse(fullText),
          text: fullText,
          metadata: {
            ...(finalMessage as StreamCompletion["metadata"]),
            durationMs: Date.now() - startTime
          }
        };

        if (onComplete) await onComplete(result);

        resolveCompletion(result)



      } catch (err) {
        rejectCompletion(err);
        throw err;
      }
    }

    return {
      stream: generateStream(),
      completion
    }

  }

  async generateContent<T = any>(prompt: string, config?: LLMConfig): Promise<LLMResponse<T>> {
    const model = config?.model || this.defaultModel;
    const url = this.buildUrl(model);
    const body = this.buildRequestBody(prompt, config);

    const response = await fetch(url, {
      method: "POST",
      headers: this.buildHeaders(),
      body: JSON.stringify(body)
    });


    if (!response.ok) {
      const err = await response.json();
      throw new Error(`Claude API Error: ${JSON.stringify(err)}`)
    }

    const result = await response.json();
    const text: string = result.content[0].text;

    let data: T | undefined;
    if (config?.responseMimeType === "application/json") {
      try {
        data = JSON.parse(text) as T;
      } catch (e) {
        console.error("Failed to parse JSON response from Claude", e);
      }
    }

    return {
      text,
      data,
      metadata: {
        model,
        usage: result.usage ? {
          promptTokens: result.usage.input_tokens ?? 0,
          completionTokens: result.usage.output_tokens ?? 0,
          totalTokens: (result.usage.input_tokens ?? 0) + (result.usage.output_tokens ?? 0)
        } : undefined
      }
    }


  }

  private buildUrl(model: string) {
    return `https://api.anthropic.com/v1/messages`;
  }


  private buildRequestBody(prompt: string, config?: LLMConfig): object {
    const body: any = {
      model: config?.model ?? this.defaultModel,
      max_tokens: config?.maxTokens ?? 8192,
      stream: config?.stream ?? false,
      messages: [
        {
          role: "user",
          content: prompt
        }
      ]
    };


    if (config?.responseSchema) {
      body.output_config = {
        format: {
          type: "json_schema",
          schema: this.transformSchema(config.responseSchema)
        }
      };
    }

    return body;
  }

  private transformSchema(schema: any): any {
    if (!schema || typeof schema !== "object") return schema;

    const transformed = Array.isArray(schema) ? [] : { ...schema };

    if (!Array.isArray(transformed)) {
      if (typeof transformed.type === "string") {
        transformed.type = transformed.type.toLowerCase();
      }

      if (transformed.type === "object" && transformed.properties) {
        //This is required for anthropic queries
        transformed.additionalProperties = false;
        for (const key in transformed.properties) {
          transformed.properties[key] = this.transformSchema(transformed.properties[key]);
        }
      }

      if (transformed.type === "array" && transformed.items) {
        transformed.items = this.transformSchema(transformed.items);
      }
    } else {
      return transformed.map(item => this.transformSchema(item));
    }

    return transformed;
  }

  private buildHeaders() {
    return {
      "Content-Type": "application/json",
      "anthropic-version": "2023-06-01",
      "x-api-key": this.apiKey
    }
  }
}