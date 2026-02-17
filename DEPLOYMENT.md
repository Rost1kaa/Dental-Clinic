# Deployment Guide (Vercel)

## 1) Environment Variables

Set these in Vercel Project Settings:

- `NEXT_PUBLIC_SITE_URL`
- `FORMSPREE_ENDPOINT`
- `FORM_RATE_LIMIT_WINDOW_MS`
- `FORM_RATE_LIMIT_MAX_REQUESTS`
- `FORM_MIN_SUBMISSION_MS`

Notes:

- `FORMSPREE_ENDPOINT` must be server-only (do not use `NEXT_PUBLIC_`).
- `NEXT_PUBLIC_SITE_URL` must include scheme (example: `https://your-domain.com`).

## 2) Build Configuration

- Install command: `npm install`
- Build command: `npm run build`
- Output: default Next.js output

## 3) Deploy

Trigger a new deployment from Vercel after updating env vars.

## 4) Post-Deploy Checklist

1. `/` redirects to `/ka`.
2. `/ka` and `/en` both load successfully.
3. Contact form submits through `/api/contact` and arrives in Formspree.
4. `robots.txt` and `sitemap.xml` are accessible.

## 5) Troubleshooting 401 on Static Assets

If `/images/...` or other public files return `401` on Vercel:

1. Open `Project Settings` -> `Deployment Protection` (or `Authentication`).
2. Disable protection for the environment you are testing (Production/Preview), or allow public access.
3. Redeploy.

This is a Vercel access setting, not a Next.js code issue.
