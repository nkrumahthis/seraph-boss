import Link from "next/link";
import { ArrowLeft, ArrowRight, Sparkles } from "lucide-react";
import { TOOLS, Tool, ToolCategory } from "@/lib/tools";
import { Logo } from "@/components/Logo";

export default function ToolsPage() {
  const categories: ToolCategory[] = ["Inventory", "Accounting", "Payroll", "Legal"];

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900 font-sans selection:bg-amber-100 selection:text-amber-900">
      {/* Navigation */}
      <header className="fixed top-0 w-full z-50 bg-white/80 backdrop-blur-md border-b border-zinc-200/50">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 hover:opacity-80 transition-opacity">
            <ArrowLeft className="w-4 h-4 text-zinc-400" />
            <Logo />
          </Link>
          <div className="flex items-center gap-4">
            <Link
              href="/#waitlist"
              className="text-sm font-bold bg-zinc-900 text-white px-5 py-2.5 rounded-full hover:bg-zinc-800 transition-all hover:scale-105 active:scale-95 shadow-lg shadow-zinc-200 cursor-pointer"
            >
              Get BOSS Full Version
            </Link>
          </div>
        </div>
      </header>

      <main className="pt-32 pb-20 px-6">
        <div className="max-w-7xl mx-auto">
          {/* Hero Section */}
          <div className="max-w-3xl mb-16 animate-in fade-in slide-in-from-bottom-4 duration-700">
            <div className="inline-flex items-center gap-2 bg-amber-50 border border-amber-100 px-3 py-1 rounded-full mb-6">
              <Sparkles className="w-3.5 h-3.5 text-amber-600" />
              <span className="text-[10px] font-bold text-amber-700 uppercase tracking-widest">Free SME Resources</span>
            </div>
            <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight mb-6 font-heading">
              Professional Tools for <br />
              <span className="text-transparent bg-clip-text bg-linear-to-r from-zinc-900 to-amber-600">
                Modern Ghanaian SMEs.
              </span>
            </h1>
            <p className="text-xl text-zinc-500 leading-relaxed font-medium">
              We&apos;re building the infrastructure for your growth. Start with these free, no-login tools to streamline your daily operations.
            </p>
          </div>

          {/* Featured Tool */}
          <div className="mb-20">
            {TOOLS.filter(t => t.featured).map(tool => (
              <Link 
                key={tool.id} 
                href={tool.href}
                className="group relative block bg-zinc-900 rounded-[2.5rem] overflow-hidden border border-zinc-800 transition-all hover:border-amber-500/50 shadow-2xl"
              >
                <div className="absolute inset-0 bg-linear-to-br from-amber-500/10 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                <div className="relative p-10 sm:p-16 flex flex-col md:flex-row gap-12 items-center">
                  <div className="flex-1">
                    <div className="inline-block px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-500 text-[10px] font-bold uppercase tracking-widest mb-6">
                      Most Popular
                    </div>
                    <h2 className="text-3xl sm:text-4xl font-bold text-white mb-6 font-heading group-hover:text-amber-400 transition-colors">
                      {tool.name}
                    </h2>
                    <p className="text-zinc-400 text-lg mb-8 leading-relaxed">
                      {tool.longDescription || tool.description}
                    </p>
                    <div className="flex items-center gap-2 text-white font-bold group-hover:gap-4 transition-all">
                      Try it now <ArrowRight className="w-5 h-5 text-amber-500" />
                    </div>
                  </div>
                  <div className="flex-1 w-full aspect-square md:aspect-auto md:h-64 bg-zinc-800/50 rounded-3xl border border-white/5 flex items-center justify-center">
                    <tool.icon className="w-24 h-24 text-zinc-700 group-hover:text-amber-500/20 transition-colors duration-500" />
                  </div>
                </div>
              </Link>
            ))}
          </div>

          {/* Categories */}
          <div className="space-y-24">
            {categories.map(category => {
              const categoryTools = TOOLS.filter(t => t.category === category && !t.featured);
              if (categoryTools.length === 0) return null;

              return (
                <section key={category}>
                  <div className="flex items-center gap-4 mb-10">
                    <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-[0.3em] font-heading whitespace-nowrap">
                      {category} Tools
                    </h3>
                    <div className="h-px w-full bg-zinc-200" />
                  </div>

                  <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {categoryTools.map(tool => (
                      <ToolCard key={tool.id} tool={tool} />
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="py-20 px-6 bg-white border-t border-zinc-100 mt-20">
        <div className="max-w-7xl mx-auto text-center">
          <Logo className="mx-auto mb-8 opacity-50 grayscale" />
          <p className="text-zinc-400 text-sm font-medium">
            © 2026 Seraph Technologies Ltd. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}

function ToolCard({ tool }: { tool: Tool }) {
  const isAvailable = tool.status === 'available';

  const Content = (
    <div className={`h-full p-8 rounded-[2rem] border transition-all duration-300 flex flex-col ${
      isAvailable 
        ? "bg-white border-zinc-200 hover:border-zinc-900 hover:shadow-2xl hover:shadow-zinc-200" 
        : "bg-zinc-50 border-zinc-100 opacity-80 cursor-not-allowed"
    }`}>
      <div className={`w-12 h-12 rounded-2xl flex items-center justify-center mb-6 transition-colors ${
        isAvailable ? "bg-zinc-900 text-white" : "bg-zinc-200 text-zinc-400"
      }`}>
        <tool.icon className="w-6 h-6" />
      </div>
      
      {!isAvailable && (
        <div className="inline-block self-start px-2 py-0.5 rounded-full bg-zinc-200 text-zinc-500 text-[9px] font-bold uppercase tracking-wider mb-3">
          Coming Soon
        </div>
      )}

      <h4 className="text-xl font-bold mb-3 text-zinc-900 font-heading">{tool.name}</h4>
      <p className="text-zinc-500 text-sm leading-relaxed mb-6 flex-1">
        {tool.description}
      </p>

      {isAvailable && (
        <div className="flex items-center gap-2 text-zinc-900 text-xs font-bold group-hover:gap-3 transition-all">
          Open Tool <ArrowRight className="w-3.5 h-3.5 text-amber-500" />
        </div>
      )}
    </div>
  );

  if (!isAvailable) {
    return <div className="group relative">{Content}</div>;
  }

  return (
    <Link href={tool.href} className="group relative block">
      {Content}
    </Link>
  );
}
