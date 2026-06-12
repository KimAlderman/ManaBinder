import Link from "next/link";
import { prisma } from "@/lib/db";
import { CardTile } from "@/components/CardTile";

function first(v: string | string[] | undefined): string {
  return (Array.isArray(v) ? v[0] : v)?.trim() ?? "";
}

export default async function BrowseCardsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const q = first(params.q);
  const type = first(params.type);
  const text = first(params.text);
  const set = first(params.set);
  const rarity = first(params.rarity);

  // SQLite LIKE is case-insensitive for ASCII, so `contains` works as expected.
  const [cards, sets] = await Promise.all([
    prisma.card.findMany({
      where: {
        ...(q && { name: { contains: q } }),
        ...(type && { typeLine: { contains: type } }),
        ...(text && { rulesText: { contains: text } }),
        ...(set && { setCode: set }),
        ...(rarity && { rarity }),
      },
      orderBy: { name: "asc" },
    }),
    prisma.card.findMany({
      distinct: ["setCode"],
      select: { setCode: true, setName: true },
      orderBy: { setName: "asc" },
    }),
  ]);

  const inputClass = "w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm";

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Browse Cards</h1>
      <form method="get" className="grid grid-cols-2 gap-2 rounded-xl border border-zinc-200 bg-white p-3 shadow-sm sm:grid-cols-3 lg:grid-cols-6">
        <input name="q" defaultValue={q} placeholder="Card name…" className={`${inputClass} col-span-2 sm:col-span-3 lg:col-span-2`} />
        <input name="type" defaultValue={type} placeholder="Type (e.g. Creature)" className={inputClass} />
        <input name="text" defaultValue={text} placeholder="Rules text…" className={inputClass} />
        <select name="set" defaultValue={set} className={inputClass}>
          <option value="">Any set</option>
          {sets.map((s) => (
            <option key={s.setCode} value={s.setCode}>
              {s.setName}
            </option>
          ))}
        </select>
        <select name="rarity" defaultValue={rarity} className={inputClass}>
          <option value="">Any rarity</option>
          <option value="common">Common</option>
          <option value="uncommon">Uncommon</option>
          <option value="rare">Rare</option>
          <option value="mythic">Mythic</option>
        </select>
        <div className="col-span-2 flex gap-2 sm:col-span-3 lg:col-span-6">
          <button className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700">
            Search
          </button>
          <Link
            href="/cards"
            className="rounded-lg border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-600 hover:bg-zinc-100"
          >
            Clear
          </Link>
        </div>
      </form>
      <p className="text-sm text-zinc-500">
        {cards.length} card{cards.length === 1 ? "" : "s"} found
      </p>
      {cards.length === 0 ? (
        <p className="rounded-xl border border-zinc-200 bg-white p-6 text-center text-zinc-500">
          No cards match those filters.
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {cards.map((card) => (
            <CardTile key={card.id} card={card} />
          ))}
        </div>
      )}
    </div>
  );
}
