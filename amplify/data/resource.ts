import { type ClientSchema, a, defineData } from '@aws-amplify/backend';
import { createGroup } from './create-group/resource';
import { joinGroup } from './join-group/resource';
import { createWishlistItem } from './create-wishlist-item/resource';
import { createExclusion } from './create-exclusion/resource';
import { removeExclusion } from './remove-exclusion/resource';
import { runDraw } from './run-draw/resource';
import { getGifteeWishlist } from './get-giftee-wishlist/resource';
import { dropMember } from './drop-member/resource';
import { suggestGifts } from './suggest-gifts/resource';
import { sendChatMessage } from './send-chat-message/resource';
import { setGiftStatus } from './set-gift-status/resource';
import { getGiftProgress } from './get-gift-progress/resource';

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
      allow.ownerDefinedIn('organizerId').identityClaim('sub').to(['read']),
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
      groupId: a
        .id()
        .required()
        .authorization((allow) => [
          allow.ownerDefinedIn('santaId').identityClaim('sub').to(['read']),
        ]),
      santaId: a
        .string()
        .required()
        .authorization((allow) => [
          allow.ownerDefinedIn('santaId').identityClaim('sub').to(['read']),
        ]),
      gifteeId: a
        .string()
        .required()
        .authorization((allow) => [
          allow.ownerDefinedIn('santaId').identityClaim('sub').to(['read']),
        ]),
    })
    .secondaryIndexes((index) => [index('groupId')])
    .authorization((allow) => [
      // Read-only by the Santa; no client can create, update, or delete.
      allow.ownerDefinedIn('santaId').identityClaim('sub').to(['read']),
    ]),

  Notification: a
    .model({
      groupId: a
        .id()
        .required()
        .authorization((allow) => [
          allow.ownerDefinedIn('recipientId').identityClaim('sub').to(['read', 'delete']),
        ]),
      recipientId: a
        .string()
        .required()
        .authorization((allow) => [
          allow.ownerDefinedIn('recipientId').identityClaim('sub').to(['read', 'delete']),
        ]),
      type: a
        .string()
        .required()
        .authorization((allow) => [
          allow.ownerDefinedIn('recipientId').identityClaim('sub').to(['read', 'delete']),
        ]),
      createdAt: a
        .string()
        .required()
        .authorization((allow) => [
          allow.ownerDefinedIn('recipientId').identityClaim('sub').to(['read', 'delete']),
        ]),
      read: a.boolean().required(),
    })
    .secondaryIndexes((index) => [index('groupId')])
    .authorization((allow) => [
      allow.ownerDefinedIn('recipientId').identityClaim('sub').to(['read', 'update', 'delete']),
    ]),

  ChatMessage: a
    .model({
      groupId: a.id().required(),
      ownerId: a.string().required(),
      viewerRole: a.string().required(),
      fromMe: a.boolean().required(),
      body: a.string().required(),
    })
    .secondaryIndexes((index) => [index('groupId')])
    .authorization((allow) => [
      // Strictly private to the owner; clients cannot create, update, or delete.
      allow.ownerDefinedIn('ownerId').identityClaim('sub').to(['read']),
    ]),

  SendChatResult: a.customType({
    ok: a.boolean().required(),
  }),

  GiftStatus: a
    .model({
      groupId: a.id().required(),
      ownerId: a.string().required(),
      status: a.string().required(),
    })
    .secondaryIndexes((index) => [index('groupId')])
    .authorization((allow) => [
      // Read-only by the Santa; clients cannot create, update, or delete.
      allow.ownerDefinedIn('ownerId').identityClaim('sub').to(['read']),
    ]),

  SetGiftStatusResult: a.customType({
    ok: a.boolean().required(),
  }),

  GiftProgressResult: a.customType({
    total: a.integer().required(),
    notStarted: a.integer().required(),
    bought: a.integer().required(),
    wrapped: a.integer().required(),
    delivered: a.integer().required(),
  }),

  DrawResult: a.customType({
    ok: a.boolean().required(),
    memberCount: a.integer().required(),
  }),

  DropResult: a.customType({
    ok: a.boolean().required(),
    changedCount: a.integer().required(),
  }),

  GifteeWishlistItem: a.customType({
    id: a.id().required(),
    title: a.string().required(),
    note: a.string(),
    link: a.string(),
  }),

  GifteeWishlistResult: a.customType({
    gifteeDisplayName: a.string().required(),
    budget: a.float().required(),
    exchangeDate: a.string().required(),
    items: a.ref('GifteeWishlistItem').array().required(),
  }),

  GiftIdea: a.customType({
    title: a.string().required(),
    reason: a.string().required(),
    searchUrl: a.string().required(),
  }),

  SuggestGiftsResult: a.customType({
    isGeneral: a.boolean().required(),
    ideas: a.ref('GiftIdea').array().required(),
  }),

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

  removeExclusion: a
    .mutation()
    .arguments({
      groupId: a.id().required(),
      exclusionId: a.id().required(),
    })
    .returns(a.ref('Exclusion'))
    .authorization((allow) => [allow.authenticated()])
    .handler(a.handler.function(removeExclusion)),

  runDraw: a
    .mutation()
    .arguments({
      groupId: a.id().required(),
    })
    .returns(a.ref('DrawResult'))
    .authorization((allow) => [allow.authenticated()])
    .handler(a.handler.function(runDraw)),

  getGifteeWishlist: a
    .query()
    .arguments({
      groupId: a.id().required(),
    })
    .returns(a.ref('GifteeWishlistResult'))
    .authorization((allow) => [allow.authenticated()])
    .handler(a.handler.function(getGifteeWishlist)),

  dropMember: a
    .mutation()
    .arguments({
      groupId: a.id().required(),
      memberUserId: a.string().required(),
    })
    .returns(a.ref('DropResult'))
    .authorization((allow) => [allow.authenticated()])
    .handler(a.handler.function(dropMember)),

  suggestGifts: a
    .query()
    .arguments({
      groupId: a.id().required(),
    })
    .returns(a.ref('SuggestGiftsResult'))
    .authorization((allow) => [allow.authenticated()])
    .handler(a.handler.function(suggestGifts)),

  sendChatMessage: a
    .mutation()
    .arguments({
      groupId: a.id().required(),
      asRole: a.string().required(),
      body: a.string().required(),
    })
    .returns(a.ref('SendChatResult'))
    .authorization((allow) => [allow.authenticated()])
    .handler(a.handler.function(sendChatMessage)),

  setGiftStatus: a
    .mutation()
    .arguments({
      groupId: a.id().required(),
      status: a.string().required(),
    })
    .returns(a.ref('SetGiftStatusResult'))
    .authorization((allow) => [allow.authenticated()])
    .handler(a.handler.function(setGiftStatus)),

  getGiftProgress: a
    .query()
    .arguments({
      groupId: a.id().required(),
    })
    .returns(a.ref('GiftProgressResult'))
    .authorization((allow) => [allow.authenticated()])
    .handler(a.handler.function(getGiftProgress)),
}).authorization((allow) => [
  allow.resource(createGroup),
  allow.resource(joinGroup),
  allow.resource(createWishlistItem),
  allow.resource(createExclusion),
  allow.resource(removeExclusion),
  allow.resource(runDraw),
  allow.resource(getGifteeWishlist),
  allow.resource(dropMember),
  allow.resource(suggestGifts),
  allow.resource(sendChatMessage),
  allow.resource(setGiftStatus),
  allow.resource(getGiftProgress),
]);

export type Schema = ClientSchema<typeof schema>;

export const data = defineData({
  schema,
  authorizationModes: {
    defaultAuthorizationMode: 'userPool',
  },
});
