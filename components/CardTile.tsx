import Link from "next/link";
import type { Card } from "@prisma/client";
import { ManaCost } from "@/components/ManaCost";
import { RarityBadge } from "@/components/RarityBadge";

export function CardTile({ card, footer }: { card: Card; footer?: React.ReactNode }) {
  return (
    <div className="flex flex-col overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-sm">
      <Link href={`/cards/${card.id}`} className="block">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={card.imageUrl}
          alt={card.name}
          loading="lazy"
          className="aspect-[488/680] w-full bg-zinc-100 object-cover"
        />
      </Link>
      <div className="flex flex-1 flex-col gap-1 p-3">
        <div className="flex items-start justify-between gap-2">
          <Link
            href={`/cards/${card.id}`}
            className="text-sm font-semibold leading-tight text-zinc-900 hover:underline"
          >
            {card.name}
          </Link>
          <ManaCost cost={card.manaCost} />
        </div>
        <p className="text-xs text-zinc-500">{card.typeLine}</p>
        <div className="mt-auto flex items-center justify-between pt-1 text-xs text-zinc-500">
          <span>{card.setCode}</span>
          <RarityBadge rarity={card.rarity} />
        </div>
        {footer}
      </div>
    </div>
  );
}
