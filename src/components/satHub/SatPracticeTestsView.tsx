import React, { useEffect, useState } from 'react';
import {
  Bookmark,
  Play,
  RotateCcw,
  FileBarChart2,
  Clock,
  HelpCircle,
} from 'lucide-react';
import {
  DRILL_METADATA_LIST,
  FullDrillResult,
  ModuleSessionResult,
  clearSingleDrillProgress,
  getAllActiveDrillSessions,
  getBestDrillScore,
  getLatestDrillResult,
  getLoadedDrillQuestions,
} from '../../data/satDrills';
import {
  getSavedPaperIds,
  SAT_HUB_UPDATED_EVENT,
  toggleSavedPaperId,
} from '../../data/satHub/satHubStorage';
import { SatDrillSession } from '../satDrills/SatDrillSession';
import { SatDrillResults } from '../satDrills/SatDrillResults';

type PaperFilterTab = 'all' | 'in-progress' | 'completed' | 'saved';

interface SatPracticeTestsViewProps {
  onOpenErrorNotebook?: () => void;
}

export const SatPracticeTestsView: React.FC<SatPracticeTestsViewProps> = ({
  onOpenErrorNotebook,
}) => {
  const [, setTick] = useState(0);
  const [filterTab, setFilterTab] = useState<PaperFilterTab>('all');
  const [activeDrillId, setActiveDrillId] = useState<number | null>(null);
  const [viewingReport, setViewingReport] = useState<FullDrillResult | null>(null);

  useEffect(() => {
    const refresh = () => setTick((t) => t + 1);
    window.addEventListener(SAT_HUB_UPDATED_EVENT, refresh);
    return () => window.removeEventListener(SAT_HUB_UPDATED_EVENT, refresh);
  }, []);

  const activeSessions = getAllActiveDrillSessions();
  const savedIds = getSavedPaperIds();

  if (activeDrillId !== null) {
    return (
      <SatDrillSession
        drillId={activeDrillId}
        onComplete={(
          rwM1: ModuleSessionResult,
          rwM2: ModuleSessionResult,
          mathM1: ModuleSessionResult,
          mathM2: ModuleSessionResult,
          estimatedRwScore: number,
          estimatedMathScore: number
        ) => {
          const result: FullDrillResult = {
            drillId: activeDrillId,
            completedAt: new Date().toISOString(),
            rwModule1: rwM1,
            rwModule2: rwM2,
            mathModule1: mathM1,
            mathModule2: mathM2,
            estimatedRwScore,
            estimatedMathScore,
            estimatedTotalScore: estimatedRwScore + estimatedMathScore,
            domainBreakdown: {},
            skillBreakdown: {},
          };
          setActiveDrillId(null);
          setViewingReport(result);
        }}
        onExit={() => {
          setActiveDrillId(null);
          setTick((t) => t + 1);
        }}
      />
    );
  }

  if (viewingReport) {
    return (
      <SatDrillResults
        drillId={viewingReport.drillId}
        rwM1={viewingReport.rwModule1}
        rwM2={viewingReport.rwModule2}
        mathM1={viewingReport.mathModule1}
        mathM2={viewingReport.mathModule2}
        estimatedRwScore={viewingReport.estimatedRwScore}
        estimatedMathScore={viewingReport.estimatedMathScore}
        drillQuestions={getLoadedDrillQuestions(viewingReport.drillId) || undefined}
        onRetake={() => {
          const id = viewingReport.drillId;
          clearSingleDrillProgress(id);
          setViewingReport(null);
          setActiveDrillId(id);
        }}
        onBackToHub={() => {
          setViewingReport(null);
          setTick((t) => t + 1);
        }}
      />
    );
  }

  const enrichedTests = DRILL_METADATA_LIST.map((drill) => {
    const activeSession = activeSessions[drill.id];
    const latestResult = getLatestDrillResult(drill.id);
    const bestScore = getBestDrillScore(drill.id);
    const isSaved = savedIds.includes(drill.id);
    const status: 'In Progress' | 'Completed' | 'Not Started' = activeSession
      ? 'In Progress'
      : latestResult
      ? 'Completed'
      : 'Not Started';

    return {
      ...drill,
      activeSession,
      latestResult,
      bestScore,
      isSaved,
      computedStatus: status,
    };
  });

  const inProgressCount = enrichedTests.filter((t) => t.computedStatus === 'In Progress').length;
  const completedCount = enrichedTests.filter((t) => t.computedStatus === 'Completed').length;
  const savedCount = enrichedTests.filter((t) => t.isSaved).length;

  const visibleTests = enrichedTests.filter((t) => {
    if (filterTab === 'in-progress') return t.computedStatus === 'In Progress';
    if (filterTab === 'completed') return t.computedStatus === 'Completed';
    if (filterTab === 'saved') return t.isSaved;
    return true;
  });

  return (
    <div className="space-y-5 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-950 dark:text-white tracking-tight">
            Practice Tests
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Full-length adaptive Digital SAT mock exams with Bluebook-style timing and automatic mistake logging.
          </p>
        </div>

        {onOpenErrorNotebook && (
          <button
            onClick={onOpenErrorNotebook}
            className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-auto"
          >
            Review Test Mistakes
          </button>
        )}
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {[
          { id: 'all' as const, label: `All Papers (${enrichedTests.length})` },
          { id: 'in-progress' as const, label: `In Progress (${inProgressCount})` },
          { id: 'completed' as const, label: `Completed (${completedCount})` },
          { id: 'saved' as const, label: `Saved (${savedCount})` },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setFilterTab(tab.id)}
            className={`px-3.5 py-2 rounded-xl border text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              filterTab === tab.id
                ? 'bg-slate-900 dark:bg-blue-600 text-white border-slate-900 dark:border-blue-600'
                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Test Cards Grid */}
      {visibleTests.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center space-y-2">
          <div className="text-sm font-bold text-slate-900 dark:text-white">No practice tests match this filter</div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Switch to All Papers or bookmark a test to organize your upcoming simulations.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {visibleTests.map((test) => {
            const loadedCount = getLoadedDrillQuestions(test.id)?.length;
            const displayQuestions = loadedCount && loadedCount > 0 ? loadedCount : test.totalQuestions;

            return (
              <div
                key={test.id}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  {/* Top Row: Title + Bookmark */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <h3 className="text-base font-extrabold text-slate-950 dark:text-white tracking-tight">
                        {test.title}
                      </h3>
                      <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                        {test.computedStatus === 'Completed' && test.bestScore
                          ? `Completed · Best ${test.bestScore}/1600`
                          : test.computedStatus === 'In Progress' && test.activeSession
                          ? `In Progress · ${test.activeSession.currentSection} ${test.activeSession.currentModule}`
                          : 'Full-length adaptive · Not started'}
                      </div>
                    </div>

                    <button
                      onClick={() => toggleSavedPaperId(test.id)}
                      className={`p-2 rounded-xl border transition-colors cursor-pointer shrink-0 ${
                        test.isSaved
                          ? 'border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400'
                          : 'border-slate-200 dark:border-slate-700 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                      }`}
                      title={test.isSaved ? 'Remove bookmark' : 'Save test'}
                    >
                      <Bookmark className={`w-4 h-4 ${test.isSaved ? 'fill-current' : ''}`} />
                    </button>
                  </div>

                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    {test.description}
                  </p>

                  {/* Metrics Grid */}
                  <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                    <div>
                      <div className="text-[11px] font-semibold text-slate-400 dark:text-slate-500 flex items-center gap-1">
                        <HelpCircle className="w-3 h-3" />
                        <span>Questions</span>
                      </div>
                      <div className="text-base font-extrabold font-mono-num text-slate-950 dark:text-white">
                        {displayQuestions}
                      </div>
                    </div>

                    <div>
                      <div className="text-[11px] font-semibold text-slate-400 dark:text-slate-500 flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        <span>Duration</span>
                      </div>
                      <div className="text-base font-extrabold font-mono-num text-slate-950 dark:text-white">
                        2h 14m
                      </div>
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 pt-1">
                  {test.computedStatus === 'Completed' && test.latestResult ? (
                    <>
                      <button
                        onClick={() => setViewingReport(test.latestResult)}
                        className="flex-1 py-2.5 px-3 rounded-xl bg-slate-900 dark:bg-blue-600 hover:opacity-90 text-white text-xs font-bold cursor-pointer inline-flex items-center justify-center gap-1.5"
                      >
                        <FileBarChart2 className="w-3.5 h-3.5" />
                        <span>View Report</span>
                      </button>
                      <button
                        onClick={() => {
                          clearSingleDrillProgress(test.id);
                          setActiveDrillId(test.id);
                        }}
                        className="px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer inline-flex items-center gap-1"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Retake</span>
                      </button>
                    </>
                  ) : (
                    <button
                      onClick={() => setActiveDrillId(test.id)}
                      className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>{test.computedStatus === 'In Progress' ? 'Resume test' : 'Start test'}</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
