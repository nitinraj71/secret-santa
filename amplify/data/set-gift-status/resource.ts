import { defineFunction } from '@aws-amplify/backend';

export const setGiftStatus = defineFunction({
  name: 'set-gift-status',
  entry: './handler.ts',
  resourceGroupName: 'data',
  timeoutSeconds: 15,
});
