import { useMemo, useState } from 'react';
import { ChevronDown, Pencil, Plus, Search, Trash2, Volume2, X } from 'lucide-react';
import type { MasteryStatus, VocabWord } from '../types/vocab';
import { getStatusBgClass } from './StatusTag';
import { speakText } from '../utils/speech';

interface WordBankViewProps {
  words: VocabWord[];
  onOpenAddModal: () => void;
  onEditWord: (word: VocabWord) => void;
  onDeleteWord: (id: string) => void;
  onUpdateStatus: (id: string, status: MasteryStatus) => void;
}

type StatusFilter = 'All' | MasteryStatus;

const STATUS_FILTERS: StatusFilter[] = ['All', 'New', 'Learning', 'Mastered'];
const STATUS_CHOICES: MasteryStatus[] = ['New', 'Learning', 'Mastered'];

export function WordBankView({
  words,
  onOpenAddModal,
  onEditWord,
  onDeleteWord,
  onUpdateStatus,
}: WordBankViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('All');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const counts = useMemo(() => {
    return {
      All: words.length,
      New: words.filter((w) => w.status === 'New').length,
      Learning: words.filter((w) => w.status === 'Learning').length,
      Mastered: words.filter((w) => w.status === 'Mastered').length,
    };
  }, [words]);

  const filteredWords = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return words.filter((item) => {
      if (statusFilter !== 'All' && item.status !== statusFilter) {
        return false;
      }
      if (!query) return true;
      return (
        item.word.toLowerCase().includes(query) ||
        item.definition.toLowerCase().includes(query) ||
        item.partOfSpeech.toLowerCase().includes(query) ||
        item.synonyms.some((syn) => syn.toLowerCase().includes(query))
      );
    });
  }, [words, searchQuery, statusFilter]);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-8 py-8 sm:py-10 space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#37352F]">
            Word Bank
          </h1>
          <p className="text-sm text-[#787774]">
            Your personal English-to-English lexicon. Add words manually or auto-fill definitions with AI.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenAddModal}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-medium text-[#FFFFFF] bg-[#37352F] hover:bg-[#252420] rounded-[5px] transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Add word</span>
        </button>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-[#E9E9E7]">
        {/* Segmented status tabs */}
        <div
          className="inline-flex items-center gap-1 overflow-x-auto pb-1 md:pb-0"
          role="tablist"
          aria-label="Filter words by mastery status"
        >
          {STATUS_FILTERS.map((filter) => {
            const isActive = statusFilter === filter;
            return (
              <button
                key={filter}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setStatusFilter(filter)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[5px] text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'bg-[#EFEFED] text-[#37352F]'
                    : 'text-[#787774] hover:bg-[#F7F6F3] hover:text-[#37352F]'
                }`}
              >
                <span>{filter}</span>
                <span className="font-mono tabular-nums text-[11px] text-[#787774]">
                  {counts[filter]}
                </span>
              </button>
            );
          })}
        </div>

        {/* Search input */}
        <div className="relative w-full md:w-72">
          <Search
            className="w-3.5 h-3.5 text-[#787774] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search words, definitions..."
            aria-label="Search vocabulary words"
            className="w-full pl-8 pr-8 py-1.5 text-sm text-[#37352F] bg-[#FFFFFF] border border-[#E9E9E7] rounded-[5px] focus:outline-none focus:border-[#37352F] placeholder:text-[#A5A4A0]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-[#787774] hover:text-[#37352F]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Empty States */}
      {words.length === 0 ? (
        <div className="py-16 px-6 text-center border border-[#E9E9E7] rounded-lg bg-[#F7F6F3]/40 space-y-3">
          <h2 className="text-base font-semibold text-[#37352F]">
            Your Word Bank is empty
          </h2>
          <p className="text-sm text-[#787774] max-w-md mx-auto">
            Add your first English word to start building flashcards and personalized reading stories.
          </p>
          <div className="pt-1">
            <button
              type="button"
              onClick={onOpenAddModal}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-[#FFFFFF] bg-[#37352F] hover:bg-[#252420] rounded-[5px] transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Add your first word</span>
            </button>
          </div>
        </div>
      ) : filteredWords.length === 0 ? (
        <div className="py-12 px-6 text-center border border-[#E9E9E7] rounded-lg space-y-2">
          <p className="text-sm font-medium text-[#37352F]">
            No words match your current filter
          </p>
          <p className="text-xs text-[#787774]">
            Try clearing your search query or switching to the All tab.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setStatusFilter('All');
            }}
            className="mt-2 inline-flex items-center px-3 py-1.5 text-xs font-medium text-[#37352F] border border-[#E9E9E7] hover:bg-[#EFEFED] rounded-[5px] transition-colors"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <>
          {/* Desktop Notion-style database table */}
          <div className="hidden md:block border border-[#E9E9E7] rounded-[6px] overflow-hidden bg-[#FFFFFF]">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E9E9E7] bg-[#F7F6F3]/70 text-xs font-medium text-[#787774]">
                  <th className="py-2.5 px-4 w-[22%]">Word</th>
                  <th className="py-2.5 px-4 w-[42%]">Definition & Example</th>
                  <th className="py-2.5 px-4 w-[16%]">Synonyms</th>
                  <th className="py-2.5 px-4 w-[12%]">Status</th>
                  <th className="py-2.5 px-4 w-[8%] text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E9E9E7]">
                {filteredWords.map((item) => (
                  <tr
                    key={item.id}
                    className="group hover:bg-[#F7F6F3]/60 transition-colors align-top"
                    data-testid={`word-row-${item.word.toLowerCase()}`}
                  >
                    {/* Word + POS + IPA */}
                    <td className="py-3.5 px-4">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-semibold text-[15px] text-[#37352F] leading-snug">
                            {item.word}
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-[#787774]">
                            {item.partOfSpeech && (
                              <span className="italic">{item.partOfSpeech}</span>
                            )}
                            {item.partOfSpeech && item.phonetic && (
                              <span aria-hidden="true">·</span>
                            )}
                            {item.phonetic && (
                              <span className="font-mono text-[11px]">{item.phonetic}</span>
                            )}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => speakText(item.word)}
                          aria-label={`Pronounce "${item.word}"`}
                          title="Pronounce word"
                          className="p-1.5 rounded-[4px] text-[#787774] hover:text-[#37352F] hover:bg-[#EFEFED] transition-colors shrink-0"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>

                    {/* Definition + Example */}
                    <td className="py-3.5 px-4 space-y-1.5">
                      <p className="text-sm text-[#37352F] leading-relaxed">
                        {item.definition}
                      </p>
                      {item.example && (
                        <p className="text-xs text-[#787774] italic leading-relaxed">
                          “{item.example}”
                        </p>
                      )}
                    </td>

                    {/* Synonyms */}
                    <td className="py-3.5 px-4">
                      {item.synonyms.length > 0 ? (
                        <p className="text-xs text-[#5A5854] leading-relaxed">
                          {item.synonyms.join(' · ')}
                        </p>
                      ) : (
                        <span className="text-xs text-[#A5A4A0]">—</span>
                      )}
                    </td>

                    {/* Inline Notion Status Select */}
                    <td className="py-3.5 px-4">
                      <div className="relative inline-flex items-center">
                        <select
                          value={item.status}
                          onChange={(e) =>
                            onUpdateStatus(item.id, e.target.value as MasteryStatus)
                          }
                          aria-label={`Mastery status for "${item.word}"`}
                          className={`appearance-none pl-2.5 pr-6 py-1 rounded-[4px] text-xs font-medium border-0 focus:outline-none focus:ring-2 focus:ring-[#37352F]/20 ${getStatusBgClass(
                            item.status
                          )}`}
                        >
                          {STATUS_CHOICES.map((choice) => (
                            <option
                              key={choice}
                              value={choice}
                              className="bg-[#FFFFFF] text-[#37352F]"
                            >
                              {choice}
                            </option>
                          ))}
                        </select>
                        <ChevronDown
                          className="w-3 h-3 pointer-events-none absolute right-1.5 opacity-70"
                          aria-hidden="true"
                        />
                      </div>
                    </td>

                    {/* Edit / Delete */}
                    <td className="py-3.5 px-4 text-right">
                      {confirmDeleteId === item.id ? (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteWord(item.id);
                              setConfirmDeleteId(null);
                            }}
                            aria-label={`Confirm delete "${item.word}"`}
                            className="px-2 py-1 text-xs font-medium text-[#8F2929] bg-[#FDECEC] hover:bg-[#FAD6D6] rounded-[4px] transition-colors"
                          >
                            Delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            aria-label={`Cancel delete "${item.word}"`}
                            className="px-2 py-1 text-xs text-[#787774] hover:bg-[#EFEFED] rounded-[4px] transition-colors"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onEditWord(item)}
                            aria-label={`Edit "${item.word}"`}
                            className="p-1.5 rounded-[4px] text-[#787774] hover:text-[#37352F] hover:bg-[#EFEFED] transition-colors"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(item.id)}
                            aria-label={`Delete "${item.word}"`}
                            className="p-1.5 rounded-[4px] text-[#787774] hover:text-[#8F2929] hover:bg-[#FDECEC] transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile responsive list */}
          <div className="md:hidden divide-y divide-[#E9E9E7] border border-[#E9E9E7] rounded-[6px] bg-[#FFFFFF]">
            {filteredWords.map((item) => (
              <article key={item.id} className="p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h2 className="font-semibold text-base text-[#37352F] truncate">
                        {item.word}
                      </h2>
                      <button
                        type="button"
                        onClick={() => speakText(item.word)}
                        aria-label={`Pronounce "${item.word}"`}
                        className="p-1.5 rounded-[4px] text-[#787774] hover:text-[#37352F] hover:bg-[#EFEFED]"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="text-xs text-[#787774] flex items-center gap-1.5">
                      {item.partOfSpeech && <span className="italic">{item.partOfSpeech}</span>}
                      {item.partOfSpeech && item.phonetic && <span aria-hidden="true">·</span>}
                      {item.phonetic && <span className="font-mono text-[11px]">{item.phonetic}</span>}
                    </div>
                  </div>

                  <div className="relative inline-flex items-center shrink-0">
                    <select
                      value={item.status}
                      onChange={(e) =>
                        onUpdateStatus(item.id, e.target.value as MasteryStatus)
                      }
                      aria-label={`Mastery status for "${item.word}"`}
                      className={`appearance-none pl-2.5 pr-6 py-1 rounded-[4px] text-xs font-medium border-0 ${getStatusBgClass(
                        item.status
                      )}`}
                    >
                      {STATUS_CHOICES.map((choice) => (
                        <option
                          key={choice}
                          value={choice}
                          className="bg-[#FFFFFF] text-[#37352F]"
                        >
                          {choice}
                        </option>
                      ))}
                    </select>
                    <ChevronDown
                      className="w-3 h-3 pointer-events-none absolute right-1.5 opacity-70"
                      aria-hidden="true"
                    />
                  </div>
                </div>

                <p className="text-sm text-[#37352F] leading-relaxed">
                  {item.definition}
                </p>

                {item.example && (
                  <p className="text-xs text-[#787774] italic leading-relaxed">
                    “{item.example}”
                  </p>
                )}

                <div className="pt-1 flex items-center justify-between gap-2 text-xs text-[#787774]">
                  <span className="truncate">
                    {item.synonyms.length > 0 ? `Synonyms: ${item.synonyms.join(', ')}` : ''}
                  </span>
                  {confirmDeleteId === item.id ? (
                    <div className="inline-flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteWord(item.id);
                          setConfirmDeleteId(null);
                        }}
                        className="px-2.5 py-1 text-xs font-medium text-[#8F2929] bg-[#FDECEC] rounded-[4px]"
                      >
                        Delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-2 py-1 text-xs text-[#787774] hover:bg-[#EFEFED] rounded-[4px]"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <div className="inline-flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => onEditWord(item)}
                        aria-label={`Edit "${item.word}"`}
                        className="px-2 py-1 rounded-[4px] hover:bg-[#EFEFED] text-[#5A5854]"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(item.id)}
                        aria-label={`Delete "${item.word}"`}
                        className="px-2 py-1 rounded-[4px] hover:bg-[#FDECEC] text-[#787774] hover:text-[#8F2929]"
                      >
                        Delete
                      </button>
                    </div>
                  )}
                </div>
              </article>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
