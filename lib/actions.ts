"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { randomBytes } from "crypto";
import { prisma } from "@/lib/db";
import {
  createSession,
  destroySession,
  hashPassword,
  requireUser,
  verifyPassword,
} from "@/lib/auth";

// ---------- helpers ----------

function str(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function qty(formData: FormData, key: string): number {
  const n = Number.parseInt(str(formData, key), 10);
  if (Number.isNaN(n)) return 0;
  return Math.max(0, Math.min(999, n));
}

function back(formData: FormData, fallback: string): string {
  const value = str(formData, "returnTo");
  // Only allow same-app relative paths to avoid open redirects.
  return value.startsWith("/") && !value.startsWith("//") ? value : fallback;
}

// ---------- auth ----------

export async function signup(formData: FormData) {
  const email = str(formData, "email").toLowerCase();
  const username = str(formData, "username");
  const password = formData.get("password");

  if (!email || !email.includes("@")) {
    redirect("/signup?error=Please+enter+a+valid+email");
  }
  if (!/^[a-zA-Z0-9_-]{3,30}$/.test(username)) {
    redirect("/signup?error=Username+must+be+3-30+letters,+numbers,+dashes+or+underscores");
  }
  if (typeof password !== "string" || password.length < 8) {
    redirect("/signup?error=Password+must+be+at+least+8+characters");
  }

  const existing = await prisma.user.findFirst({
    where: { OR: [{ email }, { username }] },
  });
  if (existing) {
    redirect("/signup?error=Email+or+username+already+taken");
  }

  const user = await prisma.user.create({
    data: { email, username, passwordHash: hashPassword(password as string) },
  });
  await createSession(user.id);
  redirect("/");
}

export async function login(formData: FormData) {
  const email = str(formData, "email").toLowerCase();
  const password = formData.get("password");

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || typeof password !== "string" || !verifyPassword(password, user.passwordHash)) {
    redirect("/login?error=Invalid+email+or+password");
  }
  await createSession(user!.id);
  redirect("/");
}

export async function logout() {
  await destroySession();
  redirect("/login");
}

// ---------- collection ----------

export async function setCollectionQuantity(formData: FormData) {
  const user = await requireUser();
  const cardId = str(formData, "cardId");
  const quantity = qty(formData, "quantity");
  await upsertQuantity("collection", user.id, cardId, quantity);
  revalidatePath("/", "layout");
}

export async function adjustCollectionQuantity(formData: FormData) {
  const user = await requireUser();
  const cardId = str(formData, "cardId");
  const delta = Number.parseInt(str(formData, "delta"), 10) || 0;
  const existing = await prisma.collectionEntry.findUnique({
    where: { userId_cardId: { userId: user.id, cardId } },
  });
  const next = Math.max(0, Math.min(999, (existing?.quantity ?? 0) + delta));
  await upsertQuantity("collection", user.id, cardId, next);
  revalidatePath("/", "layout");
}

// ---------- wishlist ----------

export async function setWishlistQuantity(formData: FormData) {
  const user = await requireUser();
  const cardId = str(formData, "cardId");
  const quantity = qty(formData, "quantity");
  await upsertQuantity("wishlist", user.id, cardId, quantity);
  revalidatePath("/", "layout");
}

export async function adjustWishlistQuantity(formData: FormData) {
  const user = await requireUser();
  const cardId = str(formData, "cardId");
  const delta = Number.parseInt(str(formData, "delta"), 10) || 0;
  const existing = await prisma.wishlistEntry.findUnique({
    where: { userId_cardId: { userId: user.id, cardId } },
  });
  const next = Math.max(0, Math.min(999, (existing?.quantity ?? 0) + delta));
  await upsertQuantity("wishlist", user.id, cardId, next);
  revalidatePath("/", "layout");
}

async function upsertQuantity(
  kind: "collection" | "wishlist",
  userId: string,
  cardId: string,
  quantity: number
) {
  const card = await prisma.card.findUnique({ where: { id: cardId } });
  if (!card) return;
  const table = kind === "collection" ? prisma.collectionEntry : prisma.wishlistEntry;
  if (quantity === 0) {
    // deleteMany so a missing row is not an error
    await (table as typeof prisma.collectionEntry).deleteMany({ where: { userId, cardId } });
  } else {
    await (table as typeof prisma.collectionEntry).upsert({
      where: { userId_cardId: { userId, cardId } },
      create: { userId, cardId, quantity },
      update: { quantity },
    });
  }
}

// ---------- decks ----------

export async function createDeck(formData: FormData) {
  const user = await requireUser();
  const name = str(formData, "name");
  if (!name) redirect("/decks?error=Deck+name+is+required");
  const deck = await prisma.deck.create({
    data: { name, description: str(formData, "description"), userId: user.id },
  });
  revalidatePath("/decks");
  redirect(`/decks/${deck.id}`);
}

