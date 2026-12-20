'use client';

import { useEffect, useState } from 'react';
import { useAuthenticator } from '@aws-amplify/ui-react';
import { client } from '@/lib/amplify-client';
import {
  buildAmazonSearchUrl,
  isAmazonHost,
  parseSafeHttpsUrl,
} from '@/lib/link-utils';
import { formatBudget } from '@/lib/format';
import type { Schema } from '@/amplify/data/resource';

type GifteeWishlistResult = Schema['GifteeWishlistResult']['type'];
type SuggestGiftsResult = Schema['SuggestGiftsResult']['type'];

export function RevealCard({
  groupId,
  onStatusUpdated,
}: {
  groupId: string;
  onStatusUpdated?: () => void;
}) {
  const { user } = useAuthenticator((context) => [context.user]);
  const [result, setResult] = useState<GifteeWishlistResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [suggestions, setSuggestions] = useState<SuggestGiftsResult | null>(null);
  const [loadingIdeas, setLoadingIdeas] = useState(false);
  const [ideasError, setIdeasError] = useState<string | null>(null);

  const [giftStatus, setGiftStatus] = useState('not_started');
  const [savingStatus, setSavingStatus] = useState(false);
  const [statusError, setStatusError] = useState<string | null>(null);

  const [revealChecked, setRevealChecked] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [justRevealed, setJustRevealed] = useState(false);

  const storageKey = `secret_santa_revealed_${groupId}`;

  useEffect(() => {
    try {
      const reducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reducedMotion) {
        setRevealed(true);
        setRevealChecked(true);
        return;
      }
      const saved = window.localStorage.getItem(storageKey);
      setRevealed(saved === '1');
    } catch {
      setRevealed(true);
    } finally {
      setRevealChecked(true);
    }
  }, [storageKey]);

  useEffect(() => {
    let active = true;
    async function loadStatus() {
      if (!user?.userId) return;
      try {
        const { data } = await client.models.GiftStatus.get({
          id: `${groupId}_${user.userId}`,
        });
        if (active && data?.status) {
          setGiftStatus(data.status);
        }
      } catch {
        // Default remains 'not_started'.
      }
    }
    loadStatus();
    return () => {
      active = false;
    };
  }, [groupId, user?.userId]);

  async function handleStatusChange(nextStatus: string) {
    setStatusError(null);
    setSavingStatus(true);
    const prev = giftStatus;
    setGiftStatus(nextStatus);
    try {
      const { data, errors } = await client.mutations.setGiftStatus({
        groupId,
        status: nextStatus,
      });
      if (errors?.length || !data?.ok) {
        throw new Error(errors?.[0]?.message ?? 'Could not update gift status.');
      }
      onStatusUpdated?.();
    } catch (err) {
      setGiftStatus(prev);
      setStatusError(err instanceof Error ? err.message : 'Could not update gift status.');
    } finally {
      setSavingStatus(false);
    }
  }

  function handleRevealTap() {
    setJustRevealed(true);
    setRevealed(true);
    try {
      window.localStorage.setItem(storageKey, '1');
    } catch {
      // Ignore storage errors; name is already revealed in state.
    }
  }

  function handleReplayReveal() {
    try {
      window.localStorage.removeItem(storageKey);
    } catch {
      // Ignore storage errors.
    }
    setJustRevealed(false);
    setRevealed(false);
  }

  useEffect(() => {
    let active = true;
    async function loadReveal() {
      setLoading(true);
      setError(null);
      try {
        const { data, errors } = await client.queries.getGifteeWishlist({ groupId });
        if (!active) return;
        if (errors?.length || !data) {
          throw new Error(errors?.[0]?.message ?? 'Could not load your Secret Santa reveal.');
        }
        setResult(data);
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error ? err.message : 'Could not load your Secret Santa reveal.'
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    loadReveal();
    return () => {
      active = false;
    };
  }, [groupId]);

  async function handleGetIdeas() {
    setLoadingIdeas(true);
    setIdeasError(null);
    try {
      const { data, errors } = await client.queries.suggestGifts({ groupId });
      if (errors?.length || !data) {
        throw new Error(errors?.[0]?.message ?? 'Could not get gift ideas.');
      }
      setSuggestions(data);
    } catch (err) {
      setIdeasError(err instanceof Error ? err.message : 'Could not get gift ideas.');
    } finally {
      setLoadingIdeas(false);
    }
  }

  if (loading) {
    return (
      <div className="rounded-lg border border-border bg-surface p-6 text-sm text-text-muted">
        Loading your Secret Santa assignment and wishlist...
      </div>
    );
  }

  if (error || !result) {
    return (
      <div className="rounded-md border border-danger bg-surface-muted p-4 text-sm text-danger">
        {error ?? 'Could not load your Secret Santa reveal.'}
      </div>
    );
  }

  const items = (result.items ?? []).filter((item): item is NonNullable<typeof item> =>
    Boolean(item)
  );

  return (
    <section className="space-y-5 rounded-lg border border-primary bg-surface p-6">
      <div className="rounded-md border border-border bg-surface-muted p-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-primary">
          Your Secret Santa Assignment
        </p>

        {!revealChecked ? (
          <div className="mt-2 h-8 w-56 rounded bg-surface" aria-label="Loading reveal" />
        ) : !revealed ? (
          <button
            type="button"
            onClick={handleRevealTap}
            className="mt-2 w-full rounded-md border border-primary bg-surface px-4 py-4 text-center text-base font-semibold text-primary shadow-sm transition hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
          >
            Tap to reveal your giftee
          </button>
        ) : (
          <div className={`mt-1 ${justRevealed ? 'animate-reveal-pop' : ''}`}>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-display text-3xl font-bold text-text">
                You are Santa for {result.gifteeDisplayName}
              </h2>
              <button
                type="button"
                onClick={handleReplayReveal}
                className="text-xs font-medium text-primary underline hover:opacity-80 focus-visible:outline-2 focus-visible:outline-focus-ring"
              >
                Replay reveal
              </button>
            </div>
          </div>
        )}

        <p className="mt-2 text-sm text-text-muted">
          Budget: <span className="font-semibold text-text">{formatBudget(result.budget)}</span>{' '}
          &middot; Exchange date:{' '}
          <span className="font-semibold text-text">{result.exchangeDate}</span>
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-border bg-surface-muted px-4 py-3">
        <label htmlFor="giftStatus" className="text-xs font-semibold text-text">
          Your gift status (only you &amp; organizer counts)
        </label>
        <div className="flex items-center gap-2">
          <select
            id="giftStatus"
            disabled={savingStatus}
            value={giftStatus}
            onChange={(e) => handleStatusChange(e.target.value)}
            className="rounded-md border border-border bg-surface px-3 py-1.5 text-xs font-medium text-text disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-focus-ring"
          >
            <option value="not_started">Not started</option>
            <option value="bought">Bought</option>
            <option value="wrapped">Wrapped</option>
            <option value="delivered">Delivered</option>
          </select>
          {savingStatus && <span className="text-xs text-text-muted">Saving...</span>}
        </div>
      </div>
      {statusError && (
        <div className="rounded-md border border-danger bg-surface-muted p-3 text-xs text-danger">
          {statusError}
        </div>
      )}

      <div className="space-y-3">
        <h3 className="text-base font-semibold text-text">
          {result.gifteeDisplayName}&apos;s Wishlist
        </h3>

        {items.length === 0 ? (
          <p className="rounded-md border border-dashed border-border p-4 text-sm text-text-muted">
            Your giftee hasn&apos;t added any ideas yet.
          </p>
        ) : (
          <ul className="divide-y divide-border/40 rounded-md border border-border">
            {items.map((item) => {
              const safeUrl = parseSafeHttpsUrl(item.link);
              const amazon = safeUrl ? isAmazonHost(safeUrl.hostname) : false;

              return (
                <li
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-3 p-4"
                >
                  <div className="space-y-1">
                    <div className="font-medium text-text">{item.title}</div>
                    {item.note && <p className="text-sm text-text-muted">{item.note}</p>}
                  </div>

                  <div>
                    {safeUrl ? (
                      amazon ? (
                        <a
                          href={safeUrl.toString()}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-block rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-primary-contrast hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
                        >
                          Buy on Amazon
                        </a>
                      ) : (
                        <a
                          href={safeUrl.toString()}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-block rounded-md border border-border bg-surface px-3 py-1.5 text-xs font-medium text-text hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-focus-ring"
                        >
                          Open link ({safeUrl.hostname})
                        </a>
                      )
                    ) : (
                      <a
                        href={buildAmazonSearchUrl(item.title)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-block rounded-md border border-border bg-surface px-3 py-1.5 text-xs font-medium text-text hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-focus-ring"
                      >
                        Search on Amazon
                      </a>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className="space-y-3 border-t border-border pt-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-text">Gift Idea Suggester</h3>
            <p className="text-xs text-text-muted">
              Fitted to group budget: {formatBudget(result.budget)}
            </p>
          </div>
          <button
            type="button"
            disabled={loadingIdeas}
            onClick={handleGetIdeas}
            className="rounded-md bg-primary px-3.5 py-2 text-xs font-medium text-primary-contrast hover:opacity-90 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
          >
            {loadingIdeas ? 'Finding ideas...' : 'Get gift ideas'}
          </button>
        </div>

        {ideasError && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-danger bg-surface-muted p-3 text-xs text-danger">
            <span>{ideasError}</span>
            <button
              type="button"
              onClick={handleGetIdeas}
              className="rounded border border-danger bg-surface px-2.5 py-1 font-medium text-danger hover:bg-surface-muted"
            >
              Retry
            </button>
          </div>
        )}

        {suggestions && (
          <div className="space-y-3">
            {suggestions.isGeneral && (
              <p className="rounded-md border border-accent bg-surface-muted px-3 py-2 text-xs text-accent">
                Your giftee hasn&apos;t added any ideas yet, so these are general suggestions.
              </p>
            )}

            <ul className="divide-y divide-border/40 rounded-md border border-border">
              {(suggestions.ideas ?? [])
                .filter((idea): idea is NonNullable<typeof idea> => Boolean(idea))
                .map((idea, idx) => {
                  const isValidAmazonSearch = idea.searchUrl.startsWith('https://www.amazon.in/');
                  return (
                    <li
                      key={`${idea.title}-${idx}`}
                      className="flex flex-wrap items-center justify-between gap-3 p-3"
                    >
                      <div className="space-y-0.5">
                        <div className="text-sm font-medium text-text">{idea.title}</div>
                        <p className="text-xs text-text-muted">{idea.reason}</p>
                      </div>
                      {isValidAmazonSearch && (
                        <a
                          href={idea.searchUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="shrink-0 rounded-md border border-border bg-surface px-3 py-1.5 text-xs font-medium text-text hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-focus-ring"
                        >
                          Search on Amazon
                        </a>
                      )}
                    </li>
                  );
                })}
            </ul>

            <p className="text-xs text-text-muted">
              Suggestions are generated by simple rules from your giftee&apos;s wishlist. Check
              them against what they actually asked for.
            </p>
          </div>
        )}
      </div>

      <p className="rounded-md border border-border bg-surface-muted px-3 py-2 text-xs text-text-muted">
        Shipping privacy: ask the organizer to receive the gift, use a pickup point, or send an
        Amazon e-gift card by email, so nobody&apos;s address is exposed.
      </p>
    </section>
  );
}
