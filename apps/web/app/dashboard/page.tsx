import { auth } from "@/utils/auth";
import { prisma } from "@packages/database";
import {
  AlertCircle,
  CheckCircle2,
  ChevronRight,
  Clock,
  FileText,
  LayoutDashboard,
  Plus,
  Shield,
} from "lucide-react";
import { headers } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";

export default async function DashboardPage(props: {
  searchParams: Promise<{ q?: string }>;
}) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    redirect("/signin");
  }

  const { q } = await props.searchParams;

  const contracts = await prisma.contract.findMany({
    where: {
      userId: session.user.id,
      ...(q
        ? {
            name: {
              contains: q,
              mode: "insensitive",
            },
          }
        : {}),
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  const stats = {
    total: contracts.length,
    pending: contracts.filter(
      (c) => c.status === "PENDING" || c.status === "WAITING",
    ).length,
    completed: contracts.filter((c) => c.status === "COMPLETED").length,
    failed: contracts.filter((c) => c.status === "FAILED").length,
  };

  return (
    <div className="h-screen bg-slate-50 flex overflow-hidden">
      {/* Sidebar */}
      <aside className="w-64 bg-white border-r border-slate-200 flex flex-col hidden lg:flex shrink-0">
        <div className="p-6 border-b border-slate-100 flex items-center space-x-2">
          <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center text-white">
            <Shield className="w-5 h-5" />
          </div>
          <span className="font-bold text-lg tracking-tight text-slate-900">
            ContractAI
          </span>
        </div>

        <nav className="flex-1 p-4 space-y-2">
          <Link
            href="/dashboard"
            className="flex items-center space-x-3 px-4 py-3 bg-indigo-50 text-indigo-700 rounded-xl font-bold transition-all"
          >
            <LayoutDashboard className="w-5 h-5" />
            <span>Overview</span>
          </Link>
          <Link
            href="/new-review"
            className="flex items-center space-x-3 px-4 py-3 text-slate-500 hover:bg-slate-50 hover:text-slate-900 rounded-xl font-medium transition-all"
          >
            <Plus className="w-5 h-5" />
            <span>New Review</span>
          </Link>
        </nav>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden font-sans">
        {/* Header */}
        <header className="bg-white border-b border-slate-200 px-8 py-4 flex items-center justify-between shrink-0 sticky top-0 z-20">
          <div className="flex items-center space-x-4">
            <h1 className="text-xl font-extrabold text-slate-900">Dashboard</h1>
            <div className="h-4 w-[1px] bg-slate-200" />
            <div className="flex items-center space-x-2 text-sm text-slate-500 font-medium">
              <span>Legal Workspace</span>
            </div>
          </div>

          <div className="flex items-center space-x-4">
            <Suspense
              fallback={
                <div className="w-64 h-10 bg-slate-100 rounded-full animate-pulse" />
              }
            >
              {/* <SearchInput /> */}
            </Suspense>
            <div className="w-10 h-10 bg-slate-200 rounded-full flex items-center justify-center overflow-hidden border-2 border-white shadow-sm">
              <span className="font-bold text-slate-500 uppercase text-xs">
                {session.user.name.charAt(0)}
              </span>
            </div>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-8 space-y-8">
          <div className="max-w-6xl mx-auto space-y-8">
            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              {[
                {
                  label: "Total Contracts",
                  value: stats.total,
                  icon: FileText,
                  color: "text-blue-600",
                  bg: "bg-blue-50",
                },
                {
                  label: "Needs Review",
                  value: stats.pending,
                  icon: Clock,
                  color: "text-amber-600",
                  bg: "bg-amber-50",
                },
                {
                  label: "Completed",
                  value: stats.completed,
                  icon: CheckCircle2,
                  color: "text-emerald-600",
                  bg: "bg-emerald-50",
                },
                {
                  label: "Failed",
                  value: stats.failed,
                  icon: AlertCircle,
                  color: "text-red-600",
                  bg: "bg-red-50",
                },
              ].map((stat, i) => (
                <div
                  key={i}
                  className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex items-center space-x-4"
                >
                  <div
                    className={`w-12 h-12 ${stat.bg} ${stat.color} rounded-2xl flex items-center justify-center`}
                  >
                    <stat.icon className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-500 uppercase tracking-wider">
                      {stat.label}
                    </p>
                    <p className="text-3xl font-black text-slate-900 leading-none">
                      {stat.value}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {/* Contracts List */}
            <div className="bg-white rounded-[2.5rem] border border-slate-200 shadow-sm overflow-hidden">
              <div className="px-8 py-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                <div className="flex items-center space-x-2">
                  <FileText className="w-5 h-5 text-slate-400" />
                  <h3 className="font-extrabold text-slate-900 uppercase tracking-tight text-sm text-[10px] tracking-widest">
                    Recent Activity
                  </h3>
                </div>
              </div>

              <div className="divide-y divide-slate-100">
                {contracts.length === 0 ? (
                  <div className="p-20 text-center space-y-4">
                    <div className="w-16 h-16 bg-slate-50 rounded-2xl flex items-center justify-center text-slate-300 mx-auto">
                      <FileText className="w-8 h-8" />
                    </div>
                    <div className="space-y-1">
                      <p className="text-lg font-bold text-slate-900">
                        {q ? `No results for "${q}"` : "No contracts found"}
                      </p>
                      <p className="text-sm text-slate-500 font-medium">
                        {q
                          ? "Try adjusting your search or filters."
                          : "Upload your first contract to begin analysis."}
                      </p>
                    </div>
                    <Link
                      href="/new-review"
                      className="bg-indigo-600 text-white px-6 py-3 rounded-2xl text-xs font-black uppercase tracking-widest hover:bg-indigo-700 transition-all inline-block mt-4 font-sans"
                    >
                      New Review
                    </Link>
                  </div>
                ) : (
                  contracts.map((contract) => (
                    <div
                      key={contract.id}
                      className="group px-8 py-6 hover:bg-slate-50 transition-all flex items-center justify-between"
                    >
                      <div className="flex items-center space-x-6">
                        <div
                          className={`w-14 h-14 rounded-2xl flex items-center justify-center shadow-sm border border-slate-100 ${
                            contract.status === "COMPLETED"
                              ? "bg-emerald-50 text-emerald-600"
                              : "bg-white text-indigo-600"
                          }`}
                        >
                          <FileText className="w-7 h-7" />
                        </div>
                        <div className="space-y-1">
                          <h4 className="font-bold text-slate-900 group-hover:text-indigo-600 transition-colors">
                            {contract.name}
                          </h4>
                          <div className="flex items-center space-x-3 text-xs text-slate-500 font-medium font-sans">
                            <span className="flex items-center uppercase font-mono">
                              <Clock className="w-3 h-3 mr-1" />
                              {new Date(
                                contract.createdAt,
                              ).toLocaleDateString()}
                            </span>
                            <span>•</span>
                            <span>
                              {(contract.fileSize / 1024 / 1024).toFixed(3)} MB
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center space-x-8">
                        <div className="hidden sm:block">
                          {contract.status === "PENDING" && (
                            <span className="px-3 py-1 bg-slate-100 text-slate-600 rounded-full text-[10px] font-black uppercase tracking-widest border border-slate-200">
                              Analyzing...
                            </span>
                          )}
                          {contract.status === "WAITING" && (
                            <span className="px-3 py-1 bg-amber-100 text-amber-700 rounded-full text-[10px] font-black uppercase tracking-widest border border-amber-200">
                              Needs Review
                            </span>
                          )}
                          {contract.status === "COMPLETED" && (
                            <span className="px-3 py-1 bg-emerald-100 text-emerald-700 rounded-full text-[10px] font-black uppercase tracking-widest border border-emerald-200">
                              Completed
                            </span>
                          )}
                          {contract.status === "FAILED" && (
                            <span className="px-3 py-1 bg-red-100 text-red-700 rounded-full text-[10px] font-black uppercase tracking-widest border border-red-200">
                              Failed
                            </span>
                          )}
                        </div>

                        {contract.status === "WAITING" ||
                        contract.status === "COMPLETED" ? (
                          <Link
                            href={`/dashboard/review/${contract.id}`}
                            className={`flex items-center space-x-2 py-3 px-6 rounded-2xl text-xs font-black uppercase tracking-widest shadow-lg transition-all active:scale-95 ${
                              contract.status === "COMPLETED"
                                ? "bg-slate-900 text-white shadow-slate-100 hover:bg-slate-800"
                                : "bg-indigo-600 text-white shadow-indigo-100 hover:bg-indigo-700"
                            }`}
                          >
                            <span>
                              {contract.status === "COMPLETED"
                                ? "Results"
                                : "Review"}
                            </span>
                            <ChevronRight className="w-4 h-4" />
                          </Link>
                        ) : (
                          <div className="flex items-center space-x-2">
                            {contract.status === "FAILED" ? (
                              <div className="p-3 bg-red-50 text-red-500 rounded-xl">
                                <AlertCircle className="w-5 h-5" />
                              </div>
                            ) : (
                              <button className="p-2 text-slate-400 hover:text-slate-900 transition-colors">
                                <ChevronRight className="w-6 h-6" />
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
