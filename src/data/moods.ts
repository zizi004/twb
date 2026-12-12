export type Mood = {
  id: string
  label: string
  prompt: string
  topics: string[]
  phrases: string[]
}

/** Feelings mapped to topics and words that already appear in the catalogue. */
export const moods: Mood[] = [
  {
    id: 'weary',
    label: 'Weary',
    prompt: 'I am tired of carrying this',
    topics: ['weariness'],
    phrases: ['weary', 'carrying', 'tired'],
  },
  {
    id: 'anxious',
    label: 'Anxious',
    prompt: 'My heart is loud with worry',
    topics: ['fear'],
    phrases: ['worry', 'fear'],
  },
  {
    id: 'peace',
    label: 'Need peace',
    prompt: 'I need a quieter place',
    topics: ['peace'],
    phrases: ['peace', 'paix', 'quiet', 'still'],
  },
  {
    id: 'grateful',
    label: 'Grateful',
    prompt: 'I want to give thanks',
    topics: ['gratitude'],
    phrases: ['thanks', 'gratitude', 'mercy'],
  },
  {
    id: 'hope',
    label: 'Hopeful',
    prompt: 'I need hope for what is next',
    topics: ['hope'],
    phrases: ['hope', 'kindness'],
  },
  {
    id: 'forgiveness',
    label: 'Need forgiveness',
    prompt: 'I need to forgive or be forgiven',
    topics: ['forgiveness'],
    phrases: ['forgive', 'forgiveness'],
  },
  {
    id: 'waiting',
    label: 'Waiting',
    prompt: 'I am waiting and do not want to go numb',
    topics: ['waiting'],
    phrases: ['wait', 'patient', 'numb'],
  },
  {
    id: 'guidance',
    label: 'Need guidance',
    prompt: 'I need light for the next step',
    topics: ['guidance'],
    phrases: ['lamp', 'next step'],
  },
]
