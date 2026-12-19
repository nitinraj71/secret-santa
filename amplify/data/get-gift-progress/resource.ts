import { defineFunction } from '@aws-amplify/backend';

export const getGiftProgress = defineFunction({
  name: 'get-gift-progress',
  entry: './handler.ts',
  resourceGroupName: 'data',
  timeoutSeconds: 15,
});
