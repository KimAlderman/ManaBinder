import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { adjustWishlistQuantity, shareWishlistWithGroup } from "@/lib/actions";
import { CardQuantityRow } from "@/components/CardQuantityRow";

export default async function WishlistPage() {
  const user = await requireUser();
  const [entries, collection, memberships, shares] = await Promise.all([
    prisma.wishlistEntry.findMany({
      where: { userId: user.id },
      include: { card: true },
      orderBy: { card: { name: "asc" } },
    }),
    prisma.collectionEntry.findMany({ where: { userId: user.id } }),
    prisma.groupMember.findMany({ where: { userId: user.id }, include: { group: true } }),
    prisma.wishlistShare.findMany({ where: { userId: user.id } }),
  ]);
  const ownedByCard = new Map(collection.map((c) => [c.cardId, c.quantity]));
  const sharedGroupIds = new Set(shares.map((s) => s.groupId));

  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between">
        <h1 className="text-2xl font-bold">My Wishlist</h1>
        <p className="text-sm text-zinc-500">{entries.length} cards</p>
      </div>

      {entries.length === 0 ? (
        <p className="rounded-xl border border-zinc-200 bg-white p-6 text-center text-zinc-500">
          Your wishlist is empty.{" "}
          <Link href="/cards" className="text-indigo-600 hover:underline">
            Browse cards
          </Link>{" "}
          to add some.
        </p>
      ) : (
        <ul className="space-y-2">
          {entries.map((entry) => {
            const owned = ownedByCard.get(entry.cardId) ?? 0;
            return (
              <CardQuantityRow
                key={entry.id}
                card={entry.card}
                quantity={entry.quantity}
                action={adjustWishlistQuantity}
                badge={
                  owned > 0 ? (
                    <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-800">
                      own {owned}
                    </span>
                  ) : undefined
                }
              />
            );
          })}
        </ul>
      )}

      <section className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm">
        <h2 className="font-semibold">Share wishlist with groups</h2>
        {memberships.length === 0 ? (
          <p className="mt-1 text-sm text-zinc-500">
            You&apos;re not in any groups yet.{" "}
            <Link href="/groups" className="text-indigo-600 hover:underline">
              Create or join one
            </Link>{" "}
            to share your wishlist with friends.
          </p>
        ) : (
          <ul className="mt-2 space-y-2">
            {memberships.map((m) => {
              const shared = sharedGroupIds.has(m.groupId);
              return (
                <li key={m.id} className="flex items-center justify-between gap-2">
                  <span className="text-sm">{m.group.name}</span>
                  <form action={shareWishlistWithGroup}>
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
    </div>
  );
}
