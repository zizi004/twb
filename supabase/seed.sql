-- Catalogue rows. Listener libraries are created by each account, not seeded.

insert into public.artists (id, name, biography, genres, language) values
  ('amara-cole', 'Amara Cole', 'Amara writes worship songs for people who need a quieter place to pray.', array['Worship', 'Gospel'], 'English'),
  ('mercy-lane-choir', 'Mercy Lane Choir', 'Mercy Lane Choir sings hymns of peace, gratitude, and trust in English and French.', array['Hymns'], 'English and French'),
  ('grace-ibekwe', 'Grace Ibekwe', 'Grace leads congregational songs about gratitude and courage.', array['Worship'], 'English'),
  ('elias-ward', 'Pastor Elias Ward', 'Pastor Elias teaches at Harbor Light Church in Lagos. His messages are for people who are tired and still willing to hope.', array['Sermons'], 'English'),
  ('ada-mensah', 'Ada Mensah', 'Ada teaches the Bible at New Mercy Chapel in Accra, with a focus on waiting and trust.', array['Bible teaching'], 'English');

insert into public.churches (id, name, description, location) values
  ('harbor-light', 'Harbor Light Church', 'A congregation in Lagos gathering worship, hymns, and teaching in one library.', 'Lagos, Nigeria'),
  ('st-brigid', 'St Brigid Community', 'A community in Dublin with a hymn library centered on peace and gratitude.', 'Dublin, Ireland'),
  ('new-mercy', 'New Mercy Chapel', 'A chapel in Accra sharing worship songs and Bible teaching.', 'Accra, Ghana');

