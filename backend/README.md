# Mela backend

Survivor-controlled GBV reporting, referral and support navigation for Ethiopia.
FastAPI + SQLite + libsodium. No accounts, no IP logging, no third-party trackers.

## Run it

```bash
cd backend
uv sync                      # installs dependencies
uv run mela-backend          # http://localhost:8000  → interactive API docs at /docs
uv run pytest -q             # end-to-end tests
```

Optional AI: `ant auth login` (or set `ANTHROPIC_API_KEY`). Without it, Ask Mela answers from the
directory and still runs danger screening. Copy `.env.example` to `.env` for other settings.

## What makes it different

| Feature | What it does | Endpoint(s) |
|---|---|---|
| **Survivor-held key** | Her case is encrypted with a key derived (Argon2id) from her private token. Mela stores only an HMAC of the token. A database leak reveals nothing readable. | `POST /reports`, `GET /me` |
| **Tell-It-Once Pass** | She tells her story once, then picks per institution exactly which fields to share. Each referral is sealed to that institution's own public key. She previews exactly what they will see. | `/me/share/preview`, `/me/share` |
| **Revocable consent** | Withdrawing consent destroys the sealed copy. The institution gets "410 consent withdrawn". | `/me/referrals/{id}/revoke` |
| **Access transparency** | She sees every time an institution opened her referral, and every status change. | `GET /me`, `POST /track` |
| **No dead-end referrals** | Unanswered referrals turn *overdue* after an SLA. She is offered alternatives with live capacity and can resend without retelling. | scheduler, `referral_status_view` |
| **Duress phrase** | Typing a duress phrase into Track shows "No record found" and silently texts her trusted contact an ordinary-looking coded message. | `PUT /me/safety/duress`, `POST /track` |
| **Safety check-in timer** | If she doesn't check in by a set time, a referral she prepared (and consented to) is released, and her contact is alerted. | `/me/safety/checkin` |
| **Evidence locker + ledger** | Files encrypted with her key, fingerprinted (SHA-256), and recorded in an append-only hash-chained ledger. A lawyer can verify a file existed, unchanged, at that time. | `/me/evidence`, `/ledger/check`, `/ledger/verify` |
| **Disguised USSD** | `*code#` opens "Buna Tips" (coffee tips). Pressing 7 opens Mela: find help, safe call back, track, rights. Works on any phone. | `POST /ussd` |
| **Live capacity** | Shelters/One-Stop Centres update availability by API or by SMS ("FULL", "LIMITED 2 beds", "OPEN"). | `PUT /provider/capacity`, `POST /sms/inbound` |
| **Ask Mela AI** | Danger screening runs first (no AI). PII redacted before AI. Recommends only directory institutions. Amharic + English. Deterministic fallback. Nothing stored. | `POST /navigator/chat` |
| **Safety check** | Lethality-risk indicators → level + personal safety plan. | `/safety/check` |
| **k-anonymous insights** | Aggregates only; groups smaller than k suppressed. Demand vs supply gaps by region. | `/insights/summary`, `/insights/service-gaps` |
| **Right to erase** | One call deletes case, referrals, evidence. Inactive cases auto-purge after 180 days. | `DELETE /me` |

## Screen → endpoint map (for the Next.js team)

All paths are under `/api/v1`. Full request/response schemas: `http://localhost:8000/docs`.
CORS allows `http://localhost:3000` by default (`MELA_CORS_ORIGINS`). Port: `MELA_PORT` (default 8000).

