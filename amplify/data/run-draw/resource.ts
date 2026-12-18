import { defineFunction } from '@aws-amplify/backend';

export const runDraw = defineFunction({
  name: 'run-draw',
  entry: './handler.ts',
  resourceGroupName: 'data',
  timeoutSeconds: 30,
});
