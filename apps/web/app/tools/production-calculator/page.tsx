import Link from "next/link";
import { ArrowLeft, Calculator, Info } from "lucide-react";
import { Logo } from "@/components/Logo";

export default function ProductionCalculatorPage() {
  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900 font-sans">
      <header className="fixed top-0 w-full z-50 bg-white/80 backdrop-blur-md border-b border-zinc-200/50">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link href="/tools" className="flex items-center gap-2 group text-sm font-bold text-zinc-500 hover:text-zinc-900 transition-colors">
            <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
            Back to Tools
          </Link>
          <Logo />
          <div className="w-24" /> {/* Spacer for symmetry */}
        </div>
      </header>

      <main className="pt-32 pb-20 px-6">
        <div className="max-w-4xl mx-auto">
          <div className="mb-12">
            <div className="flex items-center gap-4 mb-6">
              <div className="w-12 h-12 bg-zinc-900 text-white rounded-2xl flex items-center justify-center">
                <Calculator className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-3xl font-bold font-heading">Production Capacity Calculator</h1>
                <p className="text-zinc-500 font-medium text-sm">Inventory Lead Magnet</p>
              </div>
            </div>
            
            <div className="p-6 bg-amber-50 border border-amber-100 rounded-3xl flex gap-4">
              <Info className="w-5 h-5 text-amber-600 shrink-0" />
              <p className="text-sm text-amber-800 leading-relaxed">
                Upload your current stock sheet (CSV or Excel). Define your product recipes. We&apos;ll tell you exactly how many units you can make and what&apos;s holding you back.
              </p>
            </div>
          </div>

          <div className="bg-white rounded-[2.5rem] border border-zinc-200 shadow-xl p-12 text-center border-dashed">
            <div className="max-w-md mx-auto py-20">
              <div className="w-20 h-20 bg-zinc-50 rounded-full flex items-center justify-center mx-auto mb-8 border-2 border-zinc-100">
                <Calculator className="w-10 h-10 text-zinc-300" />
              </div>
              <h2 className="text-2xl font-bold mb-4">Start by uploading your stock</h2>
              <p className="text-zinc-500 mb-10 leading-relaxed">
                Drag and drop your stock spreadsheet here. No specific template required — our AI will figure out your columns.
              </p>
              <button className="bg-zinc-900 text-white px-10 py-4 rounded-2xl font-bold hover:bg-zinc-800 transition-all hover:scale-105 active:scale-95 shadow-xl shadow-zinc-200">
                Choose File
              </button>
              <p className="mt-6 text-xs text-zinc-400 font-medium">
                Supports .csv, .xlsx, .xls
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
