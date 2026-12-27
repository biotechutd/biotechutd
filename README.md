# Biotech UTD Website

Notebook-inspired website for Biotech UTD, built with Next.js, Tailwind CSS, TypeScript, and Cloudflare Workers.

## Development

Officer-editable content lives in `src/content`. Frontend code lives in `src/app`, `src/components`, and `src/lib`.
Cloudflare Worker backend code lives in `src/backend`.

If you just want to test the frontend,

```bash
npm install
npm run dev
```

For local Worker testing, copy `.dev.vars.example` to `.dev.vars` and fill in the secret values. Then run:

```bash
npm run build
npx wrangler dev
```

## Cloudflare Secrets

The contact form backend reads Worker secrets from Cloudflare. Add or update them with Wrangler:

```bash
npx wrangler secret put DISCORD_WEBHOOK_URL
npx wrangler secret put GOOGLE_SERVICE_ACCOUNT_EMAIL
npx wrangler secret put GOOGLE_PRIVATE_KEY
npx wrangler secret put GOOGLE_SHEET_ID
```

To see which secrets exist without printing their values:

```bash
npx wrangler secret list
```

Contact submissions notify Discord role `1538970608388546641`. The Worker
limits submissions to five requests per minute per IP at each Cloudflare
location.

To enable Turnstile, create a widget for the site's hostname. Set
`NEXT_PUBLIC_TURNSTILE_SITE_KEY` in the Next.js build environment and set
`TURNSTILE_SECRET_KEY` in the Worker environment. For local testing, set
the public key in `.env.local` and the secret in `.dev.vars`. Build and
deploy the static assets with the matching Worker secret. Until both keys
are configured, keep both unset to use the rate-limited form without a
challenge.
