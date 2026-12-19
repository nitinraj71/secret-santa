import { getAmplifyDataClientConfig } from '@aws-amplify/backend/function/runtime';
import { env } from '$amplify/env/set-gift-status';
import { Amplify } from 'aws-amplify';
import { generateClient } from 'aws-amplify/data';
import type { Schema } from '../resource';
import { isValidGiftStatus } from '../get-gift-progress/progress';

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

export const handler: Schema['setGiftStatus']['functionHandler'] = async (event) => {
  const identity = event.identity as { sub?: string } | null | undefined;
  const sub = identity?.sub;
  if (!sub) {
    throw new Error('Unauthorized: missing user identity.');
  }

  const groupId = event.arguments.groupId.trim();
  const status = event.arguments.status.trim();
  if (!groupId) {
    throw new Error('Group ID is required.');
  }
  if (!isValidGiftStatus(status)) {
    throw new Error('Invalid gift status.');
  }

  const { data: group, errors: groupErrors } = await client.models.Group.get({ id: groupId });
  if (groupErrors?.length) {
    throw new Error(groupErrors[0].message);
  }
  if (!group || !(group.memberIds ?? []).includes(sub)) {
    throw new Error('You are not a member of this group.');
  }
  if (group.status !== 'drawn') {
    throw new Error("The draw hasn't been done yet.");
  }

  const members = await listAllMembers(groupId);
  const activeMember = members.find((m) => m.userId === sub && m.status === 'active');
  if (!activeMember) {
    throw new Error('You must be an active member of this group.');
  }

  const deterministicId = `${groupId}_${sub}`;
  const { data: assignment, errors: assignErrors } = await client.models.Assignment.get({
    id: deterministicId,
  });
  if (assignErrors?.length) {
    throw new Error(assignErrors[0].message);
  }
  if (!assignment) {
    throw new Error('You have no assignment in this group.');
  }

  const { data: existing, errors: getErrors } = await client.models.GiftStatus.get({
    id: deterministicId,
  });
  if (getErrors?.length) {
    throw new Error(getErrors[0].message);
  }

  if (existing) {
    const { errors: updateErrors } = await client.models.GiftStatus.update({
      id: deterministicId,
      status,
    });
    if (updateErrors?.length) {
      throw new Error(updateErrors[0].message);
    }
  } else {
    const { errors: createErrors } = await client.models.GiftStatus.create({
      id: deterministicId,
      groupId,
      ownerId: sub,
      status,
    });
    if (createErrors?.length) {
      throw new Error(createErrors[0].message);
    }
  }

  console.log('setGiftStatus: updated', { groupId });

  return { ok: true };
};
