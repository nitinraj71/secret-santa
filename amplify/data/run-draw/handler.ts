import { getAmplifyDataClientConfig } from '@aws-amplify/backend/function/runtime';
import { env } from '$amplify/env/run-draw';
import { Amplify } from 'aws-amplify';
import { generateClient } from 'aws-amplify/data';
import type { Schema } from '../resource';
import { computeDraw } from './draw';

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
    } = await client.models.Member.listMemberByGroupId(
      { groupId },
      { nextToken }
    );
    if (res.errors?.length) {
      throw new Error(res.errors[0].message);
    }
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
    } = await client.models.Exclusion.listExclusionByGroupId(
      { groupId },
      { nextToken }
    );
    if (res.errors?.length) {
      throw new Error(res.errors[0].message);
    }
    all.push(...(res.data ?? []));
    nextToken = res.nextToken;
  } while (nextToken);
  return all;
}

export const handler: Schema['runDraw']['functionHandler'] = async (event) => {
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
    throw new Error('Only the organizer can run the draw.');
  }
  if (group.status !== 'open') {
    throw new Error('The draw has already been done.');
  }

  const allMembers = await listAllMembers(groupId);
  const activeMembers = allMembers.filter((m) => m.status === 'active');
  if (activeMembers.length < 3) {
    throw new Error('You need at least 3 members.');
  }

  const activeUserIds = new Set(activeMembers.map((m) => m.userId));
  const allExclusions = await listAllExclusions(groupId);
  const validExclusions = allExclusions.filter(
    (ex) =>
      ex.organizerId === group.organizerId &&
      activeUserIds.has(ex.memberAId) &&
      activeUserIds.has(ex.memberBId)
  );

  console.log('runDraw: starting', {
    groupId,
    activeMemberCount: activeMembers.length,
    exclusionCount: validExclusions.length,
  });

  const pairings = computeDraw(
    activeMembers.map((m) => ({
      userId: m.userId,
      displayName: m.displayName,
    })),
    validExclusions.map((ex) => ({
      memberAId: ex.memberAId,
      memberBId: ex.memberBId,
    }))
  );

  const writtenIds: string[] = [];
  try {
    for (const pairing of pairings) {
      const id = `${groupId}_${pairing.santaId}`;
      const { data, errors } = await client.models.Assignment.create({
        id,
        groupId,
        santaId: pairing.santaId,
        gifteeId: pairing.gifteeId,
      });
      if (errors?.length || !data) {
        throw new Error(errors?.[0]?.message ?? 'Failed to write assignment.');
      }
      writtenIds.push(data.id);
    }

    const { errors: updateErrors } = await client.models.Group.update({
      id: groupId,
      status: 'drawn',
    });
    if (updateErrors?.length) {
      throw new Error(updateErrors[0].message);
    }
  } catch (err) {
    console.error('runDraw: failed, rolling back', {
      groupId,
      writtenCount: writtenIds.length,
    });
    await Promise.allSettled(
      writtenIds.map((id) => client.models.Assignment.delete({ id }))
    );
    throw new Error(
      err instanceof Error ? err.message : 'Draw failed. Please try again.'
    );
  }

  console.log('runDraw: completed', {
    groupId,
    memberCount: activeMembers.length,
  });

  return {
    ok: true,
    memberCount: activeMembers.length,
  };
};
