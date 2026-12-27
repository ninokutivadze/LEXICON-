import type { AppData, FeedItem, VocabWord } from '../types/vocab';

const SEED_DATE = '2026-12-20T09:00:00.000Z';

export const STARTER_WORDS: VocabWord[] = [
  {
    id: 'seed-ephemeral',
    word: 'ephemeral',
    partOfSpeech: 'adjective',
    phonetic: '/ɪˈfem.ər.əl/',
    definition: 'Lasting for a very short time; transitory and quickly fading.',
    synonyms: ['fleeting', 'transient', 'brief'],
    example: 'Morning mist over the harbor is ephemeral, vanishing within minutes of sunrise.',
    status: 'New',
    createdAt: SEED_DATE,
    updatedAt: SEED_DATE,
    reviewCount: 0,
  },
  {
    id: 'seed-ubiquitous',
    word: 'ubiquitous',
    partOfSpeech: 'adjective',
    phonetic: '/juːˈbɪk.wɪ.təs/',
    definition: 'Present, appearing, or found everywhere at the same time.',
    synonyms: ['omnipresent', 'pervasive', 'widespread'],
    example: 'Contactless payment terminals have become ubiquitous in neighborhood cafes.',
    status: 'New',
    createdAt: SEED_DATE,
    updatedAt: SEED_DATE,
    reviewCount: 0,
  },
  {
    id: 'seed-pragmatic',
    word: 'pragmatic',
    partOfSpeech: 'adjective',
    phonetic: '/præɡˈmæt.ɪk/',
    definition: 'Dealing with things sensibly and realistically based on practical considerations rather than abstract theory.',
    synonyms: ['practical', 'realistic', 'matter-of-fact'],
    example: 'She took a pragmatic approach to the tight deadline by cutting nonessential features first.',
    status: 'Learning',
    createdAt: SEED_DATE,
    updatedAt: SEED_DATE,
    reviewCount: 2,
  },
  {
    id: 'seed-eloquent',
    word: 'eloquent',
    partOfSpeech: 'adjective',
    phonetic: '/ˈel.ə.kwənt/',
    definition: 'Fluent, expressive, and persuasive in speaking or writing.',
    synonyms: ['articulate', 'expressive', 'persuasive'],
    example: 'His eloquent closing remarks convinced even the most skeptical committee members.',
    status: 'Learning',
    createdAt: SEED_DATE,
    updatedAt: SEED_DATE,
    reviewCount: 3,
  },
  {
    id: 'seed-resilient',
    word: 'resilient',
    partOfSpeech: 'adjective',
    phonetic: '/rɪˈzɪl.jənt/',
    definition: 'Able to withstand or recover quickly from difficult conditions, setbacks, or change.',
    synonyms: ['adaptable', 'hardy', 'buoyant'],
    example: 'Coastal grasses are remarkably resilient, bending through winter storms without snapping.',
    status: 'Mastered',
    createdAt: SEED_DATE,
    updatedAt: SEED_DATE,
    reviewCount: 5,
  },
];

export const STARTER_FEED_ITEMS: FeedItem[] = [
  {
    id: 'seed-feed-story-1',
    format: 'story',
    title: 'The Paper Lantern Maker',
    subtitle: 'Micro-fiction · 1 min read',
    content:
      'Every autumn, Mara folded rice-paper lanterns that she knew were ephemeral; a single sudden rain could undo an afternoon of steady brushwork. Her brother, ever the pragmatic craftsman, urged her to switch to waterproof vinyl. Yet when the twilight breeze lifted the fragile lanterns over the courtyard, even he fell silent before their eloquent glow—proof that beauty does not need to last forever to leave a resilient memory.',
    targetWords: ['ephemeral', 'pragmatic', 'eloquent', 'resilient'],
    bookmarked: false,
    createdAt: SEED_DATE,
  },
  {
    id: 'seed-feed-news-1',
    format: 'news',
    title: 'Cities Rethink Sidewalk Micro-Parks as Summer Heat Peaks',
    subtitle: 'Urban Design Desk · News Snippet',
    content:
      'Pocket shade gardens, once rare architectural experiments, are quickly becoming ubiquitous across mid-sized European and North American cities. Urban planners describe the shift as a pragmatic response to rising street-level temperatures: modular planters and drought-tolerant trees cost a fraction of full plaza rebuilds while creating noticeably cooler, more resilient pedestrian corridors.',
    targetWords: ['ubiquitous', 'pragmatic', 'resilient'],
    bookmarked: false,
    createdAt: SEED_DATE,
  },
  {
    id: 'seed-feed-lyrics-1',
    format: 'lyrics',
    title: 'Neon Rain on Fifth Street',
    subtitle: 'Original Verse & Chorus · Indie Folk',
    content:
      'City lights are ubiquitous tonight,\nSpilling silver on the crowded lane,\nEvery fleeting spark feels ephemeral,\nFading softly in the autumn rain.\n\nSing it slow, sing it eloquent and clear,\nKeep a resilient rhythm when the static starts to grow,\nEven quiet voices carry far from here,\nThrough the hum of the midnight glow.',
    targetWords: ['ubiquitous', 'ephemeral', 'eloquent', 'resilient'],
    bookmarked: false,
    createdAt: SEED_DATE,
  },
  {
    id: 'seed-feed-script-1',
    format: 'script',
    title: 'Why 5-Minute Notes Beat 2-Hour Study Marathons',
    subtitle: 'Short Video Script · 30s Monologue',
    content:
      'HOST: Quick question—have you noticed how coffee-shop productivity tips are ubiquitous online, yet half of them feel impossible to follow? Here is a more pragmatic habit. Motivation is ephemeral; it disappears by Tuesday afternoon. Instead of waiting to feel inspired, write three eloquent sentences using words you just learned. Five minutes a day builds a resilient routine that actually sticks.',
    targetWords: ['ubiquitous', 'pragmatic', 'ephemeral', 'eloquent', 'resilient'],
    bookmarked: false,
    createdAt: SEED_DATE,
  },
];

export function createStarterAppData(): AppData {
  return {
    version: 1,
    words: STARTER_WORDS.map((w) => ({ ...w, synonyms: [...w.synonyms] })),
    feedItems: STARTER_FEED_ITEMS.map((item) => ({
      ...item,
      targetWords: [...item.targetWords],
    })),
  };
}
