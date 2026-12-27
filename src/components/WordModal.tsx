import { useEffect, useState } from 'react';
import { Loader2, Sparkles, X } from 'lucide-react';
import type { MasteryStatus, VocabWord } from '../types/vocab';
import { requestAutoFillWord } from '../utils/api';

interface WordModalProps {
  isOpen: boolean;
  editingWord: VocabWord | null;
  existingWords: VocabWord[];
  onClose: () => void;
  onSave: (wordData: {
    id?: string;
    word: string;
    partOfSpeech: string;
    phonetic: string;
    definition: string;
    synonyms: string[];
    example: string;
    status: MasteryStatus;
  }) => void;
}

const STATUS_OPTIONS: MasteryStatus[] = ['New', 'Learning', 'Mastered'];

export function WordModal({
  isOpen,
  editingWord,
  existingWords,
  onClose,
  onSave,
}: WordModalProps) {
  const [word, setWord] = useState('');
  const [partOfSpeech, setPartOfSpeech] = useState('');
  const [phonetic, setPhonetic] = useState('');
  const [definition, setDefinition] = useState('');
  const [synonymsInput, setSynonymsInput] = useState('');
  const [example, setExample] = useState('');
  const [status, setStatus] = useState<MasteryStatus>('New');

  const [isAutoFilling, setIsAutoFilling] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [aiMessage, setAiMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    if (editingWord) {
      setWord(editingWord.word);
      setPartOfSpeech(editingWord.partOfSpeech);
      setPhonetic(editingWord.phonetic);
      setDefinition(editingWord.definition);
      setSynonymsInput(editingWord.synonyms.join(', '));
      setExample(editingWord.example);
      setStatus(editingWord.status);
    } else {
      setWord('');
      setPartOfSpeech('');
      setPhonetic('');
      setDefinition('');
      setSynonymsInput('');
      setExample('');
      setStatus('New');
    }
    setErrorMessage(null);
    setAiMessage(null);
    setIsAutoFilling(false);
  }, [isOpen, editingWord]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleAutoFill = async () => {
    const trimmed = word.trim();
    if (!trimmed) {
      setErrorMessage('Enter an English word first before using Auto-Fill with AI.');
      return;
    }

    setErrorMessage(null);
    setAiMessage(null);
    setIsAutoFilling(true);

    try {
      const result = await requestAutoFillWord(trimmed);
      setWord(result.word || trimmed);
      setPartOfSpeech(result.partOfSpeech);
      setPhonetic(result.phonetic);
      setDefinition(result.definition);
      setSynonymsInput(result.synonyms.join(', '));
      setExample(result.example);
      setAiMessage('Dictionary entry populated. Review or edit before saving.');
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Unable to auto-fill word right now.'
      );
    } finally {
      setIsAutoFilling(false);
    }
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const cleanedWord = word.trim();
    const cleanedDefinition = definition.trim();

    if (!cleanedWord) {
      setErrorMessage('Word is required.');
      return;
    }
    if (!cleanedDefinition) {
      setErrorMessage('An English-to-English definition is required.');
      return;
    }

    const duplicate = existingWords.find(
      (item) =>
        item.word.trim().toLowerCase() === cleanedWord.toLowerCase() &&
        item.id !== editingWord?.id
    );
    if (duplicate) {
      setErrorMessage(`"${cleanedWord}" is already in your Word Bank.`);
      return;
    }

    const synonyms = synonymsInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    onSave({
      id: editingWord?.id,
      word: cleanedWord,
      partOfSpeech: partOfSpeech.trim(),
      phonetic: phonetic.trim(),
      definition: cleanedDefinition,
      synonyms,
      example: example.trim(),
      status,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#37352F]/25"
      role="dialog"
      aria-modal="true"
      aria-labelledby="word-modal-title"
    >
      <div
        className="fixed inset-0"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="relative z-10 w-full max-w-xl bg-[#FFFFFF] border border-[#E9E9E7] rounded-lg overflow-hidden max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#E9E9E7] flex items-center justify-between gap-4">
          <h2 id="word-modal-title" className="text-base font-semibold text-[#37352F]">
            {editingWord ? `Edit "${editingWord.word}"` : 'Add new word'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close word editor"
            className="w-8 h-8 rounded-[4px] inline-flex items-center justify-center text-[#787774] hover:text-[#37352F] hover:bg-[#EFEFED] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto" noValidate>
          {errorMessage && (
            <div
              role="alert"
              className="px-3.5 py-2.5 rounded-[5px] bg-[#FDECEC] border border-[#F5C6C6] text-sm text-[#8F2929]"
            >
              {errorMessage}
            </div>
          )}

          {aiMessage && !errorMessage && (
            <div
              role="status"
              className="px-3.5 py-2.5 rounded-[5px] bg-[#DDEDEA] text-sm text-[#1B5343]"
            >
              {aiMessage}
            </div>
          )}

          {/* Word + Auto-Fill with AI */}
          <div>
            <label
              htmlFor="vocab-word-input"
              className="block text-xs font-medium text-[#787774] mb-1.5"
            >
              English word *
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                id="vocab-word-input"
                type="text"
                value={word}
                onChange={(e) => setWord(e.target.value)}
                placeholder="e.g., serendipity"
                autoFocus
                className="flex-1 min-w-0 px-3 py-2 text-sm text-[#37352F] bg-[#FFFFFF] border border-[#E9E9E7] rounded-[5px] focus:outline-none focus:border-[#37352F] placeholder:text-[#A5A4A0]"
              />
              <button
                type="button"
                onClick={handleAutoFill}
                disabled={isAutoFilling}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-sm font-medium rounded-[5px] bg-[#EAE4F2] text-[#37352F] hover:bg-[#DFD6EC] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
              >
                {isAutoFilling ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Auto-Filling...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 text-[#5B3E8C]" />
                    <span>Auto-Fill with AI</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Part of Speech + Phonetic */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="vocab-pos-input"
                className="block text-xs font-medium text-[#787774] mb-1.5"
              >
                Part of speech
              </label>
              <input
                id="vocab-pos-input"
                type="text"
                value={partOfSpeech}
                onChange={(e) => setPartOfSpeech(e.target.value)}
                placeholder="e.g., noun, adjective, verb"
                className="w-full px-3 py-2 text-sm text-[#37352F] bg-[#FFFFFF] border border-[#E9E9E7] rounded-[5px] focus:outline-none focus:border-[#37352F] placeholder:text-[#A5A4A0]"
              />
            </div>

            <div>
              <label
                htmlFor="vocab-phonetic-input"
                className="block text-xs font-medium text-[#787774] mb-1.5"
              >
                Phonetic pronunciation (IPA)
              </label>
              <input
                id="vocab-phonetic-input"
                type="text"
                value={phonetic}
                onChange={(e) => setPhonetic(e.target.value)}
                placeholder="e.g., /ˌser.ənˈdɪp.ə.ti/"
                className="w-full px-3 py-2 text-sm font-mono text-[#37352F] bg-[#FFFFFF] border border-[#E9E9E7] rounded-[5px] focus:outline-none focus:border-[#37352F] placeholder:text-[#A5A4A0]"
              />
            </div>
          </div>

          {/* Definition */}
          <div>
            <label
              htmlFor="vocab-definition-input"
              className="block text-xs font-medium text-[#787774] mb-1.5"
            >
              English-to-English definition *
            </label>
            <textarea
              id="vocab-definition-input"
              rows={2}
              value={definition}
              onChange={(e) => setDefinition(e.target.value)}
              placeholder="A concise, clear definition written in everyday English."
              className="w-full px-3 py-2 text-sm text-[#37352F] bg-[#FFFFFF] border border-[#E9E9E7] rounded-[5px] focus:outline-none focus:border-[#37352F] placeholder:text-[#A5A4A0] resize-y"
            />
          </div>

          {/* Synonyms */}
          <div>
            <label
              htmlFor="vocab-synonyms-input"
              className="block text-xs font-medium text-[#787774] mb-1.5"
            >
              Synonyms (comma-separated)
            </label>
            <input
              id="vocab-synonyms-input"
              type="text"
              value={synonymsInput}
              onChange={(e) => setSynonymsInput(e.target.value)}
              placeholder="e.g., chance, fortuity, happy accident"
              className="w-full px-3 py-2 text-sm text-[#37352F] bg-[#FFFFFF] border border-[#E9E9E7] rounded-[5px] focus:outline-none focus:border-[#37352F] placeholder:text-[#A5A4A0]"
            />
          </div>

          {/* Example Sentence */}
          <div>
            <label
              htmlFor="vocab-example-input"
              className="block text-xs font-medium text-[#787774] mb-1.5"
            >
              Example sentence
            </label>
            <textarea
              id="vocab-example-input"
              rows={2}
              value={example}
              onChange={(e) => setExample(e.target.value)}
              placeholder="Write a clear sentence showing the word in natural context."
              className="w-full px-3 py-2 text-sm text-[#37352F] bg-[#FFFFFF] border border-[#E9E9E7] rounded-[5px] focus:outline-none focus:border-[#37352F] placeholder:text-[#A5A4A0] resize-y"
            />
          </div>

          {/* Mastery Status */}
          <div>
            <span className="block text-xs font-medium text-[#787774] mb-1.5">
              Mastery status
            </span>
            <div className="inline-flex items-center gap-1 p-1 rounded-[6px] bg-[#F7F6F3] border border-[#E9E9E7]">
              {STATUS_OPTIONS.map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setStatus(option)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-[4px] transition-colors whitespace-nowrap ${
                    status === option
                      ? 'bg-[#FFFFFF] text-[#37352F] border border-[#E9E9E7]'
                      : 'text-[#787774] hover:text-[#37352F]'
                  }`}
                >
                  {option}
                </button>
              ))}
            </div>
          </div>

          {/* Footer Buttons */}
          <div className="pt-3 border-t border-[#E9E9E7] flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-[#787774] hover:text-[#37352F] hover:bg-[#EFEFED] rounded-[5px] transition-colors whitespace-nowrap"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium text-[#FFFFFF] bg-[#37352F] hover:bg-[#252420] rounded-[5px] transition-colors whitespace-nowrap"
            >
              {editingWord ? 'Save changes' : 'Add to Word Bank'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
