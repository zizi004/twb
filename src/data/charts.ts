/** Demonstration listen counts. These are not measurements of real listeners. */
export const sampleListenCounts = {
  weekly: {
    'quiet-harbor': 900,
    'we-bring-our-thanks': 700,
    'still-small-voice': 500,
    'courage-for-the-next-step': 300,
    'morning-mercy': 640,
    'lamp-for-the-path': 400,
    'tiens-moi-dans-la-paix': 220,
    'a-word-for-weary-hearts': 510,
    'forgiveness-at-the-table': 300,
    'learning-to-wait': 180,
  },
  monthly: {
    'quiet-harbor': 2100,
    'we-bring-our-thanks': 3200,
    'still-small-voice': 1600,
    'courage-for-the-next-step': 2800,
    'morning-mercy': 1500,
    'lamp-for-the-path': 1800,
    'tiens-moi-dans-la-paix': 900,
    'a-word-for-weary-hearts': 1100,
    'forgiveness-at-the-table': 800,
    'learning-to-wait': 1400,
  },
} as const

export type ChartPeriod = keyof typeof sampleListenCounts
