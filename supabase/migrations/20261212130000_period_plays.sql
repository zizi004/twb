-- Week and month charts count recorded play starts. Catalogue clips are 48 seconds.

create or replace function public.period_plays(span text)
returns table (audio_id text, plays bigint)
language sql
stable
security definer
set search_path = public
as $$
  select play_marks.audio_id, count(*)::bigint as plays
  from public.play_marks
  where play_marks.marked_on >= (timezone('utc', now()))::date
    - case when span = 'monthly' then 29 else 6 end
  group by play_marks.audio_id;
$$;

revoke all on function public.period_plays(text) from public;
grant execute on function public.period_plays(text) to anon, authenticated;

-- Apply this duration update when the 48-second files are on the public site.
-- The live rows stay at 8 seconds until then, so the current files match the player clock.
update public.audio_items
set duration_seconds = 48
where id in (
  'quiet-harbor',
  'morning-mercy',
  'lamp-for-the-path',
  'we-bring-our-thanks',
  'still-small-voice',
  'tiens-moi-dans-la-paix',
  'courage-for-the-next-step',
  'a-word-for-weary-hearts',
  'forgiveness-at-the-table',
  'learning-to-wait'
);
