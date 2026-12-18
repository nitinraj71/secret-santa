import { getAmplifyDataClientConfig } from '@aws-amplify/backend/function/runtime';
import { env } from '$amplify/env/create-wishlist-item';
import { Amplify } from 'aws-amplify';
import { generateClient } from 'aws-amplify/data';
import type { Schema } from '../resource';

const { resourceConfig, libraryOptions } = await getAmplifyDataClientConfig(env);
Amplify.configure(resourceConfig, libraryOptions);

const client = generateClient<Schema>();

export const handler: Schema['addWishlistItem']['functionHandler'] = async (event) => {
  const identity = event.identity as { sub?: string } | null | undefined;
  const sub = identity?.sub;
  if (!sub) {
    throw new Error('Unauthorized: missing user identity.');
  }

  const groupId = event.arguments.groupId.trim();
  const title = event.arguments.title.trim();
  const note = event.arguments.note?.trim() || undefined;
  const link = event.arguments.link?.trim() || undefined;

  if (!groupId) throw new Error('Group ID is required.');
  if (!title) throw new Error('Item title is required.');
  if (title.length > 100) throw new Error('Title must be 100 characters or fewer.');
  if (note && note.length > 500) throw new Error('Note must be 500 characters or fewer.');
  if (link) {
    if (link.length > 500) throw new Error('Link must be 500 characters or fewer.');
    if (!link.startsWith('https://')) {
      throw new Error('Link must start with https://');
    }
  }

  const { data: members, errors: memberErrors } =
    await client.models.Member.listMemberByGroupId({ groupId });

  if (memberErrors?.length) {
    throw new Error(memberErrors[0].message);
  }

  const activeMember = (members ?? []).find(
    (m) => m.userId === sub && m.status === 'active'
  );
  if (!activeMember) {
    throw new Error('You must be an active member of this group to add wishlist items.');
  }

  const { data: item, errors: createErrors } = await client.models.WishlistItem.create({
    groupId,
    title,
    note,
    link,
    ownerId: sub,
  });

  if (createErrors?.length || !item) {
    throw new Error(createErrors?.[0]?.message ?? 'Failed to create wishlist item.');
  }

  return item;
};
