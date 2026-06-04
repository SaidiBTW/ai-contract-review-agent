import { getAIProvider } from "@packages/ai";
import { prisma } from "@packages/database";
import { sendEmail } from "@packages/infrastructure";
import { logger, task } from "@trigger.dev/sdk/v3";
import MarkdownIt from 'markdown-it';

interface GenerateSummaryPayload {
  contractId: string;
  contractResultId: string;
  userSummary?: string;
}

export const generateSummaryTask = task({
  id: "generate-summary",
  run: async (payload: GenerateSummaryPayload) => {
    try {
      const ai = await getAIProvider();
    logger.info("Starting Summary Task")

    logger.info("Fetching Clauses from database", { contractResultId: payload.contractResultId })
    // Load all clauses, decisions, and annotations
    const clauses = await prisma.clause.findMany({
      where: { contractResultId: payload.contractResultId },
      orderBy: { createdAt: "asc" },
    });
    logger.info("Successfully Fetched Clauses from database", { contractResultId: payload.contractResultId });

    logger.info("Fetching Contract from database", { contractId: payload.contractId })
    const contract = await prisma.contract.findUnique({
      where: { id: payload.contractId },
      include: { user: true }
    });
    logger.info("Successfully Fetched Contract from database", { contractId: payload.contractId })

    const summaryPrompt = `
      You are a senior legal analyst. Generate a final executive summary for the contract "${contract?.name}".
      
      Review Data:
      - Initial User Feedback: ${payload.userSummary || "None provided"}
      
      Clause Analysis & Human Decisions:
      ${clauses.map((c, i) => `
        Clause #${i + 1}:
        - Original Text: ${c.text}
        - AI Risk Level: ${c.riskLevel}
        - Reviewer Decision: ${c.reviewStatus}
        - Reviewer Notes: ${c.userNotes || "None"}
      `).join("\n")}

      Provide a high-level executive summary of the contract's risk profile and key findings. 
      Focus on incorporating both AI insights and reviewer feedback.
    `;

    // 1. Generate the narrative summary
    logger.info("Prompting LLM for summary", { prompt: summaryPrompt })
    const narrativeResponse = await ai.generateContent(summaryPrompt, {
      temperature: 0.7,
    });

    logger.info("Received Summary Response from LLM ", {
      ...narrativeResponse.metadata
    })
    // 2. Generate the structured data for the database
    const structuredPrompt = `
      Based on the contract "${contract?.name}" and the following analysis:
      ${narrativeResponse.text}

      Generate a structured report JSON object with:
      - keyFindings: Array of strings
      - riskBreakdown: { highRiskCount, mediumRiskCount, lowRiskCount, overallAssessment }
      - clauseDetails: Array of { clausenumber, finalRecommendation, status }
    `;

    logger.info("Prompting LLM for structured report", { prompt: structuredPrompt });

    const structuredResponse = await ai.generateContent(structuredPrompt, {
      responseMimeType: "application/json",
      responseSchema: {
        type: "object",
        properties: {
          keyFindings: { type: "array", items: { type: "string" } },
          riskBreakdown: {
            type: "object",
            properties: {
              highRiskCount: { type: "number" },
              mediumRiskCount: { type: "number" },
              lowRiskCount: { type: "number" },
              overallAssessment: { type: "string" }
            },
            required: ["highRiskCount", "mediumRiskCount", "lowRiskCount", "overallAssessment"]
          },
          clauseDetails: {
            type: "array",
            items: {
              type: "object",
              properties: {
                clausenumber: { type: "number" },
                finalRecommendation: { type: "string" },
                status: { type: "string" },
                userNotes: { type: "string" }
              },
              required: ["clausenumber", "finalRecommendation", "status"]
            }
          }
        },
        required: ["keyFindings", "riskBreakdown", "clauseDetails"]
      }
    });

    if (!structuredResponse.data) {
      logger.info("Error generating structured report from LLM");

      throw new Error("Failed to generate structured data");
    }

    logger.info("Successfully received structured report from LLM", { ...structuredResponse.metadata });
    const data = structuredResponse.data;

    // Map user notes from the database clauses to the structured response
    const finalizedClauseDetails = data.clauseDetails.map((detail: any, index: number) => {
      const dbClause = clauses[index];
      return {
        ...detail,
        userNotes: dbClause?.userNotes || null
      };
    });

    // Store the summary in the database
    const summary = await prisma.contractSummary.upsert({
      where: { contractId: payload.contractId },
      update: {
        executiveSummary: narrativeResponse.text,
        keyFindings: data.keyFindings,
        overallAssessment: data.riskBreakdown.overallAssessment,
        highRiskCount: data.riskBreakdown.highRiskCount,
        mediumRiskCount: data.riskBreakdown.mediumRiskCount,
        lowRiskCount: data.riskBreakdown.lowRiskCount,
        clauseDetails: finalizedClauseDetails as any,
      },
      create: {
        contractId: payload.contractId,
        executiveSummary: narrativeResponse.text,
        keyFindings: data.keyFindings,
        overallAssessment: data.riskBreakdown.overallAssessment,
        highRiskCount: data.riskBreakdown.highRiskCount,
        mediumRiskCount: data.riskBreakdown.mediumRiskCount,
        lowRiskCount: data.riskBreakdown.lowRiskCount,
        clauseDetails: finalizedClauseDetails as any,
      }
    });

    if (contract?.user.email) {
      logger.info(`Sending email to ${contract?.user.email}`);
      await sendEmail(
        contract.user.email,
        `Contract Review Complete: ${contract.name}`,
        `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; line-height: 1.6; color: #1e293b; margin: 0; padding: 0; }
            .container { max-width: 600px; margin: 0 auto; padding: 40px 20px; }
            .header { margin-bottom: 32px; }
            .logo { color: #4f46e5; font-size: 24px; font-weight: 800; letter-spacing: -0.025em; }
            .card { background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 24px; padding: 40px; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1); margin-bottom: 24px; }
            h1 { font-size: 24px; font-weight: 800; color: #0f172a; margin: 0 0 16px 0; }
            h2 { font-size: 18px; font-weight: 700; color: #1e293b; margin: 32px 0 16px 0; }
            .summary-box { background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 16px; padding: 24px; margin: 24px 0; }
            .stats-grid { display: table; width: 100%; border-spacing: 12px 0; margin: 24px -12px; }
            .stat-card { display: table-cell; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 16px; text-align: center; width: 33.33%; }
            .stat-value { font-size: 20px; font-weight: 800; margin-bottom: 4px; }
            .stat-label { font-size: 10px; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: 0.05em; }
            .btn { display: inline-block; background-color: #4f46e5; color: #ffffff !important; padding: 16px 32px; border-radius: 16px; text-decoration: none; font-size: 14px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.025em; }
            .finding-item { margin-bottom: 12px; padding-left: 24px; position: relative; font-size: 14px; color: #475569; }
            .finding-bullet { position: absolute; left: 0; color: #4f46e5; font-weight: 800; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <div class="logo">ContractAI</div>
            </div>
            <div class="card">
              <h1>Review Finalized</h1>
              <p>The comprehensive analysis for <strong>${contract.name}</strong> is now complete. Our synthesis engine has processed your decisions and generated a final executive summary.</p>
              
              <div class="stats-grid">
                <div class="stat-card">
                  <div class="stat-value" style="color: #ef4444;">${data.riskBreakdown.highRiskCount}</div>
                  <div class="stat-label">High Risk</div>
                </div>
                <div class="stat-card">
                  <div class="stat-value" style="color: #f59e0b;">${data.riskBreakdown.mediumRiskCount}</div>
                  <div class="stat-label">Medium</div>
                </div>
                <div class="stat-card">
                  <div class="stat-value" style="color: #10b981;">${data.riskBreakdown.lowRiskCount}</div>
                  <div class="stat-label">Low Risk</div>
                </div>
              </div>

              <h2>Executive Summary</h2>
              <div class="summary-box">
       
              ${markdownToHTML(narrativeResponse.text)}
              </div>

              <h2>Key Findings</h2>
              ${data.keyFindings.map((f: string) => `
                <div class="finding-item">
                  <span class="finding-bullet">&bull;</span>
                  ${f}
                </div>
              `).join("")}

              <div style="margin-top: 40px;">
                <a href="http://localhost:3000/dashboard" class="btn">View Full Audit Report</a>
              </div>
            </div>
            <div style="text-align: center; font-size: 12px; color: #94a3b8;">
              &copy; ${new Date().getFullYear()} ContractAI. Legal Intelligence Suite.
            </div>
          </div>
        </body>
        </html>
        `
      );
    }

    } catch (error) {
      logger.error("Generate Summary Task failed", { error });

      await prisma.contract.update({
        where: { id: payload.contractId },
        data: { status: "FAILED" },
      });

      throw error;
    }
  },
});



export function markdownToHTML(markdown: string) {
  const md = MarkdownIt();

  return md.render(markdown);
}