'use client';

import { useEffect, useState } from 'react';
import { client } from '@/lib/amplify-client';
import {
  buildAmazonSearchUrl,
  isAmazonHost,
  parseSafeHttpsUrl,
} from '@/lib/link-utils';
import type { Schema } from '@/amplify/data/resource';

type GifteeWishlistResult = Schema['GifteeWishlistResult']['type'];

export function RevealCard({ groupId }: { groupId: string }) {
  const [result, setResult] = useState<GifteeWishlistResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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

  if (loading) {
    return (
      <div className="rounded-lg border border-zinc-200 bg-white p-6 text-sm text-zinc-500">
        Loading your Secret Santa assignment and wishlist...
      </div>
    );
  }

  if (error || !result) {
    return (
      <div className="rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-700">
        {error ?? 'Could not load your Secret Santa reveal.'}
      </div>
    );
  }

  const items = (result.items ?? []).filter((item): item is NonNullable<typeof item> =>
    Boolean(item)
  );

  return (
    <section className="rounded-lg border border-red-200 bg-white p-6 space-y-5">
      <div className="rounded-md bg-red-50 p-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-red-700">
          Your Secret Santa Assignment
        </p>
        <h2 className="mt-1 text-2xl font-bold text-red-950">
          You are Santa for {result.gifteeDisplayName}
        </h2>
        <p className="mt-1 text-sm text-red-900/80">
          Budget: <span className="font-semibold">{result.budget}</span> &middot; Exchange date:{' '}
          <span className="font-semibold">{result.exchangeDate}</span>
        </p>
      </div>

      <div className="space-y-3">
        <h3 className="text-base font-semibold text-zinc-900">
          {result.gifteeDisplayName}&apos;s Wishlist
        </h3>

        {items.length === 0 ? (
          <p className="rounded-md border border-dashed border-zinc-300 p-4 text-sm text-zinc-600">
            Your giftee hasn&apos;t added any ideas yet.
          </p>
        ) : (
          <ul className="divide-y divide-zinc-100 rounded-md border border-zinc-200">
            {items.map((item) => {
              const safeUrl = parseSafeHttpsUrl(item.link);
              const amazon = safeUrl ? isAmazonHost(safeUrl.hostname) : false;

              return (
                <li
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-3 p-4"
                >
                  <div className="space-y-1">
                    <div className="font-medium text-zinc-900">{item.title}</div>
                    {item.note && <p className="text-sm text-zinc-600">{item.note}</p>}
                  </div>

                  <div>
                    {safeUrl ? (
                      amazon ? (
                        <a
                          href={safeUrl.toString()}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-block rounded-md bg-amber-500 px-3 py-1.5 text-xs font-semibold text-zinc-950 hover:bg-amber-400"
                        >
                          Buy on Amazon
                        </a>
                      ) : (
                        <a
                          href={safeUrl.toString()}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-block rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-100"
                        >
                          Open link ({safeUrl.hostname})
                        </a>
                      )
                    ) : (
                      <a
                        href={buildAmazonSearchUrl(item.title)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-block rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-100"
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

      <p className="rounded-md border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-600">
        Shipping privacy: ask the organizer to receive the gift, use a pickup point, or send an
        Amazon e-gift card by email, so nobody&apos;s address is exposed.
      </p>
    </section>
  );
}
