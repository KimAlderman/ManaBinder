import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { createGroup, joinGroup } from "@/lib/actions";
import { ErrorBanner } from "@/components/ErrorBanner";

export default async function GroupsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const user = await requireUser();
  const { error } = await searchParams;
  const memberships = await prisma.groupMember.findMany({
    where: { userId: user.id },
    include: { group: { include: { _count: { select: { members: true } } } } },
    orderBy: { group: { name: "asc" } },
  });

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">My Groups</h1>
      <ErrorBanner message={error} />

      <div className="grid gap-3 sm:grid-cols-2">
        <form action={createGroup} className="space-y-2 rounded-xl border border-zinc-200 bg-white p-3 shadow-sm">
          <h2 className="text-sm font-semibold">Create a group</h2>
          <input
            name="name"
            required
            placeholder="Group name…"
            className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
          />
          <button className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700">
            Create
          </button>
        </form>
        <form action={joinGroup} className="space-y-2 rounded-xl border border-zinc-200 bg-white p-3 shadow-sm">
          <h2 className="text-sm font-semibold">Join with invite code</h2>
          <input
            name="inviteCode"
            required
            placeholder="e.g. KITCHEN1"
            className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm uppercase"
          />
          <button className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700">
            Join
          </button>
        </form>
      </div>

      {memberships.length === 0 ? (
        <p className="rounded-xl border border-zinc-200 bg-white p-6 text-center text-zinc-500">
          You&apos;re not in any groups yet. Create one or join with a friend&apos;s invite code.
        </p>
      ) : (
        <ul className="space-y-2">
          {memberships.map((m) => (
            <li key={m.id}>
              <Link
                href={`/groups/${m.groupId}`}
                className="flex items-center justify-between rounded-xl border border-zinc-200 bg-white px-4 py-3 shadow-sm hover:border-indigo-300"
              >
                <span className="font-semibold">{m.group.name}</span>
                <span className="text-sm text-zinc-500">
                  {m.group._count.members} member{m.group._count.members === 1 ? "" : "s"}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
