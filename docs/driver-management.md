# BIR QADAM — administrator-managed drivers

The admin driver screen is connected to PostgreSQL via **same-origin Next.js API routes** once a dedicated database, environment variable and administrator account are configured.

## Security and behavior

- Drivers are only created by authenticated BIR QADAM administrators. There is no self-registration.
- New drivers always start **disabled**. Activation is a separate administrator action.
- Super Admin login uses a unique username and password, without a phone number. The existing phone/password method is retained for future regional administrators. scrypt hashes are stored; server sessions use random HttpOnly Secure-on-HTTPS SameSite=Strict cookies and hashed revocable tokens. All driver API actions check the database-backed administrator role.
- All state-changing API requests require the same browser origin and a custom request header. Queries are parameterized. Failed logins are limited per username (Super Admin) or phone (regional admins) to five attempts in 15 minutes; deploy WAF/IP rate limits for additional protection.
- Updates, activation, disabling and soft deletion write audit events in one transaction. A removed driver is marked deleted rather than physically erased.
- The list returns up to 200 drivers; add pagination before large-scale usage.
- Driver login and rides/dispatch are **not** connected. A future driver login will require a verified SMS OTP for a phone previously added by an administrator. Driver status must be checked before assigning or accepting orders.

## Setup before use

1. Create a **separate PostgreSQL database for BIR QADAM**. Do NOT use the DELIS or delis-agent databases.
2. Set DATABASE_URL securely for apps/web (and services/api if applying migrations through that service). Never put DATABASE_URL in NEXT_PUBLIC variables or commit it.
3. From a trusted shell with the API database connection set, run migrations from the repository root:
   npm run db:migrate
   This applies 001 through 008. Database migrations must be tested on a staging instance first and backed up before production.
4. Provision the first **Super Admin** on a trusted machine. Set DATABASE_URL, SUPER_ADMIN_LOGIN (4–32 lowercase letters, digits, underscore, dot or hyphen; must begin with a letter) and SUPER_ADMIN_PASSWORD (16–256 characters) as private environment variables, then run:
   node services/api/scripts/create-super-admin.mjs
   No telephone number is collected for Super Admin. The script refuses to overwrite an existing Super Admin. Never paste the password in chat, GitHub, or a browser URL. For future regional phone/password administrators, use create-admin.mjs separately.
5. Configure the same DATABASE_URL as a **server-only secret** in the web deployment and redeploy.
6. Visit /admin/login to log in, then /admin/drivers. Create a test driver, confirm persistence after page reload, activate/disable, edit and soft-delete. Inspect driver_audit_events for correct actor IDs.
7. Rotate database credentials and monitor database/logs. Ensure TLS to managed Postgres. Use web/CDN request throttling, HTTPS, backups and periodic cleanup for admin_sessions/admin_login_failures.

The BIR QADAM Neon database was created and the first seven migrations were applied on 2026-11-14. Migration 008 adds Super Admin username login. No Super Admin account is automatically provisioned; the username and password must be configured privately before first login.
