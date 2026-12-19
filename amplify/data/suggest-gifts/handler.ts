import { getAmplifyDataClientConfig } from '@aws-amplify/backend/function/runtime';
import { env } from '$amplify/env/suggest-gifts';
import { Amplify } from 'aws-amplify';
import { generateClient } from 'aws-amplify/data';
import type { Schema } from '../resource';
import { buildAmazonSearchUrl, suggestGiftIdeas } from './ideas';

const { resourceConfig, libraryOptions } = await getAmplifyDataClientConfig(env);
Amplify.configure(resourceConfig, libraryOptions);

const client = generateClient<Schema>();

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

export const handler: Schema['suggestGifts']['functionHandler'] = async (event) => {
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

  const allItems = await listAllWishlistItems(groupId);
  const wishlistTitles = allItems
    .filter((item) => item.ownerId === assignment.gifteeId)
    .map((item) => item.title);

  // Future external model provider could be plugged in here behind a config flag.
  const result = suggestGiftIdeas(wishlistTitles, group.budget);
  const ideas = result.ideas.map((idea) => ({
    title: idea.title,
    reason: idea.reason,
    searchUrl: buildAmazonSearchUrl(idea.title),
  }));

  console.log('suggestGifts: generated', {
    groupId,
    wishlistCount: wishlistTitles.length,
    ideaCount: ideas.length,
    isGeneral: result.isGeneral,
  });

  return {
    isGeneral: result.isGeneral,
    ideas,
  };
};
