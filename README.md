# TripSplit — MongoDB Edition

Collaborative group trip planner and expense settlement app built with Next.js 14, TypeScript, Tailwind CSS and MongoDB Atlas. Supabase has been fully removed from this build.

## Features
- Email/password signup and login using bcrypt password hashing.
- Signed JWT sessions stored in HttpOnly, SameSite=Lax cookies.
- Create trips, join with a code, and secure one-time invitation links (random 256-bit token; only SHA-256 hash stored).
- Member roles and admin controls to mark members active/left.
- Multi-stop route planner: create, edit, remove and reorder stops; arrival/departure, stay duration, notes and per-leg travel mode.
- Expenses with categories, payer, selected participants, equal and exact splits, fixed-cost marker.
- Live balances and debt simplification.
- Shared trip data refreshes every five seconds (polling, not push WebSockets).
- Responsive UI and deterministic cents-based splitting.

## Setup
1. Install Node.js 20+.
2. Create a MongoDB Atlas cluster and database user. Add your deployment IP / network to Atlas Network Access. For local development allow your current IP.
3. Copy `.env.example` to `.env.local`.
4. Set `MONGODB_URI`, `MONGODB_DB`, `JWT_SECRET` (32+ random characters), and `NEXT_PUBLIC_APP_URL`.
5. `npm install`
6. `npm run dev` and visit `http://localhost:3000`.

## Environment
- `MONGODB_URI`: Atlas connection string. URL-encode special characters in the DB username/password.
- `MONGODB_DB`: database name (default `tripsplit`).
- `JWT_SECRET`: long random secret. Keep private; rotate by invalidating existing sessions.
- `NEXT_PUBLIC_APP_URL`: public site URL used to create invite links.

No Supabase credentials, SDKs, SQL schema or Supabase service-role key are used.

## Data model
MongoDB collections:
- `users`: name, normalized email, bcrypt password hash.
- `trips`: trip metadata, members, stops and expenses embedded in a single document for atomic updates.
- `invites`: SHA-256 token hash, trip reference, expiry and redemption metadata.

Embedding trip subdocuments keeps route/expense updates in one document and helps avoid cross-collection partial writes. MongoDB's 16 MB document limit still applies, so archive very large/long-running trips.

## Security notes
- Passwords are hashed with bcrypt (12 rounds).
- Auth token is signed with HS256 and held in an HttpOnly cookie.
- API handlers check session and trip membership; admin-only member management/invite creation is enforced server-side.
- Invitation tokens are random 256-bit values, hashed at rest, single-use and expire after 72 hours.
- Never expose `MONGODB_URI` or `JWT_SECRET` in browser variables or commit `.env.local`.
- Add HTTPS in production. Cookies become Secure automatically in production.
- Add rate limiting / CAPTCHA for public auth endpoints and audit logs before handling sensitive production traffic.

## Collaboration
This version uses 5-second polling for reliable shared updates without a realtime service. It is not push-based WebSockets. For lower latency, add Socket.IO or a managed pub/sub layer later.

## Settlement
Equal splits are computed in integer cents, with remainder cents distributed deterministically. Exact splits must sum exactly to the expense total. Net balance = paid amount minus consumed share. Debt simplification pairs largest debtor and creditor to produce compact settlement transfers.

## Deploy to Vercel
1. Push code to GitHub.
2. Import repository into Vercel.
3. Add `MONGODB_URI`, `MONGODB_DB`, `JWT_SECRET`, `NEXT_PUBLIC_APP_URL` in Vercel environment variables.
4. In MongoDB Atlas Network Access, allow Vercel egress (for a hackathon/demo, `0.0.0.0/0` is convenient but broader; prefer managed private networking or restricted IPs for production).
5. Deploy. Verify signup, login, trip creation, invite redemption and two-browser sync.

## Known limitations
- Polling every five seconds rather than WebSocket push.
- Email verification/password reset and OAuth are not included.
- MongoDB Atlas free-tier quotas and network access rules still apply; MongoDB is not unlimited.
- Concurrent route edits use last-write-wins; implement optimistic versioning/transactions if simultaneous edits are expected.


## Build and deployment notes

- Install dependencies with `npm install`.
- Copy `.env.example` to `.env.local` for local development and fill in the values.
- Set `MONGODB_URI`, `MONGODB_DB`, `JWT_SECRET`, and `NEXT_PUBLIC_APP_URL` in your hosting provider's environment settings.
- `node_modules`, `.next`, and local environment files are excluded by `.gitignore`; do not commit database credentials.
- MongoDB update operator typing is handled centrally by `mongoUpdate` in `lib/mongodb.ts` so nested array updates in API routes use one compatibility adapter.
- MongoDB connection initialization is lazy, so a production build does not require database secrets at compile time. The variables are required when a database-backed route runs.
