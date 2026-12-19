import { defineFunction } from '@aws-amplify/backend';

export const sendChatMessage = defineFunction({
  name: 'send-chat-message',
  entry: './handler.ts',
  resourceGroupName: 'data',
  timeoutSeconds: 15,
});
