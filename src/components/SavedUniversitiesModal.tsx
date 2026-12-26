import React from 'react';
import { Bookmark, Trash2, X, Download, Building2, Globe } from 'lucide-react';
import { UniversityTrackItem } from '../types';
import { getUniversityLogo } from '../utils/universityUtils';

interface SavedUniversitiesModalProps {
  isOpen: boolean;
  onClose: () => void;
  savedUniversities: UniversityTrackItem[];
  onRemoveBookmark: (uniId: string) => void;
  onSelectUniversity?: (uni: UniversityTrackItem) => void;
}

export const SavedUniversitiesModal: React.FC<SavedUniversitiesModalProps> = ({
  isOpen,
  onClose,
  savedUniversities,
  onRemoveBookmark,
  onSelectUniversity,
}) => {
  if (!isOpen) return null;

  const handleExportList = () => {
    const textContent = savedUniversities
      .map(
        (u, idx) =>
          `${idx + 1}. ${u.universityName} (${u.country})\n` +
          `   Location: ${u.location}\n` +
          `   Acceptance Rate: ${u.acceptanceRate}\n` +
          `   Tuition: ${u.tuitionFee}\n` +
          `   Aid Type: ${u.financialAidType} (${u.hasFullRide ? 'Full Ride Available' : 'Partial Aid'})\n` +
          `   SAT: ${u.minSat} | IELTS: ${u.minIelts}\n` +
          `   Key Scholarship: ${u.scholarshipTitle || 'Institutional Aid'}\n` +
          `--------------------------------------------------`
      )
      .join('\n\n');

    const header = `Uni Route - Saved Universities Shortlist (${savedUniversities.length} institutions)\nExported on: ${new Date().toLocaleDateString()}\n\n==================================================\n\n`;
    const blob = new Blob([header + textContent], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'UniRoute_Saved_Universities.txt';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-2xl w-full p-5 sm:p-6 text-slate-900 dark:text-slate-100 shadow-2xl max-h-[88vh] flex flex-col justify-between relative">
        <div>
          {/* Header */}
          <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400 border border-blue-200/70 dark:border-blue-800/60 flex items-center justify-center">
                <Bookmark className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-lg font-extrabold text-slate-950 dark:text-white">
                  Saved Universities ({savedUniversities.length})
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Your bookmarked colleges and target institutions
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
              title="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* List */}
          <div className="mt-4 space-y-2.5 overflow-y-auto max-h-[52vh] pr-1">
            {savedUniversities.length === 0 ? (
              <div className="text-center py-12 text-slate-500 dark:text-slate-400 text-xs space-y-2">
                <Building2 className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto" />
                <p className="font-bold text-slate-700 dark:text-slate-300 text-sm">No saved universities yet</p>
                <p className="max-w-xs mx-auto">
                  Click the bookmark icon on any university card to build your personalized shortlist.
                </p>
              </div>
            ) : (
              savedUniversities.map((uni) => {
                const logoInfo = getUniversityLogo(uni);
                return (
                  <div
                    key={uni.id}
                    className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 text-xs hover:border-blue-300 dark:hover:border-blue-700 transition-colors"
                  >
                    <div
                      className="flex items-center gap-3 cursor-pointer flex-1 min-w-0"
                      onClick={() => {
                        onClose();
                        onSelectUniversity?.(uni);
                      }}
                    >
                      <div
                        className="w-10 h-10 rounded-xl flex items-center justify-center font-black shrink-0 text-white select-none overflow-hidden"
                        style={logoInfo.logoStyle}
                      >
                        <span className="text-xs font-black text-white">{logoInfo.logoText.slice(0, 4)}</span>
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <h4 className="font-bold text-slate-950 dark:text-white text-sm truncate hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
                            {uni.universityName}
                          </h4>
                          <span className="text-xs shrink-0">{uni.flag}</span>
                        </div>
                        <div className="flex items-center gap-1.5 mt-0.5 text-slate-500 dark:text-slate-400 text-[11px] flex-wrap tabular-nums">
                          <span className="flex items-center gap-1">
                            <Globe className="w-3 h-3" />
                            {uni.location}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="text-blue-700 dark:text-blue-400 font-medium">
                            Acceptance: {uni.acceptanceRate}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{uni.hasFullRide ? 'Full Ride' : uni.financialAidType}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {onSelectUniversity && (
                        <button
                          onClick={() => {
                            onClose();
                            onSelectUniversity(uni);
                          }}
                          className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-[11px] transition-colors cursor-pointer"
                        >
                          View
                        </button>
                      )}
                      <button
                        onClick={() => onRemoveBookmark(uni.id)}
                        className="p-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-rose-50 dark:hover:bg-rose-950/60 hover:text-rose-600 dark:hover:text-rose-400 text-slate-500 dark:text-slate-400 transition-colors cursor-pointer"
                        title="Remove bookmark"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Footer Actions */}
        {savedUniversities.length > 0 && (
          <div className="mt-5 pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {savedUniversities.length} {savedUniversities.length === 1 ? 'university' : 'universities'} saved
            </span>
            <button
              onClick={handleExportList}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export Shortlist (.txt)</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
