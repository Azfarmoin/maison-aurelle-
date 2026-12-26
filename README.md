# Maison Aurelle (fictional luxury commerce prototype)

Next.js 14 · TypeScript · Tailwind · Supabase (Postgres + Auth) · OpenRouter / Gemini chat assistant.

## Live connections

| Service | Value | Where it is used |
| --- | --- | --- |
| Supabase project URL | `https://uckhopmosqxbrvjahkuz.supabase.co` | `NEXT_PUBLIC_SUPABASE_URL` |
| Supabase project ref | `uckhopmosqxbrvjahkuz` | `supabase link --project-ref uckhopmosqxbrvjahkuz` |
| Supabase publishable (anon) key | `sb_publishable_9HfQ7zncF6mbuG_YNo9Qlg_s4Sj60o4` | `NEXT_PUBLIC_SUPABASE_ANON_KEY` (browser-safe, protected by RLS) |
| Postgres connection string | `postgresql://postgres:[YOUR-DATABASE-PASSWORD]@db.uckhopmosqxbrvjahkuz.supabase.co:5432/postgres` | CLI / direct SQL only — replace `[YOUR-DATABASE-PASSWORD]` with the real password from Supabase Dashboard → Project Settings → Database |
| Chat model provider | OpenRouter (`openai/gpt-4o-mini`) | `OPENROUTER_API_KEY` + `OPENROUTER_MODEL` in `.env.local`, **server-only** |

The OpenRouter API key and the Supabase service-role key are **secrets**: they are stored only in `.env.local` (gitignored) and must never be committed to git, put in README/docs, or sent to the browser. `.env.local` in this workspace is already filled with the live Supabase URL, publishable key, OpenRouter key and verified model.

**Still needed to finish live server-side setup** (get from Supabase Dashboard → Project Settings → API / Database):
- `SUPABASE_SERVICE_ROLE_KEY` in `.env.local` — required for server-side order creation, stock decrements and `npm run verify:supabase` (server-only).
- Your Supabase account access token or database password to complete `supabase login` + `supabase link` (see below).
- `ADMIN_EMAILS` in `.env.local` for `/admin` access.

## Run locally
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

### Motion extras (v15)
Below-the-fold photos unveil with a wipe as they scroll in; cards get a pointer-following light; prices count to the new value when you change an option; the zoom viewer supports drag-to-browse and double-click zoom. All of it is disabled under `prefers-reduced-motion`. Tests: `tests/motion2.test.mjs`, `tests/motion3.test.mjs`, `tests/lightbox.test.mjs`.
Product illustrations are now lit and textured (fabric/leather/wood grain, soft shadows); regenerate with `scripts/illustrations/run.cjs`.

### 3D product renders (v16)
Bags, furniture, home, beauty and tech illustrations are rendered from procedural 3D models (three.js, soft shadows, PBR materials) in headless Chromium: `scripts/illustrations/3d/` (needs `npm i three@0.160.0` next to it and `/tmp/gen/prods.json`; see the paths at the top of `render3d.cjs`). Clothing remains 2D illustration. All images are still labelled "ILLUSTRATION · PROTOTYPE".

## Features added in v17
- **Compare** (up to 3 products, `/compare`) and **recently viewed** rail. Tray persists in localStorage.
- **Reviews**: real only. Verified buyers (an order containing the product, signed in) can post one review per product; nothing is pre-filled, so products show "no reviews yet" until someone orders and reviews.
- **Returns & cancellation**: owners can cancel while `received`/`preparing` (atomic restock via `cancel_order`); return requests after `delivered` are approved/rejected in `/admin` (approve restocks and sets status `returned`).
- **Address book** (`/account`, max 10), **promo codes** (demo: `WELCOME10`, `SAVE50`, `FREESHIP`; defined in table `promo_codes`), **gift wrap + note** ($8).
- **Size guide** dialog and **back-in-stock alerts** (`/api/alerts`, stored in `stock_alerts`; no email is sent automatically).
- **Order emails**: set `RESEND_API_KEY` + `EMAIL_FROM` to send; otherwise skipped. Admins can preview any order's email from the Orders table.
- **Currency display** (USD/EUR/GBP/PKR): display only, fixed demo rates in `src/lib/catalog.ts`; orders are always recorded in USD.
- **Installable app (PWA)**: manifest, icons, offline page; the service worker registers in production builds only.
- **Database**: run `supabase/migrations/0002_features.sql` after `0001` (already applied to the `vibe` project).
- **Account recovery**: `/forgot-password` emails a reset link (Supabase Auth; add `<your-site>/reset-password` to the Auth redirect URLs), `/reset-password` sets the new password; the account page has a profile form (name, password).
- **Legal pages**: `/legal/privacy`, `/legal/terms`, `/legal/shipping-returns` are template prototype text, not legal advice.

