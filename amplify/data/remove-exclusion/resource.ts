import { defineFunction } from '@aws-amplify/backend';

export const removeExclusion = defineFunction({
  name: 'remove-exclusion',
  entry: './handler.ts',
  resourceGroupName: 'data',
});
