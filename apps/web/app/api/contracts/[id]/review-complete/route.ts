import { auth } from "@/utils/auth";
import { prisma } from "@packages/database";
import { wait } from "@trigger.dev/sdk/v3";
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
    // const body = await req.json();
    // const { summary } = body;

    const contract = await prisma.contract.findUnique({
      where: { id },
    });

    if (!contract || contract.userId !== session.user.id) {
      return NextResponse.json({ error: "Contract not found" }, { status: 404 });
    }

    if (contract.status === "FAILED") {
      return NextResponse.json({ error: "Cannot complete review for a failed analysis" }, { status: 400 });
    }

    if (!contract.reviewToken) {
      return NextResponse.json({ error: "No review token found" }, { status: 400 });
    }

    // Complete the Trigger.dev token to resume the task with human annotations
    await wait.completeToken(contract.reviewToken, {
      approved: true,
      reviewDate: new Date().toISOString(),
      userId: session.user.id
    });

    // Update contract status - note the task will also do this but we update it here for immediate UI feedback
    await prisma.contract.update({
      where: { id },
      data: {
        status: "COMPLETED",
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Review completion error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
