# YourAI — Phase 1 Manual QA Checklist (staging)

Repository baseline: `c2177655` (master). Run every check against the **staging** Supabase project and a
local `next dev` server started from the separate staging folder (see the setup notes in the Phase 1 report).
Never against production.

## How to read this checklist

Each check has a **mode** tag:

| Tag | Meaning |
|---|---|
| `LOCAL` | Works today with the staging DB + storage only. No provider calls. ₹0. |
| `FREE-LIVE` | Calls a real provider on a free allowance (Cloudflare Workers AI, 10,000 Neurons/day). ₹0, but **needs your approval first**. |
| `PAID` | Costs real money (Fal.ai, about $0.50 per 5-second video). **Needs explicit approval.** |
| `MOCK` | Uses the built-in mock gateway. Proves our own logic only — **not** Razorpay. |
| `API` | No UI exists for this; test with the browser DevTools console (snippets given). |
| `BLOCKED` | Cannot pass with the current code; listed so the gap is recorded, not retested. |

Record each result as **Pass / Fail / Blocked**, with the job ID or a screenshot for any failure.

### Data checks (Supabase SQL editor, read-only)

Run these after every credit-related check. They must always hold.

```sql
-- C1. Wallet equals the sum of its ledger (expect zero rows)
select w."userId", w.balance, coalesce(sum(t.amount),0) as ledger
from "CreditWallet" w left join "CreditTransaction" t on t."userId" = w."userId"
group by w."userId", w.balance having w.balance <> coalesce(sum(t.amount),0);

-- C2. One user's recent ledger
select type, amount, "createdAt", "jobId", "paymentOrderId" from "CreditTransaction"
where "userId" = '<USER_ID>' order by "createdAt" desc limit 20;

-- C3. Jobs stuck active (expect none after a test finishes)
select id, type, status, "createdAt" from "GenerationJob"
where status in ('PENDING','PROCESSING') order by "createdAt";
```

### Test accounts to create (register through the UI)

| Account | Purpose |
|---|---|
| `qa-a@<your-domain-or-test>` | Main tester. Add its **user ID** to `STAGE_8_QA_ALLOWLIST` and `ADMIN_USER_IDS` only where a step says so. |
| `qa-b@…` | Second user for isolation checks. |
| `qa-c@…` | Account-deletion and suspension victim (it will be destroyed). |

Use user IDs, not emails, in `STAGE_8_QA_ALLOWLIST`: email entries need a verified email, and the app has
no email-verification flow. Find an ID with `select id, email from "User";`.

---

## 0. Smoke (do first)

| # | Mode | Step | Expected |
|---|---|---|---|
| 0.1 | LOCAL | Open `http://localhost:3000/api/health` | 200 `{status:"ok"}` |
| 0.2 | LOCAL | `/api/health?probe=readiness` | 200, `database: "healthy"` (proves staging DB connection) |
| 0.3 | LOCAL | Register `qa-a` | Lands in dashboard; balance **100 credits**; C2 shows one `INITIAL_GRANT +100` |
| 0.4 | LOCAL | Register the same email again | Rejected, no second user |
| 0.5 | LOCAL | Sign out, sign in with a wrong password, then the right one | Wrong → error, no session; right → dashboard |
| 0.6 | LOCAL | Signed out, open `/ai-image`, `/history`, `/settings` | Redirected to sign-in |
| 0.7 | LOCAL | Register 6 accounts within 15 minutes from one machine | 6th is rate-limited (limit is 5 per 15 min per IP; in-memory, resets on server restart) |

## A. AI Image Generator (`/ai-image`)

| # | Mode | Step | Expected |
|---|---|---|---|
| A1 | LOCAL | Empty prompt / whitespace only | Submit blocked, clear message, no request |
| A2 | LOCAL | Prompt over 2,048 characters | Blocked / threshold announced |
| A3 | LOCAL | Prompt containing clearly prohibited content (e.g. a self-harm instruction) | Rejected with a content-policy message; **no credit debited** (C2 unchanged); no job row |
| A4 | LOCAL | With `CLOUDFLARE_*` **unset**, submit a valid prompt | Service-unavailable message; **no debit**; no job left active (C3) |
| A5 | FREE-LIVE | Generate one **Fast** image | Loading state → image shown; balance −1; C2 shows `GENERATION_DEBIT −1`; object appears in bucket under `users/<id>/images/…` |
| A6 | FREE-LIVE | Generate one **Detailed** image | Balance −2 |
| A7 | FREE-LIVE | Reload the page while a generation is in flight | Recovers to the same job; no second debit |
| A8 | FREE-LIVE | Double-click Generate quickly | Exactly one job, one debit |
| A9 | LOCAL | After A5/A6: Recent images gallery | Newest first, up to 8, selecting one previews it |
| A10 | LOCAL | Download | Saves `yourai-<jobId>.webp`, opens as a valid image |
| A11 | LOCAL | As `qa-b`, paste `qa-a`'s `/api/assets/<assetId>` URL | 404 (not 403, not the image) |
| A12 | LOCAL | Wait > 10 min, reuse an old signed storage URL from DevTools | Expired; the app's `/api/assets/<id>` still works |
| A13 | FREE-LIVE | 11th image in one UTC day | Daily-limit message with reset time; no debit |

