import { useEffect, useMemo, useState } from 'react';
import {
  Bookmark,
  Loader2,
  Sparkles,
  Square,
  Trash2,
  Volume2,
} from 'lucide-react';
import type { FeedFormat, FeedItem, MasteryStatus, VocabWord } from '../types/vocab';
import { requestFeedBatch } from '../utils/api';
import { selectPriorityFeedWords } from '../utils/studyQueue';
import { extractMatchedWords } from '../utils/wordMatcher';
import { isSpeechSupported, speakText, stopSpeaking } from '../utils/speech';
import { HighlightedContent } from './HighlightedContent';
import { getFormatLabel, getFormatTagStyle } from './StatusTag';

interface ContextFeedViewProps {
  words: VocabWord[];
  feedItems: FeedItem[];
  onPrependFeedItems: (items: FeedItem[]) => void;
  onToggleBookmark: (id: string) => void;
  onDeleteFeedItem: (id: string) => void;
  onUpdateWordStatus: (wordId: string, status: MasteryStatus) => void;
  onMarkWordReviewed: (wordId: string) => void;
  onGoToWordBank: () => void;
}

type FormatFilter = 'all' | FeedFormat | 'bookmarked';

const FORMAT_TABS: Array<{ id: FormatFilter; label: string }> = [
  { id: 'all', label: 'All Formats' },
  { id: 'story', label: 'Short Stories' },
  { id: 'news', label: 'News Snippets' },
  { id: 'lyrics', label: 'Song Lyrics' },
  { id: 'script', label: 'Short Video Scripts' },
  { id: 'bookmarked', label: 'Bookmarked' },
];

