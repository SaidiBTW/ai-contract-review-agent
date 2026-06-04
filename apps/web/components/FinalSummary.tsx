"use client";

import { useState } from "react";
import { 
  Sparkles, 
  Send, 
  Check, 
  Loader2, 
  FileText, 
  Mail,
  ShieldCheck
} from "lucide-react";

interface FinalSummaryProps {
  contractId: string;
  summaryText?: string | null;
}

export default function FinalSummary({ contractId, summaryText }: FinalSummaryProps) {
  const [isForwarding, setIsForwarding] = useState(false);
  const [forwarded, setForwarded] = useState(false);
  const [email, setEmail] = useState("");
  const [showEmailInput, setShowEmailInput] = useState(false);

  const handleForward = async () => {
    setIsForwarding(true);
    try {
      const response = await fetch(`/api/contracts/${contractId}/forward`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email || undefined }),
      });

      if (response.ok) {
        setForwarded(true);
        setTimeout(() => setForwarded(false), 3000);
        setShowEmailInput(false);
      }
    } catch (error) {
      console.error("Failed to forward summary", error);
    } finally {
      setIsForwarding(false);
    }
  };

  return (
    <div className="bg-white rounded-[2.5rem] border border-slate-200 shadow-xl overflow-hidden flex flex-col h-full max-h-[600px]">
      <div className="p-8 border-b border-slate-100 flex items-center justify-between bg-slate-50/50 shrink-0">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-indigo-100">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-black text-slate-900 uppercase tracking-tight text-sm">Executive Synthesis</h3>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Final Legal Intelligence</p>
          </div>
        </div>

        <div className="flex items-center space-x-4">
          <button 
            onClick={() => setShowEmailInput(!showEmailInput)}
            className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-all"
            title="Forward to email"
          >
            <Mail className="w-5 h-5" />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-10 font-serif leading-relaxed text-slate-700 space-y-6 font-sans">
        {showEmailInput && (
          <div className="bg-indigo-600 p-6 rounded-[2rem] text-white flex items-center space-x-4 animate-in slide-in-from-top duration-300 mb-6">
            <div className="flex-1">
              <p className="text-[10px] font-black uppercase tracking-widest mb-2 opacity-80 font-sans">Forward Report</p>
              <input 
                type="email" 
                placeholder="Enter recipient email..." 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-indigo-500 border-none rounded-xl px-4 py-2 text-sm placeholder:text-indigo-200 focus:ring-2 focus:ring-white transition-all text-white font-sans"
              />
            </div>
            <button 
              onClick={handleForward}
              disabled={isForwarding}
              className="mt-6 w-12 h-12 bg-white text-indigo-600 rounded-2xl flex items-center justify-center hover:scale-105 active:scale-95 transition-all shadow-lg"
            >
              {isForwarding ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
            </button>
          </div>
        )}

        {forwarded && (
          <div className="bg-emerald-500 p-4 rounded-2xl text-white flex items-center space-x-3 animate-in fade-in duration-300 mb-6">
            <Check className="w-5 h-5" />
            <span className="text-xs font-bold uppercase tracking-widest font-sans">Report Forwarded Successfully</span>
          </div>
        )}

        {!summaryText ? (
          <div className="h-full flex flex-col items-center justify-center text-center space-y-4 opacity-40 py-12">
            <FileText className="w-12 h-12" />
            <p className="text-sm font-bold uppercase tracking-widest font-sans">Synthesis results not yet available.</p>
          </div>
        ) : (
          <div className="whitespace-pre-wrap text-lg animate-in fade-in duration-700 font-serif">
            {summaryText}
          </div>
        )}
      </div>

      <div className="p-6 bg-slate-50 border-t border-slate-100 flex items-center justify-between shrink-0">
        <div className="flex items-center space-x-2 text-[10px] font-black text-slate-400 uppercase tracking-widest font-sans">
          <ShieldCheck className="w-3 h-3 text-emerald-500" />
          <span>Verified Legal Insight</span>
        </div>
        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest font-sans">
          {new Date().toLocaleDateString()} • AI Synthesis
        </p>
      </div>
    </div>
  );
}
