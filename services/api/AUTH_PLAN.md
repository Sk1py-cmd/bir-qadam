# Phone authentication — implementation constraints
Do not issue sessions based solely on a submitted phone number.
1. Integrate an approved SMS/OTP provider with server-side verification.
2. Normalize Uzbekistan phone numbers to E.164 (+998XXXXXXXXX); support other countries deliberately.
3. Rate-limit OTP requests per phone and IP; enforce cooldown, max attempts and expiry.
4. Store only hashed OTP challenges (or rely on a trusted provider), never plaintext OTP.
5. Verify OTP before creating/linking a user and issuing short-lived access tokens.
6. Protect partner, courier and admin endpoints with explicit server-side role checks.
7. Add audit logs, token rotation/revocation and privacy safeguards.
8. Never expose OTPs or authentication secrets in logs.
Provider credentials and production deployment are not configured yet. There are intentionally no unsafe fake-login endpoints.
