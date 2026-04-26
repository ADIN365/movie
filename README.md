This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## GitHub Actions secrets

The workflows in `.github/workflows/` require these repository secrets:

| Secret        | Purpose                                                                        |
| ------------- | ------------------------------------------------------------------------------ |
| `SITE_URL`    | Public origin of the deployed site (e.g. `https://kdb.example.com`). No trailing slash required — the workflow strips it. |
| `CRON_SECRET` | Shared secret sent as `x-cron-secret`. Must equal the `CRON_SECRET` env var on the deployed app. ≥16 chars. |

Set them at **Settings → Secrets and variables → Actions → New repository secret**.

Workflows:

- **`sync-contents.yml`** — daily 03:00 KST (18:00 UTC). Calls `POST /api/cron/sync-contents?type=all&pages=5`. `workflow_dispatch` accepts `type` and `pages` overrides.
- **`sync-ai-reviews.yml`** — hourly. Calls `POST /api/cron/sync-ai-reviews?batch_size=50`. `workflow_dispatch` accepts `batch_size`.
- **`health-check.yml`** — daily 09:00 KST (00:00 UTC). Calls `GET /api/cron/health`. On failure opens an issue via `peter-evans/create-issue-from-file` with the response body attached.

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