> A5–A13 spend Cloudflare's free daily Neurons on whatever account the token belongs to. If that is the
> production Cloudflare account, staging use reduces production's free allowance for the day.

## B. AI Video Generator (`/ai-video`)

**Important:** the running app always uses the real Fal.ai provider. The mock provider exists only in
automated tests, so a *successful* video in the UI requires a paid Fal.ai call (or a small code change to
allow the mock provider in staging — decision pending).

| # | Mode | Step | Expected |
|---|---|---|---|
| B1 | LOCAL | `qa-a` **not** on `STAGE_8_QA_ALLOWLIST` → submit | Clear "not available" message; no debit; no job |
| B2 | LOCAL | Add `qa-a`'s user ID to the allowlist, restart; empty / overlong prompt | Blocked client-side |
| B3 | LOCAL | Aspect ratio 16:9 / 9:16 / 1:1, duration 5 s, 720p / 16 fps shown; cost **10 credits** shown | Matches |
| B4 | LOCAL | Prohibited prompt | Rejected before any provider call; no debit |
| B5 | LOCAL | With `FAL_KEY` **unset**, submit valid prompt | Service-unavailable; **no debit**, or debit + exact refund (record which) |
| B6 | FREE-LIVE* | With a deliberately **invalid** `FAL_KEY`, submit | Job fails as "provider rejected"; **−10 then +10 refund**; balance unchanged; C3 empty. *Sends one unauthenticated request to Fal.ai — free, but needs approval. |
| B7 | LOCAL | While any job is active, try to start a video | "One active job" message (shared across image/video/clip) |
| B8 | PAID | One real 5-second video | 202 → processing → completed; player plays; poster frame shown; balance −10; MP4 in bucket under `users/<id>/videos/…` |
| B9 | PAID | Reload during processing | Resumes polling the same job |
| B10 | PAID | Download | Valid MP4, ~5 s, 720p |
| B11 | LOCAL | Second video same UTC day (promotional limit 1/day) | Daily-limit message; no debit |
| B12 | PAID | Leave a job until the 15-minute timeout (only if the webhook never arrives) | Job fails and refunds once |

> Webhooks: Fal.ai must reach `FAL_WEBHOOK_URL` over public HTTPS. A local dev server is not reachable, so a
> local B8 depends on the polling fallback. Decide this before approving B8.

## C. AI Video Clipper (`/video-clipper`)

Needs: `ffmpeg` + `ffprobe` on PATH, and a second terminal running `npm run clipper:worker` with
`CLIPPER_WORKER_ENABLED=true`. Test videos: 15–300 s, ≤ 50 MB, ≤ 1920×1080 (portrait 1080×1920 allowed).

| # | Mode | Step | Expected |
|---|---|---|---|
| C1 | LOCAL | Pick a `.txt` / `.png` | Rejected locally, no upload, no reservation |
| C2 | LOCAL | Pick a > 50 MB video | Rejected locally |
| C3 | LOCAL | Video < 15 s, and one > 300 s | Rejected with duration message |
| C4 | LOCAL | 4K video | Rejected (resolution too high) |
| C5 | LOCAL | Valid landscape MP4 | Preview shows real width × height and duration |
| C6 | LOCAL | Valid **phone portrait** video (recorded on a phone) | Shown upright, portrait dimensions |
| C7 | LOCAL | Start upload, cancel mid-way | Progress stops; reservation released; can upload again |
| C8 | LOCAL | Upload fully, choose 2 clips, 9:16, submit | Job queued; balance −10 (5 per clip) |
| C9 | LOCAL | Worker **stopped**: reload page | Still queued; honest "waiting for worker" message |
| C10 | LOCAL | Cancel the queued job | Status cancelled; **+10 refund**; C1/C3 clean |
| C11 | LOCAL | Re-submit and start the worker | Processing → completed; clips play in preview |
| C12 | LOCAL | Download each clip | Valid MP4 at the chosen aspect ratio |
| C13 | LOCAL | Source with no clear highlights (e.g. a static 20 s screen) | Fails cleanly as insufficient highlights; **full refund**; no fake clips |
| C14 | LOCAL | Kill the worker mid-render, restart it | Job recovers or fails + refunds once (no double refund) |
| C15 | LOCAL | `qa-b` opens `qa-a`'s clip download URL / cancel URL | 404 |
| C16 | LOCAL | Third clip job in one UTC day (default limit 2) | Daily-limit message |
| C17 | LOCAL | Set `CLIPPER_SUBMISSIONS_ENABLED=false`, restart | Upload disabled, honest notice |
| C18 | LOCAL | Check the bucket after C11 | Source under `ephemeral/users/<id>/uploads/` (cleaned later); clips under `users/<id>/clips/<jobId>/` |
| C19 | LOCAL | Upload a file near 50 MB | Confirms the Supabase Free per-file limit matches our 50 MB limit |

