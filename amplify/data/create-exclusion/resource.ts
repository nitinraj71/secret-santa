import { defineFunction } from '@aws-amplify/backend';

export const createExclusion = defineFunction({
  name: 'create-exclusion',
  entry: './handler.ts',
  resourceGroupName: 'data',
});
