import { defineFunction } from '@aws-amplify/backend';

export const getGifteeWishlist = defineFunction({
  name: 'get-giftee-wishlist',
  entry: './handler.ts',
  resourceGroupName: 'data',
  timeoutSeconds: 15,
});
