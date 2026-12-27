export type MasteryStatus = 'New' | 'Learning' | 'Mastered';

export type FeedFormat = 'story' | 'news' | 'lyrics' | 'script';

export type NavTab = 'word-bank' | 'memorize' | 'context-feed' | 'settings';

export type StudyRating = 'again' | 'good' | 'mastered';

export interface VocabWord {
  id: string;
  word: string;
  partOfSpeech: string;
  phonetic: string;
  definition: string;
  synonyms: string[];
  example: string;
  status: MasteryStatus;
  createdAt: string;
  updatedAt: string;
  reviewCount: number;
}

export interface FeedItem {
  id: string;
  format: FeedFormat;
  title: string;
  subtitle?: string;
  content: string;
  targetWords: string[];
  bookmarked: boolean;
  createdAt: string;
}

export interface AppData {
  version: number;
  words: VocabWord[];
  feedItems: FeedItem[];
}

export interface AutoFillResponse {
  word: string;
  partOfSpeech: string;
  phonetic: string;
  definition: string;
  synonyms: string[];
  example: string;
}

export interface WordStats {
  total: number;
  newCount: number;
  learningCount: number;
  masteredCount: number;
  dueCount: number;
  masteryPercent: number;
}
