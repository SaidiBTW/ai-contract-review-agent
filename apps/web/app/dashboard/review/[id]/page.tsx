import { auth } from "@/utils/auth";
import { prisma } from "@packages/database";
import { headers } from "next/headers";
import { redirect, notFound } from "next/navigation";
import ReviewClient from "./ReviewClient";
import SummaryResult from "./SummaryResult";

export default async function ReviewPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    redirect("/signin");
  }

  const { id } = await params;

  const contract = await prisma.contract.findUnique({
    where: { id },
    include: {
      summary: true,
      contractResults: {
        include: {
          clauses: {
            orderBy: [
              { riskLevel: 'asc' },
              { createdAt: 'asc' }
            ]
          }
        }
      }
    }
  });

  if (!contract || contract.userId !== session.user.id) {
    notFound();
  }

  // If the contract is COMPLETED, show the final summary results
  if (contract.status === "COMPLETED" && contract.summary) {
    return (
      <SummaryResult 
        contract={{ id: contract.id, name: contract.name }}
        summary={contract.summary}
      />
    );
  }

  const result = contract.contractResults[0];
  if (!result) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-50">
        <div className="text-center space-y-4">
          <p className="text-lg font-bold text-slate-900">Analysis results not found.</p>
          <p className="text-sm text-slate-500">The contract may still be processing.</p>
        </div>
      </div>
    );
  }

  const riskPriority: Record<string, number> = {
    "HIGH": 0,
    "MEDIUM": 1,
    "LOW": 2,
    "PENDING": 3
  };

  const sortedClauses = [...result.clauses].sort((a, b) => {
    const priorityA = riskPriority[a.riskLevel || "PENDING"] ?? 4;
    const priorityB = riskPriority[b.riskLevel || "PENDING"] ?? 4;
    return priorityA - priorityB;
  });

  return (
    <ReviewClient 
      contract={{ id: contract.id, name: contract.name }} 
      clauses={sortedClauses} 
    />
  );
}
