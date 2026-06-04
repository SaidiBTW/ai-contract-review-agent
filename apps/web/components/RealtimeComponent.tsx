"use client";

import { aiStream } from "@packages/tasks/tasks/aiStream";
import { useRealtimeRun, useRealtimeStream } from "@trigger.dev/react-hooks";
import { Streamdown } from "streamdown";

export function RealtimeComponent({
  runId: rootRunId,
  publicAccessToken,
}: {
  runId: string;
  publicAccessToken: string;
}) {
  // Watch the root run for phase updates
  const { run: rootRun } = useRealtimeRun(rootRunId, {
    accessToken: publicAccessToken,
  });

  const phase = (rootRun?.metadata?.phase as string) || "EXTRACTING_TEXT";
  const analysisRunId = rootRun?.metadata?.analysisRunId as string;

  // useRealtimeStream follows the analysis sub-run if it exists, otherwise the root
  const { parts, error } = useRealtimeStream(aiStream, analysisRunId || rootRunId, {
    accessToken: publicAccessToken,
    timeoutInSeconds: 300,
  });

  const renderPhaseStatus = () => {
    switch (phase) {
      case "EXTRACTING_TEXT":
        return "Reading document content...";
      case "IDENTIFYING_CLAUSES":
        return "AI is identifying legal clauses...";
      case "ANALYZING_CLAUSES_PARALLEL":
        return "Performing parallel risk analysis on clauses...";
      case "WAITING_FOR_REVIEW":
        return "Analysis complete! Waiting for your review.";
      case "GENERATING_SUMMARY":
        return "Generating final executive summary...";
      case "COMPLETED":
        return "Review process complete.";
      default:
        return "Processing...";
    }
  };

  if (error)
    return (
      <div className="text-red-500 p-4 border border-red-200 rounded-xl bg-red-50">
        Stream Error: {error.message}
      </div>
    );

  const text = parts?.map((p) => p.delta).join("") || "";

  return (
    <div className="space-y-6 mt-8">
      {/* Phase Indicator */}
      <div className="bg-slate-900 rounded-[2rem] p-8 text-white shadow-2xl">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center space-x-3">
            <div className="w-2 h-2 bg-indigo-500 rounded-full animate-pulse" />
            <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-indigo-400">
              Agent Pipeline Status
            </h3>
          </div>
          <span className="text-[10px] font-mono text-slate-500">
            {rootRunId.slice(0, 12)}
          </span>
        </div>

        <div className="space-y-6">
          <div className="flex items-baseline justify-between">
            <h2 className="text-2xl font-black tracking-tight leading-none">
              {renderPhaseStatus()}
            </h2>
          </div>

          {/* Stepper (Simple) */}
          <div className="flex space-x-2">
            {["EXTRACTING_TEXT", "IDENTIFYING_CLAUSES", "ANALYZING_CLAUSES_PARALLEL", "WAITING_FOR_REVIEW"].map((p, idx) => {
              const phases = ["EXTRACTING_TEXT", "IDENTIFYING_CLAUSES", "ANALYZING_CLAUSES_PARALLEL", "WAITING_FOR_REVIEW", "GENERATING_SUMMARY", "COMPLETED"];
              const currentIdx = phases.indexOf(phase);
              const stepIdx = phases.indexOf(p);
              
              return (
                <div 
                  key={p}
                  className={`h-1.5 flex-1 rounded-full transition-all duration-500 ${
                    stepIdx <= currentIdx ? "bg-indigo-500" : "bg-slate-800"
                  }`}
                />
              );
            })}
          </div>
        </div>

        {phase === "WAITING_FOR_REVIEW" && (
          <div className="mt-8 pt-8 border-t border-slate-800">
            <button
              onClick={() => window.location.href = "/dashboard"}
              className="w-full bg-white text-slate-900 py-4 rounded-2xl font-black uppercase tracking-widest text-xs hover:bg-indigo-500 hover:text-white transition-all active:scale-[0.98] shadow-xl shadow-indigo-500/10"
            >
              Enter Review Dashboard
            </button>
          </div>
        )}
      </div>

      {/* AI Output Stream */}
      {(text || phase === "IDENTIFYING_CLAUSES") && (
        <div className="bg-white rounded-[2rem] border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">
              Live Analysis Stream
            </span>
          </div>
          <div className="p-8 prose prose-slate max-w-none min-h-[200px]">
            {text ? (
              <Streamdown isAnimating={true}>{text}</Streamdown>
            ) : (
              <div className="flex items-center space-x-2 text-slate-300 italic text-sm">
                <div className="w-1 h-1 bg-slate-300 rounded-full animate-bounce" />
                <div className="w-1 h-1 bg-slate-300 rounded-full animate-bounce [animation-delay:0.2s]" />
                <div className="w-1 h-1 bg-slate-300 rounded-full animate-bounce [animation-delay:0.4s]" />
                <span>Initialize streaming...</span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