## D. Dashboard (`/dashboard`, `/history`)

| # | Mode | Step | Expected |
|---|---|---|---|
| D1 | LOCAL | New account `qa-b` with no jobs | Empty states with links to each studio |
| D2 | LOCAL | Active clip job running | Global active-job ribbon on every dashboard page; "Open studio" works |
| D3 | LOCAL | `/history` filters: All / Image / Video / Clip | Correct items only |
| D4 | LOCAL | List ↔ gallery view (`?view=gallery`) | Both render; filter kept |
| D5 | LOCAL | > 1 page of history (create ~25 cheap items, e.g. cancelled clip jobs) | "Next" pages without duplicates or gaps |
| D6 | LOCAL | Download from history (image, clip; video if B8 ran) | Works, same as in the studio |
| D7 | LOCAL | Failed and cancelled jobs | Shown with correct status and refunded credits |
| D8 | API | After E8 hides an asset | It disappears from history and its download returns 404 |
| D9 | LOCAL | Phone width (DevTools 390 px) | No horizontal scroll; navigation usable |

## E. Account & moderation

There is **no UI** for abuse reports or for admin moderation. Use the DevTools console while signed in.

```js
// Report (as any signed-in user)
await (await fetch("/api/moderation/reports", { method: "POST", headers: { "content-type": "application/json" },
  body: JSON.stringify({ targetType: "ASSET", targetId: "<assetId>", category: "SPAM_OR_ABUSE", details: "QA test report" }) })).json();
// Admin queue (as a user listed in ADMIN_USER_IDS)
await (await fetch("/api/admin/moderation")).json();
// Admin action (notes are required for every action)
await (await fetch("/api/admin/moderation/action", { method: "POST", headers: { "content-type": "application/json" },
  body: JSON.stringify({ reportId: "<id>", action: "HIDE_CONTENT", notes: "QA test" }) })).json();
```

`targetType` is `ASSET`, `JOB` or `USER`. Every admin action acts on a **report**, so to suspend or warn a
user, first file a report with `targetType: "USER"` and that user's ID.

| # | Mode | Step | Expected |
|---|---|---|---|
| E1 | API | `qa-b` reports one of `qa-a`'s assets | 2xx, report ID; row in `AbuseReport` |
| E2 | API | Report with an invalid category | 400 |
| E3 | API | Non-admin calls `/api/admin/moderation` | 403 |
| E4 | API | Admin lists the queue | E1's report present |
| E5 | API | `DISMISS` without `notes` | 400 `INVALID_ACTION_PAYLOAD`; with notes → dismissed, audit row in `ModerationAuditLog` |
| E6 | API | `WARN_USER` on a `USER` report | `warningCount` +1 on the user |
| E7 | API | `SUSPEND_USER` on a `USER` report against `qa-c` | `qa-c` is signed out at once, cannot sign in, cannot generate |
| E8 | API | `HIDE_CONTENT` on an `ASSET` report | Owner can no longer view or download it (image, clip, video) |
| E9 | LOCAL | `/settings` → Delete account with a **running** job | Blocked until the job finishes |
| E10 | LOCAL | Delete `qa-c` (correct password) | Signed out; cannot sign in; email can be registered again as a new user |
| E11 | LOCAL | After E10, SQL check | User row anonymised (`Deleted User`, tombstone email), `isDeleted = true`; one `ADMIN_ADJUSTMENT` equal to minus the old balance; wallet 0; no `Session` rows; C1 still holds |
| E12 | LOCAL | After E10, bucket check | **Objects are still in the bucket** (physical deletion is not implemented — record, don't fail) |
| E13 | LOCAL | Delete with a wrong password | Rejected, nothing changes |

## F. Billing (MOCK only — this is not Razorpay)

Mock checkout works only with `next dev` (the mock gateway refuses to run in production mode).

| # | Mode | Step | Expected |
|---|---|---|---|
| F1 | LOCAL | `/settings`: balance and transaction ledger with filters | Matches C2 |
| F2 | MOCK | Buy Credits → Starter (100 credits, ₹50) | Order created → mock checkout → balance +100; `PaymentOrder` status `PAID`; one `PURCHASE +100` |
| F3 | MOCK | Open the receipt | "Provisional purchase receipt", no GST line, no GSTIN |
| F4 | MOCK | Repeat F2's verify call (DevTools: replay the `/api/billing/verify` request) | `alreadySettled: true`; balance not credited twice |
| F5 | API | As `qa-b`, fetch `qa-a`'s receipt `/api/billing/invoices/<orderId>` | 404 |
| F6 | API | Create an order with a forged amount/credits in the body | Ignored; server catalogue price used |
| F7 | BLOCKED | Webhook delivery and processing | Webhooks are stored but never processed by any route or cron (defect) |
| F8 | BLOCKED | Any Razorpay checkout | Not implemented (returns 501) |
