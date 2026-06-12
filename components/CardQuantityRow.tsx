import Link from "next/link";
import type { Card } from "@prisma/client";
import { ManaCost } from "@/components/ManaCost";
import { QuantityStepper } from "@/components/QuantityStepper";

// One mobile-friendly row in collection/wishlist lists: thumbnail, card info,
// and a +/- stepper bound to the given server action.

export function CardQuantityRow({
  card,
  quantity,
  action,
  badge,
}: {
  card: Card;
  quantity: number;
  action: (formData: FormData) => Promise<void>;
  badge?: React.ReactNode;
}) {
  return (
    <li className="flex items-center gap-3 rounded-xl border border-zinc-200 bg-white p-2 shadow-sm">
      <Link href={`/cards/${card.id}`} className="shrink-0">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={card.imageUrl}
          alt={card.name}
          loading="lazy"
          className="h-16 w-12 rounded-md bg-zinc-100 object-cover"
        />
      </Link>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <Link
            href={`/cards/${card.id}`}
            className="truncate text-sm font-semibold text-zinc-900 hover:underline"
          >
            {card.name}
          </Link>
          <ManaCost cost={card.manaCost} />
          {badge}
        </div>
        <p className="truncate text-xs text-zinc-500">
          {card.typeLine} · {card.setCode}
        </p>
      </div>
      <QuantityStepper action={action} quantity={quantity} hidden={{ cardId: card.id }} />
    </li>
  );
}
