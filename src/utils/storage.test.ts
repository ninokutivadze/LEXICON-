import test from 'node:test';
import assert from 'node:assert/strict';
import {
  STORAGE_KEY,
  exportAppDataJson,
  loadAppData,
  mergeAppData,
  parseAndValidateImportJson,
  saveAppData,
  type StorageLike,
} from './storage';

function createMemoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem(key: string) {
      return map.has(key) ? map.get(key)! : null;
    },
    setItem(key: string, value: string) {
      map.set(key, value);
    },
  };
}

test('loadAppData seeds 5 starter words only when storage is empty', () => {
  const storage = createMemoryStorage();
  const initial = loadAppData(storage);

  assert.equal(initial.words.length, 5);
  assert.equal(initial.feedItems.length, 4);
  assert.ok(storage.getItem(STORAGE_KEY) !== null);
});

test('loadAppData preserves empty word bank if user deleted all words', () => {
  const storage = createMemoryStorage();
  saveAppData({ version: 1, words: [], feedItems: [] }, storage);

  const reloaded = loadAppData(storage);
  assert.equal(reloaded.words.length, 0);
  assert.equal(reloaded.feedItems.length, 0);
});

test('export and import round-trip preserves words, status, and bookmarks', () => {
  const storage = createMemoryStorage();
  const initial = loadAppData(storage);
  initial.words[0].status = 'Mastered';
  initial.feedItems[0].bookmarked = true;

  const exported = exportAppDataJson(initial);
  const imported = parseAndValidateImportJson(exported);

  assert.equal(imported.ok, true);
  if (imported.ok) {
    assert.equal(imported.data.words[0].status, 'Mastered');
    assert.equal(imported.data.feedItems[0].bookmarked, true);
  }
});

test('parseAndValidateImportJson rejects invalid JSON and missing words array', () => {
  const badJson = parseAndValidateImportJson('{not-json');
  assert.equal(badJson.ok, false);

  const missingWords = parseAndValidateImportJson(JSON.stringify({ feedItems: [] }));
  assert.equal(missingWords.ok, false);
});

test('mergeAppData merges by case-insensitive word key without duplicates', () => {
  const storage = createMemoryStorage();
  const current = loadAppData(storage);
  const incoming = {
    version: 1,
    words: [
      {
        ...current.words[0],
        status: 'Mastered' as const,
      },
      {
        id: 'new-1',
        word: 'serendipity',
        partOfSpeech: 'noun',
        phonetic: '/ˌser.ənˈdɪp.ə.ti/',
        definition: 'The occurrence of finding valuable things unexpectedly.',
        synonyms: ['chance', 'fortuity'],
        example: 'Meeting her mentor at the bookstore was pure serendipity.',
        status: 'New' as const,
        createdAt: '2026-12-27T00:00:00.000Z',
        updatedAt: '2026-12-27T00:00:00.000Z',
        reviewCount: 0,
      },
    ],
    feedItems: [],
  };

  const merged = mergeAppData(current, incoming, 'merge');
  assert.equal(merged.words.length, 6);
  const ephemeral = merged.words.find((w) => w.word === 'ephemeral');
  assert.equal(ephemeral?.status, 'Mastered');
});
