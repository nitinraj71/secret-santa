'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { client } from '@/lib/amplify-client';

export default function JoinGroupPage() {
  const router = useRouter();
  const [inviteCode, setInviteCode] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const { data, errors } = await client.mutations.joinSantaGroup({
        inviteCode: inviteCode.trim().toUpperCase(),
        displayName: displayName.trim(),
      });

      if (errors?.length || !data) {
        throw new Error(errors?.[0]?.message ?? 'Could not join group.');
      }

      router.push(`/groups/${data.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not join group.');
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-lg space-y-6">
      <div>
        <Link href="/" className="text-sm text-zinc-600 hover:text-zinc-900">
          &larr; Back to My Groups
        </Link>
        <h1 className="mt-2 text-2xl font-bold text-zinc-900">Join a Group</h1>
        <p className="text-sm text-zinc-600">
          Enter the invite code shared by your group organizer.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-lg border border-zinc-200 bg-white p-6"
      >
        {error && (
          <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <div>
          <label htmlFor="inviteCode" className="block text-sm font-medium text-zinc-700">
            Invite Code
          </label>
          <input
            id="inviteCode"
            type="text"
            required
            placeholder="e.g. X7K9P2"
            value={inviteCode}
            onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
            className="mt-1 w-full rounded-md border border-zinc-300 px-3 py-2 font-mono text-sm uppercase tracking-wider focus:border-red-600 focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="displayName" className="block text-sm font-medium text-zinc-700">
            Your Display Name
          </label>
          <input
            id="displayName"
            type="text"
            required
            placeholder="e.g. Priya"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            className="mt-1 w-full rounded-md border border-zinc-300 px-3 py-2 text-sm focus:border-red-600 focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-md bg-red-700 px-4 py-2 text-sm font-medium text-white hover:bg-red-800 disabled:opacity-50"
        >
          {submitting ? 'Joining Group...' : 'Join Group'}
        </button>
      </form>
    </div>
  );
}
