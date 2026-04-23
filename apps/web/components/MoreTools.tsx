"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { TOOLS } from "@/lib/tools";
import { ArrowRight } from "lucide-react";

export function MoreTools() {
  const pathname = usePathname();
  
  // Don't show on the main tools hub page
  if (pathname === "/tools") return null;

  // Filter out the current tool
  const otherTools = TOOLS.filter(tool => !pathname.includes(tool.id));

  return (
    <section className="py-20 px-6 border-t border-zinc-200 bg-white">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 mb-12">
          <div>
            <h2 className="text-xs font-bold text-zinc-400 uppercase tracking-[0.3em] mb-4 font-heading">More Free Tools</h2>
            <h3 className="text-3xl font-bold text-zinc-900 font-heading">Streamline more of your business.</h3>
          </div>
          <Link href="/tools" className="text-sm font-bold text-zinc-900 hover:text-amber-600 transition-colors flex items-center gap-2">
            View All Tools <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {otherTools.map((tool) => (
            <Link
              key={tool.id}
              href={tool.href}
              className={`group p-6 rounded-2xl border border-zinc-100 transition-all ${
                tool.status === 'available' 
                  ? "bg-zinc-50 hover:bg-white hover:border-zinc-900 hover:shadow-xl hover:shadow-zinc-200/50" 
                  : "bg-zinc-50/50 opacity-60 grayscale cursor-not-allowed"
              }`}
            >
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-4 transition-colors ${
                tool.status === 'available' ? "bg-zinc-900 text-white" : "bg-zinc-200 text-zinc-400"
              }`}>
                <tool.icon className="w-5 h-5" />
              </div>
              <h4 className="font-bold text-zinc-900 mb-1 group-hover:text-amber-600 transition-colors">{tool.name}</h4>
              <p className="text-xs text-zinc-500 leading-relaxed line-clamp-2">
                {tool.description}
              </p>
              
              {tool.status === 'coming-soon' && (
                <span className="inline-block mt-3 text-[8px] font-bold uppercase tracking-widest text-zinc-400 bg-zinc-200/50 px-2 py-0.5 rounded-full">
                  Coming Soon
                </span>
              )}
            </Link>
          ))}
        </div>
        <div className="mt-12 pt-12 border-t border-zinc-100 flex justify-center">
          <Link href="/tools" className="text-xs font-bold text-zinc-400 hover:text-zinc-900 transition-colors uppercase tracking-widest">
            Back to all tools
          </Link>
        </div>
      </div>
    </section>
  );
}
