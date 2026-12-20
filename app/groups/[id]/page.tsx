'use client';

import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { useAuthenticator } from '@aws-amplify/ui-react';
import { client } from '@/lib/amplify-client';
import { WishlistSection } from '@/components/WishlistSection';
import { RevealCard } from '@/components/RevealCard';
import { ChatPanel } from '@/components/ChatPanel';
import { formatBudget, formatExchangeDate } from '@/lib/format';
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
    return <p className="text-sm text-text-muted">Loading group...</p>;
  }

  if (error || !group) {
    return (
      <div className="space-y-4">
        <Link href="/" className="text-sm text-text-muted hover:text-text">
          &larr; Back to My Groups
        </Link>
        <div className="rounded-md border border-danger bg-surface-muted p-4 text-sm text-danger">
          {error ?? 'Group not found.'}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <Link
          href="/"
          className="text-sm text-text-muted hover:text-text focus-visible:outline-2 focus-visible:outline-focus-ring"
        >
          &larr; Back to My Groups
        </Link>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-bold text-text">{group.name}</h1>
            <p className="text-sm text-text-muted">
              Budget:{' '}
              <span className="font-medium text-text">{formatBudget(group.budget)}</span> &middot;
              Exchange date:{' '}
              <span className="font-medium text-text">
                {formatExchangeDate(group.exchangeDate)}
              </span>
            </p>
          </div>
          <span className="rounded-full border border-border bg-surface-muted px-3 py-1 text-xs font-semibold uppercase tracking-wide text-text">
            {group.status ?? 'open'}
          </span>
        </div>
      </div>

      {notifications.map((n) => (
        <div
          key={n.id}
          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-accent bg-surface-muted px-4 py-3 text-sm text-accent"
        >
          <span className="font-medium">
            Your giftee has changed. Check your reveal screen.
          </span>
          <button
            type="button"
            onClick={() => handleDismissNotification(n.id)}
            className="rounded-md border border-accent bg-surface px-3 py-1 text-xs font-medium text-accent hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-focus-ring"
          >
            Dismiss
          </button>
        </div>
      ))}

      {dropNotice && (
        <div className="rounded-md border border-success bg-surface-muted p-3 text-sm text-success">
          {dropNotice}
        </div>
      )}

      {dropError && (
        <div className="rounded-md border border-danger bg-surface-muted p-3 text-sm text-danger">
          {dropError}
        </div>
      )}

      <section className="santa-card space-y-3 p-5">
        <div
          className={`rounded-lg border px-3.5 py-2 text-sm font-semibold ${
            isDrawn
              ? 'border-success bg-surface-muted text-success'
              : 'border-accent bg-surface-muted text-accent'
          }`}
        >
          {isDrawn ? 'Draw complete' : 'Waiting for the organizer to run the draw'}
        </div>

        {drawSuccess && (
          <div className="rounded-md border border-success bg-surface-muted p-3 text-sm text-success">
            {drawSuccess}
          </div>
        )}

        {isDrawn && isDropped && (
          <div className="rounded-md border border-border bg-surface-muted p-4 text-sm font-medium text-text-muted">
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
          <div className="space-y-2 rounded-lg border border-border bg-surface-muted p-4">
            <div className="flex items-center justify-between text-xs font-semibold text-text">
              <span className="flex items-center gap-1.5">
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  className="h-4 w-4 shrink-0 fill-none stroke-primary"
                  strokeWidth={2}
                >
                  <path d="M12 20V10M18 20V4M6 20v-4" />
                </svg>
                <span>Organizer Gift Progress (Counts Only)</span>
              </span>
              <span>
                {giftProgress.bought + giftProgress.wrapped + giftProgress.delivered} of{' '}
                {giftProgress.total} gifts bought
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full border border-border bg-surface">
              <div
                className="h-full bg-success transition-all"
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
            <p className="text-xs text-text-muted">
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
                className="rounded-md border border-danger bg-surface px-3 py-1.5 text-xs font-medium text-danger hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-focus-ring"
              >
                Leave this exchange
              </button>
            ) : (
              <div className="space-y-2 rounded-md border border-accent bg-surface-muted p-3">
                <p className="text-xs font-medium text-text">
                  Are you sure you want to leave? Remaining members will be minimally reassigned.
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={dropping}
                    onClick={() => handleDropMember(user.userId, true)}
                    className="rounded-md bg-danger px-3 py-1.5 text-xs font-medium text-primary-contrast hover:opacity-90 disabled:opacity-50"
                  >
                    {dropping ? 'Leaving...' : 'Confirm Leave'}
                  </button>
                  <button
                    type="button"
                    disabled={dropping}
                    onClick={() => setConfirmLeave(false)}
                    className="rounded-md border border-border bg-surface px-3 py-1.5 text-xs font-medium text-text hover:bg-surface-muted"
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
              <div className="rounded-md border border-danger bg-surface-muted p-3 text-sm text-danger">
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
                className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-contrast hover:opacity-90 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
              >
                Run the draw
              </button>
            ) : (
              <div className="space-y-3 rounded-md border border-accent bg-surface-muted p-4">
                <p className="text-sm font-medium text-text">
                  This can&apos;t be undone. Members: {activeMembers.length}. Exclusions:{' '}
                  {exclusions.length}.
                </p>
                <div className="flex gap-3">
                  <button
                    type="button"
                    disabled={runningDraw}
                    onClick={handleRunDraw}
                    className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-contrast hover:opacity-90 disabled:opacity-50"
                  >
                    {runningDraw ? 'Running draw...' : 'Confirm & Run Draw'}
                  </button>
                  <button
                    type="button"
                    disabled={runningDraw}
                    onClick={() => setConfirmingDraw(false)}
                    className="rounded-md border border-border bg-surface px-4 py-2 text-sm font-medium text-text hover:bg-surface-muted disabled:opacity-50"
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
        <section className="rounded-lg border border-primary bg-surface-muted p-5">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-primary">
            Organizer Invite Code
          </h2>
          <p className="mt-1 text-sm text-text-muted">
            Share this code with friends so they can join the group:
          </p>
          <div className="mt-3 flex items-center gap-3">
            <code className="rounded-md border border-border bg-surface px-4 py-2 font-mono text-lg font-bold tracking-widest text-text">
              {group.inviteCode}
            </code>
            <button
              type="button"
              onClick={handleCopyCode}
              className="rounded-md border border-border bg-surface px-3 py-2 text-sm font-medium text-text hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-focus-ring"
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

      <section className="santa-card p-6">
        <h2 className="flex items-center gap-2 font-display text-2xl font-bold text-text">
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="h-5 w-5 shrink-0 fill-none stroke-primary"
            strokeWidth={2}
          >
            <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
            <circle cx="9" cy="7" r="4" />
            <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
          </svg>
          <span>Members ({members.length})</span>
        </h2>
        <ul className="mt-4 divide-y divide-border/40">
          {members.map((member) => (
            <li key={member.id} className="space-y-2 py-3">
              <div className="flex items-center justify-between">
                <div>
                  <span className="font-medium text-text">{member.displayName}</span>
                  {member.userId === user?.userId && (
                    <span className="ml-2 text-xs text-text-muted">(You)</span>
                  )}
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <span className="rounded-full border border-border bg-surface-muted px-2.5 py-0.5 font-medium capitalize text-text">
                    {member.role ?? 'member'}
                  </span>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 font-medium capitalize ${
                      member.status === 'dropped'
                        ? 'border-border bg-surface-muted text-text-muted'
                        : 'border-success bg-surface-muted text-success'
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
                        className="ml-2 font-medium text-danger hover:underline"
                      >
                        Remove
                      </button>
                    )}
                </div>
              </div>

              {removingUserId === member.userId && (
                <div className="space-y-2 rounded-md border border-accent bg-surface-muted p-3">
                  <p className="text-xs font-medium text-text">
                    Remove {member.displayName} from the exchange? Remaining members will be
                    minimally reassigned.
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={dropping}
                      onClick={() => handleDropMember(member.userId, false)}
                      className="rounded-md bg-danger px-3 py-1.5 text-xs font-medium text-primary-contrast hover:opacity-90 disabled:opacity-50"
                    >
                      {dropping ? 'Removing...' : 'Confirm Remove'}
                    </button>
                    <button
                      type="button"
                      disabled={dropping}
                      onClick={() => setRemovingUserId(null)}
                      className="rounded-md border border-border bg-surface px-3 py-1.5 text-xs font-medium text-text hover:bg-surface-muted"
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
        <section className="santa-card space-y-4 p-6">
          <div>
            <h2 className="flex items-center gap-2 font-display text-2xl font-bold text-text">
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                className="h-5 w-5 shrink-0 fill-none stroke-primary"
                strokeWidth={2}
              >
                <circle cx="12" cy="12" r="9" />
                <path d="m4.9 4.9 14.2 14.2" />
              </svg>
              <span>Exclusions (Organizer Only)</span>
            </h2>
            <p className="text-sm text-text-muted">
              Add pairs who should not draw each other (e.g., partners or roommates). Only you can
              see this section.
            </p>
          </div>

          {exclusionError && (
            <div className="rounded-md border border-danger bg-surface-muted p-3 text-sm text-danger">
              {exclusionError}
            </div>
          )}

          {activeMembers.length < 2 ? (
            <p className="text-sm text-text-muted">
              Wait for at least one more member to join before adding exclusions.
            </p>
          ) : (
            <form onSubmit={handleAddExclusion} className="flex flex-wrap items-end gap-3">
              <div className="min-w-[180px] flex-1">
                <label htmlFor="memberA" className="block text-xs font-medium text-text">
                  Member 1
                </label>
                <select
                  id="memberA"
                  value={memberAId}
                  onChange={(e) => setMemberAId(e.target.value)}
                  className="mt-1 w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-text"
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
                <label htmlFor="memberB" className="block text-xs font-medium text-text">
                  Member 2
                </label>
                <select
                  id="memberB"
                  value={memberBId}
                  onChange={(e) => setMemberBId(e.target.value)}
                  className="mt-1 w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-text"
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
                className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-contrast hover:opacity-90 disabled:opacity-50"
              >
                {savingExclusion ? 'Adding...' : 'Add Exclusion'}
              </button>
            </form>
          )}

          {exclusions.length > 0 && (
            <ul className="divide-y divide-border/40 pt-2">
              {exclusions.map((ex) => (
                <li key={ex.id} className="flex items-center justify-between py-2.5 text-sm">
                  <span className="text-text">
                    <span className="font-medium">{memberNameByUserId(ex.memberAId)}</span>
                    {' '}&#8596;{' '}
                    <span className="font-medium">{memberNameByUserId(ex.memberBId)}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => handleDeleteExclusion(ex.id)}
                    className="text-xs font-medium text-danger hover:underline"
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
