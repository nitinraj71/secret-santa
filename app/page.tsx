'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { client } from '@/lib/amplify-client';
import { formatBudget } from '@/lib/format';
import { useFestive } from '@/components/FestiveProvider';
import { ChristmasTree } from '@/components/effects/ChristmasTree';
import { TitleStars } from '@/components/effects/Stars';
import type { Schema } from '@/amplify/data/resource';

type Group = Schema['Group']['type'];

export default function HomePage() {
  const { effectivePrefs } = useFestive();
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
    <div className="relative space-y-6">
      {effectivePrefs.trees && (
        <div
          aria-hidden="true"
          className="pointer-events-none hidden justify-between opacity-75 sm:flex"
        >
          <ChristmasTree size="md" />
          <ChristmasTree size="md" />
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2 font-display text-3xl font-bold text-text">
            <span>My Groups</span>
            {effectivePrefs.stars && <TitleStars />}
          </h1>
          <p className="text-sm text-text-muted">
            Create a new Secret Santa group or join one with an invite code.
          </p>
        </div>
        <div className="flex gap-3">
          <Link
            href="/groups/join"
            className="rounded-md border border-border bg-surface px-4 py-2 text-sm font-medium text-text hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
          >
            Join with Code
          </Link>
          <Link
            href="/groups/new"
            className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-contrast hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
          >
            Create Group
          </Link>
        </div>
      </div>

      {error && (
        <div className="rounded-md border border-danger bg-surface p-4 text-sm text-danger">
          {error}
        </div>
      )}

      {loading ? (
        <p className="text-sm text-text-muted">Loading your groups...</p>
      ) : groups.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border bg-surface p-8 text-center">
          {effectivePrefs.trees && (
            <div className="mb-3 flex justify-center">
              <ChristmasTree size="lg" />
            </div>
          )}
          <h2 className="text-base font-semibold text-text">No groups yet</h2>
          <p className="mt-1 text-sm text-text-muted">
            Start a new Secret Santa exchange or enter an invite code from a friend.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {groups.map((group) => (
            <Link
              key={group.id}
              href={`/groups/${group.id}`}
              className="block rounded-lg border border-border bg-surface p-5 transition hover:border-primary hover:shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
            >
              <div className="flex items-start justify-between gap-2">
                <h2 className="text-lg font-semibold text-text">{group.name}</h2>
                <span className="rounded-full border border-border bg-surface-muted px-2.5 py-0.5 text-xs font-medium capitalize text-text">
                  {group.status ?? 'open'}
                </span>
              </div>
              <dl className="mt-3 space-y-1 text-sm text-text-muted">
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
