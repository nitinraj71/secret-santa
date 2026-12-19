import { getAmplifyDataClientConfig } from '@aws-amplify/backend/function/runtime';
import { env } from '$amplify/env/drop-member';
import { Amplify } from 'aws-amplify';
import { generateClient } from 'aws-amplify/data';
import type { Schema } from '../resource';
import { computeDrop } from './drop';

const { resourceConfig, libraryOptions } = await getAmplifyDataClientConfig(env);
Amplify.configure(resourceConfig, libraryOptions);

const client = generateClient<Schema>();

async function listAllMembers(groupId: string) {
  const all: Schema['Member']['type'][] = [];
  let nextToken: string | null | undefined = undefined;
  do {
    const res: {
      data?: Schema['Member']['type'][];
      errors?: { message: string }[];
      nextToken?: string | null;
    } = await client.models.Member.listMemberByGroupId({ groupId }, { nextToken });
    if (res.errors?.length) throw new Error(res.errors[0].message);
    all.push(...(res.data ?? []));
    nextToken = res.nextToken;
  } while (nextToken);
  return all;
}

async function listAllAssignments(groupId: string) {
  const all: Schema['Assignment']['type'][] = [];
  let nextToken: string | null | undefined = undefined;
  do {
    const res: {
      data?: Schema['Assignment']['type'][];
      errors?: { message: string }[];
      nextToken?: string | null;
    } = await client.models.Assignment.listAssignmentByGroupId({ groupId }, { nextToken });
    if (res.errors?.length) throw new Error(res.errors[0].message);
    all.push(...(res.data ?? []));
    nextToken = res.nextToken;
  } while (nextToken);
  return all;
}

async function listAllExclusions(groupId: string) {
  const all: Schema['Exclusion']['type'][] = [];
  let nextToken: string | null | undefined = undefined;
  do {
    const res: {
      data?: Schema['Exclusion']['type'][];
      errors?: { message: string }[];
      nextToken?: string | null;
    } = await client.models.Exclusion.listExclusionByGroupId({ groupId }, { nextToken });
    if (res.errors?.length) throw new Error(res.errors[0].message);
    all.push(...(res.data ?? []));
    nextToken = res.nextToken;
  } while (nextToken);
  return all;
}