export function ContextFeedView({
  words,
  feedItems,
  onPrependFeedItems,
  onToggleBookmark,
  onDeleteFeedItem,
  onUpdateWordStatus,
  onMarkWordReviewed,
  onGoToWordBank,
}: ContextFeedViewProps) {
  const [activeFilter, setActiveFilter] = useState<FormatFilter>('all');
  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [speakingId, setSpeakingId] = useState<string | null>(null);

  const speechAvailable = isSpeechSupported();

  useEffect(() => {
    return () => {
      stopSpeaking();
    };
  }, []);

  const bookmarkedCount = useMemo(
    () => feedItems.filter((item) => item.bookmarked).length,
    [feedItems]
  );

  const filteredItems = useMemo(() => {
    if (activeFilter === 'all') return feedItems;
    if (activeFilter === 'bookmarked') {
      return feedItems.filter((item) => item.bookmarked);
    }
    return feedItems.filter((item) => item.format === activeFilter);
  }, [feedItems, activeFilter]);

  const handleGenerateBatch = async () => {
    if (words.length === 0) {
      setErrorMessage('Add at least one word to your Word Bank before generating feed cards.');
      return;
    }

    setErrorMessage(null);
    setIsGenerating(true);

    try {
      const targetWords = selectPriorityFeedWords(words, 10);
      const preferredFormat: FeedFormat | 'all' =
        activeFilter === 'all' || activeFilter === 'bookmarked'
          ? 'all'
          : activeFilter;
      const newItems = await requestFeedBatch(targetWords, preferredFormat);
      onPrependFeedItems(newItems);
      if (activeFilter === 'bookmarked') {
        setActiveFilter('all');
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Unable to generate feed batch right now.'
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const handleToggleSpeech = (item: FeedItem) => {
    if (speakingId === item.id) {
      stopSpeaking();
      setSpeakingId(null);
      return;
    }
    setSpeakingId(item.id);
    speakText(item.content, {
      rate: item.format === 'script' ? 0.98 : 0.94,
      onEnd: () => setSpeakingId((curr) => (curr === item.id ? null : curr)),
      onError: () => setSpeakingId((curr) => (curr === item.id ? null : curr)),
    });
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-8 py-8 sm:py-10 space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#37352F]">
            Context Feed
          </h1>
          <p className="text-sm text-[#787774]">
            Click any highlighted word to inspect its definition, synonyms, or mark it mastered.
          </p>
        </div>

        <button
          type="button"
          onClick={handleGenerateBatch}
          disabled={isGenerating || words.length === 0}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-medium text-[#FFFFFF] bg-[#37352F] hover:bg-[#252420] disabled:opacity-50 rounded-[5px] transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          {isGenerating ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Generating batch...</span>
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" />
              <span>Generate New Feed Batch</span>
            </>
          )}
        </button>
      </div>

      {/* Format Filter Tabs */}
      <div
        className="flex items-center gap-1 overflow-x-auto pb-3 border-b border-[#E9E9E7]"
        role="tablist"
        aria-label="Filter feed by content format"
      >
        {FORMAT_TABS.map((tab) => {
          const isActive = activeFilter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveFilter(tab.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[5px] text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                isActive
                  ? 'bg-[#EFEFED] text-[#37352F]'
                  : 'text-[#787774] hover:bg-[#F7F6F3] hover:text-[#37352F]'
              }`}
            >
              <span>{tab.label}</span>
              {tab.id === 'bookmarked' && (
                <span className="font-mono tabular-nums text-[11px] text-[#787774]">
                  {bookmarkedCount}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Highlight Color Key */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#787774]">
        <span>Highlight key:</span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block w-3 h-3 rounded-[2px] bg-[#DDEBF1] border border-[#5A8DA6]/30" aria-hidden="true" />
          <span>New</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block w-3 h-3 rounded-[2px] bg-[#FBF3DB] border border-[#A68A38]/30" aria-hidden="true" />
          <span>Learning</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block w-3 h-3 rounded-[2px] bg-[#DDEDEA] border border-[#488B77]/30" aria-hidden="true" />
          <span>Mastered</span>
        </span>
      </div>

      {/* Error Message */}
      {errorMessage && (
        <div
          role="alert"
          className="px-4 py-3 rounded-[6px] bg-[#FDECEC] border border-[#F5C6C6] text-sm text-[#8F2929] flex items-center justify-between gap-3"
        >
          <span>{errorMessage}</span>
          <button
            type="button"
            onClick={() => setErrorMessage(null)}
            className="text-xs font-medium underline shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Loading Skeleton when Generating */}
      {isGenerating && (
        <div
          className="p-6 border border-[#E9E9E7] rounded-lg bg-[#F7F6F3]/50 space-y-3 animate-pulse"
          aria-live="polite"
        >
          <div className="h-4 w-32 bg-[#E9E9E7] rounded" />
          <div className="h-5 w-2/3 bg-[#E9E9E7] rounded" />
          <div className="space-y-2 pt-1">
            <div className="h-3.5 w-full bg-[#E9E9E7] rounded" />
            <div className="h-3.5 w-11/12 bg-[#E9E9E7] rounded" />
            <div className="h-3.5 w-4/5 bg-[#E9E9E7] rounded" />
          </div>
        </div>
      )}

      {/* Feed Cards */}
      {words.length === 0 ? (
        <div className="py-14 px-6 text-center border border-[#E9E9E7] rounded-lg bg-[#F7F6F3]/40 space-y-3">
          <h2 className="text-base font-semibold text-[#37352F]">
            Add words to unlock your Context Feed
          </h2>
          <p className="text-sm text-[#787774] max-w-md mx-auto">
            Once your Word Bank has vocabulary words, Lexicon weaves them into stories, news snippets, lyrics, and short scripts.
          </p>
          <button
            type="button"
            onClick={onGoToWordBank}
            className="inline-flex items-center px-4 py-2 text-sm font-medium text-[#FFFFFF] bg-[#37352F] hover:bg-[#252420] rounded-[5px] transition-colors"
          >
            Go to Word Bank
          </button>
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="py-14 px-6 text-center border border-[#E9E9E7] rounded-lg space-y-3">
          <p className="text-sm font-medium text-[#37352F]">
            {activeFilter === 'bookmarked'
              ? 'No bookmarked posts yet'
              : 'No posts in this format yet'}
          </p>
          <p className="text-xs text-[#787774]">
            {activeFilter === 'bookmarked'
              ? 'Click the bookmark icon on any card to save it here for later reading.'
              : 'Generate a fresh batch with AI to create new reading material for this format.'}
          </p>
          {activeFilter !== 'bookmarked' && (
            <button
              type="button"
              onClick={handleGenerateBatch}
              disabled={isGenerating}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#FFFFFF] bg-[#37352F] hover:bg-[#252420] rounded-[5px] transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Generate batch</span>
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-5" data-testid="feed-list">
          {filteredItems.map((item) => {
            const matchedWords = extractMatchedWords(item.content, words);
            const isSpeaking = speakingId === item.id;

            return (
              <article
                key={item.id}
                data-testid={`feed-card-${item.format}`}
                className="p-5 sm:p-7 border border-[#E9E9E7] rounded-[6px] bg-[#FFFFFF] space-y-4"
              >
                {/* Card Header */}
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#787774]">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-[4px] font-medium ${getFormatTagStyle(
                          item.format
                        )}`}
                      >
                        {getFormatLabel(item.format)}
                      </span>
                      {item.subtitle && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{item.subtitle}</span>
                        </>
                      )}
                    </div>
                    <h2 className="text-lg font-semibold tracking-tight text-[#37352F] leading-snug">
                      {item.title}
                    </h2>
                  </div>

                  {/* Card Actions */}
                  <div className="flex items-center gap-1 shrink-0">
                    {speechAvailable && (
                      <button
                        type="button"
                        onClick={() => handleToggleSpeech(item)}
                        aria-label={
                          isSpeaking
                            ? `Stop reading "${item.title}"`
                            : `Read aloud "${item.title}"`
                        }
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[4px] text-xs font-medium transition-colors whitespace-nowrap ${
                          isSpeaking
                            ? 'bg-[#37352F] text-[#FFFFFF]'
                            : item.format === 'script'
                            ? 'bg-[#DDEDEA] text-[#1B5343] hover:bg-[#C9E3DD]'
                            : 'text-[#5A5854] hover:text-[#37352F] hover:bg-[#EFEFED]'
                        }`}
                      >
                        {isSpeaking ? (
                          <>
                            <Square className="w-3 h-3 fill-current" />
                            <span>Stop</span>
                          </>
                        ) : (
                          <>
                            <Volume2 className="w-3.5 h-3.5" />
                            <span>{item.format === 'script' ? 'Read Aloud' : 'Listen'}</span>
                          </>
                        )}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => onToggleBookmark(item.id)}
                      aria-label={
                        item.bookmarked
                          ? `Remove bookmark for "${item.title}"`
                          : `Bookmark "${item.title}"`
                      }
                      aria-pressed={item.bookmarked}
                      className={`p-1.5 rounded-[4px] transition-colors ${
                        item.bookmarked
                          ? 'text-[#37352F] bg-[#FBF3DB]'
                          : 'text-[#787774] hover:text-[#37352F] hover:bg-[#EFEFED]'
                      }`}
                    >
                      <Bookmark
                        className={`w-4 h-4 ${item.bookmarked ? 'fill-current' : ''}`}
                      />
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        if (speakingId === item.id) stopSpeaking();
                        onDeleteFeedItem(item.id);
                      }}
                      aria-label={`Remove "${item.title}" from feed`}
                      className="p-1.5 rounded-[4px] text-[#787774] hover:text-[#8F2929] hover:bg-[#FDECEC] transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Highlighted Content Body */}
                <div
                  className={
                    item.format === 'lyrics'
                      ? 'px-4 py-3 rounded-[5px] bg-[#F7F6F3]/60 border border-[#E9E9E7] italic text-[#37352F]'
                      : ''
                  }
                >
                  <HighlightedContent
                    text={item.content}
                    words={words}
                    onUpdateStatus={onUpdateWordStatus}
                    onMarkReviewed={onMarkWordReviewed}
                  />
                </div>

                {/* Quiet Matched Words Footer */}
                <div className="pt-3 border-t border-[#E9E9E7] flex flex-wrap items-center justify-between gap-2 text-xs text-[#787774]">
                  <span>
                    {matchedWords.length > 0 ? (
                      <>
                        Saved words in this piece ({matchedWords.length}):{' '}
                        <span className="text-[#37352F] font-medium">
                          {matchedWords.map((w) => w.word).join(' · ')}
                        </span>
                      </>
                    ) : (
                      'No words from your current Word Bank matched in this card.'
                    )}
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
