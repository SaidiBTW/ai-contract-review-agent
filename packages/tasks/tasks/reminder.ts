import { prisma } from "@packages/database";
import { sendEmail } from "@packages/infrastructure";
import { logger, task } from "@trigger.dev/sdk/v3";

interface ReminderPayload {
  contractId: string;
}

export const reminderTask = task({
  id: "reminder-task",
  run: async (payload: ReminderPayload) => {
    try {
      const contract = await prisma.contract.findUnique({
        where: { id: payload.contractId },
        include: { user: true },
      });

      if (!contract) {
        logger.error("Contract not found", { contractId: payload.contractId });
        return;
      }



      if (contract.user.email) {
        logger.info(`Sending reminder email to ${contract.user.email} for contract ${contract.name}`);

        await sendEmail(
          contract.user.email,
          `Reminder: Action Required for ${contract.name}`,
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
              p { font-size: 16px; color: #475569; margin: 0 0 24px 0; }
              .btn { display: inline-block; background-color: #4f46e5; color: #ffffff !important; padding: 16px 32px; border-radius: 16px; text-decoration: none; font-size: 14px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.025em; }
              .footer { text-align: center; font-size: 12px; color: #94a3b8; margin-top: 40px; }
            </style>
          </head>
          <body>
            <div class="container">
              <div class="header">
                <div class="logo">ContractAI</div>
              </div>
              <div class="card">
                <h1>Gentle Reminder</h1>
                <p>It's been 7 days since we analyzed <strong>${contract.name}</strong>. Your expert review is still required to finalize the audit report and generate the executive summary.</p>
                
                <p>Completing the review ensures all AI-detected risks are correctly assessed and incorporated into your final documentation.</p>

                <div style="margin-top: 40px;">
                  <a href="http://localhost:3000/dashboard" class="btn">Resume Review</a>
                </div>
              </div>
              <div class="footer">
                &copy; ${new Date().getFullYear()} ContractAI. Legal Intelligence Suite.
              </div>
            </div>
          </body>
          </html>
          `
        );
      }
    } catch (error) {
      logger.error("Reminder Task failed", { error });
      throw error;
    }
  },
});
