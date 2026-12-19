'use client';

import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { useAuthenticator } from '@aws-amplify/ui-react';
import { client } from '@/lib/amplify-client';
import { WishlistSection } from '@/components/WishlistSection';
import { RevealCard } from '@/components/RevealCard';
import { ChatPanel } from '@/components/ChatPanel';
import { formatBudget } from '@/lib/format';
import type { Schema } from '@/amplify/data/resource';

type Group = Schema['Group']['type'];
type Member = Schema['Member']['type'];
type Exclusion = Schema['Exclusion']['type'];
type Notification = Schema['Notification']['type'];
type GiftProgressResult = Schema['GiftProgressResult']['type'];

export default function GroupDetailPage() {
  const params = useParams<{ id: string }>();
  const groupId = params.id;
  const { user } = useAuthenticator((context) => [context.user]);

  const [group, setGroup] = useState<Group | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [exclusions, setExclusions] = useState<Exclusion[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [hasGifteeChanged, setHasGifteeChanged] = useState(false);
  const [giftProgress, setGiftProgress] = useState<GiftProgressResult | null>(null);
  const [revealKey, setRevealKey] = useState(0);

  const [memberAId, setMemberAId] = useState('');
  const [memberBId, setMemberBId] = useState('');
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [exclusionError, setExclusionError] = useState<string | null>(null);
  const [savingExclusion, setSavingExclusion] = useState(false);

  const [confirmingDraw, setConfirmingDraw] = useState(false);
  const [runningDraw, setRunningDraw] = useState(false);
  const [drawError, setDrawError] = useState<string | null>(null);
  const [drawSuccess, setDrawSuccess] = useState<string | null>(null);

  const [confirmLeave, setConfirmLeave] = useState(false);
  const [removingUserId, setRemovingUserId] = useState<string | null>(null);
  const [dropping, setDropping] = useState(false);
  const [dropError, setDropError] = useState<string | null>(null);
  const [dropNotice, setDropNotice] = useState<string | null>(null);

  const isOrganizer = Boolean(group && user?.userId && group.organizerId === user.userId);
  const isDrawn = group?.status === 'drawn';
  const activeMembers = members.filter((m) => m.status === 'active');
  const myMember = members.find((m) => m.userId === user?.userId);
  const isDropped = myMember?.status === 'dropped';

  const loadProgress = useCallback(async (gId: string) => {
    const { data, errors } = await client.queries.getGiftProgress({ groupId: gId });
    if (!errors?.length && data) {
      setGiftProgress(data);
    }
  }, []);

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
        if (groupRes.data.status === 'drawn') {
          await loadProgress(groupRes.data.id);
        }
      }

      if (user?.userId) {
        const notifRes = await client.models.Notification.listNotificationByGroupId({ groupId });
        if (!notifRes.errors?.length) {
          const allNotifs = notifRes.data ?? [];
          setNotifications(allNotifs.filter((n) => !n.read));
          setHasGifteeChanged(allNotifs.some((n) => n.type === 'giftee_changed'));
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load group.');
    } finally {
      setLoading(false);
    }
  }, [groupId, user?.userId, loadProgress]);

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
    if (!group) return;
    setExclusionError(null);
    const { errors } = await client.mutations.removeExclusion({
      groupId: group.id,
      exclusionId: id,
    });
    if (errors?.length) {
      setExclusionError(errors[0].message);
      return;
    }
    setExclusions((prev) => prev.filter((ex) => ex.id !== id));
  }

  async function handleRunDraw() {
    if (!group || !user?.userId) return;
    setDrawError(null);
    setDrawSuccess(null);
    setRunningDraw(true);

    try {
      const { data, errors } = await client.mutations.runDraw({
        groupId: group.id,
      });
      if (errors?.length || !data?.ok) {
        throw new Error(errors?.[0]?.message ?? 'Failed to run the draw.');
      }
      setConfirmingDraw(false);
      setDrawSuccess(`Draw complete! Assignments created for ${data.memberCount} members.`);
      setGroup((prev) => (prev ? { ...prev, status: 'drawn' } : prev));
      await loadProgress(group.id);
    } catch (err) {
      setDrawError(err instanceof Error ? err.message : 'Failed to run the draw.');
    } finally {
      setRunningDraw(false);
    }
  }

  async function handleDismissNotification(id: string) {
    const { errors } = await client.models.Notification.update({ id, read: true });
    if (!errors?.length) {
      setNotifications((prev) => prev.filter((n) => n.id !== id));
    }
  }

  async function handleDropMember(targetUserId: string, isSelf: boolean) {
    if (!group) return;
    setDropError(null);
    setDropNotice(null);
    setDropping(true);

    try {
      const { data, errors } = await client.mutations.dropMember({
        groupId: group.id,
        memberUserId: targetUserId,
      });
      if (errors?.length || !data?.ok) {
        throw new Error(errors?.[0]?.message ?? 'Failed to update exchange.');
      }
      setConfirmLeave(false);
      setRemovingUserId(null);
      if (!isSelf) {
        setDropNotice(
          `A member left. ${data.changedCount} assignment${
            data.changedCount === 1 ? ' was' : 's were'
          } updated.`
        );
      }
      setRevealKey((k) => k + 1);
      await loadData();
    } catch (err) {
      setDropError(err instanceof Error ? err.message : 'Failed to update exchange.');
    } finally {
      setDropping(false);
    }
  }

  function memberNameByUserId(userId: string): string {
    return members.find((m) => m.userId === userId)?.displayName ?? 'Legacy / unknown member';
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
              Budget: <span className="font-medium text-zinc-900">{formatBudget(group.budget)}</span> &middot;
              Exchange date: <span className="font-medium text-zinc-900">{group.exchangeDate}</span>
            </p>
          </div>
          <span className="rounded-full bg-zinc-100 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-zinc-700">
            {group.status ?? 'open'}
          </span>
        </div>
      </div>

      {notifications.map((n) => (
        <div
          key={n.id}
          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950"
        >
          <span className="font-medium">
            Your giftee has changed. Check your reveal screen.
          </span>
          <button
            type="button"
            onClick={() => handleDismissNotification(n.id)}
            className="rounded-md border border-amber-300 bg-white px-3 py-1 text-xs font-medium text-amber-900 hover:bg-amber-100"
          >
            Dismiss
          </button>
        </div>
      ))}

      {dropNotice && (
        <div className="rounded-md border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
          {dropNotice}
        </div>
      )}

      {dropError && (
        <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {dropError}
        </div>
      )}

      <section className="rounded-lg border border-zinc-200 bg-white p-5 space-y-3">
        <p className="text-sm font-medium text-zinc-800">
          {isDrawn ? 'Draw complete' : 'Waiting for the organizer to run the draw'}
        </p>

        {drawSuccess && (
          <div className="rounded-md border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
            {drawSuccess}
          </div>
        )}

        {isDrawn && isDropped && (
          <div className="rounded-md border border-zinc-300 bg-zinc-50 p-4 text-sm font-medium text-zinc-700">
            You&apos;ve left this group.
          </div>
        )}

        {isDrawn && !isDropped && (
          <RevealCard
            key={revealKey}
            groupId={group.id}
            onStatusUpdated={() => {
              if (isOrganizer) loadProgress(group.id);
            }}
          />
        )}

        {isOrganizer && isDrawn && giftProgress && (
          <div className="rounded-md border border-zinc-200 bg-zinc-50 p-4 space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold text-zinc-800">
              <span>Organizer Gift Progress (Counts Only)</span>
              <span>
                {giftProgress.bought + giftProgress.wrapped + giftProgress.delivered} of{' '}
                {giftProgress.total} gifts bought
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-zinc-200">
              <div
                className="h-full bg-emerald-600 transition-all"
                style={{
                  width: `${
                    giftProgress.total > 0
                      ? Math.round(
                          ((giftProgress.bought +
                            giftProgress.wrapped +
                            giftProgress.delivered) /
                            giftProgress.total) *
                            100
                        )
                      : 0
                  }%`,
                }}
              />
            </div>
            <p className="text-xs text-zinc-600">
              Not started: {giftProgress.notStarted} &middot; Bought: {giftProgress.bought}{' '}
              &middot; Wrapped: {giftProgress.wrapped} &middot; Delivered:{' '}
              {giftProgress.delivered}
            </p>
          </div>
        )}

        {isDrawn && !isDropped && !isOrganizer && user?.userId && (
          <div className="pt-2">
            {!confirmLeave ? (
              <button
                type="button"
                onClick={() => {
                  setDropError(null);
                  setConfirmLeave(true);
                }}
                className="rounded-md border border-red-300 bg-white px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
              >
                Leave this exchange
              </button>
            ) : (
              <div className="rounded-md border border-amber-200 bg-amber-50 p-3 space-y-2">
                <p className="text-xs font-medium text-amber-900">
                  Are you sure you want to leave? Remaining members will be minimally reassigned.
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={dropping}
                    onClick={() => handleDropMember(user.userId, true)}
                    className="rounded-md bg-red-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-800 disabled:opacity-50"
                  >
                    {dropping ? 'Leaving...' : 'Confirm Leave'}
                  </button>
                  <button
                    type="button"
                    disabled={dropping}
                    onClick={() => setConfirmLeave(false)}
                    className="rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-100"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {isOrganizer && !isDrawn && (
          <div className="space-y-3 pt-1">
            {drawError && (
              <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                {drawError}
              </div>
            )}

            {!confirmingDraw ? (
              <button
                type="button"
                disabled={runningDraw}
                onClick={() => {
                  setDrawError(null);
                  setConfirmingDraw(true);
                }}
                className="rounded-md bg-red-700 px-4 py-2 text-sm font-medium text-white hover:bg-red-800 disabled:opacity-50"
              >
                Run the draw
              </button>
            ) : (
              <div className="rounded-md border border-amber-200 bg-amber-50 p-4 space-y-3">
                <p className="text-sm font-medium text-amber-900">
                  This can&apos;t be undone. Members: {activeMembers.length}. Exclusions:{' '}
                  {exclusions.length}.
                </p>
                <div className="flex gap-3">
                  <button
                    type="button"
                    disabled={runningDraw}
                    onClick={handleRunDraw}
                    className="rounded-md bg-red-700 px-4 py-2 text-sm font-medium text-white hover:bg-red-800 disabled:opacity-50"
                  >
                    {runningDraw ? 'Running draw...' : 'Confirm & Run Draw'}
                  </button>
                  <button
                    type="button"
                    disabled={runningDraw}
                    onClick={() => setConfirmingDraw(false)}
                    className="rounded-md border border-zinc-300 bg-white px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-100 disabled:opacity-50"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {isOrganizer && !isDrawn && (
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

      {isDrawn && (
        <ChatPanel
          groupId={group.id}
          isDropped={isDropped}
          hasGifteeChangedNotice={hasGifteeChanged}
        />
      )}

      <section className="rounded-lg border border-zinc-200 bg-white p-6">
        <h2 className="text-lg font-semibold text-zinc-900">
          Members ({members.length})
        </h2>
        <ul className="mt-4 divide-y divide-zinc-100">
          {members.map((member) => (
            <li key={member.id} className="space-y-2 py-3">
              <div className="flex items-center justify-between">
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
                  <span
                    className={`rounded-full px-2.5 py-0.5 font-medium capitalize ${
                      member.status === 'dropped'
                        ? 'bg-zinc-200 text-zinc-600'
                        : 'bg-emerald-50 text-emerald-700'
                    }`}
                  >
                    {member.status ?? 'active'}
                  </span>
                  {isOrganizer &&
                    isDrawn &&
                    member.status === 'active' &&
                    member.userId !== user?.userId && (
                      <button
                        type="button"
                        onClick={() => {
                          setDropError(null);
                          setRemovingUserId(member.userId);
                        }}
                        className="ml-2 font-medium text-red-600 hover:text-red-800"
                      >
                        Remove
                      </button>
                    )}
                </div>
              </div>

              {removingUserId === member.userId && (
                <div className="rounded-md border border-amber-200 bg-amber-50 p-3 space-y-2">
                  <p className="text-xs font-medium text-amber-900">
                    Remove {member.displayName} from the exchange? Remaining members will be
                    minimally reassigned.
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={dropping}
                      onClick={() => handleDropMember(member.userId, false)}
                      className="rounded-md bg-red-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-800 disabled:opacity-50"
                    >
                      {dropping ? 'Removing...' : 'Confirm Remove'}
                    </button>
                    <button
                      type="button"
                      disabled={dropping}
                      onClick={() => setRemovingUserId(null)}
                      className="rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-100"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      </section>

      {isOrganizer && !isDrawn && (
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

          {activeMembers.length < 2 ? (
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
                  {activeMembers.map((m) => (
                    <option key={m.id} value={m.userId}>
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
                  {activeMembers.map((m) => (
                    <option key={m.id} value={m.userId}>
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
                    <span className="font-medium">{memberNameByUserId(ex.memberAId)}</span>
                    {' '}&#8596;{' '}
                    <span className="font-medium">{memberNameByUserId(ex.memberBId)}</span>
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
