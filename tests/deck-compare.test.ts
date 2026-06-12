import { describe, expect, it } from "vitest";
import { compareDeckToCollection } from "../lib/deck-compare";

describe("compareDeckToCollection", () => {
  it("returns empty results for an empty deck", () => {
    const { items, summary } = compareDeckToCollection([], [{ cardId: "a", quantity: 4 }]);
    expect(items).toEqual([]);
    expect(summary).toEqual({
      totalCards: 0,
      distinctCards: 0,
      fullyOwned: 0,
      partiallyOwned: 0,
      missing: 0,
      totalMissingCopies: 0,
    });
  });

  it("marks a card OWNED when the user owns exactly enough copies", () => {
    const { items } = compareDeckToCollection(
      [{ cardId: "bolt", quantity: 4 }],
      [{ cardId: "bolt", quantity: 4 }]
    );
    expect(items[0]).toEqual({ cardId: "bolt", required: 4, owned: 4, missing: 0, status: "OWNED" });
  });

  it("marks a card OWNED when the user owns more than enough copies", () => {
    const { items } = compareDeckToCollection(
      [{ cardId: "mountain", quantity: 20 }],
      [{ cardId: "mountain", quantity: 30 }]
    );
    expect(items[0].status).toBe("OWNED");
    expect(items[0].missing).toBe(0);
  });

  it("marks a card NEED_MORE when the user owns some but not enough copies", () => {
    const { items } = compareDeckToCollection(
      [{ cardId: "bolt", quantity: 4 }],
      [{ cardId: "bolt", quantity: 2 }]
    );
    expect(items[0]).toEqual({
      cardId: "bolt",
      required: 4,
      owned: 2,
      missing: 2,
      status: "NEED_MORE",
    });
  });

  it("marks a card MISSING when the user owns zero copies", () => {
    const { items } = compareDeckToCollection(
      [{ cardId: "guide", quantity: 4 }],
      [{ cardId: "bolt", quantity: 4 }]
    );
    expect(items[0]).toEqual({
      cardId: "guide",
      required: 4,
      owned: 0,
      missing: 4,
      status: "MISSING",
    });
  });

  it("computes the summary across mixed statuses", () => {
    const { summary } = compareDeckToCollection(
      [
        { cardId: "bolt", quantity: 4 }, // owns 2 -> need more (short 2)
        { cardId: "shock", quantity: 4 }, // owns 4 -> owned
        { cardId: "guide", quantity: 4 }, // owns 0 -> missing (short 4)
        { cardId: "mountain", quantity: 20 }, // owns 30 -> owned
      ],
      [
        { cardId: "bolt", quantity: 2 },
        { cardId: "shock", quantity: 4 },
        { cardId: "mountain", quantity: 30 },
      ]
    );
    expect(summary).toEqual({
      totalCards: 32,
      distinctCards: 4,
      fullyOwned: 2,
      partiallyOwned: 1,
      missing: 1,
      totalMissingCopies: 6,
    });
  });

  it("ignores collection cards that are not in the deck", () => {
    const { summary } = compareDeckToCollection(
      [{ cardId: "bolt", quantity: 1 }],
      [
        { cardId: "bolt", quantity: 1 },
        { cardId: "unrelated", quantity: 99 },
      ]
    );
    expect(summary.distinctCards).toBe(1);
    expect(summary.fullyOwned).toBe(1);
  });

  it("sums duplicate collection entries for the same card", () => {
    // Defensive: the schema enforces uniqueness, but the function shouldn't rely on it.
    const { items } = compareDeckToCollection(
      [{ cardId: "bolt", quantity: 4 }],
      [
        { cardId: "bolt", quantity: 2 },
        { cardId: "bolt", quantity: 2 },
      ]
    );
    expect(items[0].status).toBe("OWNED");
  });
});
