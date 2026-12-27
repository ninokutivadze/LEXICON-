import {
  BookOpen,
  Layers,
  Newspaper,
  PanelLeftClose,
  Settings,
  X,
} from 'lucide-react';
import type { NavTab, WordStats } from '../types/vocab';

interface SidebarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  stats: WordStats;
  feedCount: number;
  isDesktopOpen: boolean;
  onToggleDesktop: () => void;
  isMobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: Array<{
  id: NavTab;
  label: string;
  icon: typeof BookOpen;
}> = [
  { id: 'word-bank', label: 'Word Bank', icon: BookOpen },
  { id: 'memorize', label: 'Memorize', icon: Layers },
  { id: 'context-feed', label: 'Context Feed', icon: Newspaper },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function Sidebar({
  activeTab,
  onSelectTab,
  stats,
  feedCount,
  isDesktopOpen,
  onToggleDesktop,
  isMobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const getCountForTab = (tab: NavTab): number | null => {
    if (tab === 'word-bank') return stats.total;
    if (tab === 'memorize') return stats.dueCount;
    if (tab === 'context-feed') return feedCount;
    return null;
  };

  const handleNavClick = (tab: NavTab) => {
    onSelectTab(tab);
    onCloseMobile();
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#F7F6F3] text-[#37352F] border-r border-[#E9E9E7] select-none">
      {/* Workspace Header */}
      <div className="h-12 px-3 flex items-center justify-between border-b border-[#E9E9E7]/80">
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className="w-6 h-6 rounded-[4px] bg-[#37352F] text-[#FFFFFF] flex items-center justify-center text-xs font-semibold tracking-tight shrink-0"
            aria-hidden="true"
          >
            L
          </span>
          <span className="font-semibold text-sm tracking-tight text-[#37352F] truncate">
            Lexicon
          </span>
        </div>

        {/* Desktop collapse button */}
        <button
          type="button"
          onClick={onToggleDesktop}
          aria-label="Collapse sidebar"
          className="hidden md:inline-flex items-center justify-center w-7 h-7 rounded-[4px] text-[#787774] hover:text-[#37352F] hover:bg-[#EFEFED] transition-colors"
        >
          <PanelLeftClose className="w-4 h-4" />
        </button>

        {/* Mobile close button */}
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="md:hidden inline-flex items-center justify-center w-8 h-8 rounded-[4px] text-[#787774] hover:text-[#37352F] hover:bg-[#EFEFED] transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Navigation */}
      <nav aria-label="Primary navigation" className="flex-1 px-2 py-3 space-y-0.5 overflow-y-auto">
        <div className="px-2 pb-1.5 text-[11px] font-medium text-[#787774]">
          Workspace
        </div>
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          const count = getCountForTab(item.id);
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavClick(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-[5px] text-sm transition-colors whitespace-nowrap ${
                isActive
                  ? 'bg-[#EFEFED] text-[#37352F] font-medium'
                  : 'text-[#5A5854] hover:bg-[#EFEFED]/80 hover:text-[#37352F]'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    isActive ? 'text-[#37352F]' : 'text-[#787774]'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </span>
              {count !== null && (
                <span className="font-mono text-xs tabular-nums text-[#787774]">
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Quick Stats */}
      <div className="px-4 py-4 border-t border-[#E9E9E7] space-y-3" data-testid="sidebar-stats">
        <div className="text-[11px] font-medium text-[#787774]">
          Progress Overview
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <div className="text-xs text-[#787774]">Total words</div>
            <div
              className="mt-0.5 text-lg font-semibold text-[#37352F] tabular-nums font-mono"
              data-testid="stat-total-words"
            >
              {stats.total}
            </div>
          </div>
          <div>
            <div className="text-xs text-[#787774]">Mastered</div>
            <div
              className="mt-0.5 text-lg font-semibold text-[#37352F] tabular-nums font-mono"
              data-testid="stat-mastered-words"
            >
              {stats.masteredCount}
            </div>
          </div>
        </div>

        {/* Hairline progress bar */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs text-[#787774]">
            <span>Mastery rate</span>
            <span className="font-mono tabular-nums text-[#37352F]">
              {stats.masteryPercent}%
            </span>
          </div>
          <div
            className="h-1.5 w-full rounded-full bg-[#E9E9E7] overflow-hidden"
            role="progressbar"
            aria-valuenow={stats.masteryPercent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Vocabulary mastery progress"
          >
            <div
              className="h-full bg-[#37352F] transition-all duration-200"
              style={{ width: `${stats.masteryPercent}%` }}
            />
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-[#787774] pt-0.5">
          <span className="tabular-nums">{stats.newCount} New</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">{stats.learningCount} Learning</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">{stats.masteredCount} Mastered</span>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop collapsible sidebar */}
      <aside
        className={`hidden md:block shrink-0 transition-[width] duration-150 ease-out overflow-hidden ${
          isDesktopOpen ? 'w-[252px]' : 'w-0'
        }`}
        aria-hidden={!isDesktopOpen}
      >
        <div className="w-[252px] h-screen sticky top-0">{sidebarContent}</div>
      </aside>

      {/* Mobile drawer overlay */}
      {isMobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-[#37352F]/25"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-[272px] max-w-[82vw] h-full">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}
