import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Volume2, X } from 'lucide-react';
import type { MasteryStatus, VocabWord } from '../types/vocab';
import { tokenizeWithVocab } from '../utils/wordMatcher';
import { getWordHighlightClass, StatusTag } from './StatusTag';
import { speakText } from '../utils/speech';

interface HighlightedContentProps {
  text: string;
  words: VocabWord[];
  onUpdateStatus: (wordId: string, status: MasteryStatus) => void;
  onMarkReviewed: (wordId: string) => void;
}

export function HighlightedContent({
  text,
  words,
  onUpdateStatus,
  onMarkReviewed,
}: HighlightedContentProps) {
  const [selectedSegmentKey, setSelectedSegmentKey] = useState<string | null>(null);
  const [reviewedWordId, setReviewedWordId] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const segments = useMemo(() => tokenizeWithVocab(text, words), [text, words]);

  const wordById = useMemo(() => {
    const map = new Map<string, VocabWord>();
    for (const w of words) {
      map.set(w.id, w);
    }
    return map;
  }, [words]);

  const selectedMatch = useMemo(() => {
    if (!selectedSegmentKey) return null;
    const idx = Number(selectedSegmentKey.split('-')[1]);
    const seg = segments[idx];
    if (!seg || seg.type !== 'match' || !seg.word) return null;
    return wordById.get(seg.word.id) || seg.word;
  }, [selectedSegmentKey, segments, wordById]);

  useEffect(() => {
    if (!selectedSegmentKey) return;
    const handleOutsideClick = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setSelectedSegmentKey(null);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setSelectedSegmentKey(null);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [selectedSegmentKey]);

  const handleToggleWord = (key: string) => {
    setReviewedWordId(null);
    setSelectedSegmentKey((prev) => (prev === key ? null : key));
  };

  return (
    <div ref={containerRef} className="space-y-3">
      <div className="text-[15.5px] leading-[1.8] text-[#37352F] whitespace-pre-line">
        {segments.map((segment, index) => {
          if (segment.type !== 'match' || !segment.word) {
            return <span key={`t-${index}`}>{segment.text}</span>;
          }

          const liveWord = wordById.get(segment.word.id) || segment.word;
          const segKey = `m-${index}`;
          const isActive = selectedSegmentKey === segKey;

          return (
            <button
              key={segKey}
              type="button"
              onClick={() => handleToggleWord(segKey)}
              aria-expanded={isActive}
              aria-label={`Inspect vocabulary word "${liveWord.word}" (${liveWord.status})`}
              className={`inline px-1 py-0.5 rounded-[3px] font-medium transition-colors align-baseline ${getWordHighlightClass(
                liveWord.status,
                isActive
              )}`}
            >
              {segment.text}
            </button>
          );
        })}
      </div>

      {/* Inline Notion-style Vocabulary Inspector Popover */}
      {selectedMatch && (
        <div
          role="region"
          aria-label={`Definition of ${selectedMatch.word}`}
          data-testid="word-popover"
          className="p-4 rounded-[6px] bg-[#F7F6F3] border border-[#E9E9E7] space-y-3"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-base text-[#37352F]">
                {selectedMatch.word}
              </span>
              {selectedMatch.partOfSpeech && (
                <span className="text-xs italic text-[#787774]">
                  {selectedMatch.partOfSpeech}
                </span>
              )}
              {selectedMatch.phonetic && (
                <span className="text-xs font-mono text-[#787774]">
                  {selectedMatch.phonetic}
                </span>
              )}
              <StatusTag status={selectedMatch.status} />
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => speakText(selectedMatch.word)}
                aria-label={`Pronounce "${selectedMatch.word}"`}
                className="p-1.5 rounded-[4px] text-[#787774] hover:text-[#37352F] hover:bg-[#EFEFED] transition-colors"
              >
                <Volume2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setSelectedSegmentKey(null)}
                aria-label={`Close popover for "${selectedMatch.word}"`}
                className="p-1.5 rounded-[4px] text-[#787774] hover:text-[#37352F] hover:bg-[#EFEFED] transition-colors"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <p className="text-sm text-[#37352F] leading-relaxed">
            {selectedMatch.definition}
          </p>

          {selectedMatch.synonyms.length > 0 && (
            <p className="text-xs text-[#787774]">
              <span className="font-medium text-[#5A5854]">Synonyms:</span>{' '}
              {selectedMatch.synonyms.join(' · ')}
            </p>
          )}

          <div className="pt-2 border-t border-[#E9E9E7] flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              {selectedMatch.status !== 'Mastered' ? (
                <button
                  type="button"
                  onClick={() => {
                    onUpdateStatus(selectedMatch.id, 'Mastered');
                    setReviewedWordId(selectedMatch.id);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-[4px] bg-[#DDEDEA] hover:bg-[#C9E3DD] text-[#1B5343] transition-colors whitespace-nowrap"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Mark as Mastered</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onUpdateStatus(selectedMatch.id, 'Learning')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-[4px] bg-[#FBF3DB] hover:bg-[#F5E7BC] text-[#5F4B15] transition-colors whitespace-nowrap"
                >
                  Move to Learning
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  onMarkReviewed(selectedMatch.id);
                  setReviewedWordId(selectedMatch.id);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-[4px] bg-[#FFFFFF] border border-[#E9E9E7] hover:bg-[#EFEFED] text-[#37352F] transition-colors whitespace-nowrap"
              >
                {reviewedWordId === selectedMatch.id ? 'Reviewed' : 'Mark Reviewed'}
              </button>
            </div>

            <span className="text-[11px] font-mono tabular-nums text-[#787774]">
              Reviewed {selectedMatch.reviewCount}×
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
