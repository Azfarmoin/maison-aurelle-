# Maison Aurelle (fictional luxury commerce prototype)

Next.js 14 · TypeScript · Tailwind · Supabase (Postgres + Auth) · OpenRouter / Gemini chat assistant.

```bash
npm install
cp .env.local.example .env.local   # .env.local is already configured here; fill in any missing keys
npm run dev                         # http://localhost:3000
npm run chat:check                  # verifies the configured AI key + model with one tiny request
```
The storefront works without any keys. Accounts, orders and the assistant show a clear "not configured" message until you add them. With the current `.env.local`, the live Supabase browser client and OpenRouter chat are active; server-side order placement awaits `SUPABASE_SERVICE_ROLE_KEY`.

## 1. Supabase (accounts, orders, stock)
The live project `uckhopmosqxbrvjahkuz` is connected via `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`. Its schema and seed are already applied: `inventory`, `orders`, `order_lines`, `profiles`, `user_state`, `promo_codes`, `stock_alerts`, `reviews`, `addresses` all respond over REST and return 0 rows to anonymous clients (RLS is active).

For a fresh project:
1. Create a project at supabase.com.
2. SQL Editor → run **`supabase/migrations/0001_init.sql`**, then **`supabase/seed.sql`** (stock for every SKU), then **`supabase/migrations/0002_features.sql`**, then **`supabase/migrations/0003_profile_insert.sql`** (or `0001_init_shared_project.sql` instead of `0001_init.sql` if the project already hosts another app).
3. Authentication → Providers → Email. Leave "Confirm email" **on** for real use (the register page handles the "check your email" step), or turn it off for quick local testing.
   Authentication → URL Configuration: add your site URL (and `http://localhost:3000`) to Site URL / Redirect URLs.
4. Project Settings → API: copy the URL, anon/publishable key and service-role key into `.env.local`.
5. `npm run verify:supabase` checks tables, seed and that anonymous users are locked out (needs `SUPABASE_SERVICE_ROLE_KEY`).

How it is secured: all tables have Row Level Security. Users can only read their own profile, cart/wishlist and orders. Nobody can write orders or stock from the browser: orders are created only by `/api/orders` (server, service-role key) via the `place_order` function, which re-prices every line from the catalog, locks stock rows and decrements atomically (all-or-nothing). Guest orders are readable only with order id + email.

### Supabase CLI (login, init, link)
The CLI is installed (`npm install -g supabase`, v3.8.0) and `supabase init` has been run, creating `supabase/config.jsonc` and `supabase/README.md` beside the existing migrations and `seed.sql`.

```bash
supabase login                                  # interactive browser login in YOUR terminal
supabase init                                   # already done: supabase/config.jsonc
supabase link --project-ref uckhopmosqxbrvjahkuz # prompted for the DB password (or uses your access token)
npm run verify:supabase                         # smoke test once SUPABASE_SERVICE_ROLE_KEY is set
```
`supabase link` cannot be completed non-interactively here because `supabase login` requires a human browser session and the connection string contains a `[YOUR-DATABASE-PASSWORD]` placeholder, not the real password. Alternative for automation: export `SUPABASE_ACCESS_TOKEN` (from supabase.com/dashboard/account/tokens) and run `supabase link --project-ref uckhopmosqxbrvjahkuz`. `supabase/.temp` is gitignored; do not commit CLI state or secrets.

### Sign up & create account (live Supabase Auth)
`/register` creates a Supabase Auth user with the full name in `user_metadata` and connects to the live project `uckhopmosqxbrvjahkuz` using the publishable key. `npm run auth:check` reports the live auth settings.

**Why no email arrives:** the live project has `mailer_autoconfirm: false` (email confirmation ON). Supabase's built-in SMTP is for prototyping only — it is rate-limited (about 2 emails/hour), sends only to the project owner's address on the free plan, and frequently lands in spam. `/register` checks `GET /api/auth/status` live against Supabase Auth and shows a one-click link to the Email provider settings plus a **Re-check** button that unlocks instant sign-up as soon as confirmation is off. To create an account without waiting on that email, use one of these two options:

