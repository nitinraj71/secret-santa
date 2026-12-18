import { getAmplifyDataClientConfig } from '@aws-amplify/backend/function/runtime';
import { env } from '$amplify/env/remove-exclusion';
import { Amplify } from 'aws-amplify';
import { generateClient } from 'aws-amplify/data';
import type { Schema } from '../resource';

const { resourceConfig, libraryOptions } = await getAmplifyDataClientConfig(env);
Amplify.configure(resourceConfig, libraryOptions);

const client = generateClient<Schema>();

export const handler: Schema['removeExclusion']['functionHandler'] = async (event) => {
  const identity = event.identity as { sub?: string } | null | undefined;
  const sub = identity?.sub;
  if (!sub) {
    throw new Error('Unauthorized: missing user identity.');
  }

  const groupId = event.arguments.groupId.trim();
  const exclusionId = event.arguments.exclusionId.trim();
  if (!groupId || !exclusionId) {
    throw new Error('Group ID and exclusion ID are required.');
  }

  const { data: group, errors: groupErrors } = await client.models.Group.get({ id: groupId });
  if (groupErrors?.length) {
    throw new Error(groupErrors[0].message);
  }
  if (!group) {
    throw new Error('Group not found.');
  }
  if (group.organizerId !== sub) {
    throw new Error('Only the group organizer can remove exclusions.');
  }
  if (group.status !== 'open') {
    throw new Error('Exclusions cannot be removed after the draw.');
  }

  const { data: existing, errors: getErrors } = await client.models.Exclusion.get({
    id: exclusionId,
  });
  if (getErrors?.length) {
    throw new Error(getErrors[0].message);
  }
  if (!existing || existing.groupId !== groupId) {
    throw new Error('Exclusion not found in this group.');
  }

  const { data: deleted, errors: deleteErrors } = await client.models.Exclusion.delete({
    id: exclusionId,
  });
  if (deleteErrors?.length || !deleted) {
    throw new Error(deleteErrors?.[0]?.message ?? 'Failed to remove exclusion.');
  }

  return deleted;
};
