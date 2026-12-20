'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { client } from '@/lib/amplify-client';
import { formatBudget, formatExchangeDate } from '@/lib/format';
import { useFestive } from '@/components/FestiveProvider';
import { ChristmasTree } from '@/components/effects/ChristmasTree';
import { TitleStars } from '@/components/effects/Stars';
import type { Schema } from '@/amplify/data/resource';

type Group = Schema['Group']['type'];

const FEATURE_CHIPS = [
  'Private wishlists',
  'Fair draw with off-limits pairs',
  'Anonymous chat',
];

function GiftIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="h-4 w-4 shrink-0 fill-none stroke-primary"
      strokeWidth={2}
    >
      <rect x="3" y="8" width="18" height="4" rx="1" />
      <path d="M5 12v8a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-8" />
      <path d="M12 8v13" />
      <path d="M12 8H8.5a2.5 2.5 0 1 1 0-5C10.5 3 12 8 12 8Z" />
      <path d="M12 8h3.5a2.5 2.5 0 1 0 0-5C13.5 3 12 8 12 8Z" />
    </svg>
  );
}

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
    <div className="space-y-6">
      <section className="santa-card relative overflow-hidden p-5 sm:p-6">
        {effectivePrefs.trees && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-3 right-3 hidden opacity-70 sm:block"
          >
            <ChristmasTree size="md" />
          </div>
        )}

        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <h1
              className={`font-display text-3xl font-bold sm:text-4xl ${
                effectivePrefs.reduceMotion ? 'text-primary' : 'santa-shimmer-text'
              }`}
            >
              Secret Santa, Sorted
            </h1>
            {effectivePrefs.stars && <TitleStars />}
          </div>

          <p className="max-w-xl text-sm text-text-muted">
            Private gift exchanges for friends in different cities
          </p>

          <div className="flex flex-wrap gap-3 pt-1">
            <Link href="/groups/new" className="santa-btn-primary">
              Create Group
            </Link>
            <Link href="/groups/join" className="santa-btn-secondary">
              Join with Code
            </Link>
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            {FEATURE_CHIPS.map((chip) => (
              <span
                key={chip}
                className="rounded-full border border-border bg-surface-muted px-3 py-1 text-xs font-medium text-text-muted"
              >
                {chip}
              </span>
            ))}
          </div>
        </div>
      </section>

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl font-bold text-text">My Groups</h2>
        </div>

        {error && (
          <div className="rounded-lg border border-danger bg-surface-muted p-4 text-sm text-danger">
            {error}
          </div>
        )}

        {loading ? (
          <p className="text-sm text-text-muted">Loading your groups...</p>
        ) : groups.length === 0 ? (
          <div className="santa-card border-dashed p-8 text-center">
            {effectivePrefs.trees && (
              <div className="mb-3 flex justify-center">
                <ChristmasTree size="lg" />
              </div>
            )}
            <h3 className="text-base font-semibold text-text">No groups yet</h3>
            <p className="mt-1 text-sm text-text-muted">
              Start a new Secret Santa exchange or enter an invite code from a friend.
            </p>
            <div className="mt-4 flex justify-center">
              <Link href="/groups/new" className="santa-btn-primary">
                Create your first group
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {groups.map((group) => {
              const isDrawn = group.status === 'drawn';
              return (
                <Link
                  key={group.id}
                  href={`/groups/${group.id}`}
                  className="santa-card block transition hover:-translate-y-0.5 hover:border-primary hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <GiftIcon />
                      <h3 className="text-lg font-semibold text-text">{group.name}</h3>
                    </div>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${
                        isDrawn
                          ? 'border-primary bg-surface-muted text-primary'
                          : 'border-success bg-surface-muted text-success'
                      }`}
                    >
                      {group.status ?? 'open'}
                    </span>
                  </div>
                  <dl className="mt-3 space-y-1 text-sm text-text-muted">
                    <div>Budget: {formatBudget(group.budget)}</div>
                    <div>Exchange date: {formatExchangeDate(group.exchangeDate)}</div>
                    <div>Members: {group.memberIds.length}</div>
                  </dl>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
