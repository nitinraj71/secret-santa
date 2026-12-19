import { defineFunction } from '@aws-amplify/backend';

export const suggestGifts = defineFunction({
  name: 'suggest-gifts',
  entry: './handler.ts',
  resourceGroupName: 'data',
  timeoutSeconds: 15,
});
