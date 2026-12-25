# Vernon E. Baumrind — Author website

A responsive React JSX author website, ready for Vercel as a Next.js App Router project.

- Author biography and welcome message
- Book covers, full descriptions, purchasing links and reading/discussion guide
- No public reviews or ratings
- Newsletter and contact forms, protected author dashboard, editable page and book content
- Self-hosted fonts and image assets

## Deploy on Vercel

1. Import this GitHub repository, using the `main` branch.
2. Select the **Next.js** framework preset, leave the root directory as `./`, and use the default output. Build command: `npm run build`.
3. Deploy. The public-facing pages work using the supplied author content without a database.
4. To enable the admin dashboard, durable content updates, contact enquiries and newsletter subscriptions, configure the database below in Vercel and redeploy. No database credentials or private records are included in this repository.

### Database and administration

Create a new Cloudflare D1 database in an account you control. In the database console, run the SQL in `db/schema.sql` (safe to run again). Create a restricted Cloudflare D1 API token with permission to query and update that database. Configure the following **server-only** environment variables in Vercel Project Settings:

| Variable | Description |
| --- | --- |
| `D1_ACCOUNT_ID` | Cloudflare account ID |
| `D1_DATABASE_ID` | D1 database ID |
| `D1_API_TOKEN` | Authorized Cloudflare API token, stored as a secret |
| `ADMIN_PASSWORD` | Unique strong administrator password, at least 12 characters |
| `ADMIN_SESSION_SECRET` | Random session-signing secret, at least 32 characters |

Generate a session secret locally with `openssl rand -hex 32`. Do not commit real .env files or prefix these variables with `NEXT_PUBLIC_`. After configuring the environment variables and redeploying, visit `/admin` and sign in using the administrator password. The original private hosted site's account session and database are not transferred. The dashboard signs sessions with server-side secrets; the browser never receives the secrets. Form records are kept in the database and downloadable as CSV from the dashboard. Automatic outbound email has not been configured.

See [Cloudflare D1 query API](https://developers.cloudflare.com/api/d1/methods/query/) and [Next.js on Vercel](https://vercel.com/docs/frameworks/full-stack/nextjs).

## Local development

Use Node 22.x, then:

```bash
npm ci
npm run dev
```

Open `http://localhost:3000`. Copy `.env.example` to `.env.local` when the database and admin credentials are available. Run `npm test` and `npm run build` for verification.

## Content and images

The book descriptions and discussion guide were developed from the author's questionnaire and published chapter references. The source includes existing book cover art, author photography, and fonts used by the website. Confirm the rights to the author photographs and book covers before distributing or republishing them. The author questionnaire itself, existing contact/subscriber records, and credentials are not included.
