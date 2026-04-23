export function Logo({ className = "" }: { className?: string }) {
  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <div className="relative group">
        <div className="absolute -inset-1 bg-linear-to-r from-amber-500 to-amber-600 rounded-xl blur-sm opacity-20 group-hover:opacity-40 transition duration-1000 group-hover:duration-200"></div>
        <div className="relative w-10 h-10 bg-zinc-900 rounded-xl flex items-center justify-center shrink-0 shadow-xl border border-white/10">
          <span className="text-white font-bold text-xl tracking-tighter flex items-center gap-0.5">
            <span className="text-base select-none">🪽</span>
            <span className="mt-0.5 font-black">B</span>
          </span>
        </div>
      </div>
      <div className="flex flex-col -space-y-1">
        <span className="text-xl font-extrabold tracking-tight text-zinc-900 font-heading">
          BOSS
        </span>
        <span className="text-[10px] text-zinc-400 font-bold uppercase tracking-[0.2em] leading-none">
          by Seraph
        </span>
      </div>
    </div>
  );
}
