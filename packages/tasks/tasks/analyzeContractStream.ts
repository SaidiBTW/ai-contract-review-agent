import { getAIProvider } from "@packages/ai";
import { prisma } from "@packages/database";
import { sendEmail } from "@packages/infrastructure";
import { logger, metadata, task, wait } from "@trigger.dev/sdk/v3";
import { aiStream } from "./aiStream";
import { analyzeClauseTask } from "./analyzeClause";
import { generateSummaryTask } from "./generateSummary";
import { reminderTask } from "./reminder";

interface AnalyzeContractPayload {
  contractId: string;
  contractResultId: string;
  extractedText: string;
}

interface ClauseOutput {
  text: string;
  type: "DEFINITION" | "WARRANTY" | "CONDITION" | "PARAGRAPH";
}

interface GeminiResponse {
  clauses: ClauseOutput[];
}

export const analyzeContractStreamTask = task({
  id: "analyze-contract-stream",
  run: async (payload: AnalyzeContractPayload) => {
    try {
      metadata.root.set("phase", "IDENTIFYING_CLAUSES");
      const ai = await getAIProvider();

      const prompt = `
      Analyze the following contract text and split it into distinct logical units (clauses).
      Each unit should be categorized as one of the following:
      - DEFINITION: Terms being defined.
      - WARRANTY: Promises or assurances made by a party.
      - CONDITION: Requirements or events that must occur.
      - PARAGRAPH: General descriptive text or other logical units not fitting the above.

      Contract Text:
      ${payload.extractedText}
    `;

      const { stream, completion } = ai.streamContent(prompt, {
        stream: true,
        responseMimeType: "application/json",
        responseSchema: {
          type: "object",
          properties: {
            clauses: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  text: { type: "string" },
                  type: {
                    type: "string",
                    enum: ["DEFINITION", "WARRANTY", "CONDITION", "PARAGRAPH"],
                  },
                },
                required: ["text", "type"],
              },
            },
          },
          required: ["clauses"],
        },
      });
      logger.info("AI Stream starting...", { contractId: payload.contractId });


      const { stream: readableStream, waitUntilComplete } = aiStream.pipe(stream, { target: "root" });
      metadata.root.set("phase", "ANALYZING_CLAUSES_PARALLEL");
      // for await (const chunk of readableStream) {
      //   logger.info(chunk.delta);
      // }

      await waitUntilComplete();
      logger.info("AI Stream Completed successfully.")
      const response = await completion;

      if (!response.data) {
        logger.error("Failed to get analysis data from ai");
        throw new Error("Failed to get analysis data from AI");
      }

      const result = response.data as GeminiResponse;

      // Save clauses to the database
      if (result.clauses && result.clauses.length > 0) {
        logger.info("Saving Clauses to database");
        const createdClauses = await Promise.all(
          result.clauses.map((clause) =>
            prisma.clause.create({
              data: {
                text: clause.text,
                type: clause.type,
                contractResultId: payload.contractResultId,
              },
            }),
          ),
        );
        logger.info("Saved Clauses to database");
        logger.info("Started parallel analysis for each clause");

        // Trigger parallel analysis for each clause
        await analyzeClauseTask.batchTriggerAndWait(
          createdClauses.map((clause) => ({
            payload: {
              clauseId: clause.id,
              text: clause.text,
            },
          })),
        );
        logger.info("Completed parallel analysis for each clause");
        metadata.root.set("phase", "WAITING_FOR_REVIEW");
        // Fetch the analyzed clauses with their risk assessments
        const analyzedClauses = await prisma.clause.findMany({
          where: { contractResultId: payload.contractResultId },
        });

        // Aggregate into an initial report grouped by risk level (HIGH first)
        const initialReport = {
          highRisk: analyzedClauses.filter((c) => c.riskLevel === "HIGH"),
          mediumRisk: analyzedClauses.filter((c) => c.riskLevel === "MEDIUM"),
          lowRisk: analyzedClauses.filter((c) => c.riskLevel === "LOW"),
        };

        // Create a wait token for human review
        const token = await wait.createToken({
          idempotencyKey: `review-${payload.contractId}`,
        });

        // Fetch user email and contract details for notification
        const contract = await prisma.contract.findUnique({
          where: { id: payload.contractId },
          include: { user: true },
        });

        if (contract?.user.email) {
          await sendEmail(
            contract.user.email,
            `Action Required: Contract Review for ${contract.name}`,
            `
          <!DOCTYPE html>
          <html>
          <head>
          <meta charset="utf-8">
          <style>
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; line-height: 1.6; color: #1e293b; margin: 0; padding: 0; }
          .container { max-width: 600px; margin: 0 auto; padding: 40px 20px; }
          .header { margin-bottom: 32px; text-align: left; }
          .logo { color: #4f46e5; font-size: 24px; font-weight: 800; letter-spacing: -0.025em; }
          .card { background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 24px; padding: 40px; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1); }
          h1 { font-size: 24px; font-weight: 800; color: #0f172a; margin: 0 0 16px 0; letter-spacing: -0.025em; }
          p { font-size: 16px; color: #475569; margin: 0 0 24px 0; }
          .badge { display: inline-block; padding: 4px 12px; background-color: #f1f5f9; border-radius: 100px; font-size: 12px; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 24px; }
          .btn { display: inline-block; background-color: #4f46e5; color: #ffffff !important; padding: 16px 32px; border-radius: 16px; text-decoration: none; font-size: 14px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.025em; transition: background-color 0.2s; }
          .footer { margin-top: 32px; text-align: center; font-size: 12px; color: #94a3b8; }
          </style>
          </head>
          <body>
          <div class="container">
          <div class="header">
          <div class="logo">ContractAI</div>
          </div>
          <div class="card">
          <div class="badge">Analysis Complete</div>
          <h1>Review Ready: ${contract.name}</h1>
          <p>Our AI engine has finished processing your contract. We've identified several clauses that require your manual review and approval before finalizing the report.</p>
          <div style="margin-top: 32px;">
          <a href="http://localhost:3000/dashboard" class="btn">Open Review Dashboard</a>
          </div>
          </div>
          <div class="footer">
          &copy; ${new Date().getFullYear()} ContractAI. All rights reserved.
          </div>
          </div>
          </body>
          </html>
          `,
          );
        }

        // Store the token and the initial report in the database
        // status: WAITING indicates it's paused for human intervention
        await prisma.contract.update({
          where: { id: payload.contractId },
          data: {
            reviewToken: token.id,
            analysisReport: initialReport as any,
            status: "WAITING",
          },
        });

        // Schedule a reminder email to be sent in 7 days if not completed
        await reminderTask.trigger(
          { contractId: payload.contractId },
          { delay: "7d" },
        );

        // Suspend task until the token is completed (via human approval)
        logger.info("Waiting for human review");
        const reviewResult = (await wait.forToken(token)) as any;
        logger.info("Token Completed, Continue operation");
        metadata.root.set("phase", "GENERATING_SUMMARY");

        // Trigger the final summary generation task
        const finalSummary = await generateSummaryTask.triggerAndWait({
          contractId: payload.contractId,
          contractResultId: payload.contractResultId,
          userSummary: reviewResult?.summary,
        });

        if (finalSummary.ok && finalSummary.output) {
          // Mark the contract as COMPLETED and store the final comprehensive report
          await prisma.contract.update({
            where: { id: payload.contractId },
            data: {
              status: "COMPLETED",
              analysisReport: finalSummary.output as any,
            },
          });
        } else {
          // Fallback to basic report if summary generation fails
          await prisma.contract.update({
            where: { id: payload.contractId },
            data: {
              status: "COMPLETED",
            },
          });
        }
        metadata.root.set("phase", "COMPLETED");
      }

      return result;
    } catch (error) {
      logger.error("Analyze Contract Task failed", { error });

      // Update contract status to FAILED
      await prisma.contract.update({
        where: { id: payload.contractId },
        data: { status: "FAILED" },
      });

      throw error;
    }
  },
});
