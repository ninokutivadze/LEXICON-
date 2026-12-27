import type { MasteryStatus, StudyRating, VocabWord, WordStats } from '../types/vocab';

const STATUS_PRIORITY: Record<MasteryStatus, number> = {
  New: 0,
  Learning: 1,
  Mastered: 2,
};

export function ratingToStatus(rating: StudyRating): MasteryStatus {
  switch (rating) {
    case 'again':
      return 'New';
    case 'good':
      return 'Learning';
    case 'mastered':
      return 'Mastered';
  }
}

export function buildStudyQueue(
  words: VocabWord[],
  scope: 'due' | 'all' = 'due'
): VocabWord[] {
  const filtered =
    scope === 'due'
      ? words.filter((w) => w.status === 'New' || w.status === 'Learning')
      : [...words];

  return filtered.sort((a, b) => {
    const priorityDiff = STATUS_PRIORITY[a.status] - STATUS_PRIORITY[b.status];
    if (priorityDiff !== 0) return priorityDiff;
    return a.reviewCount - b.reviewCount;
  });
}

export function computeWordStats(words: VocabWord[]): WordStats {
  let newCount = 0;
  let learningCount = 0;
  let masteredCount = 0;

  for (const w of words) {
    if (w.status === 'New') newCount += 1;
    else if (w.status === 'Learning') learningCount += 1;
    else if (w.status === 'Mastered') masteredCount += 1;
  }

  const total = words.length;
  const dueCount = newCount + learningCount;
  const masteryPercent = total === 0 ? 0 : Math.round((masteredCount / total) * 100);

  return {
    total,
    newCount,
    learningCount,
    masteredCount,
    dueCount,
    masteryPercent,
  };
}

/**
 * Selects target words to weave into AI-generated Context Feed batches,
 * prioritizing New and Learning words first, then Mastered words if needed.
 */
export function selectPriorityFeedWords(words: VocabWord[], limit = 10): VocabWord[] {
  const sorted = [...words].sort((a, b) => {
    const priorityDiff = STATUS_PRIORITY[a.status] - STATUS_PRIORITY[b.status];
    if (priorityDiff !== 0) return priorityDiff;
    return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
  });

  return sorted.slice(0, Math.max(1, limit));
}
