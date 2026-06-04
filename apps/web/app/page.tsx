import Link from "next/link";
import { auth } from "@/utils/auth";
import { headers } from "next/headers";
import { GitGraph, Shield, Sparkles, Zap, ArrowRight, LayoutDashboard, FileText, CheckCircle2 } from "lucide-react";

export default async function HomePage() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  return (
    <div className="relative min-h-screen bg-white">
      {/* Subtle Dot Background */}
      <div className="absolute inset-0 bg-dot-pattern opacity-50 pointer-events-none" />
      
      {/* Navigation */}
      <nav className="relative z-10 flex items-center justify-between px-6 py-4 max-w-7xl mx-auto">
        <div className="flex items-center space-x-2">
          <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-200">
            <Shield className="text-white w-6 h-6" />
          </div>
          <span className="font-bold text-xl tracking-tight text-slate-900">Contract<span className="text-indigo-600">AI</span></span>
        </div>

        <div className="flex items-center space-x-6">
          <a href="https://github.com" target="_blank" className="text-slate-500 hover:text-slate-900 transition-colors">
            <GitGraph className="w-6 h-6" />
          </a>
          {!session ? (
            <Link href="/signin" className="font-semibold text-slate-600 hover:text-indigo-600 transition-colors">
              Sign In
            </Link>
          ) : (
            <Link href="/api/auth/signout" className="text-sm font-medium text-slate-500 hover:text-red-600">
              Sign Out
            </Link>
          )}
        </div>
      </nav>

      {/* Hero Section */}
      <main className="relative z-10 max-w-7xl mx-auto px-6 pt-20 pb-32 text-center">
        {!session ? (
          <div className="space-y-12">
            <div className="space-y-6">
              <div className="inline-flex items-center space-x-2 px-4 py-2 rounded-full bg-indigo-50 text-indigo-600 text-sm font-bold border border-indigo-100">
                <Sparkles className="w-4 h-4" />
                <span>AI-Powered Legal Intelligence</span>
              </div>
              <h1 className="text-6xl sm:text-7xl font-extrabold text-slate-900 tracking-tight leading-[1.1]">
                Review contracts <br />
                <span className="text-indigo-600">10x faster.</span>
              </h1>
              <p className="text-xl text-slate-500 max-w-2xl mx-auto leading-relaxed">
                The intelligent agent that helps you spot risks, suggest improvements, and finalize agreements with total confidence.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link href="/signup" className="btn-primary flex items-center group">
                Get Started for Free
                <ArrowRight className="ml-2 w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </Link>
              <Link href="#features" className="btn-secondary">
                How it works
              </Link>
            </div>

            {/* Features List */}
            <div className="pt-24 grid grid-cols-1 md:grid-cols-3 gap-8 text-left">
              {[
                { icon: Shield, title: "Risk Detection", desc: "Flag problematic clauses and hidden liabilities instantly." },
                { icon: Zap, title: "Smart Rewrites", desc: "AI suggestions tailored to your specific legal standards." },
                { icon: CheckCircle2, title: "Compliance", desc: "Ensure every document meets your internal policy requirements." }
              ].map((f, i) => (
                <div key={i} className="p-8 bg-white rounded-3xl border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
                  <div className="w-12 h-12 bg-indigo-50 rounded-2xl flex items-center justify-center text-indigo-600 mb-6">
                    <f.icon className="w-6 h-6" />
                  </div>
                  <h3 className="text-xl font-bold text-slate-900 mb-2">{f.title}</h3>
                  <p className="text-slate-500 leading-relaxed">{f.desc}</p>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-16 py-12">
            <div className="space-y-4">
              <h1 className="text-5xl font-extrabold text-slate-900">
                Welcome back, {session.user.name}
              </h1>
              <p className="text-lg text-slate-500">Your legal workspace is ready.</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 max-w-3xl mx-auto">
              <Link href="/dashboard" className="group p-8 bg-white rounded-3xl border border-slate-100 shadow-sm hover:border-indigo-600/20 hover:shadow-indigo-500/10 transition-all text-left">
                <LayoutDashboard className="w-10 h-10 text-indigo-600 mb-4" />
                <h3 className="text-xl font-bold text-slate-900">Dashboard</h3>
                <p className="text-slate-500 mt-1">View your recent reviews and activity.</p>
              </Link>
              <Link href="/new-review" className="group p-8 bg-indigo-600 rounded-3xl border border-indigo-500 shadow-lg shadow-indigo-200 hover:bg-indigo-700 transition-all text-left">
                <FileText className="w-10 h-10 text-white/90 mb-4" />
                <h3 className="text-xl font-bold text-white">New Review</h3>
                <p className="text-indigo-100 mt-1">Upload a document to start analyzing.</p>
              </Link>
            </div>
          </div>
        )}
      </main>

      <footer className="relative z-10 py-12 border-t border-slate-100 text-center">
        <p className="text-slate-400 text-sm">
          © {new Date().getFullYear()} AI Contract Review Agent.
        </p>
      </footer>
    </div>
  );
}
