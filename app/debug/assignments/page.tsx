// TEMPORARY DEBUG PAGE — DELETE BEFORE SUBMISSION
'use client';

import { useState } from 'react';
import Link from 'next/link';
import { client } from '@/lib/amplify-client';

export default function DebugAssignmentsPage() {
  const [groupId, setGroupId] = useState('');
  const [count, setCount] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleCheck(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setCount(null);
    setLoading(true);
    try {
      const { data, errors } = await client.models.Assignment.listAssignmentByGroupId({
        groupId: groupId.trim(),
      });
      if (errors?.length) {
        throw new Error(errors[0].message);
      }
      setCount((data ?? []).length);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to query assignments.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md space-y-6">
      <div className="rounded-md border border-amber-300 bg-amber-50 p-3 text-xs font-semibold text-amber-900">
        TEMPORARY DEBUG PAGE — DELETE BEFORE SUBMISSION
      </div>

      <div>
        <Link href="/" className="text-sm text-zinc-600 hover:text-zinc-900">
          &larr; Back to My Groups
        </Link>
        <h1 className="mt-2 text-xl font-bold text-zinc-900">Assignment Read Count Check</h1>
      </div>

      <form onSubmit={handleCheck} className="space-y-3 rounded-lg border border-zinc-200 bg-white p-5">
        <div>
          <label htmlFor="debugGroupId" className="block text-xs font-medium text-zinc-700">
            Group ID
          </label>
          <input
            id="debugGroupId"
            type="text"
            required
            placeholder="Paste group ID..."
            value={groupId}
            onChange={(e) => setGroupId(e.target.value)}
            className="mt-1 w-full rounded-md border border-zinc-300 px-3 py-2 text-sm font-mono"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 disabled:opacity-50"
        >
          {loading ? 'Checking...' : 'Check Readable Count'}
        </button>
      </form>

      {error && (
        <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {count !== null && (
        <div className="rounded-lg border border-zinc-200 bg-white p-5 text-sm">
          Readable Assignment rows for this group: <span className="font-bold text-lg">{count}</span>
        </div>
      )}
    </div>
  );
}
