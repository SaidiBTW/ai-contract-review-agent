import { auth } from "@/utils/auth";
import { prisma } from "@packages/database";
import { headers } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

export async function PATCH(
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
    const body = await req.json();
    const { reviewStatus, userNotes } = body;

    const clause = await prisma.clause.update({
      where: { id },
      data: {
        reviewStatus,
        userNotes,
      },
    });

    return NextResponse.json(clause);
  } catch (error) {
    console.error("Clause update error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
