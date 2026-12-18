import { defineFunction } from '@aws-amplify/backend';

export const createWishlistItem = defineFunction({
  name: 'create-wishlist-item',
  entry: './handler.ts',
  resourceGroupName: 'data',
});
