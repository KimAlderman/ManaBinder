const SYMBOL_STYLES: Record<string, string> = {
  W: "bg-amber-100 text-amber-900",
  U: "bg-sky-200 text-sky-900",
  B: "bg-zinc-700 text-zinc-100",
  R: "bg-red-200 text-red-900",
  G: "bg-green-200 text-green-900",
  C: "bg-stone-200 text-stone-800",
};

export function ManaCost({ cost, className = "" }: { cost: string; className?: string }) {
  if (!cost) return null;
  const symbols = [...cost.matchAll(/\{([^}]+)\}/g)].map((m) => m[1]);
  return (
    <span className={`inline-flex items-center gap-0.5 align-middle ${className}`}>
      {symbols.map((sym, i) => (
        <span
          key={i}
          className={`inline-flex h-5 w-5 items-center justify-center rounded-full text-xs font-bold shadow-sm ${
            SYMBOL_STYLES[sym] ?? "bg-stone-200 text-stone-800"
          }`}
        >
          {sym}
        </span>
      ))}
    </span>
  );
}
