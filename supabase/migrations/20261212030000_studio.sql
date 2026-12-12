-- Creator drafts, review, recorded earnings, and play counts.
-- Stays on the free plan: one public audio bucket, 8 MB per file, no extra add-on.
-- The browser still does not receive the service role key.

create or replace function public.protect_profile_role()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- The SQL editor has no auth.uid(). A signed-in person still cannot change a role here.
  if new.role is distinct from old.role and auth.uid() is not null and not public.is_admin() then
    raise exception 'Only an admin can change a role';
  end if;
  return new;
end;
$$;

-- The first signed-in person can take the admin role once. Later changes stay with an admin.
create or replace function public.claim_first_admin()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'Sign in first';
  end if;
  lock table public.profiles in exclusive mode;
  if exists (select 1 from public.profiles where role = 'admin') then
    raise exception 'An admin already exists';
  end if;
  alter table public.profiles disable trigger profiles_protect_role;
  begin
    update public.profiles set role = 'admin' where id = auth.uid();
    alter table public.profiles enable trigger profiles_protect_role;
  exception when others then
    alter table public.profiles enable trigger profiles_protect_role;
    raise;
  end;
end;
$$;

revoke all on function public.claim_first_admin() from public;
grant execute on function public.claim_first_admin() to authenticated;

create table public.role_requests (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  requested_role text not null check (requested_role in ('creator', 'church')),
  note text not null default '' check (char_length(note) <= 200),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now()
);

create unique index role_requests_one_pending on public.role_requests (user_id) where status = 'pending';

create table public.earnings (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  period_label text not null check (char_length(period_label) between 1 and 40),
  amount_cents integer not null check (amount_cents >= 0 and amount_cents <= 100000000),
  currency text not null check (currency in ('USD', 'NGN', 'EUR', 'GBP')),
  note text not null default '' check (char_length(note) <= 200),
  recorded_at timestamptz not null default now()
);

create table public.listen_counts (
  audio_id text primary key references public.audio_items (id) on delete cascade,
  plays integer not null default 0 check (plays >= 0)
);

create table public.play_marks (
  audio_id text not null,
  actor text not null,
  marked_on date not null default (timezone('utc', now()))::date,
  primary key (audio_id, actor, marked_on)
);

create or replace function public.record_play(target text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  actor text := coalesce(auth.uid()::text, 'anon');
begin
  if not public.audio_is_published(target) then
    return;
  end if;
  begin
    insert into public.play_marks (audio_id, actor) values (target, actor);
  exception when unique_violation then
    return;
  end;
  insert into public.listen_counts (audio_id, plays)
  values (target, 1)
  on conflict (audio_id) do update set plays = public.listen_counts.plays + 1;
end;
$$;

revoke all on function public.record_play(text) from public;
grant execute on function public.record_play(text) to anon, authenticated;

alter table public.role_requests enable row level security;
alter table public.earnings enable row level security;
alter table public.listen_counts enable row level security;
alter table public.play_marks enable row level security;

create policy role_requests_insert on public.role_requests
  for insert to authenticated
  with check (
    user_id = auth.uid()
    and status = 'pending'
    and requested_role in ('creator', 'church')
  );

create policy role_requests_select on public.role_requests
  for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

create policy role_requests_update on public.role_requests
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy earnings_select on public.earnings
  for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

create policy earnings_insert_admin on public.earnings
  for insert to authenticated
  with check (public.is_admin());

create policy listen_counts_read on public.listen_counts
  for select to anon, authenticated
  using (true);

create policy artists_insert_creator on public.artists
  for insert to authenticated
  with check (
    exists (
      select 1 from public.profiles
      where id = auth.uid() and role in ('creator', 'church', 'admin')
    )
  );

create policy credits_insert_own on public.audio_credits
  for insert to authenticated
  with check (
    exists (
      select 1 from public.audio_items
      where id = audio_id and created_by = auth.uid()
    )
  );

create policy reviews_select_own on public.content_reviews
  for select to authenticated
  using (
    public.is_admin()
    or exists (
      select 1 from public.audio_items
      where audio_items.id = content_reviews.audio_id and audio_items.created_by = auth.uid()
    )
  );

create policy reviews_insert_own on public.content_reviews
  for insert to authenticated
  with check (
    status = 'pending'
    and reviewer_id is null
    and exists (
      select 1 from public.audio_items
      where audio_items.id = content_reviews.audio_id
        and audio_items.created_by = auth.uid()
        and audio_items.status = 'draft'
    )
  );

create policy reviews_update_admin on public.content_reviews
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

grant select, insert, update on public.role_requests to authenticated;
grant select, insert on public.earnings to authenticated;
grant select on public.listen_counts to anon, authenticated;
grant insert on public.artists to authenticated;
grant insert on public.audio_credits to authenticated;
grant insert, update on public.content_reviews to authenticated;
grant usage, select on sequence public.role_requests_id_seq to authenticated;
grant usage, select on sequence public.earnings_id_seq to authenticated;
grant usage, select on sequence public.audio_credits_id_seq to authenticated;
grant usage, select on sequence public.content_reviews_id_seq to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'tracks',
  'tracks',
  true,
  8388608,
  array['audio/wav', 'audio/wave', 'audio/x-wav', 'audio/mpeg', 'audio/mp3', 'audio/mp4', 'audio/webm', 'audio/ogg', 'audio/aac']
)
on conflict (id) do nothing;

create policy tracks_read on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'tracks');

create policy tracks_insert_own on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'tracks'
    and (storage.foldername(name))[1] = auth.uid()::text
    and exists (
      select 1 from public.profiles
      where id = auth.uid() and role in ('creator', 'church', 'admin')
    )
  );

create policy tracks_delete_own on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'tracks'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.is_admin()
    )
  );
