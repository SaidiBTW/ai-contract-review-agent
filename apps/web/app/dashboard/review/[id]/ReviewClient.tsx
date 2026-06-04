"use client";

import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Info,
  Loader2,
  MessageSquare,
  ShieldAlert,
  ShieldCheck,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

interface Clause {
  id: string;
  text: string;
  type: string;
  riskLevel: string | null;
  riskExplanation: string | null;
  ambiguousTerms: string | null;
  recommendations: string | null;
  reviewStatus: string;
  userNotes: string | null;
}

interface ReviewClientProps {
  contract: {
    id: string;
    name: string;
  };
  clauses: Clause[];
}

export default function ReviewClient({
  contract,
  clauses: initialClauses,
}: ReviewClientProps) {
  const [clauses, setClauses] = useState<Clause[]>(initialClauses);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [notes, setNotes] = useState(clauses[currentIndex]?.userNotes || "");

  const router = useRouter();

  const currentClause = clauses[currentIndex];
  const reviewedCount = clauses.filter(
    (c) => c.reviewStatus !== "PENDING",
  ).length;
  const progress = (reviewedCount / clauses.length) * 100;

  const handleUpdateStatus = async (status: string) => {
    if (!currentClause) return;

    try {
      const response = await fetch(`/api/clauses/${currentClause.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reviewStatus: status, userNotes: notes }),
      });

      if (response.ok) {
        const updatedClause = await response.json();
        const newClauses = [...clauses];
        newClauses[currentIndex] = updatedClause;
        setClauses(newClauses);

        // Auto-advance if not at the end
        if (currentIndex < clauses.length - 1) {
          handleNext();
        }
      }
    } catch (error) {
      console.error("Failed to update clause", error);
    }
  };

  const handleNext = () => {
    if (currentIndex < clauses.length - 1) {
      const nextIndex = currentIndex + 1;
      setCurrentIndex(nextIndex);
      setNotes(clauses[nextIndex]?.userNotes || "");
    }
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      const prevIndex = currentIndex - 1;
      setCurrentIndex(prevIndex);
      setNotes(clauses[prevIndex]?.userNotes || "");
    }
  };

  const handleSubmitReview = async () => {
    setIsSubmitting(true);
    try {
      const response = await fetch(
        `/api/contracts/${contract.id}/review-complete`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
        },
      );

      if (response.ok) {
        router.push("/dashboard");
        router.refresh();
      }
    } catch (error) {
      console.error("Failed to submit review", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const getRiskColor = (level: string | null) => {
    switch (level) {
      case "HIGH":
        return "text-red-600 bg-red-50 border-red-100";
      case "MEDIUM":
        return "text-amber-600 bg-amber-50 border-amber-100";
      case "LOW":
        return "text-emerald-600 bg-emerald-50 border-emerald-100";
      default:
        return "text-slate-600 bg-slate-50 border-slate-100";
    }
  };

  return (
    <div className="h-screen bg-white flex flex-col overflow-hidden">
      {/* Top Bar */}
      <header className="h-16 border-b border-slate-200 px-8 flex items-center justify-between shrink-0 bg-white z-30">
        <div className="flex items-center space-x-4">
          <button
            onClick={() => router.push("/dashboard")}
            className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <ArrowLeft className="w-5 h-5 text-slate-500" />
          </button>
          <div>
            <h1 className="text-sm font-black text-slate-900 uppercase tracking-tight leading-none">
              {contract.name}
            </h1>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">
              Reviewing Clause {currentIndex + 1} of {clauses.length}
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-6">
          <div className="hidden md:flex items-center space-x-3">
            <div className="w-32 h-2 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-indigo-600 transition-all duration-500"
                style={{ width: `${progress}%` }}
              />
            </div>
            <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">
              {Math.round(progress)}% Complete
            </span>
          </div>

          <button
            onClick={handleSubmitReview}
            disabled={reviewedCount < clauses.length || isSubmitting}
            className={`flex items-center space-x-2 py-2 px-6 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${
              reviewedCount === clauses.length
                ? "bg-emerald-600 text-white shadow-lg shadow-emerald-100 hover:bg-emerald-700 active:scale-95"
                : "bg-slate-100 text-slate-400 cursor-not-allowed"
            }`}
          >
            {isSubmitting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <CheckCircle2 className="w-4 h-4" />
            )}
            <span>Finish Review</span>
          </button>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden font-sans">
        {/* Clause Navigation Sidebar */}
        <aside className="w-80 border-r border-slate-200 bg-slate-50/50 flex flex-col hidden lg:flex shrink-0">
          <div className="p-6 border-b border-slate-200 space-y-2 shrink-0">
            <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
              Navigation
            </h3>
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-900">
                All Clauses
              </span>
              <span className="text-[10px] font-black px-2 py-0.5 bg-slate-200 rounded-md">
                {clauses.length}
              </span>
            </div>
          </div>
          <nav className="flex-1 overflow-y-auto p-4 space-y-1">
            {clauses.map((clause, idx) => (
              <button
                key={clause.id}
                onClick={() => {
                  setCurrentIndex(idx);
                  setNotes(clause.userNotes || "");
                }}
                className={`w-full text-left p-4 rounded-2xl transition-all flex items-start space-x-3 group relative ${
                  currentIndex === idx
                    ? "bg-white shadow-md border border-slate-200 ring-2 ring-indigo-600/10"
                    : "hover:bg-white/50"
                }`}
              >
                <div
                  className={`mt-0.5 w-5 h-5 rounded-full flex items-center justify-center shrink-0 border-2 ${
                    clause.reviewStatus === "APPROVED"
                      ? "bg-emerald-500 border-emerald-500 text-white"
                      : clause.reviewStatus === "REJECTED"
                        ? "bg-red-500 border-red-500 text-white"
                        : "border-slate-300 text-slate-300"
                  }`}
                >
                  {clause.reviewStatus === "APPROVED" && (
                    <Check className="w-3 h-3" />
                  )}
                  {clause.reviewStatus === "REJECTED" && (
                    <X className="w-3 h-3" />
                  )}
                  {clause.reviewStatus === "PENDING" && (
                    <span className="text-[10px] font-black">{idx + 1}</span>
                  )}
                </div>
                <div className="min-w-0">
                  <p
                    className={`text-xs font-bold truncate ${currentIndex === idx ? "text-slate-900" : "text-slate-500"}`}
                  >
                    {clause.text.substring(0, 40)}...
                  </p>
                  <div className="flex items-center space-x-2 mt-1">
                    <span
                      className={`text-[8px] font-black uppercase tracking-tighter px-1.5 py-0.5 rounded border ${getRiskColor(clause.riskLevel)}`}
                    >
                      {clause.riskLevel || "UNRANKED"}
                    </span>
                    {clause.userNotes && (
                      <div className="relative group/note">
                        <MessageSquare className="w-2.5 h-2.5 text-indigo-400 cursor-help" />
                        <div className="absolute left-full top-0 ml-2 w-48 p-3 bg-slate-900 text-white text-[10px] rounded-xl shadow-xl opacity-0 group-hover/note:opacity-100 transition-opacity pointer-events-none z-50">
                          {clause.userNotes}
                          <div className="absolute right-full top-2 w-2 h-2 bg-slate-900 rotate-45 translate-x-1" />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </button>
            ))}
          </nav>
        </aside>

        {/* Workspace */}
        <main className="flex-1 flex flex-col md:flex-row min-w-0 overflow-hidden font-sans">
          {/* Clause Content */}
          <div className="flex-1 overflow-y-auto p-12 bg-white font-sans">
            <div className="max-w-3xl mx-auto space-y-12 pb-24 font-sans">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="px-3 py-1 bg-slate-900 text-white text-[10px] font-black rounded-lg uppercase tracking-widest font-sans">
                    Original Text
                  </span>
                  <span className="text-xs font-bold text-slate-400 font-mono">
                    CLAUSE_ID: {currentClause?.id.slice(0, 8)}
                  </span>
                </div>
                <div className="p-8 bg-slate-50 rounded-[2rem] border border-slate-200 shadow-inner relative overflow-hidden group">
                  <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
                    <ShieldCheck className="w-32 h-32" />
                  </div>
                  <p className="text-lg text-slate-800 leading-relaxed font-serif relative z-10 whitespace-pre-wrap">
                    {currentClause?.text}
                  </p>
                </div>
              </div>

              <div className="space-y-6">
                <h3 className="text-sm font-black text-slate-900 uppercase tracking-widest flex items-center">
                  <MessageSquare className="w-4 h-4 mr-2 text-indigo-600" />
                  Reviewer Annotations
                </h3>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Add instructions or reasoning for legal counsel..."
                  className="w-full h-40 p-6 bg-white border-2 border-slate-200 rounded-3xl focus:border-indigo-600 focus:ring-0 transition-all text-sm font-medium resize-none placeholder:text-slate-300"
                />
              </div>
            </div>
          </div>

          {/* AI Analysis Pane */}
          <aside className="w-full md:w-[400px] lg:w-[450px] bg-slate-50 flex flex-col border-l border-slate-200 shrink-0 font-sans">
            <div className="flex-1 overflow-y-auto p-10 space-y-10 font-sans text-sans">
              <div className="space-y-2">
                <div className="flex items-center space-x-2 text-indigo-600 font-sans">
                  <ShieldAlert className="w-5 h-5 font-sans" />
                  <h2 className="text-sm font-black uppercase tracking-widest font-sans">
                    AI Risk Intelligence
                  </h2>
                </div>
                <p className="text-xs text-slate-500 font-medium font-sans">
                  Automated analysis of legal exposure and clarity.
                </p>
              </div>

              <div className="space-y-8 pb-10">
                {/* Risk Level */}
                <div className="space-y-3 font-sans">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                    Risk Assessment
                  </label>
                  <div
                    className={`p-4 rounded-2xl border flex items-center space-x-3 ${getRiskColor(currentClause?.riskLevel)}`}
                  >
                    <AlertTriangle className="w-5 h-5 shrink-0" />
                    <span className="font-black text-sm uppercase tracking-widest">
                      {currentClause?.riskLevel} RISK
                    </span>
                  </div>
                </div>

                {/* Explanation */}
                <div className="space-y-3">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center font-sans">
                    <Info className="w-3 h-3 mr-1.5" />
                    Analysis Explanation
                  </label>
                  <p className="text-sm font-medium text-slate-700 leading-relaxed bg-white p-6 rounded-2xl border border-slate-200 shadow-sm font-sans">
                    {currentClause?.riskExplanation}
                  </p>
                </div>

                {/* Ambiguity */}
                <div className="space-y-3 font-sans">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center text-amber-600 font-sans">
                    <AlertTriangle className="w-3 h-3 mr-1.5" />
                    Ambiguous Phrasing
                  </label>
                  <div className="p-6 bg-amber-50/50 border border-amber-100 rounded-2xl font-sans font-black">
                    <p className="text-sm font-bold text-amber-900/80 italic leading-relaxed font-mono font-sans">
                      &quot;{currentClause?.ambiguousTerms}&quot;
                    </p>
                  </div>
                </div>

                {/* Recommendations */}
                <div className="space-y-3 font-sans">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center text-emerald-600">
                    <CheckCircle2 className="w-3 h-3 mr-1.5 font-sans" />
                    Mitigation Strategy
                  </label>
                  <div className="p-6 bg-emerald-50/50 border border-emerald-100 rounded-2xl text-sm font-medium text-emerald-900/80 leading-relaxed whitespace-pre-wrap font-sans">
                    {currentClause?.recommendations}
                  </div>
                </div>
              </div>
            </div>

            <div className="p-8 border-t border-slate-200 bg-white/80 backdrop-blur-md shrink-0">
              <div className="grid grid-cols-2 gap-4">
                <button
                  onClick={() => handleUpdateStatus("REJECTED")}
                  className={`py-4 rounded-2xl flex items-center justify-center space-x-2 transition-all ${
                    currentClause?.reviewStatus === "REJECTED"
                      ? "bg-red-600 text-white shadow-lg shadow-red-100 scale-95"
                      : "bg-white text-red-600 border-2 border-red-100 hover:border-red-600 active:scale-95"
                  }`}
                >
                  <X className="w-5 h-5 font-black" />
                  <span className="text-xs font-black uppercase tracking-widest font-sans">
                    Needs Revision
                  </span>
                </button>
                <button
                  onClick={() => handleUpdateStatus("APPROVED")}
                  className={`py-4 rounded-2xl flex items-center justify-center space-x-2 transition-all ${
                    currentClause?.reviewStatus === "APPROVED"
                      ? "bg-emerald-600 text-white shadow-lg shadow-emerald-100 scale-95"
                      : "bg-white text-emerald-600 border-2 border-emerald-100 hover:border-emerald-600 active:scale-95"
                  }`}
                >
                  <Check className="w-5 h-5 font-black font-sans" />
                  <span className="text-xs font-black uppercase tracking-widest font-sans">
                    Accept Clause
                  </span>
                </button>
              </div>

              <div className="flex items-center justify-between mt-6">
                <button
                  onClick={handlePrev}
                  disabled={currentIndex === 0}
                  className="flex items-center space-x-2 text-[10px] font-black text-slate-400 hover:text-slate-900 uppercase tracking-widest transition-all disabled:opacity-30"
                >
                  <ChevronLeft className="w-4 h-4 font-sans font-black" />
                  <span className="font-sans font-black uppercase tracking-widest">
                    Previous
                  </span>
                </button>
                <button
                  onClick={handleNext}
                  disabled={currentIndex === clauses.length - 1}
                  className="flex items-center space-x-2 text-[10px] font-black text-slate-400 hover:text-slate-900 uppercase tracking-widest transition-all disabled:opacity-30"
                >
                  <span className="font-sans font-black uppercase tracking-widest">
                    Next Clause
                  </span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </aside>
        </main>
      </div>
    </div>
  );
}
