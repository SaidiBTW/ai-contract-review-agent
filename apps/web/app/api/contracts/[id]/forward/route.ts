import { auth } from "@/utils/auth";
import { prisma } from "@packages/database";
import { sendEmail } from "@packages/infrastructure";
import { headers } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const { email } = await req.json();

    const contract = await prisma.contract.findUnique({
      where: { id },
      include: { summary: true, user: true }
    });

    if (!contract || contract.userId !== session.user.id) {
      return NextResponse.json({ error: "Contract not found" }, { status: 404 });
    }

    if (!contract.summary) {
      return NextResponse.json({ error: "Summary not found" }, { status: 400 });
    }

    const recipient = email || contract.user.email;

    await sendEmail(
      recipient,
      `Final Contract Summary: ${contract.name}`,
      `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; line-height: 1.6; color: #1e293b; margin: 0; padding: 0; }
          .container { max-width: 600px; margin: 0 auto; padding: 40px 20px; }
          .header { margin-bottom: 32px; border-bottom: 2px solid #f1f5f9; padding-bottom: 16px; }
          .logo { color: #4f46e5; font-size: 20px; font-weight: 800; letter-spacing: -0.025em; }
          h1 { font-size: 28px; font-weight: 800; color: #0f172a; margin: 0 0 8px 0; }
          h2 { font-size: 14px; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: 0.05em; margin: 0 0 32px 0; }
          h3 { font-size: 18px; font-weight: 700; color: #1e293b; margin: 40px 0 16px 0; }
          .summary-text { font-size: 16px; color: #334155; white-space: pre-wrap; background-color: #ffffff; border-left: 4px solid #4f46e5; padding: 20px 0 20px 24px; margin: 24px 0; }
          .finding-item { margin-bottom: 16px; background-color: #f8fafc; border-radius: 12px; padding: 16px; font-size: 14px; color: #475569; }
          .stat-pill { display: inline-block; padding: 6px 16px; background-color: #f1f5f9; border-radius: 100px; font-size: 12px; font-weight: 700; color: #1e293b; margin-right: 8px; margin-top: 8px; }
          .footer { margin-top: 48px; padding-top: 24px; border-top: 1px solid #f1f5f9; font-size: 12px; color: #94a3b8; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <div class="logo">ContractAI / Intelligence</div>
          </div>
          <h1>${contract.name}</h1>
          <h2>Final Executive Report</h2>
          
          <div class="summary-text">
            ${contract.summary.executiveSummary}
          </div>

          <div style="margin: 32px 0;">
            <div class="stat-pill">Risk Profile: ${contract.summary.overallAssessment}</div>
            <div class="stat-pill" style="color: #ef4444;">High: ${contract.summary.highRiskCount}</div>
            <div class="stat-pill" style="color: #f59e0b;">Med: ${contract.summary.mediumRiskCount}</div>
          </div>

          <h3>Critical Findings</h3>
          ${contract.summary.keyFindings.map((f: string) => `<div class="finding-item">${f}</div>`).join("")}

          <div class="footer">
            This report was synthesized on ${new Date(contract.summary.updatedAt).toLocaleDateString()} using ContractAI Legal Engine. 
            The information provided is for analytical purposes and does not constitute legal advice.
          </div>
        </div>
      </body>
      </html>
      `
    );

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Email forwarding error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
