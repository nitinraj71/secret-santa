import { type ClientSchema, a, defineData } from '@aws-amplify/backend';
import { createGroup } from './create-group/resource';
import { joinGroup } from './join-group/resource';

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

  Exclusion: a
    .model({
      groupId: a.id().required(),
      organizerId: a.string().required(),
      memberAId: a.id().required(),
      memberBId: a.id().required(),
    })
    .secondaryIndexes((index) => [index('groupId')])
    .authorization((allow) => [
      allow.ownerDefinedIn('organizerId').identityClaim('sub'),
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
}).authorization((allow) => [
  allow.resource(createGroup),
  allow.resource(joinGroup),
]);

export type Schema = ClientSchema<typeof schema>;

export const data = defineData({
  schema,
  authorizationModes: {
    defaultAuthorizationMode: 'userPool',
  },
});
