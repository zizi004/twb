-- Admin desk: plans, ads, and catalogue counts.
-- Stays on the free plan. Ads use a small public image bucket. No payment service is attached.

alter table public.profiles
  add column if not exists plan text not null default 'free' check (plan in ('free', 'premium'));

create or replace function public.protect_profile_plan()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.plan is distinct from old.plan and auth.uid() is not null and not public.is_admin() then
    raise exception 'Only an admin can change a plan';
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_protect_plan on public.profiles;
create trigger profiles_protect_plan
  before update on public.profiles
  for each row
  execute function public.protect_profile_plan();

create table if not exists public.ads (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 80),
  body text not null default '' check (char_length(body) <= 200),
  image_path text not null check (char_length(image_path) between 1 and 400),
  destination text not null default '' check (char_length(destination) <= 200),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.ads enable row level security;

drop policy if exists ads_read on public.ads;
create policy ads_read on public.ads
  for select to anon, authenticated
  using (active or public.is_admin());

drop policy if exists ads_insert_admin on public.ads;
create policy ads_insert_admin on public.ads
  for insert to authenticated
  with check (public.is_admin());

drop policy if exists ads_update_admin on public.ads;
create policy ads_update_admin on public.ads
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

grant select on public.ads to anon, authenticated;
grant insert, update, delete on public.ads to authenticated;

drop policy if exists ads_delete_admin on public.ads;
create policy ads_delete_admin on public.ads
  for delete to authenticated
  using (public.is_admin());

create or replace function public.admin_overview()
returns json
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Only an admin can see this';
  end if;
  return json_build_object(
    'songs', (select count(*) from public.audio_items where status = 'published'),
    'artists', (select count(*) from public.artists),
    'streams', (select coalesce(sum(plays), 0) from public.listen_counts),
    'listeners', (select count(*) from public.profiles),
    'premium', (select count(*) from public.profiles where plan = 'premium'),
    'ads', (select count(*) from public.ads where active)
  );
end;
$$;

revoke all on function public.admin_overview() from public;
grant execute on function public.admin_overview() to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'ads',
  'ads',
  true,
  1048576,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do nothing;

drop policy if exists ads_storage_read on storage.objects;
create policy ads_storage_read on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'ads');

drop policy if exists ads_storage_insert on storage.objects;
create policy ads_storage_insert on storage.objects
  for insert to authenticated
  with check (bucket_id = 'ads' and public.is_admin());

drop policy if exists ads_storage_delete on storage.objects;
create policy ads_storage_delete on storage.objects
  for delete to authenticated
  using (bucket_id = 'ads' and public.is_admin());
