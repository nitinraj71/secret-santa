import { type ClientSchema, a, defineData } from '@aws-amplify/backend';
import { createGroup } from './create-group/resource';
import { joinGroup } from './join-group/resource';
import { createWishlistItem } from './create-wishlist-item/resource';
import { createExclusion } from './create-exclusion/resource';

const schema = a.schema({
  Group: a
    .model({
      name: a.string().required(),
      budget: a.float().required(),
      exchangeDate: a.string().required(),
      inviteCode: a.string().required(),
      organizerId: a.string().required(),
      status: a.enum(['open', 'drawn']),
      memberIds: a.string().array().required(),
    })
    .secondaryIndexes((index) => [index('inviteCode')])
    .authorization((allow) => [
      allow.ownersDefinedIn('memberIds').identityClaim('sub').to(['read']),
      allow.ownerDefinedIn('organizerId').identityClaim('sub').to(['read']),
    ]),

  Member: a
    .model({
      groupId: a.id().required(),
      userId: a.string().required(),
      displayName: a.string().required(),
      role: a.enum(['organizer', 'member']),
      status: a.enum(['active', 'dropped']),
      groupMemberIds: a.string().array().required(),
    })
    .secondaryIndexes((index) => [index('groupId')])
    .authorization((allow) => [
      allow.ownersDefinedIn('groupMemberIds').identityClaim('sub').to(['read']),
      allow.ownerDefinedIn('userId').identityClaim('sub').to(['read']),
    ]),

  // Feature 4 draw Lambda must only use exclusions whose organizerId equals the group's organizerId.
  Exclusion: a
    .model({
      groupId: a.id().required(),
      organizerId: a
        .string()
        .required()
        .authorization((allow) => [
          allow.ownerDefinedIn('organizerId').identityClaim('sub').to(['read', 'delete']),
        ]),
      memberAId: a.id().required(),
      memberBId: a.id().required(),
    })
    .secondaryIndexes((index) => [index('groupId')])
    .authorization((allow) => [
      allow.ownerDefinedIn('organizerId').identityClaim('sub').to(['read', 'delete']),
    ]),

  WishlistItem: a
    .model({
      groupId: a
        .id()
        .required()
        .authorization((allow) => [
          allow.ownerDefinedIn('ownerId').identityClaim('sub').to(['read', 'delete']),
        ]),
      title: a.string().required(),
      note: a.string(),
      link: a.string(),
      ownerId: a
        .string()
        .required()
        .authorization((allow) => [
          allow.ownerDefinedIn('ownerId').identityClaim('sub').to(['read', 'delete']),
        ]),
    })
    .secondaryIndexes((index) => [index('groupId')])
    .authorization((allow) => [
      // Strictly private to the owner; Feature 5 will add allow.resource(getGifteeWishlist) at schema level.
      allow.ownerDefinedIn('ownerId').identityClaim('sub').to(['read', 'update', 'delete']),
    ]),

  Assignment: a
    .model({
      groupId: a.id().required(),
      santaId: a.string().required(),
      gifteeId: a.string().required(),
    })
    .disableOperations(['mutations'])
    .authorization((allow) => [
      // Read-only by the Santa; no client can create, update, or delete.
      // Feature 4 will add allow.resource(drawFunction) here.
      allow.ownerDefinedIn('santaId').identityClaim('sub').to(['read']),
    ]),

  createSantaGroup: a
    .mutation()
    .arguments({
      name: a.string().required(),
      budget: a.float().required(),
      exchangeDate: a.string().required(),
      displayName: a.string().required(),
    })
    .returns(a.ref('Group'))
    .authorization((allow) => [allow.authenticated()])
    .handler(a.handler.function(createGroup)),

  joinSantaGroup: a
    .mutation()
    .arguments({
      inviteCode: a.string().required(),
      displayName: a.string().required(),
    })
    .returns(a.ref('Group'))
    .authorization((allow) => [allow.authenticated()])
    .handler(a.handler.function(joinGroup)),

  addWishlistItem: a
    .mutation()
    .arguments({
      groupId: a.id().required(),
      title: a.string().required(),
      note: a.string(),
      link: a.string(),
    })
    .returns(a.ref('WishlistItem'))
    .authorization((allow) => [allow.authenticated()])
    .handler(a.handler.function(createWishlistItem)),

  addExclusion: a
    .mutation()
    .arguments({
      groupId: a.id().required(),
      memberAId: a.id().required(),
      memberBId: a.id().required(),
    })
    .returns(a.ref('Exclusion'))
    .authorization((allow) => [allow.authenticated()])
    .handler(a.handler.function(createExclusion)),
}).authorization((allow) => [
  allow.resource(createGroup),
  allow.resource(joinGroup),
  allow.resource(createWishlistItem),
  allow.resource(createExclusion),
]);

export type Schema = ClientSchema<typeof schema>;

export const data = defineData({
  schema,
  authorizationModes: {
    defaultAuthorizationMode: 'userPool',
  },
});
