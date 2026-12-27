import type { AutoFillResponse, FeedFormat, FeedItem, VocabWord } from '../types/vocab';

export async function requestAutoFillWord(word: string): Promise<AutoFillResponse> {
  const response = await fetch('/api/gemini/autofill', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ word }),
  });

  const data = (await response.json().catch(() => ({}))) as Partial<AutoFillResponse> & {
    error?: string;
  };

  if (!response.ok) {
    throw new Error(data.error || `Auto-fill failed (${response.status}).`);
  }

  if (!data.definition) {
    throw new Error('Could not retrieve a complete definition. Please try again.');
  }

  return {
    word: data.word || word,
    partOfSpeech: data.partOfSpeech || '',
    phonetic: data.phonetic || '',
    definition: data.definition,
    synonyms: Array.isArray(data.synonyms) ? data.synonyms : [],
    example: data.example || '',
  };
}

export async function requestFeedBatch(
  words: VocabWord[],
  preferredFormat: FeedFormat | 'all' = 'all'
): Promise<FeedItem[]> {
  const response = await fetch('/api/gemini/feed', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      words: words.map((w) => ({
        word: w.word,
        definition: w.definition,
        status: w.status,
      })),
      preferredFormat,
    }),
  });

  const data = (await response.json().catch(() => ({}))) as {
    items?: FeedItem[];
    error?: string;
  };

  if (!response.ok) {
    throw new Error(data.error || `Feed generation failed (${response.status}).`);
  }

  if (!Array.isArray(data.items) || data.items.length === 0) {
    throw new Error('No feed items were generated. Please try again.');
  }

  return data.items;
}
