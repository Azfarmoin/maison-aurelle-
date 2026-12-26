-- Allow a confirmed user to ensure their own profile row exists, including on shared
-- Supabase projects where the handle_new_user sign-up trigger is not installed.
-- Run in Supabase SQL Editor or via `supabase db push` after linking.
drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles
  for insert to authenticated with check (auth.uid() = id);
