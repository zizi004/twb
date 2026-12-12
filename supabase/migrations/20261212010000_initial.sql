-- TWB Sound catalogue, accounts, and listener library.
-- The anon key can read published rows. Each person can change only their own library and profile name.
-- Publishing audio and changing roles stay with an admin. The service role is not used by the browser.

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '',
  role text not null default 'listener' check (role in ('listener', 'creator', 'church', 'admin')),
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data ->> 'display_name', ''), split_part(new.email, '@', 1), 'Listener')
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

create or replace function public.protect_profile_role()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role is distinct from old.role and not public.is_admin() then
    raise exception 'Only an admin can change a role';
  end if;
  return new;
end;
$$;

create trigger profiles_protect_role
  before update on public.profiles
  for each row
  execute function public.protect_profile_role();

create table public.artists (
  id text primary key,
  name text not null,
  biography text not null default '',
  genres text[] not null default '{}',
  language text not null default 'English'
);

create table public.churches (
  id text primary key,
  name text not null,
  description text not null default '',
  location text not null default ''
);

create table public.audio_items (
  id text primary key,
  kind text not null check (kind in ('song', 'hymn', 'sermon', 'teaching', 'worship')),
  title text not null,
  description text not null default '',
  artist_id text not null references public.artists (id),
  church_id text references public.churches (id),
  speaker text,
  language text not null,
  topics text[] not null default '{}',
  scripture text[] not null default '{}',
  duration_seconds integer not null check (duration_seconds > 0),
  audio_path text not null,
  published_on date not null,
  lyrics text,
  status text not null default 'draft' check (status in ('draft', 'published')),
  created_by uuid references public.profiles (id)
);

create index audio_items_artist_id_idx on public.audio_items (artist_id);
create index audio_items_church_id_idx on public.audio_items (church_id);
create index audio_items_status_idx on public.audio_items (status);

create table public.audio_credits (
  id bigint generated always as identity primary key,
  audio_id text not null references public.audio_items (id) on delete cascade,
  person_name text not null,
  role_name text not null
);

create table public.audio_chapters (
  id bigint generated always as identity primary key,
  audio_id text not null references public.audio_items (id) on delete cascade,
  title text not null,
  start_seconds numeric not null check (start_seconds >= 0),
  position integer not null check (position >= 0)
);

create table public.transcript_segments (
  id bigint generated always as identity primary key,
  audio_id text not null references public.audio_items (id) on delete cascade,
  start_seconds numeric not null check (start_seconds >= 0),
  end_seconds numeric not null check (end_seconds >= start_seconds),
  body text not null,
  position integer not null check (position >= 0)
);

create table public.transcription_jobs (
  id uuid primary key default gen_random_uuid(),
  audio_id text not null references public.audio_items (id) on delete cascade,
  status text not null default 'queued' check (status in ('queued', 'running', 'ready', 'failed')),
  message text not null default '',
  created_at timestamptz not null default now()
);

create table public.content_reviews (
  id bigint generated always as identity primary key,
  audio_id text not null references public.audio_items (id) on delete cascade,
  reviewer_id uuid references public.profiles (id),
  status text not null check (status in ('pending', 'approved', 'rejected')),
  notes text not null default '',
  created_at timestamptz not null default now()
);

create table public.favorites (
  user_id uuid not null references public.profiles (id) on delete cascade,
  audio_id text not null references public.audio_items (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, audio_id)
);

create table public.follows (
  user_id uuid not null references public.profiles (id) on delete cascade,
  target_type text not null check (target_type in ('artist', 'church')),
  target_id text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, target_type, target_id)
);

create table public.playlists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  description text not null default '' check (char_length(description) <= 200),
  created_at timestamptz not null default now()
);

create table public.playlist_items (
  playlist_id uuid not null references public.playlists (id) on delete cascade,
  audio_id text not null references public.audio_items (id) on delete cascade,
  position integer not null check (position >= 0),
  primary key (playlist_id, audio_id)
);

create table public.listening_history (
  user_id uuid not null references public.profiles (id) on delete cascade,
  audio_id text not null references public.audio_items (id) on delete cascade,
  position_seconds numeric not null default 0 check (position_seconds >= 0),
  updated_at timestamptz not null default now(),
  primary key (user_id, audio_id)
);

create or replace function public.audio_is_published(target text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.audio_items
    where id = target and status = 'published'
  );
$$;

create or replace function public.owns_playlist(target uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.playlists
    where id = target and user_id = auth.uid()
  );
$$;

alter table public.profiles enable row level security;
alter table public.artists enable row level security;
alter table public.churches enable row level security;
alter table public.audio_items enable row level security;
alter table public.audio_credits enable row level security;
alter table public.audio_chapters enable row level security;
alter table public.transcript_segments enable row level security;
alter table public.transcription_jobs enable row level security;
alter table public.content_reviews enable row level security;
alter table public.favorites enable row level security;
alter table public.follows enable row level security;
alter table public.playlists enable row level security;
alter table public.playlist_items enable row level security;
alter table public.listening_history enable row level security;

create policy profiles_select_own on public.profiles
  for select to authenticated
  using (id = auth.uid() or public.is_admin());

create policy profiles_update_own on public.profiles
  for update to authenticated
  using (id = auth.uid() or public.is_admin())
  with check (id = auth.uid() or public.is_admin());

create policy artists_read on public.artists
  for select to anon, authenticated
  using (true);

create policy churches_read on public.churches
  for select to anon, authenticated
  using (true);

create policy audio_read on public.audio_items
  for select to anon, authenticated
  using (status = 'published' or created_by = auth.uid() or public.is_admin());

create policy audio_insert_draft on public.audio_items
  for insert to authenticated
  with check (
    created_by = auth.uid()
    and status = 'draft'
    and exists (
      select 1 from public.profiles
      where id = auth.uid() and role in ('creator', 'church', 'admin')
    )
  );

create policy audio_update_own on public.audio_items
  for update to authenticated
  using (created_by = auth.uid() or public.is_admin())
  with check (
    public.is_admin()
    or (created_by = auth.uid() and status = 'draft')
  );

create policy credits_read on public.audio_credits
  for select to anon, authenticated
  using (public.audio_is_published(audio_id) or public.is_admin());

create policy chapters_read on public.audio_chapters
  for select to anon, authenticated
  using (public.audio_is_published(audio_id) or public.is_admin());

create policy segments_read on public.transcript_segments
  for select to anon, authenticated
  using (public.audio_is_published(audio_id) or public.is_admin());

create policy jobs_read_admin on public.transcription_jobs
  for select to authenticated
  using (public.is_admin());

create policy reviews_read_admin on public.content_reviews
  for select to authenticated
  using (public.is_admin());

create policy favorites_own on public.favorites
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy follows_own on public.follows
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy playlists_own on public.playlists
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy playlist_items_own on public.playlist_items
  for all to authenticated
  using (public.owns_playlist(playlist_id))
  with check (public.owns_playlist(playlist_id));

create policy history_own on public.listening_history
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

grant usage on schema public to anon, authenticated;
grant select on public.artists, public.churches, public.audio_items, public.audio_credits, public.audio_chapters, public.transcript_segments to anon, authenticated;
grant select, update on public.profiles to authenticated;
grant select, insert, update, delete on public.favorites, public.follows, public.playlists, public.playlist_items, public.listening_history to authenticated;
grant insert, update on public.audio_items to authenticated;
grant select on public.transcription_jobs, public.content_reviews to authenticated;
