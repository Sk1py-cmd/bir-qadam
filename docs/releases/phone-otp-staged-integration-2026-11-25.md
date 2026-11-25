# BIR QADAM — secure phone sign-in (staged, 2026-11-25)

**Status: code integrated, feature OFF. NOT a production SMS launch.** The user-facing `/phone-login` page supports `?role=customer|driver|courier|partner` in Uzbek/Russian/English.

## Actual flow

1. Client submits `+998xxxxxxxxx` and a specific role to `POST /api/auth/phone/send`.
2. Server refuses operation unless `BQ_PHONE_OTP_ENABLED=true`, a Twilio Verify service, Twilio credentials and a dedicated rate-limit secret are all configured. Requests require same-origin `Origin`, `Content-Type: application/json` and `x-bq-phone-otp: 1`.
3. The new **031** canonical migration creates `phone_otp_attempts`. This enforces per-phone and fingerprinted-source throttling with Postgres transactions and phone-level advisory locks. Operational attempt logs expire after seven days on subsequent submissions. The SMS provider must ALSO enforce anti-fraud and edge/IP protections before public rollout.
4. For driver/courier/partner roles, code is sent only for a previously approved account of that role, and responses deliberately do not reveal account existence. Customer numbers may register only as customer accounts.
5. `POST /api/auth/phone/check` asks Twilio Verify for **approved** status. Only then can the transaction create/refresh the `auth_identities` verified timestamp and issue a cryptographically random, hashed 24-hour session. Identity conflicts cause a refusal; no arbitrary role claims or public admin OTP sessions.
6. The session is an HttpOnly/SameSite=Strict cookie, Secure on production. Driver uses the existing customer phone session plus the active driver record linked to that phone; courier/partner sessions use their own guarded tables. `POST /api/auth/phone/logout` revokes the matching stored session and clears the cookie.
7. Old session timestamps do not satisfy a newer identity verification, which prevents stale identities from being used without re-verification. Admin/Super Admin continue to sign in with password/username, **never SMS**.

## Required operator setup, not done by this PR

- Provision a Twilio Verify Service with SMS availability, billing safeguards and Geo Permissions approved for **Uzbekistan (+998)**. Confirm sender-ID registration and carrier delivery requirements in Twilio Uzbekistan guidelines before enablement.
- Configure Vercel secrets **directly in Vercel**: `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_VERIFY_SERVICE_SID`, `BQ_PHONE_OTP_RATE_SECRET` (random 32+ chars). Never paste these values in chat, logs, GitHub or screenshots.
- Apply migration 031 in a **new isolated database first**, then run the full role-specific browser/API suite, actual +998 SMS receipt tests and abuse tests. The existing Nov 23 Neon QA rehearsal had **29 migrations** and cannot satisfy the new 30-migration QA gate until separately updated. Do not migrate production during a preview.
- Set `BQ_PHONE_OTP_ENABLED=true` only after successful staging and external provider compliance. Activation should be an explicit operator-approved production action with rollback and monitoring.
- Validate CSRF/rate-limit behavior behind a real Vercel proxy; provider anti-fraud, WAF and phone-number enumeration threats; known active accounts; OTP resend/retry limits; rotation and logout; privacy and audit logs.
- Do not turn on `BQ_CUSTOMER_ORDERING_ENABLED`, `BQ_PARTNER_PORTAL_ENABLED`, `BQ_DELIVERY_ENABLED` or `NEXT_PUBLIC_BQ_TAXI_ENABLED` until the underlying role workflows and billing checks have passed. Frontend sign-in can be reviewed independently.
- Current Expo app does **not** yet have a trusted native bearer OTP login/secure token enrollment. Web-only login is the first phase.

## Tests

- `npm run test:phone-otp` runs the provider-mocked *helper* contract, input parsing, origins, rate limit, cookies and identity eligibility. It never calls real Twilio.
- `npm run test:admin:http` boots real Next handlers with a disposable in-memory PGlite database, verifies four role login pages, and ensures the missing-provider API returns 503 without creating identity/session rows.
- Next build and existing 30 canonical migrations run in Vercel preview; production remains on the release hold.

Important: a READY preview is **not** proof that real SMS delivery, signed-in role workflows, real Android/iOS builds or production migration were completed.
