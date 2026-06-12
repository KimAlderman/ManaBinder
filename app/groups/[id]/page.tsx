import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { leaveGroup } from "@/lib/actions";
import { ManaCost } from "@/components/ManaCost";

export default async function GroupDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await requireUser();

  const group = await prisma.group.findUnique({
    where: { id },
    include: {
      members: { include: { user: true }, orderBy: { user: { username: "asc" } } },
      deckShares: {
        include: { deck: { include: { user: true, _count: { select: { cards: true } } } } },
      },
      wishlistShares: {
        include: {
          user: {
            include: {
              wishlist: { include: { card: true }, orderBy: { card: { name: "asc" } } },
            },
          },
        },
      },
    },
  });
  if (!group) notFound();
  // Members only.
  if (!group.members.some((m) => m.userId === user.id)) notFound();

  return (
    <div className="space-y-5">
      <div>
        <Link href="/groups" className="text-sm text-indigo-600 hover:underline">
          ← Back to groups
        </Link>
        <h1 className="mt-1 text-2xl font-bold">{group.name}</h1>
        <p className="mt-1 text-sm text-zinc-500">
          Invite code: <code className="rounded bg-zinc-100 px-2 py-0.5 font-mono font-semibold">{group.inviteCode}</code>{" "}
          — share it with friends so they can join.
        </p>
      </div>

      <section className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm">
        <h2 className="font-semibold">Members ({group.members.length})</h2>
        <ul className="mt-2 flex flex-wrap gap-2">
          {group.members.map((m) => (
            <li
              key={m.id}
              className="rounded-full bg-indigo-50 px-3 py-1 text-sm font-medium text-indigo-800"
            >
              @{m.user.username}
              {m.userId === user.id && " (you)"}
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm">
        <h2 className="font-semibold">Shared decks</h2>
        {group.deckShares.length === 0 ? (
          <p className="mt-1 text-sm text-zinc-500">
            No decks shared with this group yet. Share one from a deck&apos;s page.
          </p>
        ) : (
          <ul className="mt-2 space-y-2">
            {group.deckShares.map((share) => (
              <li key={share.id}>
                <Link
                  href={`/decks/${share.deckId}`}
                  className="flex items-center justify-between rounded-lg border border-zinc-200 px-3 py-2 hover:border-indigo-300"
                >
                  <span className="text-sm font-medium">{share.deck.name}</span>
                  <span className="text-xs text-zinc-500">
                    @{share.deck.user.username} · {share.deck._count.cards} cards
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm">
        <h2 className="font-semibold">Shared wishlists</h2>
        {group.wishlistShares.length === 0 ? (
          <p className="mt-1 text-sm text-zinc-500">
            No wishlists shared with this group yet. Share yours from the wishlist page.
          </p>
        ) : (
          <div className="mt-2 space-y-2">
            {group.wishlistShares.map((share) => (
              <details key={share.id} className="rounded-lg border border-zinc-200">
                <summary className="cursor-pointer px-3 py-2 text-sm font-medium">
                  @{share.user.username}&apos;s wishlist ({share.user.wishlist.length} cards)
                  {share.userId === user.id && " — yours"}
                </summary>
                {share.user.wishlist.length === 0 ? (
                  <p className="px-3 pb-3 text-sm text-zinc-500">Nothing on it yet.</p>
                ) : (
                  <ul className="space-y-1 px-3 pb-3">
                    {share.user.wishlist.map((entry) => (
                      <li key={entry.id} className="flex items-center gap-2 text-sm">
                        <span className="w-10 shrink-0 font-semibold tabular-nums text-zinc-500">
                          {entry.quantity}×
                        </span>
                        <Link
                          href={`/cards/${entry.cardId}`}
                          className="truncate hover:underline"
                        >
                          {entry.card.name}
                        </Link>
                        <ManaCost cost={entry.card.manaCost} />
                      </li>
                    ))}
                  </ul>
                )}
              </details>
            ))}
          </div>
        )}
      </section>

      <form action={leaveGroup}>
        <input type="hidden" name="groupId" value={group.id} />
        <button className="rounded-lg border border-red-200 px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50">
          Leave group
        </button>
      </form>
    </div>
  );
}
