# BIR QADAM — Telegram-first sign-in + SMS fallback (staged)

## Decision / public UX

The website offers **Continue with Telegram** first and an optional **SMS code** sign-in below it. All four entry points (customer, driver, courier, partner) use the same localized UZ/RU/EN page. Admin/Super Admin remain username/password only.

We use **official Telegram OpenID Connect Authorization Code + PKCE** rather than the legacy iframe widget. Telegram official specification: https://core.telegram.org/bots/telegram-login

Telegram OIDC `phone` scope supplies a phone number **only after explicit user consent**. The server requires `phone_number_verified:true` and a `+998` Uzbekistan phone number. If the user declines, or the phone is not +998, show a clear fallback to SMS. The Telegram profile name or username is NEVER accepted as proof of identity or phone ownership.

### Server-side security

- `BQ_TELEGRAM_LOGIN_ENABLED` defaults off and cannot work without separate credentials.
- `TELEGRAM_OIDC_CLIENT_ID` and `TELEGRAM_OIDC_CLIENT_SECRET` are obtained in @BotFather's **Login Widget** page. **The OIDC client secret is not the Telegram bot token.**
- `BQ_TELEGRAM_STATE_SECRET` is an independent random secret (32+ characters), only in Vercel secrets.
- Initiate via `GET /api/auth/telegram/start?role=...`, redirect to Telegram `/auth` with `state`, `nonce` and PKCE S256 challenge. Store the handshake in a signed five-minute HttpOnly, SameSite=Lax cookie with path `/api/auth/telegram`.
- `GET /api/auth/telegram/callback` validates state + fresh signed cookie, exchanges the single-use code directly with Telegram using HTTP Basic and PKCE, validates the **RS256 JWT signature against Telegram JWKS**, `iss`, `aud`, `iat`, `exp` and `nonce`. The callback clears the handshake cookie on success or failure.
- PostgreSQL `auth_identities(provider,provider_subject)` uniquely binds the stable Telegram OIDC `sub` to the current verified phone account. A different number cannot steal or reassign a previously linked Telegram identity.
- Every role is validated by the trusted DB: customer accounts can be created after verified +998 phone consent, but partner/courier require existing approved accounts; drivers additionally require an active assigned driver profile. Telegram cannot create new staff roles.
- Sessions are 24-hour HttpOnly, secure-in-production, SameSite=Strict cookies, hashed server-side. Migration 032 adds `auth_provider` to sessions, so Telegram sessions are not confused with SMS verification; existing SMS sessions remain valid.
- The customer profile fetches current authenticated identity server-side, and the logout control revokes the matching session.

## BotFather and Vercel setup — separate approved operator step

1. Create a BIR QADAM bot (or select an existing project-owned bot) at [@BotFather](https://t.me/BotFather).
2. Open **Bot Settings → Login Widget** and register the exact website origin and callback `https://<live-domain>/api/auth/telegram/callback`. Also register the precise staging origin and callback used in end-to-end QA.
3. Copy the **OIDC Client ID** and **OIDC Client Secret** (not the ordinary bot API token) into Vercel secret environment variables:
   - `TELEGRAM_OIDC_CLIENT_ID`
   - `TELEGRAM_OIDC_CLIENT_SECRET`
   - `BQ_TELEGRAM_STATE_SECRET` (independent 32+ character cryptographically random string)
   - `BQ_TELEGRAM_LOGIN_ENABLED=true` *only after registration and staging QA*.
4. Verify consented +998 numbers, failed consent, expired login attempts, wrong/stolen nonce and state, SMS fallback, wrong role, blocked courier and customer profile/logout against a separate Neon branch before allowing users in production.
5. Do not publish without reviewing current production DB migrations (032 is new), edge abuse/rate limits, all connected role dashboards, terms/privacy copy, rollback and deployment protection. `apps/web/vercel.json` still holds production.
6. **No Telegram bot secret or OIDC credentials may be pasted into chat, committed to GitHub or printed in logs.**

## Tests

`npm run test:telegram` verifies HMAC state, expiration, PKCE, mocked token exchange, RS256/JWKS and verified +998 phone claims; runs a disposable PGlite database for Telegram-identity linking, verified customer/partner/courier sessions, wrong-role and disabled-courier rejection.

`npm run test:admin:http` exercises disabled OIDC start/callback and real Next route guards with disposable PostgreSQL, and checks profile displays the verified customer's name and provider isolation.

Migration `032_telegram_oidc_login.sql` is the **31st canonical migration**. Apply only to an isolated QA database first; never assume a 30-migration production branch was upgraded. Real Telegram login cannot be tested until BotFather credentials and exact callback domain are registered. The Expo native application still needs its own safe native OIDC integration and bearer-session design.
