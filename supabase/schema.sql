-- Run in Supabase SQL Editor. Each signed-in account can read and change only its own app state.
create table if not exists public.trainer_app_state (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null default '{"students":[]}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.trainer_app_state enable row level security;

drop policy if exists "Users read own trainer state" on public.trainer_app_state;
create policy "Users read own trainer state"
  on public.trainer_app_state for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "Users insert own trainer state" on public.trainer_app_state;
create policy "Users insert own trainer state"
  on public.trainer_app_state for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "Users update own trainer state" on public.trainer_app_state;
create policy "Users update own trainer state"
  on public.trainer_app_state for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

revoke all on public.trainer_app_state from anon;
grant select, insert, update on public.trainer_app_state to authenticated;
