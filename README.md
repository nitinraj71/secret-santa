# Secret Santa, Sorted

A privacy-first Secret Santa web app built for friends in different cities. Organize a gift exchange with a shared budget and exchange date, set off-limits exclusion pairs, share private wishlists, run a constrained draw, handle late dropouts without revealing other pairings, chat anonymously, and track gift progress.

## Features
- **Groups & Exclusions:** Create an exchange with a budget (`₹`) and date, invite friends with a unique code, and configure bidirectional exclusion pairs (organizer-only).
- **Private Wishlists:** Members add, edit, and delete gift ideas with optional notes and `https://` links (plus an Amazon search helper). Only a member's assigned Secret Santa can see their wishlist after the draw.
- **Constrained Derangement Draw:** Randomized backtracking guarantees no self-draws and no excluded pairs, detects impossible setups cleanly, and reveals each assignment only to the Santa.
- **Dropout Re-draw:** If someone drops out after the draw, the system performs a minimal reassignment, keeps everyone else's match unchanged, and notifies only affected Santas.
- **Anonymous Santa <-> Giftee Chat:** Real-time two-thread chat (*"Your giftee"* and *"Your Secret Santa"*) with neither side seeing the other's name or ID.
- **Rule-Based Gift Idea Suggester:** Generates up to 5 budget-fitted gift ideas with Amazon search links from the giftee's wishlist keywords (or general suggestions if their list is empty).
- **Gift Tracker:** Santas mark progress (*Not started*, *Bought*, *Wrapped*, *Delivered*), and the organizer sees aggregate counts only.

## Design
- **Three accessible themes:** `Santa` (warm cream, Christmas red, pine green), `Black` (dark pine with gold/crimson accents), and `White` (snowy ice-blue with crisp slate contrast), selectable via **Festive Settings** with zero-flash persistence.
- **Optional festive effects:** Toggleable **Snowfall** (Low/Medium/High density), **Lights**, **Trees**, **Stars**, **Santa flyby**, **Santa cursor** (mouse devices only), and **Reveal celebration**, all respecting **Reduce motion** and full keyboard navigation.

## AWS Architecture (Amplify Gen 2, `ap-southeast-2`)
- **Amazon Cognito:** Email sign-up and sign-in (`defineAuth`).
- **AWS AppSync & Amazon DynamoDB:** Typed GraphQL API, real-time subscriptions, and storage (`defineData`) with owner-based authorization rules (`identityClaim('sub')`).
- **AWS Lambda (`defineFunction`):** Server-side business logic for group creation/joining, exclusions, wishlist creation, constrained draw, dropout re-draw, giftee wishlist reveal, rule-based gift idea suggester, anonymous chat delivery, and gift status/progress tracking.
- **AWS Amplify Hosting:** Frontend and backend deployment via GitHub.

> **Note on Gift Idea Suggester:** Amazon Bedrock model quotas are `0` on this AWS account, so the gift idea suggester is implemented as a deterministic rule-based engine in Lambda and structured to be Bedrock-ready if quotas are enabled later.

## Privacy & Security Model
- **App-level privacy:** Assignments (`${groupId}_${santaId}`) are readable **only** by the Santa (`ownerDefinedIn('santaId').identityClaim('sub').to(['read'])`). Even the group organizer cannot read anyone else's assignment or wishlist.
- **No pairings in logs:** Backend Lambdas log only `groupId` and integer counts—never `santaId`, `gifteeId`, member names, wishlist items, or chat message bodies.
- **Anonymous chat storage:** Every message is stored as two separate owner-scoped `ChatMessage` rows (one for sender, one for recipient) with no other party's ID or name on any row.
- *(Note: Privacy guarantees are enforced at the application and AppSync/DynamoDB authorization layer.)*

## Running Locally

1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Start the Amplify Gen 2 sandbox** (deploys backend resources to `ap-southeast-2` and generates `amplify_outputs.json`):
   ```bash
   npx ampx sandbox --profile santa
   ```
3. **Start the Next.js development server** (in a second terminal, after `amplify_outputs.json` is generated):
   ```bash
   npm run dev
   ```
4. Open [http://localhost:3000](http://localhost:3000).
