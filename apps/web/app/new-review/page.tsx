"use client";

import { RealtimeComponent } from "@/components/RealtimeComponent";
import { useMutation } from "@tanstack/react-query";
import {
  ArrowLeft,
  CheckCircle2,
  FileText,
  FileUp,
  Loader2,
  Shield,
  X,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export interface TaskState {
  runId: string;
  publicAccessToken: string;
  state: "initial" | "loading" | "data";
  error?: string;
}

export default function NewReviewPage() {
  const [file, setFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const router = useRouter();
  const [taskState, setTaskState] = useState<TaskState | null>(null);

  useEffect(() => {
    const handleWindowDragOver = (e: DragEvent) => {
      e.preventDefault();
    };

    const handleWindowDrop = (e: DragEvent) => {
      e.preventDefault();
    };

    window.addEventListener("dragover", handleWindowDragOver);
    window.addEventListener("drop", handleWindowDrop);

    return () => {
      window.removeEventListener("dragover", handleWindowDragOver);
      window.removeEventListener("drop", handleWindowDrop);
    };
  }, []);

  const mutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch("/api/contracts/upload", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Upload failed");
      }
      const body = await response.json();

      // console.log("Mutation response:", body);

      return {
        runId: body.runId || body.run_id,
        publicAccessToken: body.publicAccessToken || body.access_token,
        ...body,
      };
    },
    onSuccess: (data) => {
      // Redirect to a specific contract review page later
      // For now, let's go to dashboard or stay here with success
      setTaskState({
        ...data,
        state: "data",
      });
      // console.log("Mutation onSuccess data:", data);
      // router.replace("/dashboard");
    },
  });

  const validateAndSetFile = (selectedFile: File) => {
    if (selectedFile.type !== "application/pdf") {
      alert("Please upload a PDF file.");
      return;
    }
    setFile(selectedFile);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      validateAndSetFile(e.target.files[0]);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDragEnter = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      validateAndSetFile(e.dataTransfer.files[0]);
    }
  };

  const handleUpload = () => {
    if (file) {
      mutation.mutate(file);
    }
  };

  const removeFile = () => {
    setFile(null);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center py-12 px-6 relative overflow-hidden">
      <div className="absolute inset-0 bg-dot-pattern opacity-30 pointer-events-none" />

      <div className="max-w-3xl w-full relative z-10 space-y-8">
        <Link
          href="/"
          className="inline-flex items-center text-sm font-semibold text-slate-500 hover:text-indigo-600 transition-colors"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Terminal
        </Link>

        <div className="bg-white p-10 rounded-[2.5rem] shadow-2xl shadow-slate-200/50 border border-slate-100 space-y-10">
          <div className="space-y-2">
            <h1 className="text-4xl font-extrabold text-slate-900 tracking-tight">
              Deploy New Review
            </h1>
            <p className="text-slate-500 font-medium">
              Upload a PDF contract for AI analysis. Our agent will scan for
              risks and policy violations.
            </p>
          </div>

          {!file ? (
            <label
              onDragOver={handleDragOver}
              onDragEnter={handleDragEnter}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              className={`group relative border-2 border-dashed rounded-3xl p-16 flex flex-col items-center justify-center space-y-4 transition-all cursor-pointer ${
                isDragging
                  ? "border-indigo-500 bg-indigo-50/50 scale-[1.02]"
                  : "border-slate-200 hover:border-indigo-400 hover:bg-indigo-50/30"
              }`}
            >
              <input
                type="file"
                className="hidden"
                accept=".pdf"
                onChange={handleFileChange}
              />
              <div
                className={`w-16 h-16 rounded-2xl flex items-center justify-center transition-transform ${
                  isDragging
                    ? "bg-indigo-100 text-indigo-700 scale-110"
                    : "bg-indigo-50 text-indigo-600 group-hover:scale-110"
                }`}
              >
                <FileUp className="w-8 h-8" />
              </div>
              <div className="text-center">
                <p className="text-lg font-bold text-slate-900">
                  {isDragging
                    ? "Drop your contract here"
                    : "Click to upload or drag and drop"}
                </p>
                <p className="text-sm text-slate-500 font-medium">
                  PDF documents only (max. 10MB)
                </p>
              </div>
            </label>
          ) : (
            <div className="space-y-6">
              <div className="p-6 bg-slate-50 rounded-2xl border border-slate-200 flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center shadow-sm text-indigo-600">
                    <FileText className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="font-bold text-slate-900 truncate max-w-[200px] sm:max-w-md">
                      {file.name}
                    </p>
                    <p className="text-xs text-slate-500 font-mono">
                      {(file.size / 1024 / 1024).toFixed(3)} MB
                    </p>
                  </div>
                </div>
                <button
                  onClick={removeFile}
                  className="p-2 hover:bg-slate-200 rounded-lg text-slate-400 hover:text-slate-600 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {mutation.isError && (
                <div className="p-4 bg-red-50 text-red-600 rounded-xl text-sm font-medium border border-red-100">
                  {mutation.error.message}
                </div>
              )}

              <button
                onClick={handleUpload}
                disabled={mutation.isPending}
                className="w-full btn-primary flex items-center justify-center space-x-2 py-4"
              >
                {mutation.isPending ? (
                  <>
                    <Loader2 className="w-6 h-6 animate-spin" />
                    <span>Analyzing Document...</span>
                  </>
                ) : (
                  <>
                    <Shield className="w-5 h-5" />
                    <span>Initialize AI Review</span>
                  </>
                )}
              </button>
              {taskState && (
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2 text-xs font-mono text-slate-600">
                  <div className="flex justify-between">
                    <span className="font-bold uppercase tracking-tight">
                      Run ID:
                    </span>
                    <span>{taskState.runId}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-bold uppercase tracking-tight">
                      Status:
                    </span>
                    <span className="text-indigo-600 font-black uppercase">
                      {taskState.state}
                    </span>
                  </div>
                  {taskState.error && (
                    <div className="text-red-600">
                      <strong>Error:</strong> {taskState.error}
                    </div>
                  )}
                  {taskState.state == "data" && (
                    <>
                      <RealtimeComponent
                        publicAccessToken={taskState.publicAccessToken}
                        runId={taskState.runId}
                      />
                    </>
                  )}
                </div>
              )}
            </div>
          )}

          <div className="pt-8 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex items-start space-x-3">
              <CheckCircle2 className="w-5 h-5 text-indigo-500 mt-0.5" />
              <div className="text-xs text-slate-500 leading-relaxed font-medium">
                <strong>Confidential Analysis</strong>
                <p>
                  Your documents are encrypted and processed in a secure
                  environment.
                </p>
              </div>
            </div>
            <div className="flex items-start space-x-3">
              <CheckCircle2 className="w-5 h-5 text-indigo-500 mt-0.5" />
              <div className="text-xs text-slate-500 leading-relaxed font-medium">
                <strong>Instant Redlining</strong>
                <p>
                  Identify missing clauses and unfavorable terms in seconds.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
