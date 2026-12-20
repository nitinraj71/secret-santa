# Secret Santa, Sorted — Project Context

## Region & Environment
- **AWS Region:** `ap-southeast-2` (account SCP blocks the earlier `us-east-1` setup; keep everything in `ap-southeast-2`).
- **Stack:** Next.js 16 (App Router, TypeScript, Tailwind CSS) + AWS Amplify Gen 2 (`defineAuth`, `defineData`, `defineFunction`), configured with `amplify_outputs.json` and `ssr: true`.
- **Sandbox command:** `npx ampx sandbox --profile santa`

## Roadmap Status
- **Features 1–10B:** Done (Email Auth, Groups/Members/Exclusions, Private Wishlist, Constrained Derangement Draw, Reveal Screen, Dropout Re-draw, Amazon Links, Rule-Based Gift Idea Suggester, Anonymous Chat, Reveal Animation, Gift Tracker).
- **UI Phases 1–5:** Done (3 themes in `globals.css`, `FestiveSettings` + shared layout, effects `3a`–`3e`: `Snowfall.tsx`, `ChristmasLights.tsx`, `ChristmasTree.tsx`, `Stars.tsx`, `SantaFlyby.tsx`, `ConfettiBurst.tsx`, Santa cursor CSS, and QA).
- **Cleanup & Hosting:** `app/debug/` is deleted. Amplify Hosting was not used; the frontend runs locally via `npm run dev` against the deployed `ap-southeast-2` sandbox backend.

## Backend Architecture & Data Rules
- **Custom Mutations & Queries:**
  - Mutations: `createSantaGroup`, `joinSantaGroup`, `addExclusion`, `removeExclusion`, `addWishlistItem`, `runDraw`, `dropMember`, `sendChatMessage`, `setGiftStatus`
  - Queries: `getGifteeWishlist`, `suggestGifts`, `getGiftProgress`
- **Identity & Ownership:**
  - All owner/user IDs stored in models and exclusions are Cognito `sub`s using `.identityClaim('sub')`.
- **Client Authorization Rules:**
  - `Group`, `Member`, `Assignment`, `Exclusion`: **read-only** for clients (`Assignment` is Santa-only; `Exclusion` is organizer-only; `Group`/`Member` are group-member-only via `ownersDefinedIn`).
  - `WishlistItem`: owner-only `read`, `update`, `delete` (creation goes through `addWishlistItem` Lambda).
  - Field-level read-only rules: `WishlistItem.ownerId` and `WishlistItem.groupId` (`['read', 'delete']`); `Exclusion.organizerId` (`['read', 'delete']`); `Assignment.groupId`, `Assignment.santaId`, `Assignment.gifteeId` (`['read']`); `Notification.type` is a plain `a.string().required()` with field-level `['read', 'delete']` (validated in Lambda).
  - All other writes go through Lambdas, which receive Data API access via the schema-level `allow.resource(...)` list.
- **Deterministic IDs:**
  - `Assignment.id` is `${groupId}_${santaId}`.
- **Group Status Flow:**
  - `open` -> `drawn` (`joinSantaGroup`, `addExclusion`, and `removeExclusion` reject changes after the draw; `WishlistItem` stays editable after the draw).

## Logging Rule
- **Never** log or return pairings, `santaId`, `gifteeId`, member names, or wishlist content.
- Lambda logs may contain **only** `groupId` and integer counts.

## Known Quirks
1. **First-run `$amplify/env/*` generation:** Brand-new `defineFunction` resources fail the first TypeScript check with `Cannot find module '$amplify/env/<name>'`; restarting `npx ampx sandbox --profile santa` generates `.amplify/generated/env/*` and resolves it.
2. **GraphQL operation collisions:** Custom mutation/query names must not collide with auto-generated model operations (e.g., `createGroup`, `createExclusion`, `createWishlistItem` collide with `Group`, `Exclusion`, `WishlistItem`).
3. **Pagination loop inference:** `nextToken` `do ... while` loops using `generateClient<Schema>()` need an explicit type annotation on the awaited `res` object to avoid TypeScript circular `'res' implicitly has type 'any'` errors.

## Pre-Submission Checks
- **Bedrock (`Feature 8`):** Bedrock quotas are `0` on this account; `suggestGifts` is rule-based with no Bedrock SDK or calls.
- **Pending AWS Console checks (for teammate with Console access):**
  - AppSync Queries (User Pool auth): confirm `updateWishlistItem` changing `ownerId` is rejected; confirm second `runDraw` is rejected; confirm `addExclusion` after draw is rejected; confirm `createAssignment` / `updateAssignment` / `deleteAssignment` return `Unauthorized`.
  - CloudWatch Logs (`ap-southeast-2`): confirm `runDraw`, `getGifteeWishlist`, `dropMember`, `suggestGifts`, `sendChatMessage`, `setGiftStatus`, and `getGiftProgress` log streams contain no pairings, names, wishlist items, or message text.
