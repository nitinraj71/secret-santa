import { getAmplifyDataClientConfig } from '@aws-amplify/backend/function/runtime';
import { env } from '$amplify/env/create-group';
import { Amplify } from 'aws-amplify';
import { generateClient } from 'aws-amplify/data';
import type { Schema } from '../resource';

const { resourceConfig, libraryOptions } = await getAmplifyDataClientConfig(env);
Amplify.configure(resourceConfig, libraryOptions);

const client = generateClient<Schema>();

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function generateInviteCode(length = 6): string {
  let code = '';
  for (let i = 0; i < length; i++) {
    code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  }
  return code;
}

export const handler: Schema['createSantaGroup']['functionHandler'] = async (event) => {
  const identity = event.identity as { sub?: string } | null | undefined;
  const sub = identity?.sub;
  if (!sub) {
    throw new Error('Unauthorized: missing user identity.');
  }

  const name = event.arguments.name.trim();
  const displayName = event.arguments.displayName.trim();
  const exchangeDate = event.arguments.exchangeDate.trim();
  const budget = event.arguments.budget;

  if (!name) throw new Error('Group name is required.');
  if (!displayName) throw new Error('Your display name is required.');
  if (!exchangeDate) throw new Error('Exchange date is required.');
  if (!(budget > 0)) throw new Error('Budget must be greater than 0.');

  let inviteCode = '';
  for (let attempt = 0; attempt < 5; attempt++) {
    const candidate = generateInviteCode();
    const { data: existing, errors } = await client.models.Group.listGroupByInviteCode({
      inviteCode: candidate,
    });
    if (errors?.length) {
      throw new Error(errors[0].message);
    }
    if (!existing || existing.length === 0) {
      inviteCode = candidate;
      break;
    }
  }

  if (!inviteCode) {
    throw new Error('Could not generate a unique invite code. Please try again.');
  }

  const { data: group, errors: groupErrors } = await client.models.Group.create({
    name,
    budget,
    exchangeDate,
    inviteCode,
    organizerId: sub,
    status: 'open',
    memberIds: [sub],
  });

  if (groupErrors?.length || !group) {
    throw new Error(groupErrors?.[0]?.message ?? 'Failed to create group.');
  }

  const { errors: memberErrors } = await client.models.Member.create({
    groupId: group.id,
    userId: sub,
    displayName,
    role: 'organizer',
    status: 'active',
    groupMemberIds: [sub],
  });

  if (memberErrors?.length) {
    throw new Error(memberErrors[0].message);
  }

  return group;
};
