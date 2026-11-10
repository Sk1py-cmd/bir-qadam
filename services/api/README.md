# BIR QADAM API

Early-stage Fastify + PostgreSQL API. Read-only endpoints: `/health`, `/ready`, `/v1/partners`, `/v1/partners/:id`, `/v1/partners/:id/products`.

Create a PostgreSQL database and configure `DATABASE_URL` using `.env.example`. Do not commit secrets.

From the repository root, after `npm install`, run `npm run db:migrate -w @birqadam/api` and `npm run dev -w @birqadam/api` with the environment variables loaded.

The public listing supports optional `kind` (`store` / `restaurant`), `scope=commerce`, `city`, case-insensitive name search `q`, and `limit`/`offset` pagination (up to 50 per call). Only `is_active=true` partners and `is_available=true` products are returned.

No phone OTP, order writes, payments or real dispatch yet. Do not enable partner or admin writes without authentication and tenant authorization.
