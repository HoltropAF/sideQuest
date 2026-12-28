-- SideQuest: everything your own Supabase project needs. Run it once, in the SQL Editor of
-- a new project. It can be run again; nothing is removed.

create table if not exists public.sidequest_activities (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  remark text,
  personal_note text,
  locations text[] not null default '{}',
  categories text[] not null default '{}',
  price numeric,
  price_unit text,
  min_people integer,
  duration text,
  website_url text,
  recommendation text,
  visited_at date,
  photo_paths text[] not null default '{}',
  notion_photo_urls text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.sidequest_saved (
  owner_id uuid not null references auth.users (id) on delete cascade,
  activity_id uuid not null references public.sidequest_activities (id) on delete cascade,
  saved_at timestamptz not null default now(),
  primary key (owner_id, activity_id)
);

create table if not exists public.sidequest_visits (
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null check (char_length(id) between 1 and 80),
  item_id text not null check (char_length(item_id) between 1 and 80),
  data jsonb not null default '{}'::jsonb check (octet_length(data::text) <= 40000),
  deleted boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (owner_id, id)
);

-- Every account reaches only its own rows.
do $$
declare t text;
begin
  foreach t in array array['sidequest_activities', 'sidequest_saved', 'sidequest_visits'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('drop policy if exists "SideQuest read own" on public.%I', t);
    execute format('create policy "SideQuest read own" on public.%I for select to authenticated using ((select auth.uid()) = owner_id)', t);
    execute format('drop policy if exists "SideQuest update own" on public.%I', t);
    execute format('create policy "SideQuest update own" on public.%I for update to authenticated using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id)', t);
    execute format('drop policy if exists "SideQuest delete own" on public.%I', t);
    execute format('create policy "SideQuest delete own" on public.%I for delete to authenticated using ((select auth.uid()) = owner_id)', t);
    execute format('drop policy if exists "SideQuest add own" on public.%I', t);
  end loop;
end $$;
create policy "SideQuest add own" on public.sidequest_activities for insert to authenticated with check ((select auth.uid()) = owner_id);
create policy "SideQuest add own" on public.sidequest_visits for insert to authenticated with check ((select auth.uid()) = owner_id);
create policy "SideQuest add own" on public.sidequest_saved for insert to authenticated with check (
  (select auth.uid()) = owner_id
  and exists (select 1 from public.sidequest_activities a where a.id = activity_id and a.owner_id = (select auth.uid()))
);

-- A private place for photos, with a folder per account.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('sidequest-photos', 'sidequest-photos', false, 10485760, array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'])
on conflict (id) do nothing;

drop policy if exists "SideQuest photos: view own" on storage.objects;
create policy "SideQuest photos: view own" on storage.objects for select to authenticated
  using (bucket_id = 'sidequest-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "SideQuest photos: add own" on storage.objects;
create policy "SideQuest photos: add own" on storage.objects for insert to authenticated
  with check (bucket_id = 'sidequest-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "SideQuest photos: update own" on storage.objects;
create policy "SideQuest photos: update own" on storage.objects for update to authenticated
  using (bucket_id = 'sidequest-photos' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'sidequest-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "SideQuest photos: delete own" on storage.objects;
create policy "SideQuest photos: delete own" on storage.objects for delete to authenticated
  using (bucket_id = 'sidequest-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
