import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildStudyQueue,
  computeWordStats,
  ratingToStatus,
  selectPriorityFeedWords,
} from './studyQueue';
import { STARTER_WORDS } from '../data/starterData';

test('ratingToStatus maps flashcard ratings to exact mastery statuses', () => {
  assert.equal(ratingToStatus('again'), 'New');
  assert.equal(ratingToStatus('good'), 'Learning');
  assert.equal(ratingToStatus('mastered'), 'Mastered');
});

test('buildStudyQueue prioritizes New then Learning words and excludes Mastered in due scope', () => {
  const queue = buildStudyQueue(STARTER_WORDS, 'due');
  assert.equal(queue.length, 4);
  assert.equal(queue[0].status, 'New');
  assert.equal(queue[1].status, 'New');
  assert.equal(queue[2].status, 'Learning');
  assert.equal(queue[3].status, 'Learning');
});

test('buildStudyQueue includes all words in all scope sorted by priority', () => {
  const queue = buildStudyQueue(STARTER_WORDS, 'all');
  assert.equal(queue.length, 5);
  assert.equal(queue[queue.length - 1].status, 'Mastered');
});

test('computeWordStats calculates accurate counts and mastery percentage', () => {
  const stats = computeWordStats(STARTER_WORDS);
  assert.deepEqual(stats, {
    total: 5,
    newCount: 2,
    learningCount: 2,
    masteredCount: 1,
    dueCount: 4,
    masteryPercent: 20,
  });

  const emptyStats = computeWordStats([]);
  assert.equal(emptyStats.masteryPercent, 0);
  assert.equal(emptyStats.total, 0);
});

test('selectPriorityFeedWords puts New and Learning words before Mastered', () => {
  const selected = selectPriorityFeedWords(STARTER_WORDS, 4);
  assert.equal(selected.length, 4);
  assert.ok(selected.every((w) => w.status !== 'Mastered'));
});
