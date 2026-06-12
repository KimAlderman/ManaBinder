# 🔮 ManaBinder

A mobile-friendly web app for casual Magic: The Gathering players. Browse cards,
track your collection and wishlist, build decks, and instantly see which cards
you still need — then share wishlists and decks with your friend groups.

## Stack

- [Next.js](https://nextjs.org/) (App Router, server components + server actions)
- TypeScript
- Tailwind CSS
- [Prisma](https://www.prisma.io/) ORM
- SQLite (local development)
- Vitest (unit tests)

## Setup

Requires Node.js 20+.

```bash
npm install
```

## Database

The app uses a local SQLite database configured via `DATABASE_URL`.

```bash
cp .env.example .env       # sets DATABASE_URL="file:./dev.db"
npm run db:push            # create prisma/dev.db from the Prisma schema
```

## Seed

Seeds 26 MTG cards (with image URLs served by Scryfall), two demo users with
collections, wishlists, and decks, and a shared friend group:

```bash
npm run db:seed
```

Demo accounts (password for both: `password123`):

| Email             | Notes                                                          |
| ----------------- | -------------------------------------------------------------- |
| alice@example.com | Has a Mono-Red Burn deck with owned / need-more / missing cards |
| bob@example.com   | In the same group; alice's deck and wishlist are shared with it |

Group invite codes: `KITCHEN1` (alice + bob), `DRAFT123` (alice only).

## Run

```bash
npm run dev
```

Open http://localhost:3000. For a production build:

```bash
npm run build
npm start
```

### Try the main flow

1. Log in as `alice@example.com` / `password123`.
2. Open **Decks → Mono-Red Burn**: the summary shows total / fully owned /
   need-more / missing, and each card is labeled **Owned**, **Need more**
   (e.g. 4 Lightning Bolts needed, 2 owned), or **Missing**.
3. Open **Cards** to search by name, type, rules text, set, or rarity, and add
   cards to your collection, wishlist, or decks from a card's page.
4. Open **Groups → Kitchen Table Crew** to see members, alice's shared
   wishlist, and her shared deck. Log in as bob to see the group from the
   other side.

## Test

```bash
npm test
```

Runs the Vitest suite, which covers the deck-vs-collection comparison logic
(owned enough / need more / missing, summary counts, and edge cases).

## Project layout

| Path                   | Purpose                                                   |
| ---------------------- | --------------------------------------------------------- |
| `prisma/schema.prisma` | Data model (users, cards, collection, wishlist, decks, groups, shares) |
| `prisma/seed.ts`       | Sample cards, demo users, decks, group                     |
| `lib/deck-compare.ts`  | Pure "missing cards" comparison logic (unit tested)        |
| `lib/auth.ts`          | Password hashing + cookie session auth                     |
| `lib/actions.ts`       | All server actions (mutations) with ownership checks       |
| `app/`                 | Pages: home, cards, collection, wishlist, decks, groups    |
| `tests/`               | Vitest unit tests                                          |

## Notes & limitations

- Card data is seeded locally (no external card API); images are loaded from
  Scryfall's public named-card image endpoint at view time.
- Decks are private by default and visible to others only when shared with a
  group both users belong to. A shared deck shows the **owner's** ownership
  status so friends can see what the owner still needs.
- No prices, trading, imports, format legality, or foil/condition tracking —
  intentionally out of scope for this first version.
