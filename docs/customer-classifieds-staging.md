# E’lonlarim — customer classifieds staged foundation (November 2026)

This adds a single customer-owned entry point to the **existing** `classified_ads` table, without a second catalogue.

## Endpoints
- `GET /api/my-classifieds`: list only entries where `created_by` matches the verified caller; 50 most recent.
- `POST /api/my-classifieds`: strictly validate fields with existing `classifiedData`; create as `pending`, never as approved.
- `PATCH /api/my-classifieds/:id`: edit only a verified owner's ad and reset moderation to pending; or close it permanently. Reject stale edits by `expectedUpdatedAt` and lock the row transactionally.
- Public `/api/market/classifieds` continues to select **approved only**. Admin `/api/admin/classifieds/:id` cannot reopen an owner-closed entry.
- Every transition is logged to `classified_admin_events`; `created_by`, `moderated_by` and status are never accepted from customer input.

## Rollout (off by default)
1. Review and apply migrations `023_customer_classifieds_foundation.sql` and `024_classified_ad_photos.sql` **to an isolated throwaway/staging database** only, with prior migrations.
2. Complete trusted Uzbek SMS OTP verification and secure issuance/rotation/revocation of `customer_sessions`.
3. Run real PostgreSQL and browser integration tests (different owners, stale updates, manual approval, close, CSRF, token expiry) before setting `BQ_CUSTOMER_CLASSIFIEDS_ENABLED=true` in an isolated preview environment.
4. Add rate limits and fraud/spam controls before enabling public writes. Review regional admin moderation privileges separately; currently moderation of classifieds is restricted to central `super_admin`.
5. Photo upload is implemented in the gated preview foundation using private PostgreSQL `bytea` storage, up to 3 JPEG/PNG/WebP files at 1 MiB each, media type/signature validation, owner-only editing, authenticated central-admin photo review and approved-only public image URLs. No third-party object storage or CDN has been configured. Content review, further image decoding/metadata stripping, malware checks, rate limiting and real device upload tests are still required before public rollout. Uploaded images remain private until the ad is manually approved.

Production `main`, existing production database, payments, SMS providers and live customer ordering remain untouched. A green Next.js build is not equivalent to an end-to-end verification.
