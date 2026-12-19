# Secret Santa, Sorted — Project Context

## Region & Environment
- **AWS Region:** `ap-southeast-2` (account SCP blocks the earlier `us-east-1` setup; keep everything in `ap-southeast-2`).
- **Stack:** Next.js 16 (App Router, TypeScript, Tailwind CSS) + AWS Amplify Gen 2 (`defineAuth`, `defineData`, `defineFunction`), configured with `amplify_outputs.json` and `ssr: true`.
- **Sandbox command:** `npx ampx sandbox --profile santa`

## Roadmap Status
- **Features 1–10B:** Done (Email Auth, Groups/Members/Exclusions, Private Wishlist, Constrained Derangement Draw, Reveal Screen, Dropout Re-draw, Amazon Links, Rule-Based Gift Idea Suggester, Anonymous Chat, Reveal Animation, Gift Tracker).
- **Remaining:** Pre-submission cleanup (delete `app/debug/assignments/page.tsx`) and deployment.

## Backend Architecture & Data Rules
- **Custom Mutations & Queries:**
  - Mutations: `createSantaGroup`, `joinSantaGroup`, `addExclusion`, `removeExclusion`, `addWishlistItem`, `runDraw`, `dropMember`, `sendChatMessage`, `setGiftStatus`
  - Queries: `getGifteeWishlist`, `suggestGifts`, `getGiftProgress`
- **Identity & Ownership:**
  - All owner/user IDs stored in models and exclusions are Cognito `sub`s using `.identityClaim('sub')`.
- **Client Authorization Rules:**
  - `Group`, `Member`, `Assignment`, `Exclusion`: **read-only** for clients (`Assignment` is Santa-only; `Exclusion` is organizer-only; `Group`/`Member` are group-member-only via `ownersDefinedIn`).
  - `WishlistItem`: owner-only `read`, `update`, `delete` (creation goes through `addWishlistItem` Lambda).
  - Field-level read-only rules: `WishlistItem.ownerId` and `WishlistItem.groupId` (`['read', 'delete']`); `Exclusion.organizerId` (`['read']`); `Assignment.groupId`, `Assignment.santaId`, `Assignment.gifteeId` (`['read']`).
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

## Pre-Feature-8 & Pre-Submission Checks
- **Bedrock (`Feature 8`):** Check Bedrock model availability in `ap-southeast-2` before building the AI Gift Suggester.
- **Pending AWS Console checks (for teammate with Console access):**
  - AppSync Queries (User Pool auth): confirm `updateWishlistItem` changing `ownerId` is rejected; confirm second `runDraw` is rejected; confirm `addExclusion` after draw is rejected; confirm `createAssignment` / `updateAssignment` / `deleteAssignment` return `Unauthorized`.
  - CloudWatch Logs (`ap-southeast-2`): confirm `runDraw` and `getGifteeWishlist` log streams contain no pairings, names, or wishlist items.
- **Before submission:** Delete the temporary debug page `app/debug/assignments/page.tsx`.
