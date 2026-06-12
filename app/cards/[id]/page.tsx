import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import {
  setCollectionQuantity,
  setDeckCardQuantity,
  setWishlistQuantity,
} from "@/lib/actions";
import { ManaCost } from "@/components/ManaCost";
import { RarityBadge } from "@/components/RarityBadge";

export default async function CardDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const card = await prisma.card.findUnique({ where: { id } });
  if (!card) notFound();

  const user = await getCurrentUser();
  const [collectionEntry, wishlistEntry, decks] = user
    ? await Promise.all([
        prisma.collectionEntry.findUnique({
          where: { userId_cardId: { userId: user.id, cardId: card.id } },
        }),
        prisma.wishlistEntry.findUnique({
          where: { userId_cardId: { userId: user.id, cardId: card.id } },
        }),
        prisma.deck.findMany({
          where: { userId: user.id },
          orderBy: { name: "asc" },
          include: { cards: { where: { cardId: card.id } } },
        }),
      ])
    : [null, null, []];

  const inputClass = "w-20 rounded-lg border border-zinc-300 px-2 py-1.5 text-sm";
  const buttonClass =
    "rounded-lg bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-indigo-700";

  return (
    <div className="space-y-4">
      <Link href="/cards" className="text-sm text-indigo-600 hover:underline">
        ← Back to browse
      </Link>
      <div className="grid gap-6 sm:grid-cols-[minmax(0,280px)_1fr]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={card.imageUrl}
          alt={card.name}
          className="mx-auto w-full max-w-[280px] rounded-2xl bg-zinc-100 shadow-md"
        />
        <div className="space-y-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold">{card.name}</h1>
              <ManaCost cost={card.manaCost} />
            </div>
            <p className="mt-1 text-zinc-600">{card.typeLine}</p>
            <p className="mt-3 whitespace-pre-line rounded-xl border border-zinc-200 bg-white p-3 text-sm text-zinc-700 shadow-sm">
              {card.rulesText}
            </p>
            <div className="mt-3 flex items-center gap-2 text-sm text-zinc-500">
              <span>
                {card.setName} ({card.setCode})
              </span>
              <RarityBadge rarity={card.rarity} />
            </div>
          </div>

          {user ? (
            <div className="space-y-3 rounded-xl border border-zinc-200 bg-white p-4 shadow-sm">
              <form action={setCollectionQuantity} className="flex flex-wrap items-center gap-2">
                <input type="hidden" name="cardId" value={card.id} />
                <span className="w-28 text-sm font-medium text-zinc-700">Collection</span>
                <input
                  type="number"
                  name="quantity"
                  min={0}
                  max={999}
                  defaultValue={collectionEntry?.quantity ?? 0}
                  className={inputClass}
                />
                <button className={buttonClass}>Save</button>
                {collectionEntry && (
                  <span className="text-xs text-zinc-500">You own {collectionEntry.quantity}</span>
                )}
              </form>
              <form action={setWishlistQuantity} className="flex flex-wrap items-center gap-2">
                <input type="hidden" name="cardId" value={card.id} />
                <span className="w-28 text-sm font-medium text-zinc-700">Wishlist</span>
                <input
                  type="number"
                  name="quantity"
                  min={0}
                  max={999}
                  defaultValue={wishlistEntry?.quantity ?? 0}
                  className={inputClass}
                />
                <button className={buttonClass}>Save</button>
                {wishlistEntry && (
                  <span className="text-xs text-zinc-500">You want {wishlistEntry.quantity}</span>
                )}
              </form>
              {decks.length > 0 && (
                <form action={setDeckCardQuantity} className="flex flex-wrap items-center gap-2">
                  <input type="hidden" name="cardId" value={card.id} />
                  <input type="hidden" name="returnTo" value={`/cards/${card.id}`} />
                  <span className="w-28 text-sm font-medium text-zinc-700">Add to deck</span>
                  <select name="deckId" className="rounded-lg border border-zinc-300 px-2 py-1.5 text-sm">
                    {decks.map((deck) => (
                      <option key={deck.id} value={deck.id}>
                        {deck.name}
                        {deck.cards[0] ? ` (has ${deck.cards[0].quantity})` : ""}
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    name="quantity"
                    min={0}
                    max={999}
                    defaultValue={4}
                    className={inputClass}
                  />
                  <button className={buttonClass}>Set</button>
                </form>
              )}
            </div>
          ) : (
            <p className="rounded-xl border border-zinc-200 bg-white p-4 text-sm text-zinc-500 shadow-sm">
              <Link href="/login" className="text-indigo-600 hover:underline">
                Log in
              </Link>{" "}
              to add this card to your collection, wishlist, or decks.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
