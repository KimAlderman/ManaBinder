import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import {
  adjustDeckCardQuantity,
  deleteDeck,
  setDeckCardQuantity,
  shareDeckWithGroup,
} from "@/lib/actions";
import { compareDeckToCollection, type DeckCardStatus } from "@/lib/deck-compare";
import { ManaCost } from "@/components/ManaCost";
import { QuantityStepper } from "@/components/QuantityStepper";

const STATUS_LABELS: Record<DeckCardStatus, { label: string; className: string }> = {
  OWNED: { label: "Owned", className: "bg-emerald-100 text-emerald-800" },
  NEED_MORE: { label: "Need more", className: "bg-amber-100 text-amber-800" },
  MISSING: { label: "Missing", className: "bg-red-100 text-red-800" },
};

export default async function DeckDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await requireUser();

  const deck = await prisma.deck.findUnique({
    where: { id },
    include: {
      user: true,
      cards: { include: { card: true }, orderBy: { card: { name: "asc" } } },
      shares: { include: { group: true } },
    },
  });
  if (!deck) notFound();

  const isOwner = deck.userId === user.id;
  if (!isOwner) {
    // Visible only if the deck is shared with a group the viewer belongs to.
    const sharedWithViewer = await prisma.deckShare.findFirst({
      where: { deckId: deck.id, group: { members: { some: { userId: user.id } } } },
    });
    if (!sharedWithViewer) notFound();
  }

  // The "missing cards" view always compares against the deck owner's collection.
  const ownerCollection = await prisma.collectionEntry.findMany({
    where: { userId: deck.userId },
  });
  const { items, summary } = compareDeckToCollection(
    deck.cards.map((dc) => ({ cardId: dc.cardId, quantity: dc.quantity })),
    ownerCollection.map((ce) => ({ cardId: ce.cardId, quantity: ce.quantity }))
  );
  const itemByCard = new Map(items.map((i) => [i.cardId, i]));

  const [memberships, allCards] = isOwner
    ? await Promise.all([
        prisma.groupMember.findMany({ where: { userId: user.id }, include: { group: true } }),
        prisma.card.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
      ])
    : [[], []];
  const sharedGroupIds = new Set(deck.shares.map((s) => s.groupId));

  const summaryTiles = [
    { label: "Total cards", value: summary.totalCards, className: "text-zinc-900" },
    { label: "Fully owned", value: summary.fullyOwned, className: "text-emerald-700" },
    { label: "Need more", value: summary.partiallyOwned, className: "text-amber-700" },
    { label: "Missing", value: summary.missing, className: "text-red-700" },
  ];

  return (
    <div className="space-y-5">
      <div>
        <Link href="/decks" className="text-sm text-indigo-600 hover:underline">
          ← Back to decks
        </Link>
        <div className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <h1 className="text-2xl font-bold">{deck.name}</h1>
          <span className="text-sm text-zinc-500">by @{deck.user.username}</span>
        </div>
        {deck.description && <p className="mt-1 text-zinc-600">{deck.description}</p>}
        {!isOwner && (
          <p className="mt-2 rounded-lg bg-indigo-50 px-3 py-2 text-sm text-indigo-800">
            Shared deck — ownership status below reflects @{deck.user.username}&apos;s collection.
          </p>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {summaryTiles.map((t) => (
          <div key={t.label} className="rounded-xl border border-zinc-200 bg-white p-3 text-center shadow-sm">
            <p className={`text-2xl font-bold ${t.className}`}>{t.value}</p>
            <p className="text-xs text-zinc-500">{t.label}</p>
          </div>
        ))}
      </div>
      {summary.totalMissingCopies > 0 ? (
        <p className="text-sm text-zinc-600">
          {isOwner ? "You still need" : `@${deck.user.username} still needs`}{" "}
          <span className="font-semibold">{summary.totalMissingCopies}</span> more card
          {summary.totalMissingCopies === 1 ? "" : "s"} to complete this deck.
        </p>
      ) : (
        deck.cards.length > 0 && (
          <p className="text-sm font-medium text-emerald-700">
            ✓ {isOwner ? "You own" : `@${deck.user.username} owns`} every card in this deck.
          </p>
        )
      )}

      {deck.cards.length === 0 ? (
        <p className="rounded-xl border border-zinc-200 bg-white p-6 text-center text-zinc-500">
          This deck has no cards yet. Add some below or from any card page.
        </p>
      ) : (
        <ul className="space-y-2">
          {deck.cards.map((dc) => {
            const item = itemByCard.get(dc.cardId)!;
            const status = STATUS_LABELS[item.status];
            return (
              <li
                key={dc.id}
                className="flex items-center gap-3 rounded-xl border border-zinc-200 bg-white p-2 shadow-sm"
              >
                <Link href={`/cards/${dc.card.id}`} className="shrink-0">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={dc.card.imageUrl}
                    alt={dc.card.name}
                    loading="lazy"
                    className="h-16 w-12 rounded-md bg-zinc-100 object-cover"
                  />
                </Link>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Link
                      href={`/cards/${dc.card.id}`}
                      className="truncate text-sm font-semibold hover:underline"
                    >
                      {dc.card.name}
                    </Link>
                    <ManaCost cost={dc.card.manaCost} />
                  </div>
                  <p className="text-xs text-zinc-500">
                    Needs {item.required} · owns {item.owned}
                    {item.missing > 0 && (
                      <span className="font-medium text-red-600"> · short {item.missing}</span>
                    )}
                  </p>
                  <span
                    className={`mt-1 inline-block rounded-full px-2 py-0.5 text-xs font-medium ${status.className}`}
                  >
                    {status.label}
                  </span>
                </div>
                {isOwner && (
                  <QuantityStepper
                    action={adjustDeckCardQuantity}
                    quantity={dc.quantity}
                    hidden={{ deckId: deck.id, cardId: dc.cardId }}
                  />
                )}
              </li>
            );
          })}
        </ul>
      )}

      {isOwner && (
        <>
          <section className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm">
            <h2 className="font-semibold">Add a card</h2>
            <form action={setDeckCardQuantity} className="mt-2 flex flex-wrap items-center gap-2">
              <input type="hidden" name="deckId" value={deck.id} />
              <input type="hidden" name="returnTo" value={`/decks/${deck.id}`} />
              <select
                name="cardId"
                className="min-w-0 flex-1 rounded-lg border border-zinc-300 px-2 py-2 text-sm"
              >
                {allCards.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <input
                type="number"
                name="quantity"
                min={0}
                max={999}
                defaultValue={4}
                className="w-20 rounded-lg border border-zinc-300 px-2 py-2 text-sm"
              />
              <button className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700">
                Set quantity
              </button>
            </form>
            <p className="mt-1 text-xs text-zinc-400">
              Setting a quantity of 0 removes the card from the deck.
            </p>
          </section>

          <section className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm">
            <h2 className="font-semibold">Share with groups</h2>
            {memberships.length === 0 ? (
              <p className="mt-1 text-sm text-zinc-500">
                You&apos;re not in any groups yet.{" "}
                <Link href="/groups" className="text-indigo-600 hover:underline">
                  Create or join one
                </Link>
                .
              </p>
            ) : (
              <ul className="mt-2 space-y-2">
                {memberships.map((m) => {
                  const shared = sharedGroupIds.has(m.groupId);
                  return (
                    <li key={m.id} className="flex items-center justify-between gap-2">
                      <span className="text-sm">{m.group.name}</span>
                      <form action={shareDeckWithGroup}>
                        <input type="hidden" name="deckId" value={deck.id} />
                        <input type="hidden" name="groupId" value={m.groupId} />
                        <input type="hidden" name="shared" value={shared ? "false" : "true"} />
                        <button
                          className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
                            shared
                              ? "bg-emerald-100 text-emerald-800 hover:bg-emerald-200"
                              : "border border-zinc-300 text-zinc-600 hover:bg-zinc-100"
                          }`}
                        >
                          {shared ? "Shared ✓ (tap to unshare)" : "Not shared (tap to share)"}
                        </button>
                      </form>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <form action={deleteDeck}>
            <input type="hidden" name="deckId" value={deck.id} />
            <button className="rounded-lg border border-red-200 px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50">
              Delete deck
            </button>
          </form>
        </>
      )}
    </div>
  );
}
