import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

// Scryfall's named-card endpoint redirects to the card image and is stable,
// so we don't need to pin individual image file URLs.
function img(name: string): string {
  return `https://api.scryfall.com/cards/named?format=image&version=normal&exact=${encodeURIComponent(name)}`;
}

const cards = [
  { name: "Lightning Bolt", manaCost: "{R}", typeLine: "Instant", rulesText: "Lightning Bolt deals 3 damage to any target.", setName: "Magic 2011", setCode: "M11", rarity: "common" },
  { name: "Shock", manaCost: "{R}", typeLine: "Instant", rulesText: "Shock deals 2 damage to any target.", setName: "Core Set 2021", setCode: "M21", rarity: "common" },
  { name: "Goblin Guide", manaCost: "{R}", typeLine: "Creature — Goblin Scout", rulesText: "Haste\nWhenever Goblin Guide attacks, defending player reveals the top card of their library. If it's a land card, that player puts it into their hand.", setName: "Zendikar", setCode: "ZEN", rarity: "rare" },
  { name: "Lava Spike", manaCost: "{R}", typeLine: "Sorcery — Arcane", rulesText: "Lava Spike deals 3 damage to target player or planeswalker.", setName: "Champions of Kamigawa", setCode: "CHK", rarity: "common" },
  { name: "Krenko, Mob Boss", manaCost: "{2}{R}{R}", typeLine: "Legendary Creature — Goblin Warrior", rulesText: "{T}: Create X 1/1 red Goblin creature tokens, where X is the number of Goblins you control.", setName: "Magic 2013", setCode: "M13", rarity: "rare" },
  { name: "Shivan Dragon", manaCost: "{4}{R}{R}", typeLine: "Creature — Dragon", rulesText: "Flying\n{R}: Shivan Dragon gets +1/+0 until end of turn.", setName: "Dominaria", setCode: "DOM", rarity: "rare" },
  { name: "Counterspell", manaCost: "{U}{U}", typeLine: "Instant", rulesText: "Counter target spell.", setName: "Dominaria Remastered", setCode: "DMR", rarity: "uncommon" },
  { name: "Negate", manaCost: "{1}{U}", typeLine: "Instant", rulesText: "Counter target noncreature spell.", setName: "Core Set 2021", setCode: "M21", rarity: "common" },
  { name: "Brainstorm", manaCost: "{U}", typeLine: "Instant", rulesText: "Draw three cards, then put two cards from your hand on top of your library in any order.", setName: "Commander Masters", setCode: "CMM", rarity: "common" },
  { name: "Ponder", manaCost: "{U}", typeLine: "Sorcery", rulesText: "Look at the top three cards of your library, then put them back in any order. You may shuffle your library.\nDraw a card.", setName: "Magic 2012", setCode: "M12", rarity: "common" },
  { name: "Teferi, Hero of Dominaria", manaCost: "{3}{W}{U}", typeLine: "Legendary Planeswalker — Teferi", rulesText: "+1: Draw a card. At the beginning of the next end step, untap up to two lands.\n−3: Put target nonland permanent into its owner's library third from the top.\n−8: You get an emblem.", setName: "Dominaria", setCode: "DOM", rarity: "mythic" },
  { name: "Serra Angel", manaCost: "{3}{W}{W}", typeLine: "Creature — Angel", rulesText: "Flying, vigilance", setName: "Dominaria", setCode: "DOM", rarity: "uncommon" },
  { name: "Swords to Plowshares", manaCost: "{W}", typeLine: "Instant", rulesText: "Exile target creature. Its controller gains life equal to its power.", setName: "Commander Masters", setCode: "CMM", rarity: "uncommon" },
  { name: "Path to Exile", manaCost: "{W}", typeLine: "Instant", rulesText: "Exile target creature. Its controller may search their library for a basic land card, put that card onto the battlefield tapped, then shuffle.", setName: "Modern Masters 2017", setCode: "MM3", rarity: "uncommon" },
  { name: "Wrath of God", manaCost: "{2}{W}{W}", typeLine: "Sorcery", rulesText: "Destroy all creatures. They can't be regenerated.", setName: "Tenth Edition", setCode: "10E", rarity: "rare" },
  { name: "Dark Ritual", manaCost: "{B}", typeLine: "Instant", rulesText: "Add {B}{B}{B}.", setName: "Mystery Booster 2", setCode: "MB2", rarity: "common" },
  { name: "Doom Blade", manaCost: "{1}{B}", typeLine: "Instant", rulesText: "Destroy target nonblack creature.", setName: "Magic 2014", setCode: "M14", rarity: "common" },
  { name: "Thoughtseize", manaCost: "{B}", typeLine: "Sorcery", rulesText: "Target player reveals their hand. You choose a nonland card from it. That player discards that card. You lose 2 life.", setName: "Theros", setCode: "THS", rarity: "rare" },
  { name: "Llanowar Elves", manaCost: "{G}", typeLine: "Creature — Elf Druid", rulesText: "{T}: Add {G}.", setName: "Dominaria", setCode: "DOM", rarity: "common" },
  { name: "Birds of Paradise", manaCost: "{G}", typeLine: "Creature — Bird", rulesText: "Flying\n{T}: Add one mana of any color.", setName: "Magic 2012", setCode: "M12", rarity: "rare" },
  { name: "Giant Growth", manaCost: "{G}", typeLine: "Instant", rulesText: "Target creature gets +3/+3 until end of turn.", setName: "Core Set 2021", setCode: "M21", rarity: "common" },
  { name: "Cultivate", manaCost: "{2}{G}", typeLine: "Sorcery", rulesText: "Search your library for up to two basic land cards, reveal those cards, put one onto the battlefield tapped and the other into your hand, then shuffle.", setName: "Core Set 2021", setCode: "M21", rarity: "uncommon" },
  { name: "Sol Ring", manaCost: "{1}", typeLine: "Artifact", rulesText: "{T}: Add {C}{C}.", setName: "Commander Masters", setCode: "CMM", rarity: "uncommon" },
  { name: "Nicol Bolas, the Ravager", manaCost: "{1}{U}{B}{R}", typeLine: "Legendary Creature — Elder Dragon", rulesText: "Flying\nWhen Nicol Bolas, the Ravager enters the battlefield, each opponent discards a card.\n{4}{U}{B}{R}: Transform Nicol Bolas, the Ravager.", setName: "Core Set 2019", setCode: "M19", rarity: "mythic" },
  { name: "Mountain", manaCost: "", typeLine: "Basic Land — Mountain", rulesText: "({T}: Add {R}.)", setName: "Core Set 2021", setCode: "M21", rarity: "common" },
  { name: "Island", manaCost: "", typeLine: "Basic Land — Island", rulesText: "({T}: Add {U}.)", setName: "Core Set 2021", setCode: "M21", rarity: "common" },
];

