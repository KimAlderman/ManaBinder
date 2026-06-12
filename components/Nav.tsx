import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { logout } from "@/lib/actions";

const links = [
  { href: "/cards", label: "Cards" },
  { href: "/collection", label: "Collection" },
  { href: "/wishlist", label: "Wishlist" },
  { href: "/decks", label: "Decks" },
  { href: "/groups", label: "Groups" },
] as const;

export async function Nav() {
  const user = await getCurrentUser();
  return (
    <header className="sticky top-0 z-10 border-b border-zinc-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
        <Link href="/" className="shrink-0 text-lg font-bold text-indigo-700">
          🔮 ManaBinder
        </Link>
        {user ? (
          <form action={logout} className="flex shrink-0 items-center gap-2">
            <span className="hidden text-sm text-zinc-500 sm:inline">@{user.username}</span>
            <button className="rounded-lg border border-zinc-300 px-3 py-1.5 text-sm font-medium text-zinc-700 hover:bg-zinc-100">
              Log out
            </button>
          </form>
        ) : (
          <div className="flex shrink-0 items-center gap-2">
            <Link
              href="/login"
              className="rounded-lg border border-zinc-300 px-3 py-1.5 text-sm font-medium text-zinc-700 hover:bg-zinc-100"
            >
              Log in
            </Link>
            <Link
              href="/signup"
              className="rounded-lg bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-indigo-700"
            >
              Sign up
            </Link>
          </div>
        )}
      </div>
      {user && (
        <nav className="mx-auto max-w-5xl overflow-x-auto px-4 pb-2">
          <div className="flex gap-1">
            {links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className="whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium text-zinc-600 hover:bg-indigo-50 hover:text-indigo-700"
              >
                {l.label}
              </Link>
            ))}
          </div>
        </nav>
      )}
    </header>
  );
}
