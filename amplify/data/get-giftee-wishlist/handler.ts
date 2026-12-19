import { getAmplifyDataClientConfig } from '@aws-amplify/backend/function/runtime';
import { env } from '$amplify/env/get-giftee-wishlist';
import { Amplify } from 'aws-amplify';
import { generateClient } from 'aws-amplify/data';
import type { Schema } from '../resource';

const { resourceConfig, libraryOptions } = await getAmplifyDataClientConfig(env);
Amplify.configure(resourceConfig, libraryOptions);

const client = generateClient<Schema>();

function sanitizeHttpsLink(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed.startsWith('https://')) return null;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' ? trimmed : null;
  } catch {
    return null;
  }
}

async function listAllMembers(groupId: string) {
  const all: Schema['Member']['type'][] = [];
  let nextToken: string | null | undefined = undefined;
  do {
    const res: {
      data?: Schema['Member']['type'][];
      errors?: { message: string }[];
      nextToken?: string | null;
    } = await client.models.Member.listMemberByGroupId({ groupId }, { nextToken });
    if (res.errors?.length) {
      throw new Error(res.errors[0].message);
    }
    all.push(...(res.data ?? []));
    nextToken = res.nextToken;
  } while (nextToken);
  return all;
}

async function listAllWishlistItems(groupId: string) {
  const all: Schema['WishlistItem']['type'][] = [];
  let nextToken: string | null | undefined = undefined;
  do {
    const res: {
      data?: Schema['WishlistItem']['type'][];
      errors?: { message: string }[];
      nextToken?: string | null;
    } = await client.models.WishlistItem.listWishlistItemByGroupId(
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

export const handler: Schema['getGifteeWishlist']['functionHandler'] = async (event) => {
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
  if (!group || !(group.memberIds ?? []).includes(sub)) {
    throw new Error('You are not a member of this group.');
  }
  if (group.status !== 'drawn') {
    throw new Error("The draw hasn't been done yet.");
  }

  const { data: assignment, errors: assignmentErrors } = await client.models.Assignment.get({
    id: `${groupId}_${sub}`,
  });
  if (assignmentErrors?.length) {
    throw new Error(assignmentErrors[0].message);
  }
  if (!assignment) {
    throw new Error('You have no assignment in this group.');
  }

  const members = await listAllMembers(groupId);
  const gifteeMember = members.find((m) => m.userId === assignment.gifteeId);
  if (!gifteeMember) {
    throw new Error("Your giftee's details couldn't be found.");
  }

  const allItems = await listAllWishlistItems(groupId);
  const gifteeItems = allItems
    .filter((item) => item.ownerId === assignment.gifteeId)
    .map((item) => ({
      id: item.id,
      title: item.title,
      note: item.note ?? null,
      link: sanitizeHttpsLink(item.link),
    }));

  console.log('getGifteeWishlist: loaded', {
    groupId,
    itemCount: gifteeItems.length,
  });

  return {
    gifteeDisplayName: gifteeMember.displayName,
    budget: group.budget,
    exchangeDate: group.exchangeDate,
    items: gifteeItems,
  };
};
