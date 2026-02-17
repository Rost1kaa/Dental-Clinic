# CyanSmile Dental Clinic

Bilingual dental clinic website built with Next.js App Router (`ka` default, `en` secondary).

## Stack

- Next.js 16 + React 19 + TypeScript (strict)
- Tailwind CSS
- next-intl (`/ka`, `/en`)
- Formspree via secure server proxy (`/api/contact`)
- Zod validation + rate limiting

## Environment

Copy `.env.example` to `.env` and set values:

```bash
cp .env.example .env
```

Required keys:

- `NEXT_PUBLIC_SITE_URL`
- `FORMSPREE_ENDPOINT`
- `FORM_RATE_LIMIT_WINDOW_MS`
- `FORM_RATE_LIMIT_MAX_REQUESTS`
- `FORM_MIN_SUBMISSION_MS`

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
