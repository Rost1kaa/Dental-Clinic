# CyanSmile Dental Clinic

Bilingual dental clinic website built with Next.js App Router (`ka` default, `en` secondary).

## Stack

- Next.js 16 + React 19 + TypeScript (strict)
- Tailwind CSS
- next-intl (`/ka`, `/en`)
- Prisma ORM (`DATABASE_URL` + `DIRECT_URL`)
- Supabase as managed PostgreSQL host only
- Cloudinary for admin-uploaded doctor photos
- Formspree via server proxy (`/api/contact`)
- Zod validation + rate limiting

## Environment

Copy `.env.local.example` (or `.env.example`) to `.env` and fill all values:

```bash
cp .env.local.example .env
```

Required keys:

- `NEXT_PUBLIC_SITE_URL`
- `DATABASE_URL`
- `DIRECT_URL`
- `CLOUDINARY_CLOUD_NAME`
- `CLOUDINARY_API_KEY`
- `CLOUDINARY_API_SECRET`
- `FORMSPREE_ENDPOINT`
- `FORM_RATE_LIMIT_WINDOW_MS`
- `FORM_RATE_LIMIT_MAX_REQUESTS`
- `FORM_MIN_SUBMISSION_MS`
- `ADMIN_USERNAME`
- `ADMIN_PASSWORD_HASH`
- `ADMIN_SESSION_SECRET`

Generate admin password hash:

```bash
node -e "const bcrypt=require('bcryptjs');bcrypt.hash('YourStrongPassword',12).then(h=>console.log(h));"
```

Set the output hash into `ADMIN_PASSWORD_HASH`.

Supabase note:

- Use Supabase pooler URLs if your network cannot reach `db.<project-ref>.supabase.co:5432` (IPv6-only in many regions).
- `DATABASE_URL` -> transaction pooler (`:6543`, with `pgbouncer=true`).
- `DIRECT_URL` -> session pooler (`:5432`) for migrations.

## Database

Generate Prisma client and apply migrations:

```bash
npx prisma generate
npx prisma migrate deploy
npx prisma db seed
```

Shortcut command:

```bash
npm run db:deploy
```

For local development DB initialization:

```bash
npx prisma migrate dev
npx prisma db seed
```

## Run

```bash
npm install
npm run dev
```

Open:

- `http://localhost:3000` -> redirects to `/ka`
- `http://localhost:3000/ka`
- `http://localhost:3000/en`

## Build

```bash
npm run build
npm run start
```
