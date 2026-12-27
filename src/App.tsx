import { useCallback, useEffect, useMemo, useState } from 'react';
import { Menu, PanelLeftOpen, Plus } from 'lucide-react';
import type { AppData, FeedItem, MasteryStatus, NavTab, VocabWord } from './types/vocab';
import { createStarterAppData } from './data/starterData';
import { loadAppData, saveAppData } from './utils/storage';
import { computeWordStats } from './utils/studyQueue';
import { Sidebar } from './components/Sidebar';
import { WordBankView } from './components/WordBankView';
import { WordModal } from './components/WordModal';
import { MemorizeView } from './components/MemorizeView';
import { ContextFeedView } from './components/ContextFeedView';
import { SettingsView } from './components/SettingsView';

const TAB_TITLES: Record<NavTab, string> = {
  'word-bank': 'Word Bank',
  memorize: 'Memorize',
  'context-feed': 'Context Feed',
  settings: 'Settings',
};

export default function App() {
  const [appData, setAppData] = useState<AppData>(() => loadAppData());
  const [activeTab, setActiveTab] = useState<NavTab>('word-bank');
  const [isDesktopSidebarOpen, setIsDesktopSidebarOpen] = useState(true);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  const [isWordModalOpen, setIsWordModalOpen] = useState(false);
  const [editingWord, setEditingWord] = useState<VocabWord | null>(null);

  // Persist every single state change immediately to localStorage
  useEffect(() => {
    saveAppData(appData);
  }, [appData]);

  const stats = useMemo(() => computeWordStats(appData.words), [appData.words]);

  const handleOpenAddModal = useCallback(() => {
    setEditingWord(null);
    setIsWordModalOpen(true);
  }, []);

  const handleEditWord = useCallback((word: VocabWord) => {
    setEditingWord(word);
    setIsWordModalOpen(true);
  }, []);

  const handleSaveWord = useCallback(
    (payload: {
      id?: string;
      word: string;
      partOfSpeech: string;
      phonetic: string;
      definition: string;
      synonyms: string[];
      example: string;
      status: MasteryStatus;
    }) => {
      const now = new Date().toISOString();
      setAppData((prev) => {
        if (payload.id) {
          return {
            ...prev,
            words: prev.words.map((item) =>
              item.id === payload.id
                ? {
                    ...item,
                    word: payload.word,
                    partOfSpeech: payload.partOfSpeech,
                    phonetic: payload.phonetic,
                    definition: payload.definition,
                    synonyms: payload.synonyms,
                    example: payload.example,
                    status: payload.status,
                    updatedAt: now,
                  }
                : item
            ),
          };
        }

        const newWord: VocabWord = {
          id: `word-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          word: payload.word,
          partOfSpeech: payload.partOfSpeech,
          phonetic: payload.phonetic,
          definition: payload.definition,
          synonyms: payload.synonyms,
          example: payload.example,
          status: payload.status,
          createdAt: now,
          updatedAt: now,
          reviewCount: 0,
        };

        return {
          ...prev,
          words: [newWord, ...prev.words],
        };
      });
    },
    []
  );

  const handleDeleteWord = useCallback((id: string) => {
    setAppData((prev) => ({
      ...prev,
      words: prev.words.filter((item) => item.id !== id),
    }));
  }, []);

  const handleUpdateWordStatus = useCallback(
    (id: string, nextStatus: MasteryStatus, incrementReview = false) => {
      const now = new Date().toISOString();
      setAppData((prev) => ({
        ...prev,
        words: prev.words.map((item) =>
          item.id === id
            ? {
                ...item,
                status: nextStatus,
                reviewCount: incrementReview ? item.reviewCount + 1 : item.reviewCount,
                updatedAt: now,
              }
            : item
        ),
      }));
    },
    []
  );

  const handleMarkWordReviewed = useCallback((id: string) => {
    const now = new Date().toISOString();
    setAppData((prev) => ({
      ...prev,
      words: prev.words.map((item) =>
        item.id === id
          ? {
              ...item,
              reviewCount: item.reviewCount + 1,
              updatedAt: now,
            }
          : item
      ),
    }));
  }, []);

  const handlePrependFeedItems = useCallback((newItems: FeedItem[]) => {
    setAppData((prev) => ({
      ...prev,
      feedItems: [...newItems, ...prev.feedItems],
    }));
  }, []);

  const handleToggleBookmark = useCallback((id: string) => {
    setAppData((prev) => ({
      ...prev,
      feedItems: prev.feedItems.map((item) =>
        item.id === id ? { ...item, bookmarked: !item.bookmarked } : item
      ),
    }));
  }, []);

  const handleDeleteFeedItem = useCallback((id: string) => {
    setAppData((prev) => ({
      ...prev,
      feedItems: prev.feedItems.filter((item) => item.id !== id),
    }));
  }, []);

  const handleReplaceOrMergeData = useCallback((nextData: AppData) => {
    setAppData(nextData);
  }, []);

  const handleResetToStarterPack = useCallback(() => {
    setAppData(createStarterAppData());
  }, []);

  return (
    <div className="min-h-screen flex bg-[#FFFFFF] text-[#37352F]">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        stats={stats}
        feedCount={appData.feedItems.length}
        isDesktopOpen={isDesktopSidebarOpen}
        onToggleDesktop={() => setIsDesktopSidebarOpen((prev) => !prev)}
        isMobileOpen={isMobileSidebarOpen}
        onCloseMobile={() => setIsMobileSidebarOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col min-h-screen">
        {/* Compact Notion-style Top Breadcrumb Bar */}
        <header className="h-12 sticky top-0 z-30 bg-[#FFFFFF]/95 backdrop-blur-[2px] border-b border-[#E9E9E7] px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 min-w-0">
            {/* Mobile menu toggle */}
            <button
              type="button"
              onClick={() => setIsMobileSidebarOpen(true)}
              aria-label="Open navigation menu"
              className="md:hidden inline-flex items-center justify-center w-8 h-8 rounded-[4px] text-[#787774] hover:text-[#37352F] hover:bg-[#EFEFED] transition-colors shrink-0"
            >
              <Menu className="w-4 h-4" />
            </button>

            {/* Desktop re-open sidebar button when collapsed */}
            {!isDesktopSidebarOpen && (
              <button
                type="button"
                onClick={() => setIsDesktopSidebarOpen(true)}
                aria-label="Expand sidebar"
                className="hidden md:inline-flex items-center justify-center w-7 h-7 rounded-[4px] text-[#787774] hover:text-[#37352F] hover:bg-[#EFEFED] transition-colors shrink-0"
              >
                <PanelLeftOpen className="w-4 h-4" />
              </button>
            )}

            <div className="flex items-center gap-1.5 text-sm min-w-0 truncate">
              <span className="text-[#787774] whitespace-nowrap">Lexicon</span>
              <span className="text-[#C7C6C2]" aria-hidden="true">/</span>
              <span className="font-medium text-[#37352F] truncate">
                {TAB_TITLES[activeTab]}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {activeTab !== 'word-bank' && (
              <button
                type="button"
                onClick={handleOpenAddModal}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#37352F] border border-[#E9E9E7] hover:bg-[#EFEFED] rounded-[5px] transition-colors whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add word</span>
              </button>
            )}
          </div>
        </header>

        {/* Active View Content */}
        <main className="flex-1 min-w-0">
          {activeTab === 'word-bank' && (
            <WordBankView
              words={appData.words}
              onOpenAddModal={handleOpenAddModal}
              onEditWord={handleEditWord}
              onDeleteWord={handleDeleteWord}
              onUpdateStatus={(id, status) => handleUpdateWordStatus(id, status, false)}
            />
          )}

          {activeTab === 'memorize' && (
            <MemorizeView
              words={appData.words}
              onRateWord={(id, status) => handleUpdateWordStatus(id, status, true)}
              onGoToFeed={() => setActiveTab('context-feed')}
              onGoToWordBank={() => setActiveTab('word-bank')}
            />
          )}

          {activeTab === 'context-feed' && (
            <ContextFeedView
              words={appData.words}
              feedItems={appData.feedItems}
              onPrependFeedItems={handlePrependFeedItems}
              onToggleBookmark={handleToggleBookmark}
              onDeleteFeedItem={handleDeleteFeedItem}
              onUpdateWordStatus={(id, status) => handleUpdateWordStatus(id, status, true)}
              onMarkWordReviewed={handleMarkWordReviewed}
              onGoToWordBank={() => setActiveTab('word-bank')}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsView
              data={appData}
              stats={stats}
              onReplaceOrMergeData={handleReplaceOrMergeData}
              onResetToStarterPack={handleResetToStarterPack}
            />
          )}
        </main>
      </div>

      {/* Add / Edit Word Modal */}
      <WordModal
        isOpen={isWordModalOpen}
        editingWord={editingWord}
        existingWords={appData.words}
        onClose={() => setIsWordModalOpen(false)}
        onSave={handleSaveWord}
      />
    </div>
  );
}
