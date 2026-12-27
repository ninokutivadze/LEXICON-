import test from 'node:test';
import assert from 'node:assert/strict';
import { extractMatchedWords, tokenizeWithVocab } from './wordMatcher';
import { STARTER_WORDS } from '../data/starterData';
import type { VocabWord } from '../types/vocab';

const makeWord = (word: string, id = `id-${word}`): VocabWord => ({
  id,
  word,
  partOfSpeech: 'noun',
  phonetic: '',
  definition: `Definition of ${word}`,
  synonyms: [],
  example: '',
  status: 'New',
  createdAt: '2026-12-20T00:00:00.000Z',
  updatedAt: '2026-12-20T00:00:00.000Z',
  reviewCount: 0,
});

test('matches words case-insensitively across punctuation boundaries', () => {
  const text = 'Ephemeral moments fade—yet (pragmatic) habits stay!';
  const segments = tokenizeWithVocab(text, STARTER_WORDS);
  const matches = segments.filter((s) => s.type === 'match');

  assert.equal(matches.length, 2);
  assert.equal(matches[0].text, 'Ephemeral');
  assert.equal(matches[0].word?.word, 'ephemeral');
  assert.equal(matches[1].text, 'pragmatic');
  assert.equal(matches[1].word?.word, 'pragmatic');

  // Reconstructing segments reproduces exact input string
  assert.equal(segments.map((s) => s.text).join(''), text);
});

test('matches common English inflections and derived forms', () => {
  const text = 'She spoke eloquently and pragmatically, showing quiet resilience.';
  const segments = tokenizeWithVocab(text, STARTER_WORDS);
  const matchedWords = segments
    .filter((s) => s.type === 'match')
    .map((s) => ({ raw: s.text, canonical: s.word?.word }));

  assert.deepEqual(matchedWords, [
    { raw: 'eloquently', canonical: 'eloquent' },
    { raw: 'pragmatically', canonical: 'pragmatic' },
    { raw: 'resilience', canonical: 'resilient' },
  ]);
});

test('does not match partial substrings inside unrelated words', () => {
  const words = [makeWord('art'), makeWord('new')];
  const text = 'She knew how to start a smart new art project.';
  const segments = tokenizeWithVocab(text, words);
  const matches = segments.filter((s) => s.type === 'match').map((s) => s.text);

  assert.deepEqual(matches, ['new', 'art']);
});

test('extractMatchedWords returns unique vocabulary matches', () => {
  const text = 'Ubiquitous screens are ubiquitous, even when ephemeral.';
  const matched = extractMatchedWords(text, STARTER_WORDS);
  assert.deepEqual(
    matched.map((w) => w.word),
    ['ubiquitous', 'ephemeral']
  );
});
