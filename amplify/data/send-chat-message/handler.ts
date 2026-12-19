import { getAmplifyDataClientConfig } from '@aws-amplify/backend/function/runtime';
import { env } from '$amplify/env/send-chat-message';
import { Amplify } from 'aws-amplify';
import { generateClient } from 'aws-amplify/data';
import type { Schema } from '../resource';
import { validateMessageBody } from './message';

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

export const handler: Schema['sendChatMessage']['functionHandler'] = async (event) => {
  const identity = event.identity as { sub?: string } | null | undefined;
  const sub = identity?.sub;
  if (!sub) {
    throw new Error('Unauthorized: missing user identity.');
  }

  const groupId = event.arguments.groupId.trim();
  const asRole = event.arguments.asRole.trim();
  if (!groupId) {
    throw new Error('Group ID is required.');
  }
  if (asRole !== 'santa' && asRole !== 'giftee') {
    throw new Error('Role must be santa or giftee.');
  }

  const cleanBody = validateMessageBody(event.arguments.body);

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
  const callerMember = members.find((m) => m.userId === sub);
  if (!callerMember) {
    throw new Error('You are not a member of this group.');
  }
  if (callerMember.status !== 'active') {
    throw new Error("You've left this group.");
  }

  let recipientId: string | null = null;
  if (asRole === 'santa') {
    const { data: assignment, errors: assignErrors } = await client.models.Assignment.get({
      id: `${groupId}_${sub}`,
    });
    if (assignErrors?.length) throw new Error(assignErrors[0].message);
    if (!assignment) {
      throw new Error('You have no assignment in this group.');
    }
    recipientId = assignment.gifteeId;
  } else {
    const assignments = await listAllAssignments(groupId);
    const mySantaAssignment = assignments.find((a) => a.gifteeId === sub);
    if (!mySantaAssignment) {
      throw new Error('You have no Secret Santa in this group.');
    }
    recipientId = mySantaAssignment.santaId;
  }

  const recipientRole = asRole === 'santa' ? 'giftee' : 'santa';

  const { data: senderMsg, errors: senderErrors } = await client.models.ChatMessage.create({
    groupId,
    ownerId: sub,
    viewerRole: asRole,
    fromMe: true,
    body: cleanBody,
  });

  if (senderErrors?.length || !senderMsg) {
    throw new Error(senderErrors?.[0]?.message ?? 'Failed to send message.');
  }

  const { data: recipientMsg, errors: recipientErrors } =
    await client.models.ChatMessage.create({
      groupId,
      ownerId: recipientId,
      viewerRole: recipientRole,
      fromMe: false,
      body: cleanBody,
    });

  if (recipientErrors?.length || !recipientMsg) {
    console.error('sendChatMessage: second write failed, rolling back', {
      groupId,
    });
    await client.models.ChatMessage.delete({ id: senderMsg.id }).catch(() => {});
    throw new Error(recipientErrors?.[0]?.message ?? 'Failed to deliver message.');
  }

  console.log('sendChatMessage: sent', {
    groupId,
    messageCount: 2,
  });

  return { ok: true };
};
