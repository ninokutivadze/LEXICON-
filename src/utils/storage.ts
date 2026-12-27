import { createStarterAppData } from '../data/starterData';
import type { AppData, FeedFormat, FeedItem, MasteryStatus, VocabWord } from '../types/vocab';

export const STORAGE_KEY = 'lexicon_vocab_workspace_v1';
export const DATA_VERSION = 1;

const VALID_STATUSES: ReadonlySet<string> = new Set(['New', 'Learning', 'Mastered']);
const VALID_FORMATS: ReadonlySet<string> = new Set(['story', 'news', 'lyrics', 'script']);

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

function getDefaultStorage(): StorageLike | null {
  if (typeof window !== 'undefined' && window.localStorage) {
    return window.localStorage;
  }
  return null;
}

function sanitizeWord(raw: unknown, index: number): VocabWord | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const word = typeof obj.word === 'string' ? obj.word.trim() : '';
  const definition = typeof obj.definition === 'string' ? obj.definition.trim() : '';
  if (!word || !definition) return null;

  const now = new Date().toISOString();
  const rawStatus = typeof obj.status === 'string' && VALID_STATUSES.has(obj.status)
    ? (obj.status as MasteryStatus)
    : 'New';

  const synonyms = Array.isArray(obj.synonyms)
    ? obj.synonyms
        .filter((s): s is string => typeof s === 'string')
        .map((s) => s.trim())
        .filter(Boolean)
    : [];

  return {
    id:
      typeof obj.id === 'string' && obj.id.trim().length > 0
        ? obj.id.trim()
        : `imported-word-${Date.now()}-${index}`,
    word,
    partOfSpeech: typeof obj.partOfSpeech === 'string' ? obj.partOfSpeech.trim() : '',
    phonetic: typeof obj.phonetic === 'string' ? obj.phonetic.trim() : '',
    definition,
    synonyms,
    example: typeof obj.example === 'string' ? obj.example.trim() : '',
    status: rawStatus,
    createdAt: typeof obj.createdAt === 'string' ? obj.createdAt : now,
    updatedAt: typeof obj.updatedAt === 'string' ? obj.updatedAt : now,
    reviewCount: typeof obj.reviewCount === 'number' && Number.isFinite(obj.reviewCount) && obj.reviewCount >= 0
      ? Math.floor(obj.reviewCount)
      : 0,
  };
}

function sanitizeFeedItem(raw: unknown, index: number): FeedItem | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const title = typeof obj.title === 'string' ? obj.title.trim() : '';
  const content = typeof obj.content === 'string' ? obj.content.trim() : '';
  if (!title || !content) return null;

  const format: FeedFormat =
    typeof obj.format === 'string' && VALID_FORMATS.has(obj.format)
      ? (obj.format as FeedFormat)
      : 'story';

  const targetWords = Array.isArray(obj.targetWords)
    ? obj.targetWords
        .filter((w): w is string => typeof w === 'string')
        .map((w) => w.trim())
        .filter(Boolean)
    : [];

  return {
    id:
      typeof obj.id === 'string' && obj.id.trim().length > 0
        ? obj.id.trim()
        : `imported-feed-${Date.now()}-${index}`,
    format,
    title,
    subtitle: typeof obj.subtitle === 'string' ? obj.subtitle.trim() : undefined,
    content,
    targetWords,
    bookmarked: Boolean(obj.bookmarked),
    createdAt: typeof obj.createdAt === 'string' ? obj.createdAt : new Date().toISOString(),
  };
}

/**
 * Loads application data from localStorage.
 * Seeds starter words & feed ONLY when localStorage has no saved record yet.
 */
export function loadAppData(storage: StorageLike | null = getDefaultStorage()): AppData {
  if (!storage) {
    return createStarterAppData();
  }

  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (raw === null) {
      const starter = createStarterAppData();
      storage.setItem(STORAGE_KEY, JSON.stringify(starter));
      return starter;
    }

    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object') {
      const starter = createStarterAppData();
      storage.setItem(STORAGE_KEY, JSON.stringify(starter));
      return starter;
    }

    const obj = parsed as Record<string, unknown>;
    const words = Array.isArray(obj.words)
      ? obj.words.map(sanitizeWord).filter((w): w is VocabWord => w !== null)
      : [];
    const feedItems = Array.isArray(obj.feedItems)
      ? obj.feedItems.map(sanitizeFeedItem).filter((f): f is FeedItem => f !== null)
      : [];

    return {
      version: DATA_VERSION,
      words,
      feedItems,
    };
  } catch {
    return createStarterAppData();
  }
}

export function saveAppData(
  data: AppData,
  storage: StorageLike | null = getDefaultStorage()
): boolean {
  if (!storage) return false;
  try {
    const payload: AppData = {
      version: DATA_VERSION,
      words: data.words,
      feedItems: data.feedItems,
    };
    storage.setItem(STORAGE_KEY, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

export function exportAppDataJson(data: AppData): string {
  return JSON.stringify(
    {
      version: DATA_VERSION,
      exportedAt: new Date().toISOString(),
      words: data.words,
      feedItems: data.feedItems,
    },
    null,
    2
  );
}

export interface ImportResult {
  ok: true;
  data: AppData;
}

export interface ImportError {
  ok: false;
  error: string;
}

export function parseAndValidateImportJson(rawText: string): ImportResult | ImportError {
  const trimmed = rawText.trim();
  if (!trimmed) {
    return { ok: false, error: 'The selected file is empty.' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    return { ok: false, error: 'Invalid JSON file. Please select a valid Lexicon JSON export.' };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, error: 'Backup JSON must be an object containing a "words" array.' };
  }

  const obj = parsed as Record<string, unknown>;
  if (!Array.isArray(obj.words)) {
    return { ok: false, error: 'Backup JSON is missing a valid "words" list.' };
  }

  const words = obj.words.map(sanitizeWord).filter((w): w is VocabWord => w !== null);
  if (obj.words.length > 0 && words.length === 0) {
    return {
      ok: false,
      error: 'None of the entries in "words" had a valid word and definition.',
    };
  }

  const feedItems = Array.isArray(obj.feedItems)
    ? obj.feedItems.map(sanitizeFeedItem).filter((f): f is FeedItem => f !== null)
    : [];

  return {
    ok: true,
    data: {
      version: DATA_VERSION,
      words,
      feedItems,
    },
  };
}

export function mergeAppData(
  current: AppData,
  incoming: AppData,
  mode: 'replace' | 'merge'
): AppData {
  if (mode === 'replace') {
    return {
      version: DATA_VERSION,
      words: incoming.words,
      feedItems: incoming.feedItems,
    };
  }

  // Merge by case-insensitive word key (incoming updates or adds)
  const wordMap = new Map<string, VocabWord>();
  for (const w of current.words) {
    wordMap.set(w.word.trim().toLowerCase(), w);
  }
  for (const w of incoming.words) {
    wordMap.set(w.word.trim().toLowerCase(), w);
  }

  const feedMap = new Map<string, FeedItem>();
  for (const item of incoming.feedItems) {
    feedMap.set(item.id, item);
  }
  for (const item of current.feedItems) {
    if (!feedMap.has(item.id)) {
      feedMap.set(item.id, item);
    }
  }

  return {
    version: DATA_VERSION,
    words: Array.from(wordMap.values()),
    feedItems: Array.from(feedMap.values()),
  };
}