async function main() {
  console.log("Clearing existing data...");
  await prisma.session.deleteMany();
  await prisma.deckShare.deleteMany();
  await prisma.wishlistShare.deleteMany();
  await prisma.groupMember.deleteMany();
  await prisma.group.deleteMany();
  await prisma.deckCard.deleteMany();
  await prisma.deck.deleteMany();
  await prisma.collectionEntry.deleteMany();
  await prisma.wishlistEntry.deleteMany();
  await prisma.card.deleteMany();
  await prisma.user.deleteMany();

  console.log(`Seeding ${cards.length} cards...`);
  const cardByName = new Map<string, string>();
  for (const c of cards) {
    const created = await prisma.card.create({
      data: { ...c, imageUrl: img(c.name) },
    });
    cardByName.set(c.name, created.id);
  }
  const id = (name: string) => {
    const cardId = cardByName.get(name);
    if (!cardId) throw new Error(`Unknown seed card: ${name}`);
    return cardId;
  };

  console.log("Seeding demo users (password for both: password123)...");
  const passwordHash = bcrypt.hashSync("password123", 10);
  const alice = await prisma.user.create({
    data: { email: "alice@example.com", username: "alice", passwordHash },
  });
  const bob = await prisma.user.create({
    data: { email: "bob@example.com", username: "bob", passwordHash },
  });

  console.log("Seeding collections...");
  const aliceCollection: Array<[string, number]> = [
    ["Lightning Bolt", 2], // deck wants 4 -> "need more"
    ["Shock", 4], // deck wants 4 -> "owned enough"
    ["Lava Spike", 4],
    ["Mountain", 30],
    ["Llanowar Elves", 3],
    ["Giant Growth", 2],
    ["Sol Ring", 1],
  ];
  for (const [name, quantity] of aliceCollection) {
    await prisma.collectionEntry.create({
      data: { userId: alice.id, cardId: id(name), quantity },
    });
  }
  const bobCollection: Array<[string, number]> = [
    ["Counterspell", 4],
    ["Brainstorm", 4],
    ["Island", 24],
    ["Serra Angel", 2],
    ["Wrath of God", 1],
    ["Goblin Guide", 4], // bob owns the goblins alice is missing
  ];
  for (const [name, quantity] of bobCollection) {
    await prisma.collectionEntry.create({
      data: { userId: bob.id, cardId: id(name), quantity },
    });
  }

  console.log("Seeding wishlists...");
  // Note: alice wants more Lightning Bolts even though she owns some (tricky case).
  const aliceWishlist: Array<[string, number]> = [
    ["Lightning Bolt", 2],
    ["Goblin Guide", 2],
    ["Shivan Dragon", 1],
    ["Krenko, Mob Boss", 1],
  ];
  for (const [name, quantity] of aliceWishlist) {
    await prisma.wishlistEntry.create({
      data: { userId: alice.id, cardId: id(name), quantity },
    });
  }
  const bobWishlist: Array<[string, number]> = [
    ["Teferi, Hero of Dominaria", 1],
    ["Counterspell", 2],
  ];
  for (const [name, quantity] of bobWishlist) {
    await prisma.wishlistEntry.create({
      data: { userId: bob.id, cardId: id(name), quantity },
    });
  }

  console.log("Seeding decks...");
  const burn = await prisma.deck.create({
    data: {
      name: "Mono-Red Burn",
      description: "Throw fire at faces until someone wins.",
      userId: alice.id,
    },
  });
  const burnCards: Array<[string, number]> = [
    ["Lightning Bolt", 4], // owns 2 -> need more
    ["Shock", 4], // owns 4 -> owned
    ["Lava Spike", 4], // owns 4 -> owned
    ["Goblin Guide", 4], // owns 0 -> missing
    ["Krenko, Mob Boss", 2], // owns 0 -> missing
    ["Mountain", 20], // owns 30 -> owned
  ];
  for (const [name, quantity] of burnCards) {
    await prisma.deckCard.create({
      data: { deckId: burn.id, cardId: id(name), quantity },
    });
  }

  const control = await prisma.deck.create({
    data: {
      name: "Azorius Control",
      description: "Counter everything, win eventually.",
      userId: bob.id,
    },
  });
  const controlCards: Array<[string, number]> = [
    ["Counterspell", 4],
    ["Negate", 2],
    ["Brainstorm", 4],
    ["Teferi, Hero of Dominaria", 2],
    ["Wrath of God", 2],
    ["Island", 24],
  ];
  for (const [name, quantity] of controlCards) {
    await prisma.deckCard.create({
      data: { deckId: control.id, cardId: id(name), quantity },
    });
  }

  console.log("Seeding groups and shares...");
  const group = await prisma.group.create({
    data: {
      name: "Kitchen Table Crew",
      inviteCode: "KITCHEN1",
      members: { create: [{ userId: alice.id }, { userId: bob.id }] },
    },
  });
  // Alice also belongs to a second group (tricky case: multiple groups).
  await prisma.group.create({
    data: {
      name: "Friday Draft Night",
      inviteCode: "DRAFT123",
      members: { create: [{ userId: alice.id }] },
    },
  });

  await prisma.wishlistShare.create({ data: { userId: alice.id, groupId: group.id } });
  await prisma.deckShare.create({ data: { deckId: burn.id, groupId: group.id } });

  console.log("Seed complete.");
  console.log("Demo accounts: alice@example.com / password123, bob@example.com / password123");
  console.log("Group invite codes: KITCHEN1, DRAFT123");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
