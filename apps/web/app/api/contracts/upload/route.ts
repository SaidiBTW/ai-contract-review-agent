import { auth } from "@/utils/auth";
import { prisma } from "@packages/database";
import { processContractUploadTask } from "@packages/tasks";
import crypto from "crypto";
import { mkdir, writeFile } from "fs/promises";
import { headers } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { join } from "path";

export async function POST(req: NextRequest) {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const formData = await req.formData();
    const file = formData.get("file") as File;

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    if (file.type !== "application/pdf") {
      return NextResponse.json({ error: "Only PDF files are allowed" }, { status: 400 });
    }

    // Limit size to 10MB
    if (file.size > 10 * 1024 * 1024) {
      return NextResponse.json({ error: "File size exceeds 10MB limit" }, { status: 400 });
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    const uploadDir = join(process.cwd(), "uploads");
    await mkdir(uploadDir, { recursive: true });

    // Use a random ID for the filename to avoid collisions
    const fileName = `${crypto.randomUUID()}.pdf`;
    const filePath = join(uploadDir, fileName);

    await writeFile(filePath, buffer);

    const contract = await prisma.contract.create({
      data: {
        name: file.name,
        storagePath: fileName,
        fileSize: file.size,
        userId: session.user.id,
        status: "PENDING",
      },
    });

    // Trigger the analysis task from the @packages/tasks module
    const uploadTask = await processContractUploadTask.trigger({
      id: contract.id,
      fileName: fileName,
    });

    const data = {
      success: true,
      contractId: contract.id,
      runId: uploadTask.id,
      publicAccessToken: uploadTask.publicAccessToken,
    };

    // console.log(data)

    return NextResponse.json(data);
  } catch (error) {
    console.error("Upload error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
