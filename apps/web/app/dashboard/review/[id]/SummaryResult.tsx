"use client";

import FinalSummary from "@/components/FinalSummary";
import {
  ArrowLeft,
  CheckCircle2,
  FileText,
  Info,
  LayoutDashboard,
  MessageSquare,
  Shield,
} from "lucide-react";
import { useRouter } from "next/navigation";

interface SummaryResultProps {
  contract: {
    id: string;
    name: string;
  };
  summary: {
    executiveSummary: string;
    keyFindings: string[];
    overallAssessment: string;
    highRiskCount: number;
    mediumRiskCount: number;
    lowRiskCount: number;
    clauseDetails: any;
    updatedAt: Date | string;
  };
}

export default function SummaryResult({
  contract,
  summary,
}: SummaryResultProps) {
  const router = useRouter();

  return (
    <div className="h-screen bg-slate-50 flex flex-col overflow-hidden font-sans">
      {/* Top Bar */}
      <header className="h-16 border-b border-slate-200 px-8 flex items-center justify-between shrink-0 bg-white z-30">
        <div className="flex items-center space-x-4">
          <button
            onClick={() => router.push("/dashboard")}
            className="p-2 hover:bg-slate-100 rounded-lg transition-colors text-slate-500"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-sm font-black text-slate-900 uppercase tracking-tight leading-none">
              {contract.name}
            </h1>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">
              Review Completed
            </p>
          </div>
        </div>

        <button
          onClick={() => router.push("/dashboard")}
          className="flex items-center space-x-2 py-2 px-6 bg-slate-900 text-white rounded-xl text-xs font-black uppercase tracking-widest hover:bg-slate-800 transition-all active:scale-95"
        >
          <LayoutDashboard className="w-4 h-4" />
          <span>Back to Dashboard</span>
        </button>
      </header>

      <div className="flex-1 overflow-y-auto p-12 space-y-12">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-12">
          {/* Main Analysis Column */}
          <div className="lg:col-span-2 space-y-12 pb-24">
            <div className="space-y-6">
              <div className="flex items-center space-x-3 text-indigo-600">
                <Shield className="w-6 h-6 shrink-0" />
                <h2 className="text-lg font-black uppercase tracking-widest">
                  Final Audit Findings
                </h2>
              </div>

              {/* Detailed Breakdown Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {[
                  {
                    label: "High Risk",
                    count: summary.highRiskCount,
                    color: "text-red-600",
                    bg: "bg-red-50",
                    border: "border-red-100",
                  },
                  {
                    label: "Medium Risk",
                    count: summary.mediumRiskCount,
                    color: "text-amber-600",
                    bg: "bg-amber-50",
                    border: "border-amber-100",
                  },
                  {
                    label: "Low Risk",
                    count: summary.lowRiskCount,
                    color: "text-emerald-600",
                    bg: "bg-emerald-50",
                    border: "border-emerald-100",
                  },
                ].map((item, i) => (
                  <div
                    key={i}
                    className={`p-6 rounded-3xl border-2 ${item.bg} ${item.border} flex flex-col items-center justify-center text-center space-y-1 shadow-sm`}
                  >
                    <p className={`text-2xl font-black ${item.color}`}>
                      {item.count}
                    </p>
                    <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                      {item.label}
                    </p>
                  </div>
                ))}
              </div>

              {/* Overall Assessment */}
              <div className="bg-white p-8 rounded-[2.5rem] border border-slate-200 shadow-sm space-y-4">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center">
                  <CheckCircle2 className="w-3 h-3 mr-1.5 text-indigo-600" />
                  Overall Legal Posture
                </label>
                <p className="text-xl font-bold text-slate-900 leading-relaxed italic">
                  &quot;{summary.overallAssessment}&quot;
                </p>
              </div>

              {/* Key Findings List */}
              <div className="bg-white p-10 rounded-[2.5rem] border border-slate-200 shadow-sm space-y-8">
                <div className="space-y-2">
                  <h3 className="text-sm font-black text-slate-900 uppercase tracking-widest flex items-center">
                    <Info className="w-4 h-4 mr-2 text-indigo-600" />
                    Critical Insights & Outcomes
                  </h3>
                  <p className="text-xs text-slate-500 font-medium">
                    Prioritized findings identified during the review lifecycle.
                  </p>
                </div>

                <ul className="space-y-6">
                  {summary.keyFindings.map((finding, i) => (
                    <li key={i} className="flex items-start space-x-4 group">
                      <div className="w-6 h-6 rounded-full bg-slate-900 text-white flex items-center justify-center text-[10px] font-black shrink-0 mt-0.5">
                        {i + 1}
                      </div>
                      <p className="text-sm font-medium text-slate-700 leading-relaxed group-hover:text-slate-900 transition-colors">
                        {finding}
                      </p>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Clause Detail Records */}
              <div className="space-y-6 pt-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-black text-slate-900 uppercase tracking-widest flex items-center">
                    <FileText className="w-4 h-4 mr-2 text-indigo-600" />
                    Clause-by-Clause Detail
                  </h3>
                </div>

                <div className="grid grid-cols-1 gap-4">
                  {summary.clauseDetails.map((detail: any, i: number) => (
                    <div
                      key={i}
                      className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex items-center justify-between group hover:border-indigo-200 transition-all relative"
                    >
                      <div className="flex items-center space-x-4">
                        <div className="w-8 h-8 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center text-[10px] font-black text-slate-400 uppercase tracking-tighter">
                          #{detail.clauseNumber}
                        </div>
                        <p className="text-xs font-bold text-slate-700 leading-relaxed">
                          {detail.finalRecommendation}
                        </p>
                      </div>

                      <div className="flex items-center space-x-3">
                        {detail.userNotes && (
                          <div className="relative group/tooltip">
                            <MessageSquare className="w-4 h-4 text-indigo-400 cursor-help" />
                            <div className="absolute bottom-full right-0 mb-2 w-64 p-4 bg-slate-900 text-white text-[11px] rounded-2xl shadow-xl opacity-0 group-hover/tooltip:opacity-100 transition-opacity pointer-events-none z-50 font-sans leading-relaxed">
                              <p className="font-black uppercase tracking-widest mb-1 text-[9px] text-indigo-300">
                                Reviewer Note
                              </p>
                              {detail.userNotes}
                              <div className="absolute top-full right-4 w-2 h-2 bg-slate-900 rotate-45 -translate-y-1" />
                            </div>
                          </div>
                        )}
                        <div
                          className={`px-3 py-1 rounded-full text-[8px] font-black uppercase tracking-widest border ${
                            detail.status === "APPROVED"
                              ? "bg-emerald-50 text-emerald-600 border-emerald-100"
                              : "bg-red-50 text-red-600 border-red-100"
                          }`}
                        >
                          {detail.status} {detail.userNotes ? "with notes" : ""}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Synthesis Sidebar */}
          <aside className="lg:col-span-1 h-full max-h-screen">
            <div className="sticky top-0">
              <FinalSummary
                contractId={contract.id}
                summaryText={summary.executiveSummary}
              />
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