## Security (v19)
- Headers: strict CSP (no objects/frames, `connect-src` limited to self + your Supabase URL), HSTS, COOP, nosniff, frame-ancestors, referrer/permissions policies. `script-src` keeps `'unsafe-inline'` (Next.js inline bootstrap); move to nonces for stricter CSP.
- API guard (`src/middleware.ts`): cross-origin writes rejected (403), bodies >64 KB rejected (413), 240 req/min per IP (`API_RATE_MAX`). Per-route limits on orders, reviews, promo, alerts, chat. All in-memory: use a shared store (Upstash/Redis) on serverless.
- Secrets: OpenRouter/Gemini keys and Supabase service-role key are server-only and live in gitignored `.env.local`; the repo scan finds none. RLS on every table; order/cancel functions callable by service_role only; admin = confirmed email in `ADMIN_EMAILS`.
- Dependencies: Next.js pinned to 14.2.35 (last 14.x). `npm audit` still lists advisories that are fixed only in Next 15/16 (mostly Server Actions, image optimizer (disabled here), i18n, rewrites, none of which this app uses); plan an upgrade to Next 16 before a real launch. Dev-only tooling moved to devDependencies.
- Not covered: payments/PCI (none), CAPTCHA, 2FA, WAF, penetration test.

## v20 notes
- Garment illustrations re-rendered: symmetric silhouettes, ribbed hems/cuffs, cloth-fold lighting (still labelled illustrations, not photographs).
- Motion: scroll-reading progress hairline and staggered rise of product cards (transform only; disabled under reduced motion).
- Testing tip: the chat route allows 20 messages/min per IP, so run the UI tests a minute after the API tests (which exercise that limit) or on a fresh server.
- v21 motion: pinned horizontal "Every department" scene (desktop; plain swipe strip on mobile / reduced motion), scroll-scrubbed zoom on the dining editorial image. Test: `node tests/motion4.test.mjs`.
- v22 (anti-slop audit): removed the pinned scroll scene, the endless-loop ticker and the card slide-up in favour of a native, user-controlled departments strip. Remaining judgment calls: Lenis smooth scroll and the "View" cursor label (both disabled under reduced motion / touch).
- v23 motion: route curtain now wipes in, shows the wordmark and wipes out; add-to-bag draws a tick; error messages shake; order page opens with a drawn confirmation seal, filling status bar and rising line items; heading tracking shift on hover. All off under reduced motion.
- v25 vibe: static paper grain + soft vignette, page tone deepens through dark editorial sections; fixed invisible wishlist icons/badges inside dark sections.
- v26 renders: 3D products re-rendered with a post-processing chain (ambient occlusion, restrained bloom, ACES), soft area-light shadows (5 jittered key-light samples averaged, also sub-pixel anti-aliasing), a seamless studio floor, and rougher "lived-in" materials (leather creases and pores, smudged roughness maps, mottled colour, scratched metal). Regenerate with `scripts/illustrations/3d/render3d.cjs` (needs three.js + Playwright; about 35 min for all).
- v27: phone product pages get a sticky add-to-bag bar (appears once the main button scrolls away; says "Choose options" until a size/colour is picked); chat launcher collapses to an icon on phones. Test: `node tests/sticky.test.mjs`.
- v28 (desktop): product gallery images magnify 1.85x under the pointer (mouse/trackpad only, off under reduced motion); click still opens the lightbox. Test: `node tests/zoom.test.mjs`.
- v29 chatbot motion: staggered starter chips and product chips, directional message entrances (you from the right, Aurelle from the left with a soft de-blur), typing caret while a reply streams, send button "ready" pop. All off under reduced motion.
- v30 chatbot design: editorial welcome (numbered question list with slide/arrow hover), labelled assistant messages with a margin rule, right-aligned user messages, red focus bar on the input (replaces the boxed outline), wider panel, "View →" affordance on product chips.
- v31 chat: panel unfolds from the launcher corner with its contents following; header shows a thinking sweep while a reply is pending; launcher lifts on hover.
- v32 chat: time-of-day greeting ("Good evening, Ayesha") above the welcome line, using the signed-in first name when available.
- v33 chat model: OpenRouter support. Set `OPENROUTER_API_KEY` (+ optional `OPENROUTER_MODEL`, default `openai/gpt-4o-mini`, verified live; pick any active id from openrouter.ai/models). Falls back to Gemini if only `GEMINI_API_KEY` is set; with neither, chat answers locally. `npm run chat:check` tests whichever is configured. Tests: `tests/openrouter.test.mjs` (needs a second server on :3112, see file header).
- v34 smoothness: removed the full-screen multiply-blended grain, header backdrop blur and per-image multiply blend (they halved scroll frame rate in a software-rendered test: 33 ms -> 16.7 ms median); Lenis now uses lerp smoothing; page wipe shortened to 0.7 s; buttons get a bottom-up fill sweep on hover. Everything animated uses transform/opacity only.
- v35 premium transitions: four-strip staggered page wipe (transform only, 1 s), header tucks away on scroll-down / returns on scroll-up (not while hovered or focused), hairlines draw in on scroll (`data-draw`). Test: `node tests/premium.test.mjs`.

