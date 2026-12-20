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
        <Link href="/" className="santa-btn-ghost -ml-3">
          &larr; Back to My Groups
        </Link>
        <h1 className="mt-2 font-display text-3xl font-bold text-text">Join a Group</h1>
        <p className="text-sm text-text-muted">
          Enter the invite code shared by your group organizer.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="santa-card space-y-4 p-6">
        {error && (
          <div className="rounded-lg border border-danger bg-surface-muted p-3 text-sm text-danger">
            {error}
          </div>
        )}

        <div>
          <label htmlFor="inviteCode" className="block text-sm font-medium text-text">
            Invite Code
          </label>
          <input
            id="inviteCode"
            type="text"
            required
            placeholder="e.g. X7K9P2"
            value={inviteCode}
            onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
            className="santa-input font-mono uppercase tracking-wider"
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
            placeholder="e.g. Priya"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            className="santa-input"
          />
        </div>

        <button type="submit" disabled={submitting} className="santa-btn-primary w-full">
          {submitting ? 'Joining Group...' : 'Join Group'}
        </button>
      </form>
    </div>
  );
}