- **Option A — instant account creation via server (recommended for this prototype):** add `SUPABASE_SERVICE_ROLE_KEY` (Supabase Dashboard → Project Settings → API Keys → `service_role`) to `.env.local` and to your Vercel project's Environment Variables, then redeploy. `/register` then calls `POST /api/register`, which creates a *confirmed* user (`email_confirm: true`, also confirming any previously stuck unconfirmed account), upserts `public.profiles`, and signs the browser straight into `/account`. Set `ALLOW_INSTANT_SIGNUP=false` to disable this endpoint on a public deployment.
- **Option B — turn off email confirmation on the project:** run `supabase login && npm run auth:setup` (uses the Supabase Management API to set `mailer_autoconfirm: true` and register redirect URLs), or in the Dashboard go to Authentication → Providers → Email and turn **off** "Confirm email". Then `sb.auth.signUp(...)` returns a session immediately. Re-run `npm run auth:check` to confirm.

Without either option, `/register` uses standard `signUp`, shows the "Check your email" screen with a **Resend confirmation** button (60 s cooldown), and displays the troubleshooting tip above. If a confirmation link does arrive, `src/app/auth/callback/route.ts` exchanges the PKCE code for a session, ensures the profile row, and signs the user into `/account`. Run `supabase/migrations/0003_profile_insert.sql` in the SQL Editor if you want profile self-insert even on a shared project without the sign-up trigger.

**Supabase Dashboard setup** (Authentication → URL Configuration → Redirect URLs) — add these so confirmation and reset links work (also set Site URL to your origin):
```
http://localhost:3000/auth/callback
http://localhost:3000/account
http://localhost:3000/reset-password
https://maison-aurelle-fawn.vercel.app/auth/callback
https://maison-aurelle-fawn.vercel.app/account
https://maison-aurelle-fawn.vercel.app/reset-password
https://YOUR-SITE/auth/callback
https://YOUR-SITE/account
https://YOUR-SITE/reset-password
```

## 2. Chat assistant ("Ask Aurelle") — OpenRouter
OpenRouter is configured in `.env.local` (server-only; it never reaches the browser) and takes priority when `OPENROUTER_API_KEY` is set:
```
OPENROUTER_API_KEY=<your OpenRouter key>    # server only
OPENROUTER_MODEL=openai/gpt-4o-mini        # verified live with npm run chat:check
```
`openai/gpt-4o-mini` replaced the old default `google/gemini-2.0-flash-001`, which is no longer served on OpenRouter (404). Any active model id from https://openrouter.ai/models can be used via `OPENROUTER_MODEL`. Optional: `OPENROUTER_SITE_URL` / `OPENROUTER_APP_NAME` for attribution headers.

To use Gemini direct instead, unset `OPENROUTER_API_KEY`, put `GEMINI_API_KEY` in `.env.local`, run `npm run gemini:models` to list models your key can use, and set `GEMINI_MODEL`. With neither provider configured, the chat answers locally.

The server grounds every answer in catalog search results, adds the signed-in user's own recent orders, and instructs the model not to invent specs, prices, policies or stock.

## Tests
```bash
node tests/db.test.mjs          # migration + RLS, in-memory Postgres (pglite)
npx tsx tests/unit.test.ts      # pricing, validation, chat context
npx tsx tests/admin-products.test.ts  # dashboard product validation + catalog merge
# API/UI tests use local mock servers: see tests/mock-servers.mjs, .env.test, tests/api.test.mjs, tests/ui.test.mjs
```

## Known limits
- Base catalog/prices live in code (`src/data/catalog.ts`); admin-added products live in `src/data/adminProducts.json` and are merged at build time. Only stock and orders are in the database; moving the whole catalog to tables is the next step for a live CMS.
- No payment (add Stripe at checkout). Order status changes only by editing the `orders.status` column.
- Rate limiting is in-memory (per server instance); use Upstash/Redis for serverless production.
- Specs, prices, ratings and delivery/returns copy are placeholders.

## Admin
Set `ADMIN_EMAILS` (server env) to the emails allowed into `/admin` (confirmed accounts only): change order status and edit stock. Checked on the server for every request.