export const handler: Schema['dropMember']['functionHandler'] = async (event) => {
  const identity = event.identity as { sub?: string } | null | undefined;
  const sub = identity?.sub;
  if (!sub) {
    throw new Error('Unauthorized: missing user identity.');
  }

  const groupId = event.arguments.groupId.trim();
  const memberUserId = event.arguments.memberUserId.trim();
  if (!groupId || !memberUserId) {
    throw new Error('Group ID and member user ID are required.');
  }

  const { data: group, errors: groupErrors } = await client.models.Group.get({ id: groupId });
  if (groupErrors?.length) {
    throw new Error(groupErrors[0].message);
  }
  if (!group) {
    throw new Error('Group not found.');
  }
  if (group.status !== 'drawn') {
    throw new Error("The draw hasn't been done yet.");
  }
  if (sub !== group.organizerId && sub !== memberUserId) {
    throw new Error("You can't remove this member.");
  }

  const allMembers = await listAllMembers(groupId);
  const targetMember = allMembers.find(
    (m) => m.userId === memberUserId && m.status === 'active'
  );
  if (!targetMember) {
    throw new Error('This member is not active in this group.');
  }

  const remainingActive = allMembers.filter(
    (m) => m.status === 'active' && m.userId !== memberUserId
  );
  if (remainingActive.length < 3) {
    throw new Error("At least 3 members are needed. You can't drop out now.");
  }

  const activeIncludingTarget = new Set(
    allMembers.filter((m) => m.status === 'active').map((m) => m.userId)
  );
  const allAssignments = await listAllAssignments(groupId);
  const activeAssignments = allAssignments.filter((a) =>
    activeIncludingTarget.has(a.santaId)
  );

  const allExclusions = await listAllExclusions(groupId);
  const validExclusions = allExclusions.filter(
    (ex) => ex.organizerId === group.organizerId
  );

  const changed = computeDrop({
    activeUserIds: remainingActive.map((m) => m.userId),
    currentAssignments: activeAssignments.map((a) => ({
      santaId: a.santaId,
      gifteeId: a.gifteeId,
    })),
    droppedUserId: memberUserId,
    exclusions: validExclusions.map((ex) => ({
      memberAId: ex.memberAId,
      memberBId: ex.memberBId,
    })),
  });

  console.log('dropMember: starting', {
    groupId,
    remainingCount: remainingActive.length,
    changedCount: changed.length,
  });

  const previousMap = new Map(activeAssignments.map((a) => [a.santaId, a]));
  const updatedAssignments: { id: string; prevGifteeId: string }[] = [];
  let memberMarkedDropped = false;
  let deletedDroppedAssignment: { id: string; santaId: string; gifteeId: string } | null = null;
  const createdNotificationIds: string[] = [];

  try {
    for (const item of changed) {
      const prev = previousMap.get(item.santaId);
      if (!prev) {
        throw new Error('Missing existing assignment for affected Santa.');
      }
      const { errors } = await client.models.Assignment.update({
        id: prev.id,
        gifteeId: item.gifteeId,
      });
      if (errors?.length) {
        throw new Error(errors[0].message);
      }
      updatedAssignments.push({ id: prev.id, prevGifteeId: prev.gifteeId });
    }

    const { errors: memberUpdateErrors } = await client.models.Member.update({
      id: targetMember.id,
      status: 'dropped',
    });
    if (memberUpdateErrors?.length) {
      throw new Error(memberUpdateErrors[0].message);
    }
    memberMarkedDropped = true;

    const droppedAssignment = previousMap.get(memberUserId);
    if (droppedAssignment) {
      const { errors: deleteErrors } = await client.models.Assignment.delete({
        id: droppedAssignment.id,
      });
      if (deleteErrors?.length) {
        throw new Error(deleteErrors[0].message);
      }
      deletedDroppedAssignment = {
        id: droppedAssignment.id,
        santaId: droppedAssignment.santaId,
        gifteeId: droppedAssignment.gifteeId,
      };
    }

    const now = new Date().toISOString();
    for (const item of changed) {
      const { data: notif, errors: notifErrors } = await client.models.Notification.create({
        groupId,
        recipientId: item.santaId,
        type: 'giftee_changed',
        createdAt: now,
        read: false,
      });
      if (notifErrors?.length || !notif) {
        throw new Error(notifErrors?.[0]?.message ?? 'Failed to create notification.');
      }
      createdNotificationIds.push(notif.id);
    }
  } catch (err) {
    console.error('dropMember: failed, rolling back', {
      groupId,
      updatedCount: updatedAssignments.length,
    });
    await Promise.allSettled([
      ...createdNotificationIds.map((id) => client.models.Notification.delete({ id })),
      ...(deletedDroppedAssignment
        ? [
            client.models.Assignment.create({
              id: deletedDroppedAssignment.id,
              groupId,
              santaId: deletedDroppedAssignment.santaId,
              gifteeId: deletedDroppedAssignment.gifteeId,
            }),
          ]
        : []),
      ...(memberMarkedDropped
        ? [client.models.Member.update({ id: targetMember.id, status: 'active' })]
        : []),
      ...updatedAssignments.map((u) =>
        client.models.Assignment.update({ id: u.id, gifteeId: u.prevGifteeId })
      ),
    ]);
    throw new Error(
      err instanceof Error ? err.message : 'Failed to drop member. Please try again.'
    );
  }

  console.log('dropMember: completed', {
    groupId,
    changedCount: changed.length,
  });

  return {
    ok: true,
    changedCount: changed.length,
  };
};
