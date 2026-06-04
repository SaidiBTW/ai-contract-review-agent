import { getAIProvider } from "@packages/ai";
import { prisma } from "@packages/database";
import { logger, queue, task } from "@trigger.dev/sdk/v3";
import { aiStream } from "./aiStream";

interface AnalyzeClausePayload {
  clauseId: string;
  text: string;
}

interface ClauseAnalysisResult {
  riskLevel: "HIGH" | "MEDIUM" | "LOW";
  riskExplanation: string;
  ambiguousTerms: string;
  recommendations: string;
}

export const clauseAnalysisQueue = queue({
  name: "clause-analysis",
  concurrencyLimit: 5,
});

export const analyzeClauseTask = task({
  id: "analyze-clause",
  queue: clauseAnalysisQueue,
  retry: {
    maxAttempts: 5,
    minTimeoutInMs: 2000,
    maxTimeoutInMs: 30000,
    factor: 2,
    randomize: true,
  },
  run: async (payload: AnalyzeClausePayload) => {
    const ai = await getAIProvider();

    const prompt = `
      Analyze the following contract clause for risk and ambiguity.
      
      Clause Text:
      ${payload.text}

      Your analysis should include:
      1. Risk level: HIGH, MEDIUM, or LOW.
      2. Risk explanation: A short explanation why the clause is risky.
      3. Ambiguous language: Identify any vague terms, vague time constraints, or phrasing that could be interpreted in multiple ways.
      4. Recommendations: Provide specific recommendations to reduce risk and clarify ambiguity.
    `;

    const { stream, completion } = ai.streamContent(prompt, {
      stream: true,
      responseMimeType: "application/json",
      responseSchema: {
        type: "object",
        properties: {
          riskLevel: {
            type: "string",
            enum: ["HIGH", "MEDIUM", "LOW"],
          },
          riskExplanation: { type: "string" },
          ambiguousTerms: { type: "string" },
          recommendations: { type: "string" },
        },
        required: [
          "riskLevel",
          "riskExplanation",
          "ambiguousTerms",
          "recommendations",
        ],
      },
    });

    logger.info("Clause AI Stream starting...", { clauseId: payload.clauseId });
    const { stream: readableStream, waitUntilComplete } = aiStream.pipe(stream, { target: "root" });

    await waitUntilComplete();
    // for await (const chunk of stream) {
    //   logger.info(`Clause Stream Chunk Received: "${chunk.delta}"`, { index: chunk.index });
    // }

    logger.info("Clause AI Stream completed.");

    const response = await completion;

    if (!response.data) {
      logger.error("Failed to get analysis data from AI");
      throw new Error("Failed to get analysis data from AI");
    }

    const result = response.data as ClauseAnalysisResult;

    // Update the clause in the database
    const clause = await prisma.clause.update({
      where: { id: payload.clauseId },
      data: {
        riskLevel: result.riskLevel,
        riskExplanation: result.riskExplanation,
        ambiguousTerms: result.ambiguousTerms,
        recommendations: result.recommendations,
      },
    });
    logger.info("Successfully updated the Clause in the database", clause);

    return result;
  },
});
