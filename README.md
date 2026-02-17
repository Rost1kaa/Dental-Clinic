# CyanSmile Dental Clinic

Bilingual dental clinic website built with Next.js App Router (`ka` default, `en` secondary).

## Stack

- Next.js 16 + React 19 + TypeScript (strict)
- Tailwind CSS
- next-intl (`/ka`, `/en`)
- Prisma ORM (`DATABASE_URL`)
- Supabase as managed PostgreSQL host only
- Cloudinary for admin-uploaded doctor photos
- Formspree via server proxy (`/api/contact`)
- Zod validation + rate limiting

## Environment

Copy `.env.example` to `.env` and fill all values:

```bash
cp .env.example .env
```

Required keys:

- `NEXT_PUBLIC_SITE_URL`
- `DATABASE_URL`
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

## Database

Generate Prisma client and apply migrations:

```bash
npx prisma generate
npx prisma migrate deploy
npx prisma db seed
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
