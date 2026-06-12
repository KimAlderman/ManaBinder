import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export default async function HomePage() {
  const user = await getCurrentUser();

  if (!user) {
    return (
      <div className="mx-auto max-w-xl py-12 text-center">
        <h1 className="text-3xl font-bold text-zinc-900">Welcome to ManaBinder</h1>
        <p className="mt-3 text-zinc-600">
          Browse Magic: The Gathering cards, track your collection and wishlist, build decks,
          and instantly see which cards you still need — then share with your playgroup.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link
            href="/signup"
            className="rounded-lg bg-indigo-600 px-5 py-2.5 font-medium text-white hover:bg-indigo-700"
          >
            Sign up
          </Link>
          <Link
            href="/login"
            className="rounded-lg border border-zinc-300 px-5 py-2.5 font-medium text-zinc-700 hover:bg-zinc-100"
          >
            Log in
          </Link>
        </div>
        <p className="mt-6 text-sm text-zinc-400">
          Demo accounts: alice@example.com or bob@example.com (password: password123)
        </p>
      </div>
    );
  }

  const [collectionCount, wishlistCount, decks, groupCount] = await Promise.all([
    prisma.collectionEntry.aggregate({ where: { userId: user.id }, _sum: { quantity: true } }),
    prisma.wishlistEntry.aggregate({ where: { userId: user.id }, _sum: { quantity: true } }),
    prisma.deck.findMany({
      where: { userId: user.id },
      include: { _count: { select: { cards: true } } },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
    prisma.groupMember.count({ where: { userId: user.id } }),
  ]);

  const stats = [
    { label: "Cards in collection", value: collectionCount._sum.quantity ?? 0, href: "/collection" },
    { label: "Cards on wishlist", value: wishlistCount._sum.quantity ?? 0, href: "/wishlist" },
    { label: "Decks", value: decks.length, href: "/decks" },
    { label: "Groups", value: groupCount, href: "/groups" },
  ] as const;

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold">Hi, {user.username} 👋</h1>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stats.map((s) => (
          <Link
            key={s.label}
            href={s.href}
            className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm hover:border-indigo-300"
          >
            <p className="text-2xl font-bold text-indigo-700">{s.value}</p>
            <p className="text-sm text-zinc-500">{s.label}</p>
          </Link>
        ))}
      </div>
      <section>
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Your decks</h2>
          <Link href="/decks" className="text-sm font-medium text-indigo-600 hover:underline">
            View all →
          </Link>
        </div>
        {decks.length === 0 ? (
          <p className="mt-2 text-sm text-zinc-500">
            No decks yet.{" "}
            <Link href="/decks" className="text-indigo-600 hover:underline">
              Create your first deck
            </Link>{" "}
            to see which cards you&apos;re missing.
          </p>
        ) : (
          <ul className="mt-3 space-y-2">
            {decks.map((deck) => (
              <li key={deck.id}>
                <Link
                  href={`/decks/${deck.id}`}
                  className="flex items-center justify-between rounded-xl border border-zinc-200 bg-white px-4 py-3 shadow-sm hover:border-indigo-300"
                >
                  <span className="font-medium">{deck.name}</span>
                  <span className="text-sm text-zinc-500">{deck._count.cards} cards</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section className="rounded-xl border border-indigo-100 bg-indigo-50 p-4">
        <h2 className="font-semibold text-indigo-900">Start browsing</h2>
        <p className="mt-1 text-sm text-indigo-800">
          Find cards to add to your collection, wishlist, or decks.
        </p>
        <Link
          href="/cards"
          className="mt-3 inline-block rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
        >
          Browse cards →
        </Link>
      </section>
    </div>
  );
}
