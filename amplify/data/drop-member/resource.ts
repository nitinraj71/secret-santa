import { defineFunction } from '@aws-amplify/backend';

export const dropMember = defineFunction({
  name: 'drop-member',
  entry: './handler.ts',
  resourceGroupName: 'data',
  timeoutSeconds: 30,
});