## v36 — micro-interactions
- Toast confirmations ("Saved to your wishlist", "Added to compare", …) via `src/lib/toast.ts` + `Toaster.tsx` (transform/opacity only, `role=status`, respects reduced motion).
- `tests/toast.test.mjs` covers it.

## v37
- Heart pop + ring when saving; bag button bump when an item is added; footer wordmark wipe-reveal and drawn hairlines; hairline trigger loosened to 98%. `tests/v37.test.mjs`.

## v38
- Alternating reveal directions (left/up/right) in grids, staggered bag-drawer rows, press-scale feedback on buttons. CSS only.

## v39
- Footer link nudge, input focus underline, selected-state pop. CSS only.

## v40
- Nav/footer text scramble on hover, scroll-speed skew on product cards, diagonal wipe reveal on card images. tests/v40.test.mjs.

## v41 — 100-effect motion library, wired into the site
- `src/app/fx.css` (generated by `scripts/gen-fx.py`): exactly 100 effects (39 hover, 47 entrance, 10 loop, 4 stagger), class `fx-NAME` (+ `.play`).
- `src/components/FxAuto.tsx` applies them to live pages with role-appropriate pools (hover on links/buttons/filters/inputs, entrance on labels/titles/headings/accents/paragraphs/lists/footer, event effects: rubber on qty buttons, ripple on buttons, jello on invalid fields, shake on alerts, glitch on 404). ~65 distinct effects appear via pools plus 5 event effects; the remaining ones (e.g. invert, hue-turn, spin) are deliberately unused because they would look wrong on this site. No demo page. `tests/fx.test.mjs` counts them.

## v43
- Added invert (logo hover), strike-draw (struck prices), bob (chat launcher glyph), stretch-x (hr), and event effects: heartbeat/shake-y/wobble from wishlist/compare toasts, tada on "Added to bag" and order confirmation, gradient text on the 404. About 77 of the 100 effects are now live; the rest (e.g. hue-turn, spin, orbit, sharpen, warm-up, colour-up) have no fitting place on this site.

## v44 — products spin
- Card images do a turntable Y-rotation on hover (desktop pointers); the product page image spins once on load and has a "Spin 360°" button. These are 2D illustrations rotated in CSS 3D, not 3D models. `tests/spin.test.mjs`.

## v45 — more detail
- Product page: "Reference" table (SKU, brand, department, collections, colours, sizes, materials, availability, added, tags — real catalogue data; specs remain placeholders) and "Plate 01 / 05 — view" captions.
- Site: corner crop marks that fade in on card-image hover, tabular figures for micro labels.
- Images: garment illustrations (all 17 garment titles incl. the older "II" variants, 155 images) re-rendered with inset topstitching clipped to the silhouette; this also replaced stale "II" renders that still had the old broken sleeve. Bags/furniture/home/beauty/tech 3D renders unchanged.
- Fix: entrance effects now wait with opacity:0 instead of visibility:hidden so keyboard users can focus them; skew-on-scroll decay is frame-rate independent.
