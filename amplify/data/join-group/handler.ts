import { getAmplifyDataClientConfig } from '@aws-amplify/backend/function/runtime';
import { env } from '$amplify/env/join-group';
import { Amplify } from 'aws-amplify';
import { generateClient } from 'aws-amplify/data';
import type { Schema } from '../resource';

const { resourceConfig, libraryOptions } = await getAmplifyDataClientConfig(env);
Amplify.configure(resourceConfig, libraryOptions);

const client = generateClient<Schema>();

export const handler: Schema['joinSantaGroup']['functionHandler'] = async (event) => {
  const identity = event.identity as { sub?: string } | null | undefined;
  const sub = identity?.sub;
  if (!sub) {
    throw new Error('Unauthorized: missing user identity.');
  }

  const normalizedCode = event.arguments.inviteCode.trim().toUpperCase();
  const displayName = event.arguments.displayName.trim();

  if (!normalizedCode) throw new Error('Invite code is required.');
  if (!displayName) throw new Error('Your display name is required.');

  const { data: groups, errors: lookupErrors } =
    await client.models.Group.listGroupByInviteCode({
      inviteCode: normalizedCode,
    });

  if (lookupErrors?.length) {
    throw new Error(lookupErrors[0].message);
  }

  const group = groups?.[0];
  if (!group) {
    throw new Error('Invalid invite code. Please check the code and try again.');
  }

  if (group.status !== 'open') {
    throw new Error('This group is no longer open for joining.');
  }

  const currentMemberIds = (group.memberIds ?? []).filter(
    (id: string | null | undefined): id is string => Boolean(id)
  );
  if (currentMemberIds.includes(sub)) {
    return group;
  }

  const updatedMemberIds = [...currentMemberIds, sub];

  const { data: updatedGroup, errors: updateGroupErrors } = await client.models.Group.update({
    id: group.id,
    memberIds: updatedMemberIds,
  });

  if (updateGroupErrors?.length || !updatedGroup) {
    throw new Error(updateGroupErrors?.[0]?.message ?? 'Failed to update group members.');
  }

  const { data: existingMembers, errors: listMembersErrors } =
    await client.models.Member.listMemberByGroupId({
      groupId: group.id,
    });

  if (listMembersErrors?.length) {
    throw new Error(listMembersErrors[0].message);
  }

  await Promise.all(
    (existingMembers ?? []).map((member) =>
      client.models.Member.update({
        id: member.id,
        groupMemberIds: updatedMemberIds,
      })
    )
  );

  const { errors: createMemberErrors } = await client.models.Member.create({
    groupId: group.id,
    userId: sub,
    displayName,
    role: 'member',
    status: 'active',
    groupMemberIds: updatedMemberIds,
  });

  if (createMemberErrors?.length) {
    throw new Error(createMemberErrors[0].message);
  }

  return updatedGroup;
};
