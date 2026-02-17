# Deployment Guide (Vercel + Supabase Postgres + Cloudinary)

## 1) Environment Variables (Vercel)

Set these in Vercel Project Settings:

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

Notes:

- `CLOUDINARY_API_SECRET`, `DATABASE_URL`, `DIRECT_URL`, `ADMIN_PASSWORD_HASH`, and `ADMIN_SESSION_SECRET` are server-only.
- Do not use `NEXT_PUBLIC_` for secrets.
- `NEXT_PUBLIC_SITE_URL` must include scheme (e.g. `https://your-domain.com`).
- If `db.<project-ref>.supabase.co:5432` is unreachable, use Supabase pooler URLs:
  - `DATABASE_URL`: transaction pooler (`:6543` + `pgbouncer=true`)
  - `DIRECT_URL`: session pooler (`:5432`)

## 2) Prisma Migration

Run against production database:

```bash
npx prisma generate
npx prisma migrate deploy
npx prisma db seed
```

Or run a single command:

```bash
npm run db:deploy
```

## 3) Build and Deploy

Vercel auto-detects Next.js.

- Install command: `npm install`
- Build command: `npm run build`
- Output: default Next.js output

## 4) Post-deploy Checklist

1. `/` redirects to `/ka`.
2. `/ka` and `/en` render pages.
3. Admin login works with the password hashed in `ADMIN_PASSWORD_HASH`.
4. `/ka/admin` is protected and redirects to `/ka/admin/login` when unauthenticated.
5. Contact form submits through `/api/contact` and arrives in Formspree.
6. Admin doctor photo upload stores image in Cloudinary (`cyan-smile/doctors/*`).
7. Public doctor cards load Cloudinary photos with `next/image`.
8. `robots.txt` and `sitemap.xml` are accessible.
