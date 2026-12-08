
# TripSplit

**Plan a group trip and settle the money in one place.** TripSplit lets friends build a shared route, log expenses as they happen, and see exactly who owes whom, with the fewest possible payments.

Built with Next.js 14 (App Router), TypeScript, Tailwind CSS and MongoDB Atlas.

---

## The problem

Group trips run on a messy mix of chat threads, spreadsheets and memory. Plans change, people join late or leave early, and at the end nobody is sure who paid for what. TripSplit keeps the itinerary and the money together, and handles the edge cases that cause arguments: late joiners, partial splits and rounding.

## Features

**Trips and collaboration**
- Create a trip with origin, destination, dates and currency (INR, USD, EUR, GBP, AED, SGD).
- Join with a trip code, or through a one-time invitation link (72-hour expiry).
- Admin and member roles. Admins can mark members as left or reactivate them.
- Shared data refreshes every 5 seconds, so two people on the same trip see each other's changes without reloading.

**Route planner**
- Add, edit, delete and reorder stops.
- Each stop stores planned arrival and departure, length of stay and notes.
- Each leg records the travel mode from the previous stop (car, bus, train, flight, bike, walking).

**Expenses and settlement**
- Categories, payer, date, participants and a fixed/upfront-cost marker.
- Equal or exact-amount splits.
- Membership-aware: by default, only members who were active on the expense date can be included. Admins can override this.
- Live per-member balances and a minimal set of suggested settlements.

## How settlement works

All money is handled in **integer cents**, so there is no floating-point drift.

1. **Split:** an equal split divides the total in cents and hands out the remainder cents in a fixed order, so the same input always gives the same result. Exact splits must add up to the expense total, or the expense is rejected.
2. **Balance:** for each member, `balance = total paid − total of their shares`. Positive means they are owed money.
3. **Simplify:** the largest debtor is repeatedly matched against the largest creditor until everyone is at zero. This produces a compact list of transfers rather than one payment per expense.

*Example:* Asha pays ₹3,000 for dinner shared equally by Asha, Ben and Chitra. Balances are Asha +2,000, Ben −1,000, Chitra −1,000. The app suggests two payments: Ben → Asha ₹1,000 and Chitra → Asha ₹1,000.

## Architecture

```
Browser (React client component)
   │  fetch + 5 s polling
   ▼
Next.js Route Handlers  (/api/*)
   │  session check → trip membership check → role check
   ▼
MongoDB Atlas
   ├─ users    name, normalized email, bcrypt hash
   ├─ trips    metadata + members + stops + expenses (embedded)
   └─ invites  SHA-256 token hash, trip ref, expiry, redemption data
```

**Key design decisions**

| Decision | Why | Trade-off |
|---|---|---|
| Members, stops and expenses are embedded in one `trips` document | A route or expense update is a single atomic write, with no partial state across collections | 16 MB document limit, so very large or long-running trips should be archived |
| Polling every 5 s instead of WebSockets | Works on serverless hosting (Vercel) with no realtime service to run | Up to 5 s of latency, and extra read traffic |
| Integer-cent arithmetic | Exact, reproducible splits | Amounts must be converted at the boundaries |
| Invite tokens hashed at rest | A database leak does not expose usable invite links | Links can only be shown once, at creation |
| Lazy MongoDB connection | `next build` does not need database secrets | Misconfiguration shows up at request time, not build time |

## API overview

All routes require a valid session cookie unless noted. Trip routes also verify that the caller is a member of the trip.

| Method | Route | Purpose |
|---|---|---|
| `GET` / `POST` | `/api/trips` | List your trips / create a trip |
| `GET` | `/api/trips/:id` | Fetch one trip (used by polling) |
| `POST` | `/api/trips/join` | Join with a trip code |
| `POST` | `/api/invites/create` | Create a one-time invite link (admin) |
| `POST` | `/api/trips/:id/expenses` | Add an expense |
| `PUT` | `/api/trips/:id/stops` | Replace the ordered list of stops |
| `PATCH` | `/api/trips/:id/members` | Mark a member active or left (admin) |
| `POST` | `/api/auth/logout` | Clear the session cookie |

## Getting started

**Prerequisites:** Node.js 20+ and a MongoDB Atlas cluster.

```bash
git clone <your-repo-url>
cd tripsplit
npm install
cp .env.example .env.local   # then fill in the values below
npm run dev                  # http://localhost:3000
```

In Atlas, create a database user and add your current IP under **Network Access**.

### Environment variables

| Variable | Required | Description |
|---|---|---|
| `MONGODB_URI` | Yes | Atlas connection string. URL-encode special characters in the username and password. |
| `MONGODB_DB` | No | Database name. Defaults to `tripsplit`. |
| `JWT_SECRET` | Yes | Random string of 32+ characters used to sign sessions. Changing it signs everyone out. |
| `NEXT_PUBLIC_APP_URL` | Yes | Public site URL, used to build invite links. |

Never commit `.env.local`, and never expose `MONGODB_URI` or `JWT_SECRET` through a `NEXT_PUBLIC_` variable.

### Deploy to Vercel

1. Push the repository to GitHub and import it in Vercel.
2. Add the four environment variables above.
3. In Atlas Network Access, allow Vercel's egress. `0.0.0.0/0` is fine for a demo but too broad for production; prefer restricted IPs or private networking.
4. Deploy, then check: sign up, log in, create a trip, redeem an invite, and confirm two browsers stay in sync.

## Security

- Passwords are hashed with bcrypt (12 rounds).
- Sessions are HS256-signed JWTs in **HttpOnly, SameSite=Lax** cookies. Cookies are `Secure` in production.
- Every API handler checks the session and trip membership. Admin-only actions (invites, member status) are enforced on the server, not just hidden in the UI.
- Invite tokens are random 256-bit values, stored only as SHA-256 hashes, single-use and expire after 72 hours.

**Before real production traffic, add:** rate limiting or CAPTCHA on login and signup, audit logging, and email verification with password reset.

## Known limitations

- **Polling, not push.** Updates can take up to 5 seconds to appear.
- **Last-write-wins on route edits.** Two people reordering stops at the same moment can overwrite each other. Optimistic versioning or transactions would fix this.
- **The trip join code is reusable.** Unlike invite links, it does not expire, so share it only with people you trust.
- **No email verification, password reset or OAuth yet.**
- **Atlas free-tier quotas and network rules apply.**

## Roadmap

- Optimistic versioning for concurrent route edits
- Push updates through Socket.IO or a managed pub/sub service
- Percentage and share-based splits
- Expense editing and deletion with history
- Password reset and email verification

## Tech stack

Next.js 14 · React · TypeScript · Tailwind CSS · MongoDB Atlas · bcrypt · JWT · lucide-react
