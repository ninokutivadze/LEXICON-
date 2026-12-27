import type { VocabWord } from '../types/vocab';

export interface TextSegment {
  type: 'text' | 'match';
  text: string;
  word?: VocabWord;
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Generates common English inflection and derived-form regex patterns
 * for a given vocabulary word so occurrences like "pragmatically",
 * "eloquently", "resilience", or plural/past/gerund verb forms match cleanly.
 */
export function buildWordFormPattern(rawWord: string): string {
  const cleaned = rawWord.trim().toLowerCase();
  if (!cleaned) return '';

  // Multi-word phrase: match exact whitespace-flexible phrase with optional plural on last word
  if (/\s+/.test(cleaned)) {
    const parts = cleaned.split(/\s+/).map(escapeRegex);
    return `${parts.join('\\s+')}(?:s|es|ed|ing)?`;
  }

  const variants = new Set<string>();
  const base = escapeRegex(cleaned);

  // Base word + standard English suffixes
  variants.add(`${base}(?:s|es|ed|ing|ly|er|est|ness|ity)?`);

  // Words ending in 'ic' -> 'ically' (e.g., pragmatic -> pragmatically)
  if (cleaned.endsWith('ic') && cleaned.length > 3) {
    variants.add(`${base}ally`);
  }

  // Words ending in 'e' -> drop 'e' before ing/ed/er/est/ity/ism/ation (e.g., create -> creating, resilient-like)
  if (cleaned.endsWith('e') && cleaned.length > 3) {
    const stem = escapeRegex(cleaned.slice(0, -1));
    variants.add(`${stem}(?:ing|ed|er|est|ity|ation|ly)`);
  }

  // Words ending in consonant + 'y' -> ies/ied/ier/iest/ily/iness (e.g., clarity, carry -> carries)
  if (/[^aeiou]y$/.test(cleaned) && cleaned.length > 3) {
    const stem = escapeRegex(cleaned.slice(0, -1));
    variants.add(`${stem}(?:ies|ied|ier|iest|ily|iness)`);
  }

  // Words ending in 'nt' -> 'nce' / 'ncy' (e.g., resilient -> resilience, eloquent -> eloquence)
  if (cleaned.endsWith('nt') && cleaned.length > 4) {
    const stem = escapeRegex(cleaned.slice(0, -1));
    variants.add(`${stem}(?:ce|cy|tly)`);
  }

  // Words ending in 'le' -> 'ly' (e.g., subtle -> subtly)
  if (cleaned.endsWith('le') && cleaned.length > 3) {
    const stem = escapeRegex(cleaned.slice(0, -1));
    variants.add(`${stem}y`);
  }

  return Array.from(variants).join('|');
}

/**
 * Tokenizes a passage into plain text and matched VocabWord segments.
 * Case-insensitive, punctuation-aware, enforces strict word boundaries,
 * and prioritizes longer vocabulary entries when forms overlap.
 */
export function tokenizeWithVocab(text: string, words: VocabWord[]): TextSegment[] {
  if (!text) return [];
  const validWords = words
    .filter((w) => w.word.trim().length > 0)
    .sort((a, b) => b.word.trim().length - a.word.trim().length);

  if (validWords.length === 0) {
    return [{ type: 'text', text }];
  }

  const entryMatchers = validWords.map((word) => {
    const pattern = buildWordFormPattern(word.word);
    return {
      word,
      pattern,
      exactRegex: new RegExp(`^(?:${pattern})$`, 'i'),
    };
  });

  const combinedPattern = entryMatchers
    .map((m) => `(?:${m.pattern})`)
    .filter(Boolean)
    .join('|');

  if (!combinedPattern) {
    return [{ type: 'text', text }];
  }

  // Strict Unicode/ASCII word boundaries (negative lookbehind/lookahead for word letters)
  const globalRegex = new RegExp(
    `(?<![A-Za-z0-9'])(?:${combinedPattern})(?![A-Za-z0-9'])`,
    'gi'
  );

  const segments: TextSegment[] = [];
  let lastIndex = 0;

  let match: RegExpExecArray | null;
  while ((match = globalRegex.exec(text)) !== null) {
    const matchedText = match[0];
    const start = match.index;
    const end = start + matchedText.length;

    if (start > lastIndex) {
      segments.push({ type: 'text', text: text.slice(lastIndex, start) });
    }

    const foundEntry = entryMatchers.find((entry) => entry.exactRegex.test(matchedText));
    if (foundEntry) {
      segments.push({
        type: 'match',
        text: matchedText,
        word: foundEntry.word,
      });
    } else {
      segments.push({ type: 'text', text: matchedText });
    }

    lastIndex = end;
  }

  if (lastIndex < text.length) {
    segments.push({ type: 'text', text: text.slice(lastIndex) });
  }

  return segments;
}

/**
 * Extracts the unique vocabulary words that appear in a piece of text.
 */
export function extractMatchedWords(text: string, words: VocabWord[]): VocabWord[] {
  const segments = tokenizeWithVocab(text, words);
  const seen = new Set<string>();
  const matched: VocabWord[] = [];

  for (const segment of segments) {
    if (segment.type === 'match' && segment.word && !seen.has(segment.word.id)) {
      seen.add(segment.word.id);
      matched.push(segment.word);
    }
  }

  return matched;
}
