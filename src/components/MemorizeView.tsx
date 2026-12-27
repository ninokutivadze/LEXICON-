import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  RotateCcw,
  Volume2,
} from 'lucide-react';
import type { MasteryStatus, StudyRating, VocabWord } from '../types/vocab';
import { buildStudyQueue, ratingToStatus } from '../utils/studyQueue';
import { speakText } from '../utils/speech';
import { StatusTag } from './StatusTag';

interface MemorizeViewProps {
  words: VocabWord[];
  onRateWord: (id: string, newStatus: MasteryStatus) => void;
  onGoToFeed: () => void;
  onGoToWordBank: () => void;
}

export function MemorizeView({
  words,
  onRateWord,
  onGoToFeed,
  onGoToWordBank,
}: MemorizeViewProps) {
  const [scope, setScope] = useState<'due' | 'all'>('due');
  const [sessionIds, setSessionIds] = useState<string[]>(() =>
    buildStudyQueue(words, 'due').map((w) => w.id)
  );
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isRevealed, setIsRevealed] = useState(false);
  const [sessionSummary, setSessionSummary] = useState({
    again: 0,
    good: 0,
    mastered: 0,
  });

  const wordById = useMemo(() => {
    const map = new Map<string, VocabWord>();
    for (const w of words) {
      map.set(w.id, w);
    }
    return map;
  }, [words]);

  // Keep sessionIds pruned if a word was deleted externally
  const activeQueue = useMemo(() => {
    return sessionIds
      .map((id) => wordById.get(id))
      .filter((w): w is VocabWord => Boolean(w));
  }, [sessionIds, wordById]);

  const startFreshSession = useCallback(
    (nextScope: 'due' | 'all') => {
      const nextQueue = buildStudyQueue(words, nextScope);
      setScope(nextScope);
      setSessionIds(nextQueue.map((w) => w.id));
      setCurrentIndex(0);
      setIsRevealed(false);
      setSessionSummary({ again: 0, good: 0, mastered: 0 });
    },
    [words]
  );

  const currentCard =
    currentIndex < activeQueue.length ? activeQueue[currentIndex] : null;
  const isSessionComplete = activeQueue.length > 0 && currentIndex >= activeQueue.length;
  const dueCount = useMemo(
    () => words.filter((w) => w.status === 'New' || w.status === 'Learning').length,
    [words]
  );

  const handleRate = useCallback(
    (rating: StudyRating) => {
      if (!currentCard) return;
      const nextStatus = ratingToStatus(rating);
      onRateWord(currentCard.id, nextStatus);
      setSessionSummary((prev) => ({
        ...prev,
        [rating]: prev[rating] + 1,
      }));
      setIsRevealed(false);
      setCurrentIndex((prev) => prev + 1);
    },
    [currentCard, onRateWord]
  );

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const tag = (event.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (!currentCard) return;

      if (!isRevealed && (event.code === 'Space' || event.key === 'Enter')) {
        event.preventDefault();
        setIsRevealed(true);
      } else if (isRevealed) {
        if (event.key === '1') {
          event.preventDefault();
          handleRate('again');
        } else if (event.key === '2') {
          event.preventDefault();
          handleRate('good');
        } else if (event.key === '3') {
          event.preventDefault();
          handleRate('mastered');
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentCard, isRevealed, handleRate]);

  const progressPercent =
    activeQueue.length === 0
      ? 0
      : Math.min(100, Math.round((currentIndex / activeQueue.length) * 100));

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-8 py-8 sm:py-10 space-y-6">
      {/* Header + Scope Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-[#E9E9E7]">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#37352F]">
            Memorize
          </h1>
          <p className="text-sm text-[#787774]">
            Active recall flashcards to lock in new words before encountering them in the Context Feed.
          </p>
        </div>

        <div
          className="inline-flex items-center gap-1 p-1 rounded-[6px] bg-[#F7F6F3] border border-[#E9E9E7] self-start sm:self-auto"
          role="tablist"
          aria-label="Study deck scope"
        >
          <button
            type="button"
            role="tab"
            aria-selected={scope === 'due'}
            onClick={() => startFreshSession('due')}
            className={`px-3 py-1.5 text-xs font-medium rounded-[4px] transition-colors whitespace-nowrap ${
              scope === 'due'
                ? 'bg-[#FFFFFF] text-[#37352F] border border-[#E9E9E7]'
                : 'text-[#787774] hover:text-[#37352F]'
            }`}
          >
            New & Learning ({dueCount})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={scope === 'all'}
            onClick={() => startFreshSession('all')}
            className={`px-3 py-1.5 text-xs font-medium rounded-[4px] transition-colors whitespace-nowrap ${
              scope === 'all'
                ? 'bg-[#FFFFFF] text-[#37352F] border border-[#E9E9E7]'
                : 'text-[#787774] hover:text-[#37352F]'
            }`}
          >
            All Words ({words.length})
          </button>
        </div>
      </div>

      {/* Empty Word Bank */}
      {words.length === 0 ? (
        <div className="py-16 px-6 text-center border border-[#E9E9E7] rounded-lg bg-[#F7F6F3]/40 space-y-3">
          <h2 className="text-base font-semibold text-[#37352F]">No words to study yet</h2>
          <p className="text-sm text-[#787774] max-w-md mx-auto">
            Add words in your Word Bank first, then come back here for quick active-recall sessions.
          </p>
          <button
            type="button"
            onClick={onGoToWordBank}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-[#FFFFFF] bg-[#37352F] hover:bg-[#252420] rounded-[5px] transition-colors"
          >
            Go to Word Bank
          </button>
        </div>
      ) : activeQueue.length === 0 ? (
        /* All words already Mastered in "due" scope */
        <div className="py-16 px-6 text-center border border-[#E9E9E7] rounded-lg bg-[#F7F6F3]/40 space-y-3">
          <div className="w-10 h-10 rounded-full bg-[#DDEDEA] text-[#1B5343] inline-flex items-center justify-center mx-auto">
            <Check className="w-5 h-5" />
          </div>
          <h2 className="text-lg font-semibold text-[#37352F]">
            Every word is mastered
          </h2>
          <p className="text-sm text-[#787774] max-w-md mx-auto">
            You have no New or Learning words waiting in your queue. Review your full deck or see your words in the Context Feed.
          </p>
          <div className="pt-2 flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => startFreshSession('all')}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-[#37352F] border border-[#E9E9E7] bg-[#FFFFFF] hover:bg-[#EFEFED] rounded-[5px] transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Review all words</span>
            </button>
            <button
              type="button"
              onClick={onGoToFeed}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-[#FFFFFF] bg-[#37352F] hover:bg-[#252420] rounded-[5px] transition-colors"
            >
              <span>Open Context Feed</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      ) : isSessionComplete ? (
        /* Session Complete Summary */
        <div
          className="p-8 sm:p-10 text-center border border-[#E9E9E7] rounded-lg bg-[#FFFFFF] space-y-6"
          data-testid="memorize-complete"
        >
          <div className="w-10 h-10 rounded-full bg-[#DDEDEA] text-[#1B5343] inline-flex items-center justify-center mx-auto">
            <Check className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <h2 className="text-xl font-semibold text-[#37352F]">Session complete</h2>
            <p className="text-sm text-[#787774]">
              You reviewed {activeQueue.length} {activeQueue.length === 1 ? 'card' : 'cards'} and all progress has been saved.
            </p>
          </div>

          <div className="inline-grid grid-cols-3 gap-6 px-6 py-4 rounded-[6px] bg-[#F7F6F3] border border-[#E9E9E7] text-center">
            <div>
              <div className="text-xs text-[#787774]">Again (New)</div>
              <div className="mt-0.5 text-lg font-mono font-semibold tabular-nums text-[#37352F]">
                {sessionSummary.again}
              </div>
            </div>
            <div>
              <div className="text-xs text-[#787774]">Good (Learning)</div>
              <div className="mt-0.5 text-lg font-mono font-semibold tabular-nums text-[#37352F]">
                {sessionSummary.good}
              </div>
            </div>
            <div>
              <div className="text-xs text-[#787774]">Mastered</div>
              <div className="mt-0.5 text-lg font-mono font-semibold tabular-nums text-[#37352F]">
                {sessionSummary.mastered}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => startFreshSession(scope)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-[#37352F] border border-[#E9E9E7] hover:bg-[#EFEFED] rounded-[5px] transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Study again</span>
            </button>
            <button
              type="button"
              onClick={onGoToFeed}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-[#FFFFFF] bg-[#37352F] hover:bg-[#252420] rounded-[5px] transition-colors"
            >
              <span>Reinforce in Context Feed</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      ) : currentCard ? (
        /* Active Flashcard */
        <div className="space-y-4">
          {/* Progress row */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-[#787774]">
              <span className="font-mono tabular-nums" data-testid="flashcard-progress">
                Card {currentIndex + 1} of {activeQueue.length}
              </span>
              <span className="font-mono tabular-nums">{progressPercent}% complete</span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-[#EFEFED] overflow-hidden">
              <div
                className="h-full bg-[#37352F] transition-all duration-200"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>

          {/* Notion-style minimal flashcard */}
          <section
            aria-label="Vocabulary flashcard"
            className="border border-[#E9E9E7] rounded-lg bg-[#FFFFFF] overflow-hidden"
            data-testid="active-flashcard"
          >
            {/* Card top metadata bar */}
            <div className="px-6 py-3.5 border-b border-[#E9E9E7] bg-[#F7F6F3]/50 flex items-center justify-between gap-3">
              <StatusTag status={currentCard.status} />
              <button
                type="button"
                onClick={() => speakText(currentCard.word)}
                aria-label={`Pronounce "${currentCard.word}"`}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-[#5A5854] hover:text-[#37352F] hover:bg-[#EFEFED] rounded-[4px] transition-colors"
              >
                <Volume2 className="w-3.5 h-3.5" />
                <span>Pronounce</span>
              </button>
            </div>

            {/* Front of card */}
            <div className="px-6 sm:px-10 py-10 sm:py-12 text-center space-y-2">
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#37352F]">
                {currentCard.word}
              </h2>
              <div className="flex items-center justify-center gap-2 text-sm text-[#787774]">
                {currentCard.partOfSpeech && (
                  <span className="italic">{currentCard.partOfSpeech}</span>
                )}
                {currentCard.partOfSpeech && currentCard.phonetic && (
                  <span aria-hidden="true">·</span>
                )}
                {currentCard.phonetic && (
                  <span className="font-mono text-xs">{currentCard.phonetic}</span>
                )}
              </div>
            </div>

            {/* Back of card (revealed) or Show Answer CTA */}
            {!isRevealed ? (
              <div className="px-6 sm:px-10 pb-10 text-center space-y-3">
                <button
                  type="button"
                  onClick={() => setIsRevealed(true)}
                  className="inline-flex items-center justify-center px-6 py-2.5 text-sm font-medium text-[#FFFFFF] bg-[#37352F] hover:bg-[#252420] rounded-[5px] transition-colors"
                >
                  Show Answer
                </button>
                <p className="text-xs text-[#787774]">
                  Press <span className="font-mono text-[#37352F]">Space</span> to reveal
                </p>
              </div>
            ) : (
              <div className="px-6 sm:px-10 pb-8 pt-6 border-t border-[#E9E9E7] space-y-6 bg-[#FFFFFF]">
                {/* Definition */}
                <div className="space-y-1.5">
                  <div className="text-xs font-medium text-[#787774]">Definition</div>
                  <p className="text-base text-[#37352F] leading-relaxed">
                    {currentCard.definition}
                  </p>
                </div>

                {/* Synonyms */}
                {currentCard.synonyms.length > 0 && (
                  <div className="space-y-1">
                    <div className="text-xs font-medium text-[#787774]">Synonyms</div>
                    <p className="text-sm text-[#37352F]">
                      {currentCard.synonyms.join(' · ')}
                    </p>
                  </div>
                )}

                {/* Example */}
                {currentCard.example && (
                  <div className="space-y-1.5">
                    <div className="text-xs font-medium text-[#787774]">Example</div>
                    <p className="text-sm text-[#5A5854] italic leading-relaxed px-4 py-3 rounded-[5px] bg-[#F7F6F3] border border-[#E9E9E7]">
                      “{currentCard.example}”
                    </p>
                  </div>
                )}

                {/* Rating Controls */}
                <div className="pt-4 border-t border-[#E9E9E7] space-y-2.5">
                  <div className="text-xs text-[#787774] text-center">
                    How well did you recall this word?
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <button
                      type="button"
                      onClick={() => handleRate('again')}
                      className="flex items-center justify-between sm:flex-col sm:justify-center gap-1 px-4 py-3 rounded-[5px] bg-[#DDEBF1]/70 hover:bg-[#DDEBF1] text-[#1D4459] transition-colors"
                    >
                      <span className="text-sm font-semibold">Again</span>
                      <span className="text-xs text-[#1D4459]/80">
                        Keeps as New · 1
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleRate('good')}
                      className="flex items-center justify-between sm:flex-col sm:justify-center gap-1 px-4 py-3 rounded-[5px] bg-[#FBF3DB]/80 hover:bg-[#FBF3DB] text-[#5F4B15] transition-colors"
                    >
                      <span className="text-sm font-semibold">Good</span>
                      <span className="text-xs text-[#5F4B15]/80">
                        Sets Learning · 2
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleRate('mastered')}
                      className="flex items-center justify-between sm:flex-col sm:justify-center gap-1 px-4 py-3 rounded-[5px] bg-[#DDEDEA]/80 hover:bg-[#DDEDEA] text-[#1B5343] transition-colors"
                    >
                      <span className="text-sm font-semibold">Mastered</span>
                      <span className="text-xs text-[#1B5343]/80">
                        Marks Mastered · 3
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </section>
        </div>
      ) : null}
    </div>
  );
}
