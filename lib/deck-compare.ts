// Core "missing cards" logic: compare a deck's required quantities against
// the quantities a user owns in their collection.

export type DeckCardStatus = "OWNED" | "NEED_MORE" | "MISSING";

export interface QuantityByCard {
  cardId: string;
  quantity: number;
}

export interface DeckCompareItem {
  cardId: string;
  required: number;
  owned: number;
  /** How many more copies the user needs to acquire. */
  missing: number;
  status: DeckCardStatus;
}

export interface DeckCompareSummary {
  /** Total copies of cards the deck requires (sum of quantities). */
  totalCards: number;
  /** Number of distinct cards in the deck. */
  distinctCards: number;
  /** Distinct cards where the user owns enough copies. */
  fullyOwned: number;
  /** Distinct cards where the user owns some but not enough copies. */
  partiallyOwned: number;
  /** Distinct cards the user owns zero copies of. */
  missing: number;
  /** Total copies the user still needs to acquire across the whole deck. */
  totalMissingCopies: number;
}

export interface DeckCompareResult {
  items: DeckCompareItem[];
  summary: DeckCompareSummary;
}

export function compareDeckToCollection(
  deckCards: QuantityByCard[],
  collection: QuantityByCard[]
): DeckCompareResult {
  const ownedByCard = new Map<string, number>();
  for (const entry of collection) {
    ownedByCard.set(entry.cardId, (ownedByCard.get(entry.cardId) ?? 0) + entry.quantity);
  }

  const items: DeckCompareItem[] = deckCards.map((dc) => {
    const owned = ownedByCard.get(dc.cardId) ?? 0;
    const missing = Math.max(0, dc.quantity - owned);
    const status: DeckCardStatus =
      missing === 0 ? "OWNED" : owned === 0 ? "MISSING" : "NEED_MORE";
    return { cardId: dc.cardId, required: dc.quantity, owned, missing, status };
  });

  const summary: DeckCompareSummary = {
    totalCards: items.reduce((sum, i) => sum + i.required, 0),
    distinctCards: items.length,
    fullyOwned: items.filter((i) => i.status === "OWNED").length,
    partiallyOwned: items.filter((i) => i.status === "NEED_MORE").length,
    missing: items.filter((i) => i.status === "MISSING").length,
    totalMissingCopies: items.reduce((sum, i) => sum + i.missing, 0),
  };

  return { items, summary };
}
