'use client';

import { useEffect, useState } from 'react';
import { useAuthenticator } from '@aws-amplify/ui-react';
import { client } from '@/lib/amplify-client';
import {
  buildAmazonSearchUrl,
  isAmazonHost,
  parseSafeHttpsUrl,
} from '@/lib/link-utils';
import { formatBudget, formatExchangeDate } from '@/lib/format';
import { ConfettiBurst } from '@/components/effects/ConfettiBurst';
import type { Schema } from '@/amplify/data/resource';

type GifteeWishlistResult = Schema['GifteeWishlistResult']['type'];
type SuggestGiftsResult = Schema['SuggestGiftsResult']['type'];

const STATUS_OPTIONS = [
  { value: 'not_started', label: 'Not started' },
  { value: 'bought', label: 'Bought' },
  { value: 'wrapped', label: 'Wrapped' },
  { value: 'delivered', label: 'Delivered' },
] as const;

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
  const [burstKey, setBurstKey] = useState(0);
  const [burstCount, setBurstCount] = useState(72);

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
      if (nextStatus === 'delivered') {
        setBurstCount(28);
        setBurstKey((k) => k + 1);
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
    setBurstCount(72);
    setBurstKey((k) => k + 1);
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
    <section className="santa-card space-y-5 border-primary p-6">
      <ConfettiBurst burstKey={burstKey} particleCount={burstCount} />

      <div className="rounded-xl border border-border bg-surface-muted p-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-primary">
          Your Secret Santa Assignment
        </p>

        {!revealChecked ? (
          <div className="mt-2 h-8 w-56 rounded bg-surface" aria-label="Loading reveal" />
        ) : !revealed ? (
          <button
            type="button"
            onClick={handleRevealTap}
            className="group mt-3 flex w-full flex-col items-center gap-2 rounded-xl border border-primary bg-surface px-4 py-5 text-center shadow-sm transition hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 64 64"
              className="h-14 w-14 transition-transform duration-300 group-hover:-translate-y-1"
            >
              {/* Gift box base */}
              <rect x="12" y="28" width="40" height="26" rx="3" fill="#dc2626" />
              <rect x="29" y="28" width="6" height="26" fill="#fbbf24" />
              {/* Gift lid + bow (lifts on hover) */}
              <g className="transition-transform duration-300 group-hover:-translate-y-1.5">
                <rect x="9" y="20" width="46" height="9" rx="2" fill="#b91c1c" />
                <rect x="29" y="20" width="6" height="9" fill="#fbbf24" />
                <path
                  d="M32 20c-4-7-12-7-12-2 0 4 8 2 12 2Zm0 0c4-7 12-7 12-2 0 4-8 2-12 2Z"
                  fill="#fbbf24"
                />
              </g>
            </svg>
            <span className="text-base font-semibold text-primary">
              Tap to reveal your giftee
            </span>
          </button>
        ) : (
          <div className={`mt-1 ${justRevealed ? 'animate-reveal-pop' : ''}`}>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-display text-3xl font-bold text-text">
                You are Santa for{' '}
                <span className="text-accent">{result.gifteeDisplayName}</span>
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

        <div className="mt-3 flex flex-wrap gap-2 text-xs">
          <span className="rounded-full border border-border bg-surface px-3 py-1 font-medium text-text">
            Budget: {formatBudget(result.budget)}
          </span>
          <span className="rounded-full border border-border bg-surface px-3 py-1 font-medium text-text">
            Exchange: {formatExchangeDate(result.exchangeDate)}
          </span>
        </div>
      </div>

      <div className="space-y-2 rounded-lg border border-border bg-surface-muted p-4">
        <span id="gift-status-label" className="block text-xs font-semibold text-text">
          Your gift status (only you &amp; organizer counts)
        </span>
        <div
          role="radiogroup"
          aria-labelledby="gift-status-label"
          className="grid grid-cols-2 gap-2 sm:grid-cols-4"
        >
          {STATUS_OPTIONS.map((opt) => {
            const active = giftStatus === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                role="radio"
                aria-checked={active}
                disabled={savingStatus}
                onClick={() => handleStatusChange(opt.value)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring ${
                  active
                    ? 'border-primary bg-primary text-primary-contrast'
                    : 'border-border bg-surface text-text hover:bg-surface-muted'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
        {savingStatus && <span className="block text-xs text-text-muted">Saving...</span>}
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
            <h3 className="flex items-center gap-2 text-base font-semibold text-text">
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                className="h-4 w-4 shrink-0 fill-none stroke-accent"
                strokeWidth={2}
              >
                <path d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2Z" />
              </svg>
              <span>Gift Idea Suggester</span>
            </h3>
            <p className="text-xs text-text-muted">
              Fitted to group budget: {formatBudget(result.budget)}
            </p>
          </div>
          <button
            type="button"
            disabled={loadingIdeas}
            onClick={handleGetIdeas}
            className="santa-btn-primary px-3.5 py-2 text-xs"
          >
            {loadingIdeas ? 'Finding ideas...' : 'Get gift ideas'}
          </button>
        </div>

        {ideasError && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-danger bg-surface-muted p-3 text-xs text-danger">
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
              <p className="rounded-lg border border-accent bg-surface-muted px-3 py-2 text-xs text-accent">
                Your giftee hasn&apos;t added any ideas yet, so these are general suggestions.
              </p>
            )}

            <ul className="space-y-2">
              {(suggestions.ideas ?? [])
                .filter((idea): idea is NonNullable<typeof idea> => Boolean(idea))
                .map((idea, idx) => {
                  const isValidAmazonSearch = idea.searchUrl.startsWith('https://www.amazon.in/');
                  return (
                    <li
                      key={`${idea.title}-${idx}`}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-surface-muted p-3"
                    >
                      <div className="flex items-start gap-3">
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-contrast">
                          {idx + 1}
                        </span>
                        <div className="space-y-0.5">
                          <div className="text-sm font-medium text-text">{idea.title}</div>
                          <p className="text-xs text-text-muted">{idea.reason}</p>
                        </div>
                      </div>
                      {isValidAmazonSearch && (
                        <a
                          href={idea.searchUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="santa-btn-secondary shrink-0 px-3 py-1.5 text-xs"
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

      <p className="rounded-lg border border-accent bg-surface-muted px-3.5 py-2.5 text-xs font-medium text-text">
        Shipping privacy: ask the organizer to receive the gift, use a pickup point, or send an
        Amazon e-gift card by email, so nobody&apos;s address is exposed.
      </p>
    </section>
  );
}
