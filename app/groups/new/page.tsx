'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { client } from '@/lib/amplify-client';

export default function CreateGroupPage() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [budget, setBudget] = useState('500');
  const [exchangeDate, setExchangeDate] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const parsedBudget = Number(budget);
      if (!Number.isFinite(parsedBudget) || parsedBudget <= 0) {
        throw new Error('Please enter a valid budget greater than 0.');
      }

      const { data, errors } = await client.mutations.createSantaGroup({
        name,
        budget: parsedBudget,
        exchangeDate,
        displayName,
      });

      if (errors?.length || !data) {
        throw new Error(errors?.[0]?.message ?? 'Could not create group.');
      }

      router.push(`/groups/${data.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create group.');
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-lg space-y-6">
      <div>
        <Link
          href="/"
          className="text-sm text-text-muted hover:text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
        >
          &larr; Back to My Groups
        </Link>
        <h1 className="mt-2 font-display text-3xl font-bold text-text">
          Create a Secret Santa Group
        </h1>
        <p className="text-sm text-text-muted">
          We&apos;ll generate a unique invite code you can share with friends.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-lg border border-border bg-surface p-6"
      >
        {error && (
          <div className="rounded-md border border-danger bg-surface-muted p-3 text-sm text-danger">
            {error}
          </div>
        )}

        <div>
          <label htmlFor="name" className="block text-sm font-medium text-text">
            Group Name
          </label>
          <input
            id="name"
            type="text"
            required
            placeholder="e.g. College Friends 2026"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="mt-1 w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-text focus:border-primary focus:outline-none focus-visible:outline-2 focus-visible:outline-focus-ring"
          />
        </div>

        <div>
          <label htmlFor="displayName" className="block text-sm font-medium text-text">
            Your Display Name
          </label>
          <input
            id="displayName"
            type="text"
            required
            placeholder="e.g. Nitin"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            className="mt-1 w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-text focus:border-primary focus:outline-none focus-visible:outline-2 focus-visible:outline-focus-ring"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="budget" className="block text-sm font-medium text-text">
              Budget (₹)
            </label>
            <input
              id="budget"
              type="number"
              min="1"
              step="any"
              required
              value={budget}
              onChange={(e) => setBudget(e.target.value)}
              className="mt-1 w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-text focus:border-primary focus:outline-none focus-visible:outline-2 focus-visible:outline-focus-ring"
            />
          </div>

          <div>
            <label htmlFor="exchangeDate" className="block text-sm font-medium text-text">
              Exchange Date
            </label>
            <input
              id="exchangeDate"
              type="date"
              required
              value={exchangeDate}
              onChange={(e) => setExchangeDate(e.target.value)}
              className="mt-1 w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-text focus:border-primary focus:outline-none focus-visible:outline-2 focus-visible:outline-focus-ring"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-contrast hover:opacity-90 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
        >
          {submitting ? 'Creating Group...' : 'Create Group'}
        </button>
      </form>
    </div>
  );
}
