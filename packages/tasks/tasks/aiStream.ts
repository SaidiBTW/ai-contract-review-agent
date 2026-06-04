import type { StreamChunk } from "@packages/ai";
import { InferStreamType, streams } from "@trigger.dev/sdk";

export const aiStream = streams.define<StreamChunk>({ id: "ai-output" })

export type AIStreamPart = InferStreamType<typeof aiStream>;