insert into public.audio_items (
  id, kind, title, description, artist_id, church_id, speaker, language, topics, scripture,
  duration_seconds, audio_path, published_on, lyrics, status
) values
  (
    'quiet-harbor', 'worship', 'Quiet Harbor',
    'A short worship song about trusting God when circumstances feel unsteady.',
    'amara-cole', 'harbor-light', null, 'English', array['peace', 'trust'], array['Psalm 46:1'],
    48, '/audio/quiet-harbor.wav', '2026-02-12',
    $lyrics$When the water rises, hold me still.
You are the quiet harbor.
I will trust your word until
the night becomes tomorrow.$lyrics$,
    'published'
  ),
  (
    'morning-mercy', 'hymn', 'Morning Mercy',
    'An original hymn about kindness that meets a person at the start of the day.',
    'mercy-lane-choir', 'st-brigid', null, 'English', array['gratitude', 'hope'], array['Lamentations 3:22'],
    48, '/audio/morning-mercy.wav', '2025-11-03',
    $lyrics$Morning mercy, new and wide,
meet me at the start of day.
What the night has left behind,
let your kindness wash away.$lyrics$,
    'published'
  ),
  (
    'lamp-for-the-path', 'hymn', 'Lamp for the Path',
    'A hymn about needing enough light for the next step, not the whole road.',
    'mercy-lane-choir', 'st-brigid', null, 'English', array['guidance', 'trust'], array['Psalm 119:105'],
    48, '/audio/lamp-for-the-path.wav', '2024-08-18',
    $lyrics$A lamp before my feet,
a word to light the way.
I do not need the whole road,
only grace enough for today.$lyrics$,
    'published'
  ),
  (
    'we-bring-our-thanks', 'worship', 'We Bring Our Thanks',
    'A congregational song of thanks for daily mercy.',
    'grace-ibekwe', 'new-mercy', null, 'English', array['gratitude', 'worship'], array['Psalm 100:4'],
    48, '/audio/we-bring-our-thanks.wav', '2026-05-01',
    $lyrics$We bring our thanks with open hands,
for daily bread and mercy planned.
Receive the song we came to sing,
and teach our hearts to rest again.$lyrics$,
    'published'
  ),
  (
    'still-small-voice', 'song', 'Still Small Voice',
    'A song about listening for God away from noise and hurry.',
    'amara-cole', 'harbor-light', null, 'English', array['peace', 'courage'], array['1 Kings 19:12'],
    48, '/audio/still-small-voice.wav', '2026-09-14',
    $lyrics$Not in the noise, not in the rush,
I hear a still small voice.
It calls me out of fear and fuss
to make a quieter choice.$lyrics$,
    'published'
  ),
  (
    'tiens-moi-dans-la-paix', 'hymn', 'Tiens-moi dans la paix',
    'A French hymn about being held in peace.',
    'mercy-lane-choir', 'st-brigid', null, 'French', array['peace', 'trust'], array['John 14:27'],
    48, '/audio/tiens-moi-dans-la-paix.wav', '2025-04-20',
    $lyrics$Tiens-moi dans la paix
quand le jour est lourd.
Ta parole reste vraie
jusqu'au bout du jour.$lyrics$,
    'published'
  ),
  (
    'courage-for-the-next-step', 'worship', 'Courage for the Next Step',
    'A worship song about asking for courage for one step, not a finished plan.',
    'grace-ibekwe', 'new-mercy', null, 'English', array['courage', 'fear'], array['Joshua 1:9'],
    48, '/audio/courage-for-the-next-step.wav', '2026-10-02',
    $lyrics$Give me courage for the next step,
not the map of every year.
When my heart is loud with worry,
let your promise draw me near.$lyrics$,
    'published'
  ),
  (
    'a-word-for-weary-hearts', 'sermon', 'A Word for Weary Hearts',
    $desc$Pastor Elias Ward speaks to people who are tired of pretending they are fine, and points them to God's promise to strengthen and help them.$desc$,
    'elias-ward', 'harbor-light', 'Pastor Elias Ward', 'English', array['hope', 'courage', 'weariness'], array['Isaiah 41:10'],
    48, '/audio/a-word-for-weary-hearts.wav', '2026-03-08', null, 'published'
  ),
  (
    'forgiveness-at-the-table', 'sermon', 'Forgiveness at the Table',
    'A sermon on forgiving as people who have been forgiven, without pretending that harm never happened.',
    'elias-ward', 'harbor-light', 'Pastor Elias Ward', 'English', array['forgiveness'], array['Matthew 6:14'],
    48, '/audio/forgiveness-at-the-table.wav', '2026-06-22', null, 'published'
  ),
  (
    'learning-to-wait', 'teaching', 'Learning to Wait',
    'A Bible teaching on waiting without going numb.',
    'ada-mensah', 'new-mercy', 'Ada Mensah', 'English', array['waiting', 'trust'], array['Lamentations 3:25'],
    48, '/audio/learning-to-wait.wav', '2025-01-19', null, 'published'
  ),
  (
    'rivers-of-mercy', 'worship', 'Rivers of Mercy',
    'A worship song about mercy that meets a person again at the start of the day.',
    'amara-cole', 'harbor-light', null, 'English', array['gratitude', 'hope'], array['Lamentations 3:22'],
    48, '/audio/rivers-of-mercy.wav', '2026-11-02',
    $lyrics$Mercy flowing like a river,
new with every morning light.
I will wade into the water
and trust you through the night.$lyrics$,
    'published'
  ),
  (
    'worthy-of-praise', 'worship', 'Worthy of Praise',
    'A congregational song of praise, with the room singing together.',
    'grace-ibekwe', 'new-mercy', null, 'English', array['worship', 'gratitude'], array['Psalm 150:6'],
    48, '/audio/worthy-of-praise.wav', '2026-11-18',
    $lyrics$You are worthy of the praise we bring,
hearts awake and voices rising.
Every breath becomes an offering.
You are worthy of the song we sing.$lyrics$,
    'published'
  ),
  (
    'great-is-your-love', 'hymn', 'Great Is Your Love',
    'A hymn about a love wider than the road in front of us.',
    'mercy-lane-choir', 'st-brigid', null, 'English', array['hope', 'trust'], array['Psalm 36:5'],
    48, '/audio/great-is-your-love.wav', '2026-08-09',
    $lyrics$Great is your love, wider than the sky,
faithful and sure when the road is long.
We will remember and we will lift you high.
Great is your love, and your love is strong.$lyrics$,
    'published'
  ),
  (
    'here-in-your-presence', 'song', 'Here in Your Presence',
    'A quiet song about laying the day down and finding peace.',
    'amara-cole', 'harbor-light', null, 'English', array['peace', 'worship'], array['Psalm 16:11'],
    48, '/audio/here-in-your-presence.wav', '2026-12-01',
    $lyrics$Here in your presence I can breathe.
The hurry fades, the noise grows thin.
I lay the day down at your feet
and let your peace come in again.$lyrics$,
    'published'
  );

