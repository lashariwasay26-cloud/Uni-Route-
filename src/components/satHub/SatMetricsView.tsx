import React, { useEffect, useMemo, useState } from 'react';
import { Check, ChevronRight, Target } from 'lucide-react';
import {
  clearSingleDrillProgress,
  FullDrillResult,
  getCompletedDrillHistory,
  getLoadedDrillQuestions,
} from '../../data/satDrills';
import {
  getMarkedQuestionIds,
  getQBankResponses,
  getSatGoalSettings,
  SAT_HUB_UPDATED_EVENT,
  saveSatGoalSettings,
} from '../../data/satHub/satHubStorage';
import { UnifiedSatQuestion } from '../../data/satHub/satQuestionBank';
import { SatDrillResults } from '../satDrills/SatDrillResults';

interface SatMetricsViewProps {
  bankQuestions: UnifiedSatQuestion[];
  onStartPracticeTests: () => void;
}

export const SatMetricsView: React.FC<SatMetricsViewProps> = ({
  bankQuestions,
  onStartPracticeTests,
}) => {
  const [, setTick] = useState(0);
  const [subTab, setSubTab] = useState<'tests' | 'qbank'>('tests');
  const [editingGoal, setEditingGoal] = useState(false);
  const [selectedReport, setSelectedReport] = useState<FullDrillResult | null>(null);

  const goals = getSatGoalSettings();
  const [draftGoal, setDraftGoal] = useState(goals.targetScore);

  useEffect(() => {
    const refresh = () => setTick((t) => t + 1);
    window.addEventListener(SAT_HUB_UPDATED_EVENT, refresh);
    return () => window.removeEventListener(SAT_HUB_UPDATED_EVENT, refresh);
  }, []);

  const history = getCompletedDrillHistory();
  const qbankResponses = getQBankResponses();
  const markedIds = getMarkedQuestionIds();

  const testStats = useMemo(() => {
    if (history.length === 0) {
      return { avgTotal: 0, avgRw: 0, avgMath: 0, deltaPct: 0 };
    }
    const avgTotal = Math.round(
      history.reduce((s, r) => s + r.estimatedTotalScore, 0) / history.length
    );
    const avgRw = Math.round(
      history.reduce((s, r) => s + r.estimatedRwScore, 0) / history.length
    );
    const avgMath = Math.round(
      history.reduce((s, r) => s + r.estimatedMathScore, 0) / history.length
    );
    let deltaPct = 0;
    if (history.length >= 2) {
      const latest = history[0].estimatedTotalScore;
      const prev = history[1].estimatedTotalScore;
      deltaPct = prev > 0 ? Math.round(((latest - prev) / prev) * 100) : 0;
    }
    return { avgTotal, avgRw, avgMath, deltaPct };
  }, [history]);

  // Domain accuracy metrics for Question Bank tab
  const domainMetrics = useMemo(() => {
    const map = new Map<string, { section: string; domain: string; total: number; solved: number; correct: number }>();
    bankQuestions.forEach((q) => {
      const key = `${q.section}::${q.domain}`;
      if (!map.has(key)) {
        map.set(key, { section: q.section, domain: q.domain, total: 0, solved: 0, correct: 0 });
      }
      const item = map.get(key)!;
      item.total += 1;
      const resp = qbankResponses[q.id];
      if (resp) {
        item.solved += 1;
        if (resp.isCorrect) item.correct += 1;
      }
    });
    return Array.from(map.values());
  }, [bankQuestions, qbankResponses]);

  if (selectedReport) {
    return (
      <SatDrillResults
        drillId={selectedReport.drillId}
        rwM1={selectedReport.rwModule1}
        rwM2={selectedReport.rwModule2}
        mathM1={selectedReport.mathModule1}
        mathM2={selectedReport.mathModule2}
        estimatedRwScore={selectedReport.estimatedRwScore}
        estimatedMathScore={selectedReport.estimatedMathScore}
        drillQuestions={getLoadedDrillQuestions(selectedReport.drillId) || undefined}
        onRetake={() => {
          clearSingleDrillProgress(selectedReport.drillId);
          setSelectedReport(null);
          onStartPracticeTests();
        }}
        onBackToHub={() => setSelectedReport(null)}
      />
    );
  }

  const scorePctOf1600 = testStats.avgTotal > 0 ? Math.min(100, Math.round((testStats.avgTotal / 1600) * 100)) : 0;
  const totalTicks = 48;
  const activeTicks = Math.round((scorePctOf1600 / 100) * totalTicks);
  const goalTickIdx = Math.min(totalTicks - 1, Math.max(0, Math.round((goals.targetScore / 1600) * totalTicks)));

  const qbankSolvedEntries = Object.values(qbankResponses);
  const qbankCorrect = qbankSolvedEntries.filter((r) => r.isCorrect).length;
  const qbankAcc =
    qbankSolvedEntries.length > 0 ? Math.round((qbankCorrect / qbankSolvedEntries.length) * 100) : 0;

  return (
    <div className="space-y-5 pb-12">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-950 dark:text-white tracking-tight">
          My Metrics
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
          Analyze your Practice Test score trajectory and Question Bank domain accuracy.
        </p>
      </div>

      {/* Practice Tests | Question Bank Segmented Switch */}
      <div className="inline-flex rounded-xl bg-white dark:bg-slate-900 p-1 border border-slate-200 dark:border-slate-800">
        <button
          onClick={() => setSubTab('tests')}
          className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-bold cursor-pointer transition-colors ${
            subTab === 'tests'
              ? 'bg-blue-600 text-white'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white'
          }`}
        >
          Practice Tests
        </button>
        <button
          onClick={() => setSubTab('qbank')}
          className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-bold cursor-pointer transition-colors ${
            subTab === 'qbank'
              ? 'bg-blue-600 text-white'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white'
          }`}
        >
          Question Bank
        </button>
      </div>

      {subTab === 'tests' ? (
        <div className="space-y-5">
          {/* Average SAT Score Card (matching screenshot 144750) */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                  Average SAT score
                </div>
                <div className="flex items-baseline gap-2.5 mt-1">
                  <span className="text-3xl sm:text-4xl font-extrabold font-mono-num text-slate-950 dark:text-white">
                    {testStats.avgTotal > 0 ? testStats.avgTotal : '—'}
                  </span>
                  {history.length >= 2 && testStats.deltaPct !== 0 && (
                    <span
                      className={`text-xs font-mono-num font-bold ${
                        testStats.deltaPct >= 0 ? 'text-emerald-600' : 'text-rose-600'
                      }`}
                    >
                      {testStats.deltaPct > 0 ? `↑ ${testStats.deltaPct}%` : `↓ ${Math.abs(testStats.deltaPct)}%`}
                    </span>
                  )}
                </div>
                <div className="text-xs font-mono-num text-slate-500 dark:text-slate-400 mt-1">
                  R&amp;W {testStats.avgRw || '—'} · Math {testStats.avgMath || '—'}
                </div>
              </div>

              {!editingGoal ? (
                <button
                  onClick={() => {
                    setDraftGoal(goals.targetScore);
                    setEditingGoal(true);
                  }}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer inline-flex items-center gap-1.5"
                >
                  <Target className="w-3.5 h-3.5" />
                  <span>Set a goal ({goals.targetScore})</span>
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={400}
                    max={1600}
                    step={10}
                    value={draftGoal}
                    onChange={(e) => setDraftGoal(Number(e.target.value))}
                    className="w-24 px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono-num font-bold text-slate-900 dark:text-white"
                  />
                  <button
                    onClick={() => {
                      const clamped = Math.min(1600, Math.max(400, draftGoal));
                      saveSatGoalSettings({ targetScore: clamped });
                      setEditingGoal(false);
                    }}
                    className="p-2 rounded-xl bg-emerald-600 text-white cursor-pointer"
                    aria-label="Save target goal"
                  >
                    <Check className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>

            {/* Segmented Tick Progress Bar */}
            <div className="space-y-2 pt-1">
              <div className="flex items-center gap-1 h-7">
                {Array.from({ length: totalTicks }).map((_, i) => {
                  const isGoalTick = i === goalTickIdx;
                  const isFilled = i < activeTicks;
                  return (
                    <div
                      key={i}
                      className={`flex-1 h-full rounded-xs ${
                        isGoalTick
                          ? 'bg-rose-500'
                          : isFilled
                          ? 'bg-blue-600'
                          : 'bg-slate-200 dark:bg-slate-800'
                      }`}
                    />
                  );
                })}
              </div>
              <div className="flex items-center justify-between text-xs font-mono-num text-slate-500 dark:text-slate-400">
                <span>0</span>
                <span className="font-bold text-slate-800 dark:text-slate-200">
                  Avg {testStats.avgTotal || 0} · Goal{' '}
                  <span className="text-rose-600 dark:text-rose-400">{goals.targetScore}</span>
                </span>
                <span>1600</span>
              </div>
            </div>
          </div>

          {/* Score Trend + Completed Tests */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Score trend */}
            <div className="lg:col-span-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
              <h2 className="text-base font-bold text-slate-950 dark:text-white">Score trend</h2>

              {history.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-800 p-6 text-center space-y-2">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Complete at least one full Practice Test to plot your score trend.
                  </p>
                  <button
                    onClick={onStartPracticeTests}
                    className="px-3.5 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-bold cursor-pointer"
                  >
                    Open Practice Tests
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {history.slice(0, 8).map((item, idx) => {
                    const widthPct = Math.max(20, Math.round((item.estimatedTotalScore / 1600) * 100));
                    return (
                      <div
                        key={`${item.drillId}-${item.completedAt}-${idx}`}
                        className="rounded-xl bg-slate-100 dark:bg-slate-800 overflow-hidden"
                      >
                        <div
                          style={{ width: `${widthPct}%` }}
                          className="bg-blue-600 text-white px-3.5 py-2.5 flex items-center justify-between text-xs font-mono-num font-bold"
                        >
                          <span>Drill #{item.drillId}</span>
                          <span>{item.estimatedTotalScore}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Completed tests */}
            <div className="lg:col-span-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
              <h2 className="text-base font-bold text-slate-950 dark:text-white">
                Completed tests ({history.length})
              </h2>

              {history.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  No completed practice tests yet.
                </p>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {history.map((item, idx) => (
                    <button
                      key={`${item.drillId}-${item.completedAt}-${idx}`}
                      onClick={() => setSelectedReport(item)}
                      className="w-full py-3 flex items-center justify-between gap-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 px-2 rounded-lg cursor-pointer transition-colors"
                    >
                      <div>
                        <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
                          SAT Practice Drill #{item.drillId}
                        </div>
                        <div className="text-xs font-mono-num text-slate-500 dark:text-slate-400">
                          {new Date(item.completedAt).toLocaleDateString()} · R&amp;W {item.estimatedRwScore} · Math {item.estimatedMathScore}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-base font-extrabold font-mono-num text-blue-600 dark:text-blue-400">
                          {item.estimatedTotalScore}
                        </span>
                        <ChevronRight className="w-4 h-4 text-slate-400" />
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        /* Question Bank Metrics Tab */
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-1">
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Questions Solved
              </div>
              <div className="text-2xl font-extrabold font-mono-num text-slate-950 dark:text-white">
                {qbankSolvedEntries.length} / {bankQuestions.length}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-1">
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Question Bank Accuracy
              </div>
              <div className="text-2xl font-extrabold font-mono-num text-slate-950 dark:text-white">
                {qbankAcc}%
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-1">
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Marked for Review
              </div>
              <div className="text-2xl font-extrabold font-mono-num text-slate-950 dark:text-white">
                {markedIds.length}
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            <h2 className="text-base font-bold text-slate-950 dark:text-white">
              Accuracy by Official SAT Domain
            </h2>

            <div className="space-y-3.5">
              {domainMetrics.map((m) => {
                const acc = m.solved > 0 ? Math.round((m.correct / m.solved) * 100) : 0;
                return (
                  <div key={`${m.section}-${m.domain}`} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-slate-800 dark:text-slate-200">
                        {m.section} · {m.domain}
                      </span>
                      <span className="font-mono-num text-slate-500 dark:text-slate-400">
                        {m.solved}/{m.total} solved · {acc}% accuracy
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        style={{ width: `${acc}%` }}
                        className="h-full rounded-full bg-blue-600 transition-all duration-300"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
