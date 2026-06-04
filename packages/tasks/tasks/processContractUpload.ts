import { prisma } from '@packages/database';
import { logger, metadata, task } from "@trigger.dev/sdk/v3";
import { remove } from 'fs-extra';
import { readFile } from "fs/promises";
import { join } from "path";
import { extractText, getDocumentProxy } from 'unpdf';
import { analyzeContractStreamTask } from './analyzeContractStream';

interface ProcessContractPayload {
  id: string;
  fileName: string;
}

export const processContractUploadTask = task({
  id: "process-contract-upload",
  run: async (payload: ProcessContractPayload) => {
    metadata.set("phase", "EXTRACTING_TEXT");
    logger.info(`Analyzing contract ${payload.id} with filename ${payload.fileName}`);

    // ... (uploadDir and filePath logic)
    const uploadDir = join(process.cwd(), "..", "..", "apps", "web", "uploads");
    const filePath = join(uploadDir, payload.fileName);

    try {
      const buffer = await readFile(filePath);
      const data = await getDocumentProxy(new Uint8Array(buffer));
      const { text } = await extractText(data, { mergePages: true });

      logger.info("Text extraction complete", { textLength: text.length });

      const contractResult = await prisma.contractResult.create({
        data: {
          extractedText: text,
          contractId: payload.id
        }
      });

      logger.info("Triggering analysis task...");

      // Trigger the AI analysis task as a child run
      const analysisHandle = await analyzeContractStreamTask.triggerAndWait({
        contractId: payload.id,
        contractResultId: contractResult.id,
        extractedText: text
      });

      // Update parent metadata so frontend can find the streaming run
      metadata.set("analysisRunId", analysisHandle.id);
      logger.info(`Analysis sub-task triggered: ${analysisHandle.id}. Metadata updated.`);


      logger.info("Analysis task finished.", { status: analysisHandle.ok ? "SUCCESS" : "FAILED" });


      const contract = await prisma.contract.update({
        where: { id: payload.id },
        data: { status: "COMPLETED" }
      });
      logger.info("Marked completed. Performing Cleanup");

      await remove(filePath, err => {
        if (err) return logger.error("Error Perfoming cleanup");
        logger.info("File Deleted. Cleanup done")

      })

      logger.info(`Successful Workflow  for ${payload.fileName}`, { ...payload, ...contract })

    } catch (error) {
      logger.error(`Error processing contract ${payload.id}:`, { error });

      await prisma.contract.update({
        where: { id: payload.id },
        data: { status: "FAILED" }
      });

      throw error;
    }
  }
});
