import { getAmplifyDataClientConfig } from '@aws-amplify/backend/function/runtime';
import { env } from '$amplify/env/get-gift-progress';
import { Amplify } from 'aws-amplify';
import { generateClient } from 'aws-amplify/data';
import type { Schema } from '../resource';
import { computeGiftProgress } from './progress';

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

async function listAllGiftStatuses(groupId: string) {
  const all: Schema['GiftStatus']['type'][] = [];
  let nextToken: string | null | undefined = undefined;
  do {
    const res: {
      data?: Schema['GiftStatus']['type'][];
      errors?: { message: string }[];
      nextToken?: string | null;
    } = await client.models.GiftStatus.listGiftStatusByGroupId({ groupId }, { nextToken });
    if (res.errors?.length) throw new Error(res.errors[0].message);
    all.push(...(res.data ?? []));
    nextToken = res.nextToken;
  } while (nextToken);
  return all;
}

export const handler: Schema['getGiftProgress']['functionHandler'] = async (event) => {
  const identity = event.identity as { sub?: string } | null | undefined;
  const sub = identity?.sub;
  if (!sub) {
    throw new Error('Unauthorized: missing user identity.');
  }

  const groupId = event.arguments.groupId.trim();
  if (!groupId) {
    throw new Error('Group ID is required.');
  }

  const { data: group, errors: groupErrors } = await client.models.Group.get({ id: groupId });
  if (groupErrors?.length) {
    throw new Error(groupErrors[0].message);
  }
  if (!group) {
    throw new Error('Group not found.');
  }
  if (group.organizerId !== sub) {
    throw new Error('Only the organizer can see progress.');
  }
  if (group.status !== 'drawn') {
    throw new Error("The draw hasn't been done yet.");
  }

  const [members, assignments, statusRows] = await Promise.all([
    listAllMembers(groupId),
    listAllAssignments(groupId),
    listAllGiftStatuses(groupId),
  ]);

  const activeUserIds = new Set(
    members.filter((m) => m.status === 'active').map((m) => m.userId)
  );
  const activeSantaIds = assignments
    .filter((a) => activeUserIds.has(a.santaId))
    .map((a) => a.santaId);

  const progress = computeGiftProgress(
    activeSantaIds,
    statusRows.map((r) => ({ ownerId: r.ownerId, status: r.status }))
  );

  console.log('getGiftProgress: computed', {
    groupId,
    total: progress.total,
    bought: progress.bought,
    wrapped: progress.wrapped,
    delivered: progress.delivered,
  });

  return progress;
};