insert into public.audio_chapters (audio_id, title, start_seconds, position) values
  ('a-word-for-weary-hearts', 'The weight you are carrying', 0, 0),
  ('a-word-for-weary-hearts', 'You can stop pretending', 3, 1),
  ('a-word-for-weary-hearts', 'A promise to stay', 5, 2),
  ('forgiveness-at-the-table', 'Come to the table', 0, 0),
  ('forgiveness-at-the-table', 'What forgiveness is not', 3, 1),
  ('forgiveness-at-the-table', 'What we are asked to do', 5, 2),
  ('learning-to-wait', 'The wait', 0, 0),
  ('learning-to-wait', 'Numb is not patience', 3, 1),
  ('learning-to-wait', 'The Lord is good to those who wait', 5, 2);

insert into public.transcript_segments (audio_id, start_seconds, end_seconds, body, position) values
  ('a-word-for-weary-hearts', 0, 3, 'You have been carrying this longer than you have admitted.', 0),
  ('a-word-for-weary-hearts', 3, 5, 'You do not have to walk in and pretend you are fine.', 1),
  ('a-word-for-weary-hearts', 5, 8, 'Do not fear, for I am with you. I will strengthen you and help you.', 2),
  ('forgiveness-at-the-table', 0, 3, 'Forgiveness begins where we tell the truth about what happened.', 0),
  ('forgiveness-at-the-table', 3, 5, 'It does not mean the harm was small, or that trust returns today.', 1),
  ('forgiveness-at-the-table', 5, 8, 'Forgive, as you have been forgiven, and leave the rest with God.', 2),
  ('learning-to-wait', 0, 3, 'Waiting is part of the life of faith, not a sign that God has left.', 0),
  ('learning-to-wait', 3, 5, 'Going numb is not the same as being patient.', 1),
  ('learning-to-wait', 5, 8, 'The Lord is good to those who wait for him.', 2);

insert into public.content_reviews (audio_id, status, notes) values
  ('a-word-for-weary-hearts', 'approved', 'Published message.'),
  ('forgiveness-at-the-table', 'approved', 'Published message.'),
  ('learning-to-wait', 'approved', 'Published message.');

insert into public.audio_credits (audio_id, person_name, role_name)
select id, case id
  when 'quiet-harbor' then 'Amara Cole'
  when 'morning-mercy' then 'Mercy Lane Choir'
  when 'lamp-for-the-path' then 'Mercy Lane Choir'
  when 'we-bring-our-thanks' then 'Grace Ibekwe'
  when 'still-small-voice' then 'Amara Cole'
  when 'tiens-moi-dans-la-paix' then 'Mercy Lane Choir'
  when 'courage-for-the-next-step' then 'Grace Ibekwe'
  when 'rivers-of-mercy' then 'Amara Cole'
  when 'worthy-of-praise' then 'Grace Ibekwe'
  when 'great-is-your-love' then 'Mercy Lane Choir'
  when 'here-in-your-presence' then 'Amara Cole'
  when 'a-word-for-weary-hearts' then 'Pastor Elias Ward'
  when 'forgiveness-at-the-table' then 'Pastor Elias Ward'
  else 'Ada Mensah'
end, 'Artist'
from public.audio_items;
