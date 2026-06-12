import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { createDeck } from "@/lib/actions";
import { ErrorBanner } from "@/components/ErrorBanner";

export default async function DecksPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const user = await requireUser();
  const { error } = await searchParams;
  const decks = await prisma.deck.findMany({
    where: { userId: user.id },
    include: { cards: true, shares: { include: { group: true } } },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">My Decks</h1>
      <ErrorBanner message={error} />

      <form
        action={createDeck}
        className="flex flex-col gap-2 rounded-xl border border-zinc-200 bg-white p-3 shadow-sm sm:flex-row"
      >
        <input
          name="name"
          required
          placeholder="New deck name…"
          className="flex-1 rounded-lg border border-zinc-300 px-3 py-2 text-sm"
        />
        <input
          name="description"
          placeholder="Description (optional)"
          className="flex-1 rounded-lg border border-zinc-300 px-3 py-2 text-sm"
        />
        <button className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700">
          Create deck
        </button>
      </form>

      {decks.length === 0 ? (
        <p className="rounded-xl border border-zinc-200 bg-white p-6 text-center text-zinc-500">
          No decks yet. Create one above, then add cards from the card browser.
        </p>
      ) : (
        <ul className="space-y-2">
          {decks.map((deck) => {
            const totalCards = deck.cards.reduce((sum, c) => sum + c.quantity, 0);
            return (
              <li key={deck.id}>
                <Link
                  href={`/decks/${deck.id}`}
                  className="block rounded-xl border border-zinc-200 bg-white px-4 py-3 shadow-sm hover:border-indigo-300"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold">{deck.name}</span>
                    <span className="shrink-0 text-sm text-zinc-500">{totalCards} cards</span>
                  </div>
                  {deck.description && (
                    <p className="mt-0.5 text-sm text-zinc-500">{deck.description}</p>
                  )}
                  {deck.shares.length > 0 && (
                    <p className="mt-1 text-xs text-emerald-700">
                      Shared with {deck.shares.map((s) => s.group.name).join(", ")}
                    </p>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
