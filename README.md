# Secret Santa, Sorted

A Secret Santa web application for friends in different cities. Organizers can create an exchange with a shared budget and date, invite participants with a code, set off-limits exclusion pairs, run a constrained draw, handle late dropouts without revealing other pairings, and track gift progress. Participants can manage private wishlists, chat anonymously with their Santa and giftee, and use a rule-based gift idea suggester.

## Features
- **Groups & Exclusions:** Create an exchange with a budget (`₹`) and date, join via invite code, and configure bidirectional exclusion pairs (organizer-only).
- **Private Wishlists:** Members add, edit, and delete gift ideas with optional notes and `https://` links (plus an Amazon search helper). Only a member's assigned Secret Santa can view their wishlist after the draw via `getGifteeWishlist`.
- **Constrained Derangement Draw:** Randomized backtracking (`amplify/data/run-draw/draw.ts`) prevents self-draws and excluded pairs, detects impossible configurations, and writes deterministic `${groupId}_${santaId}` assignments.
- **Dropout Re-draw:** When an active member drops out after the draw (`amplify/data/drop-member/drop.ts`), the system computes a minimal reassignment, leaves unaffected assignments unchanged, and creates in-app notifications only for affected Santas.
- **Anonymous Santa <-> Giftee Chat:** Two-thread chat (*"Your giftee"* and *"Your Secret Santa"*) with `onCreate` subscriptions and a 5-second visibility-aware polling fallback.
- **Rule-Based Gift Idea Suggester:** Generates up to 5 budget-fitted ideas with `amazon.in` search links from wishlist keywords (or general budget-band suggestions when no keywords match).
- **Gift Tracker:** Santas set their gift status (*Not started*, *Bought*, *Wrapped*, *Delivered*), and the organizer sees aggregate counts only.

## Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | Next.js `16.5.3` (App Router), React `19.3.1`, TypeScript `5.9.3`, Tailwind CSS `4.3.3` |
| **Auth & Data Client** | `aws-amplify` (`^6.22.3`), `@aws-amplify/ui-react` (`^6.15.8`) |
| **Backend Framework** | AWS Amplify Gen 2 (`@aws-amplify/backend ^1.25.1`, `defineAuth`, `defineData`, `defineFunction`) |
| **AWS Services (`ap-southeast-2`)** | Amazon Cognito, AWS AppSync, Amazon DynamoDB, AWS Lambda, Amazon CloudWatch |

## Hosting & Deployment
AWS Amplify Gen 2 backend (Cognito, AppSync, DynamoDB, Lambda). Amplify Hosting was not used. The frontend runs locally via `npm run dev` against the deployed backend.

- Live URL: `<LIVE_URL_PLACEHOLDER>`

## Privacy Model
- **App-level privacy:** `Assignment` records (`${groupId}_${santaId}`) are owner-read-only (`ownerDefinedIn('santaId').identityClaim('sub').to(['read'])`). The group organizer cannot read anyone else's assignment or wishlist through the app.
- **Wishlist isolation:** `WishlistItem` records are owner-only on the client; a Santa reads their giftee's items only through the `getGifteeWishlist` and `suggestGifts` Lambdas after verifying their `Assignment`.
- **Anonymous chat storage:** Every message is written as two separate owner-scoped `ChatMessage` rows (`fromMe: true` for sender, `fromMe: false` for recipient) with no other party's ID or name on any row.
- **Minimal logging:** Lambda `console.log` / `console.error` calls log only `groupId` and integer counts—never pairings, `santaId`, `gifteeId`, member names, wishlist items, or message text.
- **Caveat:** This is app-level privacy only; an AWS account admin with Console/IAM access can still read DynamoDB tables directly.

## Notes
- **Rule-Based Gift Idea Suggester:** Amazon Bedrock model quotas are `0` on this AWS account, so the gift idea suggester is implemented as a deterministic rule-based engine (`amplify/data/suggest-gifts/ideas.ts`) with no Bedrock SDK, IAM policy, or calls. It is structured so an external provider could be added behind a config flag later.

## Run Locally

### Prerequisites
- **Node.js 22** (the version this project was built and tested on)
- An AWS CLI profile (`santa`) bootstrapped for Amplify Gen 2 in **`ap-southeast-2`**

### Steps
1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Start the Amplify Gen 2 sandbox** (deploys the backend to `ap-southeast-2` and generates `amplify_outputs.json`, which is gitignored):
   ```bash
   npx ampx sandbox --profile santa
   ```
3. **Start the Next.js development server** (in a second terminal, after `amplify_outputs.json` is generated):
   ```bash
   npm run dev
   ```
4. Open [http://localhost:3000](http://localhost:3000).

## Design
- **Three themes:** `Santa` (cream surfaces, Christmas red, pine green), `Black` (near-black with gold and crimson accents), and `White` (snowy ice-blue), persisted to `localStorage` (`santa-prefs`) with an inline pre-paint script to prevent theme flash.
- **Optional festive effects:** Toggleable **Snowfall** (Low/Medium/High density), **Lights**, **Trees**, **Stars**, **Santa flyby**, **Santa cursor** (mouse devices only), and **Reveal celebration** (`ConfettiBurst`), all respecting **Reduce motion** and full keyboard navigation in **Festive Settings**.

## Project Structure
- `app/` — Next.js App Router pages (`page.tsx`, `layout.tsx`, `groups/new/`, `groups/join/`, `groups/[id]/`)
- `components/` — UI components (`AmplifyProvider`, `FestiveProvider`, `FestiveSettings`, `WishlistSection`, `RevealCard`, `ChatPanel`) and `components/effects/` (`Snowfall`, `ChristmasLights`, `ChristmasTree`, `Stars`, `SantaFlyby`, `ConfettiBurst`, `FestiveEffectsLayer`)
- `lib/` — Typed Amplify client (`amplify-client.ts`), formatting (`format.ts`), and URL validation (`link-utils.ts`)
- `amplify/` — Amplify Gen 2 backend (`auth/resource.ts`, `data/resource.ts`, and Lambda functions under `data/*/`)
- `docs/` — Project context (`PROJECT_CONTEXT.md`)
- `scripts/` — Build helper (`write-outputs.mjs`)
