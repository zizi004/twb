/**
 * Melodies shared by the audio generator and the on-device matcher.
 * `notes` are scale degrees. Songs, hymns, and worship can be identified.
 * Sermons and teachings keep a bed so their audio still builds, and they are not offered as song matches.
 */
export const melodyScores = [
  { id: 'quiet-harbor', kind: 'worship', root: 60, step: 0.42, melodyGain: 0.16, droneGain: 0.045, notes: [0, 2, 4, 5, 4, 2, 0, 4, 5, 7, 5, 4, 2, 0, 2, 0] },
  { id: 'morning-mercy', kind: 'hymn', root: 65, step: 0.48, melodyGain: 0.15, droneGain: 0.04, notes: [4, 4, 5, 4, 2, 0, 2, 4, 5, 5, 4, 2, 0, 2, 4, 2] },
  { id: 'lamp-for-the-path', kind: 'hymn', root: 57, step: 0.5, melodyGain: 0.15, droneGain: 0.04, notes: [0, 0, 4, 4, 5, 4, 2, 2, 0, 4, 7, 4, 2, 0, 4, 0] },
  { id: 'we-bring-our-thanks', kind: 'worship', root: 62, step: 0.36, melodyGain: 0.16, droneGain: 0.04, notes: [7, 7, 5, 4, 2, 4, 5, 4, 2, 0, 2, 4, 5, 4, 2, 0] },
  { id: 'still-small-voice', kind: 'song', root: 60, step: 0.55, melodyGain: 0.13, droneGain: 0.05, notes: [4, 2, 0, 2, 4, 5, 4, 2, 0, 4, 2, 0, 2, 0] },
  { id: 'tiens-moi-dans-la-paix', kind: 'hymn', root: 58, step: 0.5, melodyGain: 0.14, droneGain: 0.045, notes: [0, 2, 4, 2, 0, 5, 4, 2, 0, 2, 4, 5, 4, 2, 0, 0] },
  { id: 'courage-for-the-next-step', kind: 'worship', root: 64, step: 0.34, melodyGain: 0.16, droneGain: 0.04, notes: [0, 4, 7, 4, 0, 4, 5, 7, 9, 7, 5, 4, 2, 4, 0, 0] },
  { id: 'a-word-for-weary-hearts', kind: 'sermon', root: 48, step: 0.95, melodyGain: 0.09, droneGain: 0.07, notes: [0, 2, 4, 2, 0, 4, 2, 0] },
  { id: 'forgiveness-at-the-table', kind: 'sermon', root: 50, step: 0.85, melodyGain: 0.09, droneGain: 0.07, notes: [4, 2, 0, 2, 5, 4, 2, 0] },
  { id: 'learning-to-wait', kind: 'teaching', root: 53, step: 0.75, melodyGain: 0.1, droneGain: 0.06, notes: [0, 0, 2, 4, 2, 0, 5, 4, 2, 0] },
  { id: 'rivers-of-mercy', kind: 'worship', root: 67, step: 0.62, melodyGain: 0.16, droneGain: 0.04, notes: [4, 7, 9, 7, 4, 2, 0, 2, 4, 7, 4, 0, 2, 4, 2, 0] },
  { id: 'worthy-of-praise', kind: 'worship', root: 69, step: 0.58, melodyGain: 0.16, droneGain: 0.04, notes: [0, 0, 7, 7, 5, 4, 2, 4, 0, 4, 7, 9, 7, 5, 4, 0] },
  { id: 'great-is-your-love', kind: 'hymn', root: 55, step: 0.66, melodyGain: 0.15, droneGain: 0.04, notes: [2, 2, 4, 2, 0, -2, 0, 2, 4, 5, 4, 2, 0, 2, 4, 2] },
  { id: 'here-in-your-presence', kind: 'song', root: 63, step: 0.7, melodyGain: 0.14, droneGain: 0.04, notes: [7, 5, 4, 2, 0, 2, 4, 5, 4, 2, 0, 0, 2, 0, -2, 0] },
]
