# VÉLOR

VÉLOR is a fictional fashion house and demonstration storefront. *The Art of Contrast* introduces its Autumn/Winter 2026 collection. The site includes the editorial homepage, shop, collection and product pages, lookbook, journal, account routes, and protected administration.

## Run locally

Use Node.js 22.18 or later.

```sh
npm ci
npm run dev
```

Open the address printed by Vite. With the example environment, the catalog uses the included campaign and product seed. Wishlist and bag selections persist in the browser, while guest checkout shows a demonstration receipt without collecting payment details.

## Connect Supabase

1. Choose a dedicated VÉLOR Supabase project and apply the migration in `supabase/migrations` and catalog in `supabase/seed.sql`. The migration creates the catalog, customer records, orders, site correspondence, analytics, and media policies.
2. Copy `.env.example` to `.env.local` and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` to the project URL and public key. Set `VITE_SITE_URL` to the site's canonical HTTPS origin when preparing an indexable deployment. Keep Supabase service credentials in the Edge Function environment.
3. Configure Supabase Auth redirects for `/account` and `/reset-password` on the deployed origin and any local test origin. Provision test accounts through the Auth dashboard. Grant staff access by inserting the verified user's Auth UUID and the role `admin` into `public.user_roles`. Server policies also enforce that role.
4. Deploy the `correspondence`, `campaign-test`, and `resend-events` Edge Functions. Set `VELOR_SITE_URL` to the exact website origin. Supply the test provider configuration through `RESEND_API_KEY`, `VELOR_TEST_SENDER`, `VELOR_TEST_RECIPIENT`, and `RESEND_WEBHOOK_SECRET`. Point the Resend webhook at `resend-events`.

Public registration, password recovery, and public correspondence start disabled in the frontend. Enable signup in Supabase Auth and set `VITE_ENABLE_PUBLIC_SUBMISSIONS=true` and `VELOR_PUBLIC_SUBMISSIONS=enabled` only for an environment configured to accept those requests. Edge email delivery uses the configured test recipient. Checkout stays in demonstration mode.

## Test and build

```sh
npm run lint
npm run typecheck
npm test
npx playwright install chromium
npm run test:e2e
npm run build
npm run preview
```

The Playwright storefront tests use the unconfigured seed catalog. The production files are in `dist/`. The build emits route-level metadata documents, a sitemap, and a robots file. Deploy as a Vite project on Vercel using the included configuration for direct links and security headers.

## Photography and fonts

Campaign and product images were generated for VÉLOR and optimized as WebP. Instrument Serif and Manrope are self-hosted under the SIL Open Font License. The font licenses are in `public/licenses`.
