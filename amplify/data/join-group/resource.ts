import { defineFunction } from '@aws-amplify/backend';

export const joinGroup = defineFunction({
  name: 'join-group',
  entry: './handler.ts',
  resourceGroupName: 'data',
});