| Screen | Calls |
|---|---|
| Homepage | `GET /directory/categories`, `GET /platform/stats` |
| M04 Language | `GET /languages` |
| M05 Support Directory | `GET /directory/filters`, `GET /directory/institutions?q=&region=&city=&category=&language=&remote=&accessible=&sort=` |
| M05A Become a Partner | `POST /partners/applications` |
| M08 Institution Details | `GET /directory/institutions/{id}` |
| AI Navigator | `GET /navigator/topics`, `POST /navigator/chat {messages, language, region?, topic?}` |
| M13 Reporting intro | static |
| M14–M17 Guided steps / M34 Quick Report | `GET /reports/schema` (options for every step); M17 list: `GET /directory/institutions?category=…&region=…` |
| M18 Review / M41 Sharing & attachments / M19 Consent | `POST /reports/preview {report, share:{institution_id}, attachments:[{filename, include}]}` → `sharing_summary`, `coverage_note`, `consent` texts |
| M20 Confirmation | `POST /reports` **multipart**: `report` (JSON), `share` (JSON), `consent=true`, `files` (0..n), `include` (JSON list of booleans) → `access_token`, `referral.reference` |
| M21 / M22 Assistance without report | `POST /assistance/review` → `POST /assistance {…, consent:true}` |
| M23 Track / M23A access states | `POST /track {token}` → `state`: `ok` \| `unable_to_verify` \| `expired` \| `rate_limited` \| `access_denied`; copy: `GET /track/states` |
| M24 Status overview | `GET /me/referrals/{id}` (header `X-Mela-Token`) → `progress`, `messages`, `appointment`, `info_requests` |
| M24 Change contact | `POST /me/referrals/{id}/contact` |
| M24B Authorized scope | same response → `authorized_scope`; preview: `GET /me/referrals/{id}/attachments/{evidence_id}` |
| M24C Provider follow-up | `POST /me/referrals/{id}/acknowledge` |
| M24D Information request | `POST /me/referrals/{id}/info-requests/{request_id} {response, consent}` or `{decline:true}` |
| M24E Appointment | `POST /me/referrals/{id}/appointment/confirm`, safe note `POST /me/referrals/{id}/messages {text}` |
| M25 / M26 Withdraw | `GET /withdraw-reasons`, `POST /me/referrals/{id}/withdraw {reason}` |
| M27A Multiple requests | `GET /me` → `referrals[]` (or `POST /track` → `requests[]`) |
| M30 Urgent Safety | `GET /resources/urgent-safety` |
| Resources | `GET /resources`, `GET /resources/guides/{id}` |
| A00 Admin sign in | `POST /admin/login {email, password}` → `Authorization: Bearer <session_token>` |
| A01 / A02 Partner approvals | `GET /admin/partners?status=&q=`, `GET /admin/partners/{id}`, `POST …/approve`, `POST …/decline`, `POST …/hold` |
| A03 Manage resources | `GET /admin/resources`, `POST /admin/resources`, `PATCH /admin/resources/{id} {visibility}` |
| Provider portal (new) | `GET /provider/referrals`, `GET /provider/referrals/{id}`, `POST …/status`, `POST …/messages`, `POST …/info-requests`, `POST …/appointment`, `GET …/thread`, `GET …/attachments/{evidence_id}`, `PUT /provider/capacity` |
| Safety (new) | `GET/POST /safety/check`, `PUT /me/safety/duress`, `PUT/POST/DELETE /me/safety/checkin` |
| Evidence ledger (new) | `POST /ledger/check {sha256}`, `GET /ledger/verify` |
| Impact dashboard (new) | `GET /insights/summary`, `GET /insights/service-gaps` |

Rules for the frontend:
- Send the token only in the `X-Mela-Token` header or a POST body. Never in a URL or localStorage.
- Keep attachments in memory until consent (as the design says), then send everything in one `POST /reports`.
- Track uses one input box: the backend decides if it's a token or a duress phrase. Both give `unable_to_verify`.
- Quick Exit: clear React state and `sessionStorage`, then `location.replace("https://www.google.com/search?q=buna+recipe")`.
- Admin password for the demo is generated on first start in `var/demo_admin.json` (or set `MELA_ADMIN_EMAIL` / `MELA_ADMIN_PASSWORD`).

## Demo helpers (`MELA_DEMO=true`, default)

- `GET /demo/institution-credentials/{id}`: provider credentials for the portal demo
- `GET /demo/outbox`: SMS Mela would have sent (numbers masked)
- `POST /demo/fast-forward-checkins`: trigger missed check-ins and overdue referrals now

Set `MELA_DEMO=false` in any real deployment.

## Security notes and honest limits

- Prototype: institution private keys are generated server-side and kept in `var/demo_institution_keys/` for the demo.
  In production each institution generates its keypair on its own device and only the public key is uploaded.
- The trusted-contact number is encrypted with a server key (the server must be able to send the alert).
- Directory contact details are intentionally "not yet confirmed". Nothing is published until verified.
- Not an emergency service. It cannot dispatch help.
