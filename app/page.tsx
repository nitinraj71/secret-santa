'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { client } from '@/lib/amplify-client';
import { formatBudget } from '@/lib/format';
import type { Schema } from '@/amplify/data/resource';

type Group = Schema['Group']['type'];

export default function HomePage() {
  const [groups, setGroups] = useState<Group[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function loadGroups() {
      try {
        const { data, errors } = await client.models.Group.list();
        if (!active) return;
        if (errors?.length) {
          setError(errors[0].message);
        } else {
          setGroups(data ?? []);
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Failed to load groups.');
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    loadGroups();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900">My Groups</h1>
          <p className="text-sm text-zinc-600">
            Create a new Secret Santa group or join one with an invite code.
          </p>
        </div>
        <div className="flex gap-3">
          <Link
            href="/groups/join"
            className="rounded-md border border-zinc-300 bg-white px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-100"
          >
            Join with Code
          </Link>
          <Link
            href="/groups/new"
            className="rounded-md bg-red-700 px-4 py-2 text-sm font-medium text-white hover:bg-red-800"
          >
            Create Group
          </Link>
        </div>
      </div>

      {error && (
        <div className="rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <p className="text-sm text-zinc-500">Loading your groups...</p>
      ) : groups.length === 0 ? (
        <div className="rounded-lg border border-dashed border-zinc-300 bg-white p-8 text-center">
          <h2 className="text-base font-semibold text-zinc-900">No groups yet</h2>
          <p className="mt-1 text-sm text-zinc-600">
            Start a new Secret Santa exchange or enter an invite code from a friend.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {groups.map((group) => (
            <Link
              key={group.id}
              href={`/groups/${group.id}`}
              className="block rounded-lg border border-zinc-200 bg-white p-5 transition hover:border-red-300 hover:shadow-sm"
            >
              <div className="flex items-start justify-between gap-2">
                <h2 className="text-lg font-semibold text-zinc-900">{group.name}</h2>
                <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs font-medium capitalize text-zinc-700">
                  {group.status ?? 'open'}
                </span>
              </div>
              <dl className="mt-3 space-y-1 text-sm text-zinc-600">
                <div>Budget: {formatBudget(group.budget)}</div>
                <div>Exchange date: {group.exchangeDate}</div>
                <div>Members: {group.memberIds.length}</div>
              </dl>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
