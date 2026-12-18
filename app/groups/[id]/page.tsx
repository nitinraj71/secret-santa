'use client';

import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { useAuthenticator } from '@aws-amplify/ui-react';
import { client } from '@/lib/amplify-client';
import { WishlistSection } from '@/components/WishlistSection';
import type { Schema } from '@/amplify/data/resource';

type Group = Schema['Group']['type'];
type Member = Schema['Member']['type'];
type Exclusion = Schema['Exclusion']['type'];

export default function GroupDetailPage() {
  const params = useParams<{ id: string }>();
  const groupId = params.id;
  const { user } = useAuthenticator((context) => [context.user]);

  const [group, setGroup] = useState<Group | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [exclusions, setExclusions] = useState<Exclusion[]>([]);
  const [memberAId, setMemberAId] = useState('');
  const [memberBId, setMemberBId] = useState('');
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [exclusionError, setExclusionError] = useState<string | null>(null);
  const [savingExclusion, setSavingExclusion] = useState(false);

  const isOrganizer = Boolean(group && user?.userId && group.organizerId === user.userId);

  const loadData = useCallback(async () => {
    setError(null);
    try {
      const [groupRes, membersRes] = await Promise.all([
        client.models.Group.get({ id: groupId }),
        client.models.Member.listMemberByGroupId({ groupId }),
      ]);

      if (groupRes.errors?.length) {
        throw new Error(groupRes.errors[0].message);
      }
      if (!groupRes.data) {
        throw new Error('Group not found or you do not have access.');
      }

      setGroup(groupRes.data);
      const loadedMembers = membersRes.data ?? [];
      setMembers(loadedMembers);

      if (user?.userId && groupRes.data.organizerId === user.userId) {
        const exclusionsRes = await client.models.Exclusion.listExclusionByGroupId({ groupId });
        if (!exclusionsRes.errors?.length) {
          setExclusions(exclusionsRes.data ?? []);
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load group.');
    } finally {
      setLoading(false);
    }
  }, [groupId, user?.userId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleCopyCode() {
    if (!group) return;
    await navigator.clipboard.writeText(group.inviteCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function handleAddExclusion(e: React.FormEvent) {
    e.preventDefault();
    if (!group || !user?.userId) return;
    setExclusionError(null);

    if (!memberAId || !memberBId) {
      setExclusionError('Please select two members.');
      return;
    }
    if (memberAId === memberBId) {
      setExclusionError('Please select two different members.');
      return;
    }

    const duplicate = exclusions.some(
      (ex) =>
        (ex.memberAId === memberAId && ex.memberBId === memberBId) ||
        (ex.memberAId === memberBId && ex.memberBId === memberAId)
    );
    if (duplicate) {
      setExclusionError('This exclusion pair already exists.');
      return;
    }

    setSavingExclusion(true);
    try {
      const { data, errors } = await client.mutations.addExclusion({
        groupId: group.id,
        memberAId,
        memberBId,
      });
      if (errors?.length || !data) {
        throw new Error(errors?.[0]?.message ?? 'Failed to add exclusion.');
      }
      setExclusions((prev) => [...prev, data]);
      setMemberAId('');
      setMemberBId('');
    } catch (err) {
      setExclusionError(err instanceof Error ? err.message : 'Failed to add exclusion.');
    } finally {
      setSavingExclusion(false);
    }
  }

  async function handleDeleteExclusion(id: string) {
    setExclusionError(null);
    const { errors } = await client.models.Exclusion.delete({ id });
    if (errors?.length) {
      setExclusionError(errors[0].message);
      return;
    }
    setExclusions((prev) => prev.filter((ex) => ex.id !== id));
  }

  function memberName(memberId: string): string {
    return members.find((m) => m.id === memberId)?.displayName ?? 'Unknown member';
  }

  if (loading) {
    return <p className="text-sm text-zinc-500">Loading group...</p>;
  }

  if (error || !group) {
    return (
      <div className="space-y-4">
        <Link href="/" className="text-sm text-zinc-600 hover:text-zinc-900">
          &larr; Back to My Groups
        </Link>
        <div className="rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error ?? 'Group not found.'}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <Link href="/" className="text-sm text-zinc-600 hover:text-zinc-900">
          &larr; Back to My Groups
        </Link>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-zinc-900">{group.name}</h1>
            <p className="text-sm text-zinc-600">
              Budget: <span className="font-medium text-zinc-900">{group.budget}</span> &middot;
              Exchange date: <span className="font-medium text-zinc-900">{group.exchangeDate}</span>
            </p>
          </div>
          <span className="rounded-full bg-zinc-100 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-zinc-700">
            {group.status ?? 'open'}
          </span>
        </div>
      </div>

      {isOrganizer && (
        <section className="rounded-lg border border-red-200 bg-red-50/60 p-5">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-red-800">
            Organizer Invite Code
          </h2>
          <p className="mt-1 text-sm text-zinc-700">
            Share this code with friends so they can join the group:
          </p>
          <div className="mt-3 flex items-center gap-3">
            <code className="rounded-md border border-red-200 bg-white px-4 py-2 font-mono text-lg font-bold tracking-widest text-zinc-900">
              {group.inviteCode}
            </code>
            <button
              type="button"
              onClick={handleCopyCode}
              className="rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-100"
            >
              {copied ? 'Copied!' : 'Copy Code'}
            </button>
          </div>
        </section>
      )}

      <WishlistSection groupId={group.id} />

      <section className="rounded-lg border border-zinc-200 bg-white p-6">
        <h2 className="text-lg font-semibold text-zinc-900">
          Members ({members.length})
        </h2>
        <ul className="mt-4 divide-y divide-zinc-100">
          {members.map((member) => (
            <li key={member.id} className="flex items-center justify-between py-3">
              <div>
                <span className="font-medium text-zinc-900">{member.displayName}</span>
                {member.userId === user?.userId && (
                  <span className="ml-2 text-xs text-zinc-500">(You)</span>
                )}
              </div>
              <div className="flex items-center gap-2 text-xs">
                <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 font-medium capitalize text-zinc-700">
                  {member.role ?? 'member'}
                </span>
                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 font-medium capitalize text-emerald-700">
                  {member.status ?? 'active'}
                </span>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {isOrganizer && (
        <section className="rounded-lg border border-zinc-200 bg-white p-6 space-y-4">
          <div>
            <h2 className="text-lg font-semibold text-zinc-900">Exclusions (Organizer Only)</h2>
            <p className="text-sm text-zinc-600">
              Add pairs who should not draw each other (e.g., partners or roommates). Only you can
              see this section.
            </p>
          </div>

          {exclusionError && (
            <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              {exclusionError}
            </div>
          )}

          {members.length < 2 ? (
            <p className="text-sm text-zinc-500">
              Wait for at least one more member to join before adding exclusions.
            </p>
          ) : (
            <form onSubmit={handleAddExclusion} className="flex flex-wrap items-end gap-3">
              <div className="min-w-[180px] flex-1">
                <label htmlFor="memberA" className="block text-xs font-medium text-zinc-700">
                  Member 1
                </label>
                <select
                  id="memberA"
                  value={memberAId}
                  onChange={(e) => setMemberAId(e.target.value)}
                  className="mt-1 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="">Select member...</option>
                  {members.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.displayName}
                    </option>
                  ))}
                </select>
              </div>

              <div className="min-w-[180px] flex-1">
                <label htmlFor="memberB" className="block text-xs font-medium text-zinc-700">
                  Member 2
                </label>
                <select
                  id="memberB"
                  value={memberBId}
                  onChange={(e) => setMemberBId(e.target.value)}
                  className="mt-1 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="">Select member...</option>
                  {members.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.displayName}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="submit"
                disabled={savingExclusion}
                className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 disabled:opacity-50"
              >
                {savingExclusion ? 'Adding...' : 'Add Exclusion'}
              </button>
            </form>
          )}

          {exclusions.length > 0 && (
            <ul className="divide-y divide-zinc-100 pt-2">
              {exclusions.map((ex) => (
                <li key={ex.id} className="flex items-center justify-between py-2.5 text-sm">
                  <span>
                    <span className="font-medium">{memberName(ex.memberAId)}</span>
                    {' '}&#8596;{' '}
                    <span className="font-medium">{memberName(ex.memberBId)}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => handleDeleteExclusion(ex.id)}
                    className="text-xs font-medium text-red-600 hover:text-red-800"
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
