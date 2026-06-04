
export interface LLMConfig {
  model?: string;
  temperature?: number;
  maxTokens?: number;
  responseMimeType?: string;
  responseSchema?: any;
  stream?: boolean;
}

export interface LLMResponse<T = any> {
  text: string;
  data?: T;
  metadata: {
    model: string;
    usage?: {
      promptTokens: number;
      completionTokens: number;
      totalTokens: number;
    };
  };
}

export interface StreamChunk {
  delta: string;
  index: number
}

export interface StreamCompletion<T = any> {
  text: string;
  data?: T;
  metadata: {
    model: string;
    usage: {
      promptTokens: number;
      completionTokens: number;
      totalTokens: number
    };
    id: string;
    stopReason: string;
    durationMs: number;
  }
}

export interface StreamResult<T = any> {
  stream: AsyncIterable<StreamChunk>;
  completion: Promise<StreamCompletion<T>>;
}

export interface LLMProvider {
  generateContent<T = any>(prompt: string, config?: LLMConfig): Promise<LLMResponse<T>>;
  streamContent<T = any>(
    messages: string,         // full conversation history, not just a prompt string
    config?: LLMConfig,
    onComplete?: (result: StreamCompletion) => Promise<void>  // optional DB save callback
  ): StreamResult<T>
}

export async function getAIProvider(): Promise<LLMProvider> {
  const provider = process.env.AI_PROVIDER || "gemini";



  switch (provider.toLowerCase()) {
    case "gemini":
      const { GeminiProvider } = await import("./providers/gemini");
      return new GeminiProvider();
    case "claude":
      const { ClaudeProvider } = await import("./providers/claude");
      return new ClaudeProvider();
    default:
      throw new Error(`Unsupported AI provider: ${provider}`);
  }
}


