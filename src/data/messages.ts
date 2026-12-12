import type { MessageRecord } from '@/types/catalogue'

export const messages: MessageRecord[] = [
  {
    audioId: 'a-word-for-weary-hearts',
    summary: 'The message moves from the weight people carry, to permission to stop pretending, and then to the promise that God will strengthen and help.',
    reviewStatus: 'approved',
    chapters: [
      { title: 'The weight you are carrying', startSeconds: 0 },
      { title: 'You can stop pretending', startSeconds: 3 },
      { title: 'A promise to stay', startSeconds: 5 },
    ],
    transcript: [
      { startSeconds: 0, endSeconds: 3, text: 'You have been carrying this longer than you have admitted.' },
      { startSeconds: 3, endSeconds: 5, text: 'You do not have to walk in and pretend you are fine.' },
      { startSeconds: 5, endSeconds: 8, text: 'Do not fear, for I am with you. I will strengthen you and help you.' },
    ],
    scripture: [
      { reference: 'Isaiah 41:10', placement: 'in-message' },
      { reference: 'Matthew 11:28', placement: 'further-reading' },
    ],
  },
  {
    audioId: 'forgiveness-at-the-table',
    summary: 'The message tells the truth about harm, sets aside the idea that forgiveness means trust returns today, and asks people to forgive as they have been forgiven.',
    reviewStatus: 'approved',
    chapters: [
      { title: 'Come to the table', startSeconds: 0 },
      { title: 'What forgiveness is not', startSeconds: 3 },
      { title: 'What we are asked to do', startSeconds: 5 },
    ],
    transcript: [
      { startSeconds: 0, endSeconds: 3, text: 'Forgiveness begins where we tell the truth about what happened.' },
      { startSeconds: 3, endSeconds: 5, text: 'It does not mean the harm was small, or that trust returns today.' },
      { startSeconds: 5, endSeconds: 8, text: 'Forgive, as you have been forgiven, and leave the rest with God.' },
    ],
    scripture: [
      { reference: 'Matthew 6:14', placement: 'in-message' },
      { reference: 'Romans 12:18', placement: 'further-reading' },
    ],
  },
  {
    audioId: 'learning-to-wait',
    summary: 'The teaching separates going numb from patience, and rests on the goodness of the Lord toward those who wait.',
    reviewStatus: 'approved',
    chapters: [
      { title: 'The wait', startSeconds: 0 },
      { title: 'Numb is not patience', startSeconds: 3 },
      { title: 'The Lord is good to those who wait', startSeconds: 5 },
    ],
    transcript: [
      { startSeconds: 0, endSeconds: 3, text: 'Waiting is part of the life of faith, not a sign that God has left.' },
      { startSeconds: 3, endSeconds: 5, text: 'Going numb is not the same as being patient.' },
      { startSeconds: 5, endSeconds: 8, text: 'The Lord is good to those who wait for him.' },
    ],
    scripture: [
      { reference: 'Lamentations 3:25', placement: 'in-message' },
      { reference: 'Psalm 27:14', placement: 'further-reading' },
    ],
  },
]
