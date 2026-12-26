# Put Maison Aurelle on GitHub and Vercel

## 1. GitHub (account: Azfarmoin)
In a terminal inside the unzipped folder:

    git init -b main
    git add .
    git commit -m "Maison Aurelle prototype"
    gh auth login                     # once, if you use the GitHub CLI
    gh repo create Azfarmoin/maison-aurelle --public --source=. --push

No CLI? Create an empty repo named `maison-aurelle` at github.com/new, then:

    git remote add origin https://github.com/Azfarmoin/maison-aurelle.git
    git push -u origin main

`.gitignore` already keeps `.env*` (secrets), `node_modules` and `.next` out of the repo. Never commit `.env.local`.

## 2. Vercel
1. vercel.com → Add New → Project → import `Azfarmoin/maison-aurelle`. Framework is detected as Next.js; keep the defaults.
2. Settings → Environment Variables (Production + Preview). Copy names from `.env.local.example`:
   - `NEXT_PUBLIC_SUPABASE_URL` = https://uckhopmosqxbrvjahkuz.supabase.co
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` (or the publishable key name used in the example file) = your publishable key
   - `SUPABASE_SERVICE_ROLE_KEY` = from Supabase dashboard → Settings → API (server-only; mark as Sensitive)
   - `OPENROUTER_API_KEY` = from openrouter.ai/keys (server-only, mark Sensitive); optional `OPENROUTER_MODEL` (default `openai/gpt-4o-mini`, any active OpenRouter model id)
   - or, instead of OpenRouter, `GEMINI_API_KEY` from Google AI Studio (server-only). If both are set, OpenRouter is used.
   - `ADMIN_EMAILS` = your admin email(s), comma separated
   - `NEXT_PUBLIC_SITE_URL` = your Vercel URL (or custom domain)
   - optional: `RESEND_API_KEY`, `EMAIL_FROM`
3. Deploy. Then in Supabase → Auth → URL Configuration add your Vercel URL and `https://YOUR-URL/reset-password` as redirect URLs.
4. Smoke test: register, add to bag, place a demo order, open `/admin` with an admin email, try the chat.

## Notes
- The database migrations are already applied to the `uckhopmosqxbrvjahkuz` Supabase project. For a fresh project run `supabase/migrations/0001*.sql` then `0002_features.sql`.
- Products added in `/admin` → Products are saved to `src/data/adminProducts.json` (and photos to `public/uploads/products/`). Commit those files and redeploy to publish them to production; set `SUPABASE_SERVICE_ROLE_KEY` so new SKUs sync to `public.inventory`.
- Rate limiters are in-memory per serverless instance; add a shared store (e.g. Upstash Redis) before real traffic.
- This is a fictional prototype: replace legal text and product copy before any real launch.
