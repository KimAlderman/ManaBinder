import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { adjustCollectionQuantity } from "@/lib/actions";
import { CardQuantityRow } from "@/components/CardQuantityRow";

export default async function CollectionPage() {
  const user = await requireUser();
  const entries = await prisma.collectionEntry.findMany({
    where: { userId: user.id },
    include: { card: true },
    orderBy: { card: { name: "asc" } },
  });
  const totalCopies = entries.reduce((sum, e) => sum + e.quantity, 0);

  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between">
        <h1 className="text-2xl font-bold">My Collection</h1>
        <p className="text-sm text-zinc-500">
          {totalCopies} cards ({entries.length} distinct)
        </p>
      </div>
      {entries.length === 0 ? (
        <p className="rounded-xl border border-zinc-200 bg-white p-6 text-center text-zinc-500">
          Your collection is empty.{" "}
          <Link href="/cards" className="text-indigo-600 hover:underline">
            Browse cards
          </Link>{" "}
          to add some.
        </p>
      ) : (
        <ul className="space-y-2">
          {entries.map((entry) => (
            <CardQuantityRow
              key={entry.id}
              card={entry.card}
              quantity={entry.quantity}
              action={adjustCollectionQuantity}
            />
          ))}
        </ul>
      )}
    </div>
  );
}