export async function deleteDeck(formData: FormData) {
  const user = await requireUser();
  const deckId = str(formData, "deckId");
  await prisma.deck.deleteMany({ where: { id: deckId, userId: user.id } });
  revalidatePath("/decks");
  redirect("/decks");
}

async function requireOwnDeck(deckId: string, userId: string) {
  const deck = await prisma.deck.findFirst({ where: { id: deckId, userId } });
  if (!deck) redirect("/decks");
  return deck!;
}

export async function setDeckCardQuantity(formData: FormData) {
  const user = await requireUser();
  const deckId = str(formData, "deckId");
  const cardId = str(formData, "cardId");
  const quantity = qty(formData, "quantity");
  await requireOwnDeck(deckId, user.id);
  const card = await prisma.card.findUnique({ where: { id: cardId } });
  if (!card) return;
  if (quantity === 0) {
    await prisma.deckCard.deleteMany({ where: { deckId, cardId } });
  } else {
    await prisma.deckCard.upsert({
      where: { deckId_cardId: { deckId, cardId } },
      create: { deckId, cardId, quantity },
      update: { quantity },
    });
  }
  revalidatePath("/", "layout");
  redirect(back(formData, `/decks/${deckId}`));
}

export async function adjustDeckCardQuantity(formData: FormData) {
  const user = await requireUser();
  const deckId = str(formData, "deckId");
  const cardId = str(formData, "cardId");
  const delta = Number.parseInt(str(formData, "delta"), 10) || 0;
  await requireOwnDeck(deckId, user.id);
  const existing = await prisma.deckCard.findUnique({
    where: { deckId_cardId: { deckId, cardId } },
  });
  const next = Math.max(0, Math.min(999, (existing?.quantity ?? 0) + delta));
  if (next === 0) {
    await prisma.deckCard.deleteMany({ where: { deckId, cardId } });
  } else if (existing) {
    await prisma.deckCard.update({ where: { id: existing.id }, data: { quantity: next } });
  } else {
    await prisma.deckCard.create({ data: { deckId, cardId, quantity: next } });
  }
  revalidatePath("/", "layout");
}

export async function shareDeckWithGroup(formData: FormData) {
  const user = await requireUser();
  const deckId = str(formData, "deckId");
  const groupId = str(formData, "groupId");
  const shared = str(formData, "shared") === "true";
  await requireOwnDeck(deckId, user.id);
  // Can only share with groups the user belongs to.
  const membership = await prisma.groupMember.findUnique({
    where: { groupId_userId: { groupId, userId: user.id } },
  });
  if (!membership) return;
  if (shared) {
    await prisma.deckShare.upsert({
      where: { deckId_groupId: { deckId, groupId } },
      create: { deckId, groupId },
      update: {},
    });
  } else {
    await prisma.deckShare.deleteMany({ where: { deckId, groupId } });
  }
  revalidatePath("/", "layout");
}

// ---------- groups ----------

export async function createGroup(formData: FormData) {
  const user = await requireUser();
  const name = str(formData, "name");
  if (!name) redirect("/groups?error=Group+name+is+required");
  const inviteCode = randomBytes(4).toString("hex").toUpperCase();
  const group = await prisma.group.create({
    data: { name, inviteCode, members: { create: { userId: user.id } } },
  });
  revalidatePath("/groups");
  redirect(`/groups/${group.id}`);
}

export async function joinGroup(formData: FormData) {
  const user = await requireUser();
  const inviteCode = str(formData, "inviteCode").toUpperCase();
  const group = await prisma.group.findUnique({ where: { inviteCode } });
  if (!group) redirect("/groups?error=No+group+found+with+that+invite+code");
  await prisma.groupMember.upsert({
    where: { groupId_userId: { groupId: group!.id, userId: user.id } },
    create: { groupId: group!.id, userId: user.id },
    update: {},
  });
  revalidatePath("/groups");
  redirect(`/groups/${group!.id}`);
}

export async function leaveGroup(formData: FormData) {
  const user = await requireUser();
  const groupId = str(formData, "groupId");
  await prisma.groupMember.deleteMany({ where: { groupId, userId: user.id } });
  // Drop the user's shares into that group as well.
  await prisma.wishlistShare.deleteMany({ where: { groupId, userId: user.id } });
  await prisma.deckShare.deleteMany({
    where: { groupId, deck: { userId: user.id } },
  });
  revalidatePath("/groups");
  redirect("/groups");
}

export async function shareWishlistWithGroup(formData: FormData) {
  const user = await requireUser();
  const groupId = str(formData, "groupId");
  const shared = str(formData, "shared") === "true";
  const membership = await prisma.groupMember.findUnique({
    where: { groupId_userId: { groupId, userId: user.id } },
  });
  if (!membership) return;
  if (shared) {
    await prisma.wishlistShare.upsert({
      where: { userId_groupId: { userId: user.id, groupId } },
      create: { userId: user.id, groupId },
      update: {},
    });
  } else {
    await prisma.wishlistShare.deleteMany({ where: { userId: user.id, groupId } });
  }
  revalidatePath("/", "layout");
}
