-- Whole visits, synced between the devices of one account (SideQuest 0.12.0).
-- Adds one new table. It changes and removes nothing that is there, and can be run again.
create table if not exists public.sidequest_visits (
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null check (char_length(id) between 1 and 80),
  item_id text not null check (char_length(item_id) between 1 and 80),
  data jsonb not null default '{}'::jsonb check (octet_length(data::text) <= 40000),
  deleted boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (owner_id, id)
);

alter table public.sidequest_visits enable row level security;
revoke all on public.sidequest_visits from anon;
grant select, insert, update, delete on public.sidequest_visits to authenticated;

drop policy if exists "SideQuest users read own visits" on public.sidequest_visits;
create policy "SideQuest users read own visits" on public.sidequest_visits
  for select to authenticated using ((select auth.uid()) = owner_id);
drop policy if exists "SideQuest users add own visits" on public.sidequest_visits;
create policy "SideQuest users add own visits" on public.sidequest_visits
  for insert to authenticated with check ((select auth.uid()) = owner_id);
drop policy if exists "SideQuest users update own visits" on public.sidequest_visits;
create policy "SideQuest users update own visits" on public.sidequest_visits
  for update to authenticated using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
drop policy if exists "SideQuest users delete own visits" on public.sidequest_visits;
create policy "SideQuest users delete own visits" on public.sidequest_visits
  for delete to authenticated using ((select auth.uid()) = owner_id);
