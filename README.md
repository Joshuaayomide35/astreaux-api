# Astreaux API

Backend API for **Astreaux AI** — a lead-generation and outreach platform with multi-channel messaging, CRM integrations, and AI-assisted conversations.

## Stack

- Node.js 20+ / Express
- PostgreSQL via Sequelize ORM
- Socket.IO for realtime chat
- JWT auth (Passport)
- OpenAI, Twilio, Meta/WhatsApp, HubSpot, Calendly, Mailgun, Mailchimp, Stripe
- PM2 in production
- Swagger (`express-jsdoc-swagger`) for API docs

## Quick start

```bash
# 1. Install Postgres locally and create the database
sudo -u postgres createuser astreaux --superuser --pwprompt
sudo -u postgres createdb -O astreaux astreaux

# 2. Install deps
yarn install

# 3. Configure env
cp .env.local.example .env.local
# edit .env.local

# 4. Migrate + seed
yarn migrate

# 5. Run
yarn dev
```

API: `http://localhost:3000/api`
Swagger UI: `http://localhost:3000/api-docs`

## Scripts

| Script | Purpose |
|---|---|
| `yarn dev` | Run with nodemon |
| `yarn start` | Run once |
| `yarn migrate` | Run migrations + seeds |
| `yarn migrate:undo` / `seed:undo` | Roll back last migration / seed |
| `yarn scaffold <Model> "<fields>"` | Generate model + migration + routes + Swagger |
| `yarn model <Name> --attributes ...` | Generate a Sequelize model |
| `yarn migration <name>` | Empty migration |
| `yarn addColumnsMigration <Model> "<fields>"` | Add-column migration |
| `yarn lint` / `lint:fix` | ESLint |
| `yarn prod:start` / `prod:restart` / `prod:delete` | PM2 controls |
| `yarn prod:migrate` | Migrate + seed in production |
| `yarn erd` | Regenerate `erd.svg` from `erd.js` |

## Project structure

```
app.js               # Express entry
config/              # Sequelize + app config (driven by .env)
models/              # Sequelize models — Agent, Lead, Campaign, Chat, ...
migrations/          # Database migrations
seeders/             # Seed data
routes/              # REST endpoints (auth, leads, campaigns, chats, ...)
helpers/             # Shared utilities
public/              # Static assets
_generators/         # Yeoman scaffold templates
docker-compose.yml   # Local Postgres
erd.js / erd.svg     # ER diagram source + render
```

## Domain

Core entities: `Agent`, `Lead`, `Campaign`, `CampaignLeads`, `CampaignsEmail`, `Chat`, `Messages`, `MessageTemplate`, `Feedback`, `PaymentMethod`, `PlanFeature`, `FacebookAd`, `FacebookFormLead`, `FeatureUsage`, `EmailExample`. Integrations: HubSpot, Meta/Facebook ads, WhatsApp Business, Calendly, OpenAI, Stripe.

## API documentation

Auto-generated from JSDoc comments in `routes/*`.

- Swagger UI: `http://localhost:3000/api-docs`
- Spec: `http://localhost:3000/api-docs.json`
- Reference: `API_DOCUMENTATION.md`
- Postman: import `Astreaux-AI-Backend.postman_collection.json`

## Docker

```bash
docker-compose up -d
bash docker-start.sh
```

## Environment

See `.env.local.example`. Key vars:

- `DB_*` — Postgres connection
- `SECRET_KEY` — JWT signing
- `FRONT_APP_URL`, `API_URL`
- `OPENAI_API_KEY`
- `TWILIO_*`
- `HUBSPOT_*` (OAuth + API key)
- `META_*`, `WA_PHONE_NUMBER_ID`, `WHATSAPP_BUSINESS_ACCOUNT_ID`
- `STRIPE_*`
- `MAILCHIMP_API_KEY`, `SENDER_EMAIL`
- `ADMIN_EMAIL`, `ADMIN_PASSWORD` — initial admin

## Security

- Never commit production credentials.
- Use Sequelize `replacements` (not interpolation) on raw SQL to prevent injection.
- Use Multer's `fileFilter` for upload mime-type validation; store with hashed filenames, not user-supplied names.

## Switching DB engine

To use MySQL instead of Postgres: change the dialect in `config/db.js` and run `yarn remove pg && yarn add mysql2`.
