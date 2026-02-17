# Deployment Guide (Vercel + Supabase Postgres + Cloudinary)

## 1) Environment Variables (Vercel)

Set these in Vercel Project Settings:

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

Notes:

- `CLOUDINARY_API_SECRET`, `DATABASE_URL`, and `ADMIN_PASSWORD_HASH` are server-only.
- Do not use `NEXT_PUBLIC_` for secrets.

## 2) Prisma Migration

Run against production database:

```bash
npx prisma generate
npx prisma migrate deploy
```

## 3) Build and Deploy

Vercel auto-detects Next.js.

- Install command: `npm install`
- Build command: `npm run build`
- Output: default Next.js output

## 4) Post-deploy Checklist

1. `/` redirects to `/ka`.
2. `/ka` and `/en` render pages.
3. Admin login works with `ADMIN_USERNAME` + hashed password.
4. `/ka/admin` is protected and redirects to `/ka/login` when unauthenticated.
5. Contact form submits through `/api/contact` and arrives in Formspree.
6. Admin doctor photo upload stores image in Cloudinary (`cyan-smile/doctors/*`).
7. Public doctor cards load Cloudinary photos with `next/image`.
8. `robots.txt` and `sitemap.xml` are accessible.
