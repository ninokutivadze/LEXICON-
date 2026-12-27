import { useRef, useState } from 'react';
import { Check, Download, RotateCcw, Upload } from 'lucide-react';
import type { AppData, WordStats } from '../types/vocab';
import {
  exportAppDataJson,
  mergeAppData,
  parseAndValidateImportJson,
} from '../utils/storage';

interface SettingsViewProps {
  data: AppData;
  stats: WordStats;
  onReplaceOrMergeData: (nextData: AppData) => void;
  onResetToStarterPack: () => void;
}

export function SettingsView({
  data,
  stats,
  onReplaceOrMergeData,
  onResetToStarterPack,
}: SettingsViewProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const bookmarkedCount = data.feedItems.filter((item) => item.bookmarked).length;

  const handleExport = () => {
    const jsonString = exportAppDataJson(data);
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const dateStamp = new Date().toISOString().slice(0, 10);

    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `lexicon-backup-${dateStamp}.json`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);

    setStatusMessage({
      type: 'success',
      text: `Exported ${data.words.length} words and ${data.feedItems.length} feed items to lexicon-backup-${dateStamp}.json.`,
    });
  };

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const rawText = await file.text();
      const result = parseAndValidateImportJson(rawText);
      if (!result.ok) {
        setStatusMessage({ type: 'error', text: result.error });
        return;
      }

      const nextData = mergeAppData(data, result.data, importMode);
      onReplaceOrMergeData(nextData);
      setStatusMessage({
        type: 'success',
        text:
          importMode === 'replace'
            ? `Replaced workspace with ${nextData.words.length} words and ${nextData.feedItems.length} feed items.`
            : `Merged backup cleanly. Your workspace now has ${nextData.words.length} words and ${nextData.feedItems.length} feed items.`,
      });
    } catch {
      setStatusMessage({
        type: 'error',
        text: 'Could not read the selected file. Please try again with a valid JSON file.',
      });
    } finally {
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-8 py-8 sm:py-10 space-y-8">
      {/* Page Header */}
      <div className="space-y-1 pb-4 border-b border-[#E9E9E7]">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#37352F]">
          Settings
        </h1>
        <p className="text-sm text-[#787774]">
          Every change saves automatically to your browser storage. Export or import JSON backups anytime.
        </p>
      </div>

      {/* Feedback Banner */}
      {statusMessage && (
        <div
          role={statusMessage.type === 'error' ? 'alert' : 'status'}
          className={`px-4 py-3 rounded-[6px] text-sm flex items-center justify-between gap-3 ${
            statusMessage.type === 'error'
              ? 'bg-[#FDECEC] border border-[#F5C6C6] text-[#8F2929]'
              : 'bg-[#DDEDEA] text-[#1B5343]'
          }`}
        >
          <span className="flex items-center gap-2">
            {statusMessage.type === 'success' && <Check className="w-4 h-4 shrink-0" />}
            <span>{statusMessage.text}</span>
          </span>
          <button
            type="button"
            onClick={() => setStatusMessage(null)}
            className="text-xs font-medium underline shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Backup & Transfer */}
      <section className="space-y-4">
        <div className="space-y-0.5">
          <h2 className="text-base font-semibold text-[#37352F]">
            Data Backup & Transfer
          </h2>
          <p className="text-xs text-[#787774]">
            Download a JSON snapshot of your entire vocabulary, mastery status, and Context Feed, or restore from a previous file.
          </p>
        </div>

        <div className="border border-[#E9E9E7] rounded-[6px] divide-y divide-[#E9E9E7] bg-[#FFFFFF]">
          {/* Export Row */}
          <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-0.5">
              <div className="text-sm font-medium text-[#37352F]">
                Export Data (JSON)
              </div>
              <p className="text-xs text-[#787774]">
                Includes all {stats.total} words, review counts, feed posts, and bookmarks.
              </p>
            </div>
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-medium text-[#FFFFFF] bg-[#37352F] hover:bg-[#252420] rounded-[5px] transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
            >
              <Download className="w-4 h-4" />
              <span>Export Data (JSON)</span>
            </button>
          </div>

          {/* Import Row */}
          <div className="p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-0.5">
                <div className="text-sm font-medium text-[#37352F]">
                  Import Data (JSON)
                </div>
                <p className="text-xs text-[#787774]">
                  Load a previously exported Lexicon JSON file.
                </p>
              </div>

              <div className="flex items-center gap-2 self-start sm:self-auto">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json,.json"
                  onChange={handleFileChange}
                  aria-label="Choose JSON backup file to import"
                  className="sr-only"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-medium text-[#37352F] bg-[#FFFFFF] border border-[#E9E9E7] hover:bg-[#EFEFED] rounded-[5px] transition-colors whitespace-nowrap shrink-0"
                >
                  <Upload className="w-4 h-4" />
                  <span>Import Data (JSON)</span>
                </button>
              </div>
            </div>

            {/* Merge vs Replace selector */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <span className="text-xs text-[#787774]">Import behavior:</span>
              <div className="inline-flex items-center gap-1 p-1 rounded-[5px] bg-[#F7F6F3] border border-[#E9E9E7]">
                <button
                  type="button"
                  onClick={() => setImportMode('merge')}
                  className={`px-2.5 py-1 text-xs font-medium rounded-[4px] transition-colors ${
                    importMode === 'merge'
                      ? 'bg-[#FFFFFF] text-[#37352F] border border-[#E9E9E7]'
                      : 'text-[#787774] hover:text-[#37352F]'
                  }`}
                >
                  Merge with current
                </button>
                <button
                  type="button"
                  onClick={() => setImportMode('replace')}
                  className={`px-2.5 py-1 text-xs font-medium rounded-[4px] transition-colors ${
                    importMode === 'replace'
                      ? 'bg-[#FFFFFF] text-[#37352F] border border-[#E9E9E7]'
                      : 'text-[#787774] hover:text-[#37352F]'
                  }`}
                >
                  Replace all
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Local Storage Summary */}
      <section className="space-y-4">
        <h2 className="text-base font-semibold text-[#37352F]">Workspace Summary</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 border border-[#E9E9E7] rounded-[6px] p-5 bg-[#F7F6F3]/50">
          <div>
            <div className="text-xs text-[#787774]">Total Words</div>
            <div className="mt-1 text-xl font-mono font-semibold tabular-nums text-[#37352F]">
              {stats.total}
            </div>
          </div>
          <div>
            <div className="text-xs text-[#787774]">Mastered</div>
            <div className="mt-1 text-xl font-mono font-semibold tabular-nums text-[#37352F]">
              {stats.masteredCount}
            </div>
          </div>
          <div>
            <div className="text-xs text-[#787774]">Feed Cards</div>
            <div className="mt-1 text-xl font-mono font-semibold tabular-nums text-[#37352F]">
              {data.feedItems.length}
            </div>
          </div>
          <div>
            <div className="text-xs text-[#787774]">Bookmarked</div>
            <div className="mt-1 text-xl font-mono font-semibold tabular-nums text-[#37352F]">
              {bookmarkedCount}
            </div>
          </div>
        </div>
      </section>

      {/* Starter Pack Reset */}
      <section className="space-y-3 pt-2 border-t border-[#E9E9E7]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-0.5">
            <h2 className="text-sm font-semibold text-[#37352F]">
              Reset to Starter Pack
            </h2>
            <p className="text-xs text-[#787774]">
              Restore the 5 starter words (ephemeral, ubiquitous, pragmatic, eloquent, resilient) and initial Context Feed.
            </p>
          </div>

          {confirmReset ? (
            <div className="inline-flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  onResetToStarterPack();
                  setConfirmReset(false);
                  setStatusMessage({
                    type: 'success',
                    text: 'Workspace reset to the 5 starter words and starter feed.',
                  });
                }}
                className="px-3.5 py-2 text-xs font-medium text-[#8F2929] bg-[#FDECEC] hover:bg-[#FAD6D6] rounded-[5px] transition-colors whitespace-nowrap"
              >
                Confirm Reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-3 py-2 text-xs font-medium text-[#787774] hover:bg-[#EFEFED] rounded-[5px] transition-colors whitespace-nowrap"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#5A5854] border border-[#E9E9E7] hover:bg-[#EFEFED] rounded-[5px] transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Starter Pack</span>
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