### Product dashboard (`/admin` → Products tab)
Admins can add, edit and delete products without editing source files:
- Form: title, brand, department, price / compare-at price, stock, sizes, materials, colours (`Name:#hex`), department specifications, collections, SEO description, and JPEG/PNG/WebP photo uploads (max 4 MB each, stored in `public/uploads/products/`). Without photos, products show their designed catalogue plate.
- Server routes: `GET/POST/PATCH/DELETE /api/admin/products` and `POST /api/admin/products/image`, all guarded by `isAdminUser()` (confirmed Supabase account whose email is in `ADMIN_EMAILS`). Validation lives in `src/lib/adminProductInput.ts`.
- Storage: created products are written to `src/data/adminProducts.json` and merged into `src/data/catalog.ts`, so search, filters, PDPs, cart, checkout pricing and chat see them. Each product gets unique `ADM-…-N` SKUs; when `SUPABASE_SERVICE_ROLE_KEY` is set, those SKUs are upserted into `public.inventory` so orders can place against live stock. `npm run seed:sql` includes them too.
- Publishing: in `npm run dev` new products appear immediately. In a production build the catalog is compiled at build time, so **rebuild/redeploy** (and commit `src/data/adminProducts.json` + `public/uploads/products/`) to publish changes. If the service-role key is missing, stock is saved in the JSON but not synced to Supabase inventory until you run the generated seed.

## Quality checks included
`node tests/a11y.test.mjs` runs axe-core (WCAG 2.1 AA) over 13 pages against a running server: 0 violations at the time of writing. Security headers are set in `next.config.js` (no CSP yet: add one once your deployment's script/font sources are fixed). `sitemap.xml` and `robots.txt` are generated; set `NEXT_PUBLIC_SITE_URL`.

## Adding product photos
Drop JPG/PNG/WEBP files into `public/images/products/` named `<slug>__<productId>__<NN>-<shot>.jpg` (exact names are in the shot list workbook), e.g. `belted-wool-coat__p0__01-hero-front.jpg`. They are picked up automatically on `npm run dev` / `npm run build` (or run `npm run images:index`) and ordered by the shot number NN. Products without files keep the designed placeholder views. Hand-wired photos in `src/data/catalog.ts` are overridden for a product once files named like this exist for it.

## Note: shared Supabase project
If your project already hosts another app (as "vibe" does: it has its own `profiles` table and sign-up trigger), use `supabase/migrations/0001_init_shared_project.sql` instead of `0001_init.sql`. It creates only the shop tables and the order function and never touches existing tables or triggers.

## Prototype illustrations

Every product without a real photo has 5 generated, stylised **illustrations** (labelled "ILLUSTRATION · PROTOTYPE"), not photographs. They use the naming convention `<slug>__<productId>__<NN>-<shot>.jpg` in `public/images/products/`. To replace one with a real photo, drop a file with the **same name** over it, then run `npm run images:index`. The generator sources are in `scripts/illustrations/` (they expect `/tmp/gen/prods.json`; adjust paths before re-running). Click any product image on a product page to open the zoom viewer (arrow keys, Esc).

## Chat assistant and LLM providers

The floating assistant is **local-first**: product searches, price limits ("under $300"), comparisons of two named products, care notes, shipping/returns/payment answers and order status are answered by `src/lib/chatLocal.ts` with **zero tokens** (and without any API key). Only open-ended questions go to OpenRouter (or Gemini as fallback), with a ~50-token system prompt, at most 2 catalog lines, one turn of context, `maxOutputTokens: 90`, and a 1-hour answer cache.

Provider order (`src/lib/llm.ts`): `OPENROUTER_API_KEY` → `GEMINI_API_KEY` → local only.

To switch Gemini on (only when OpenRouter is not configured):
1. Create a key at https://aistudio.google.com/apikey
2. Put `GEMINI_API_KEY=...` in `.env.local` (server-only; never commit it, never paste it in chat). Optionally set `GEMINI_MODEL`.
3. Run `npm run chat:check`; it makes one ~15-token request and tells you whether the key and model work.

Provider code lives in `src/lib/llm.ts` (OpenRouter), `src/lib/gemini.ts` (Gemini) and `src/lib/chatLocal.ts` (offline). Each answer shows its source in the chat ("Instant · 0 tokens" or "OpenRouter / Gemini · N tokens"). `npx tsx tests/tokens.test.ts` prints an estimate on a sample of 20 questions.
