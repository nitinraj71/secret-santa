import { getAmplifyDataClientConfig } from '@aws-amplify/backend/function/runtime';
import { env } from '$amplify/env/create-exclusion';
import { Amplify } from 'aws-amplify';
import { generateClient } from 'aws-amplify/data';
import type { Schema } from '../resource';

const { resourceConfig, libraryOptions } = await getAmplifyDataClientConfig(env);
Amplify.configure(resourceConfig, libraryOptions);

const client = generateClient<Schema>();

export const handler: Schema['addExclusion']['functionHandler'] = async (event) => {
  const identity = event.identity as { sub?: string } | null | undefined;
  const sub = identity?.sub;
  if (!sub) {
    throw new Error('Unauthorized: missing user identity.');
  }

  const groupId = event.arguments.groupId.trim();
  const memberAId = event.arguments.memberAId.trim();
  const memberBId = event.arguments.memberBId.trim();

  if (!groupId || !memberAId || !memberBId) {
    throw new Error('Group ID and both member IDs are required.');
  }
  if (memberAId === memberBId) {
    throw new Error('Please select two different members.');
  }

  const { data: group, errors: groupErrors } = await client.models.Group.get({ id: groupId });
  if (groupErrors?.length) {
    throw new Error(groupErrors[0].message);
  }
  if (!group) {
    throw new Error('Group not found.');
  }
  if (group.organizerId !== sub) {
    throw new Error('Only the group organizer can add exclusions.');
  }
  if (group.status !== 'open') {
    throw new Error('Exclusions cannot be added after the draw.');
  }

  const { data: members, errors: memberErrors } =
    await client.models.Member.listMemberByGroupId({ groupId });
  if (memberErrors?.length) {
    throw new Error(memberErrors[0].message);
  }

  const activeUserIds = new Set(
    (members ?? []).filter((m) => m.status === 'active').map((m) => m.userId)
  );
  if (!activeUserIds.has(memberAId) || !activeUserIds.has(memberBId)) {
    throw new Error('Both members must be active members of this group.');
  }

  const { data: existing, errors: listErrors } =
    await client.models.Exclusion.listExclusionByGroupId({ groupId });
  if (listErrors?.length) {
    throw new Error(listErrors[0].message);
  }

  const duplicate = (existing ?? []).some(
    (ex) =>
      (ex.memberAId === memberAId && ex.memberBId === memberBId) ||
      (ex.memberAId === memberBId && ex.memberBId === memberAId)
  );
  if (duplicate) {
    throw new Error('This exclusion pair already exists.');
  }

  const { data: exclusion, errors: createErrors } = await client.models.Exclusion.create({
    groupId,
    organizerId: sub,
    memberAId,
    memberBId,
  });

  if (createErrors?.length || !exclusion) {
    throw new Error(createErrors?.[0]?.message ?? 'Failed to create exclusion.');
  }

  return exclusion;
};
