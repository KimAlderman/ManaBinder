const RARITY_STYLES: Record<string, string> = {
  common: "bg-zinc-200 text-zinc-700",
  uncommon: "bg-slate-300 text-slate-800",
  rare: "bg-amber-200 text-amber-900",
  mythic: "bg-orange-300 text-orange-950",
};

export function RarityBadge({ rarity }: { rarity: string }) {
  return (
    <span
      className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium capitalize ${
        RARITY_STYLES[rarity] ?? RARITY_STYLES.common
      }`}
    >
      {rarity}
    </span>
  );
}
