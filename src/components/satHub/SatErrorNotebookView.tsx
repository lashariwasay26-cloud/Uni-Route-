import React, { useEffect, useMemo, useState } from 'react';
import {
  Play,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Clock,
  ChevronLeft,
  ChevronRight,
  ArrowLeft,
  Trash2,
  RotateCcw,
} from 'lucide-react';
import {
  computeDistractorPatterns,
  ErrorLogEntry,
  getErrorNotebookEntries,
  getSatGoalSettings,
  recordErrorReattempt,
  removeErrorEntry,
  SAT_HUB_UPDATED_EVENT,
  toggleErrorMastered,
} from '../../data/satHub/satHubStorage';
import { SatMathText, SatTableFigure } from './SatMathText';

interface SatErrorNotebookViewProps {
  onOpenQuestionBank: () => void;
}

export const SatErrorNotebookView: React.FC<SatErrorNotebookViewProps> = ({
  onOpenQuestionBank,
}) => {
  const [, setTick] = useState(0);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [sectionFilter, setSectionFilter] = useState<'All' | 'R&W' | 'Math'>('All');
  const [sourceFilter, setSourceFilter] = useState<'All' | 'Q. Bank' | 'Practice Test' | 'Daily Challenge' | 'Chapter Practice'>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | 'To review' | 'Mastered'>('All');
  const [showMastered, setShowMastered] = useState(true);

  // Inline re-solve card state
  const [reattemptingId, setReattemptingId] = useState<string | null>(null);
  const [reattemptSelection, setReattemptSelection] = useState<number | null>(null);
  const [reattemptText, setReattemptText] = useState<string>('');
  const [reattemptFeedback, setReattemptFeedback] = useState<Record<string, boolean>>({});

  // Focused Error Test Runner state (R&W error test / Math error test)
  const [errorRunner, setErrorRunner] = useState<{
    section: 'R&W' | 'Math';
    entries: ErrorLogEntry[];
    index: number;
  } | null>(null);
  const [runnerSelection, setRunnerSelection] = useState<number | null>(null);
  const [runnerText, setRunnerText] = useState<string>('');
  const [runnerResults, setRunnerResults] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const refresh = () => setTick((t) => t + 1);
    window.addEventListener(SAT_HUB_UPDATED_EVENT, refresh);
    return () => window.removeEventListener(SAT_HUB_UPDATED_EVENT, refresh);
  }, []);

  useEffect(() => {
    const t = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const entries = getErrorNotebookEntries();
  const goals = getSatGoalSettings();

  const masteredCount = entries.filter((e) => e.status === 'Mastered').length;
  const totalCount = entries.length;
  const masteryPct = totalCount > 0 ? Math.round((masteredCount / totalCount) * 100) : 0;

  const rwPending = entries.filter((e) => e.section === 'R&W' && e.status === 'To review');
  const mathPending = entries.filter((e) => e.section === 'Math' && e.status === 'To review');

  const countdown = useMemo(() => {
    const targetMs = new Date(`${goals.examDate}T08:00:00`).getTime();
    const diff = Math.max(0, targetMs - nowMs);
    const d = Math.floor(diff / (1000 * 60 * 60 * 24));
    const h = Math.floor((diff / (1000 * 60 * 60)) % 24);
    const m = Math.floor((diff / (1000 * 60)) % 60);
    const s = Math.floor((diff / 1000) % 60);
    return `${d}d ${String(h).padStart(2, '0')}h ${String(m).padStart(2, '0')}m ${String(s).padStart(2, '0')}s`;
  }, [goals.examDate, nowMs]);

  const distractorPatterns = useMemo(() => computeDistractorPatterns(entries), [entries]);

  const filteredEntries = useMemo(() => {
    return entries.filter((e) => {
      if (sectionFilter !== 'All' && e.section !== sectionFilter) return false;
      if (sourceFilter !== 'All' && e.source !== sourceFilter) return false;
      if (statusFilter !== 'All' && e.status !== statusFilter) return false;
      if (!showMastered && e.status === 'Mastered') return false;
      return true;
    });
  }, [entries, sectionFilter, sourceFilter, statusFilter, showMastered]);

  // --- FOCUSED ERROR TEST RUNNER ---
  if (errorRunner) {
    const current = errorRunner.entries[errorRunner.index];
    const letters = ['A', 'B', 'C', 'D'];
    const resultForCurrent = runnerResults[current.id];
    const isAnswered = resultForCurrent !== undefined;

    const isCurrentSpr = current.options.length === 0;

    const handleSubmitRunner = () => {
      if (isCurrentSpr) {
        if (!runnerText.trim()) return;
        const { isCorrect } = recordErrorReattempt(current.id, null, runnerText);
        setRunnerResults((prev) => ({ ...prev, [current.id]: isCorrect }));
        return;
      }
      if (runnerSelection === null) return;
      const { isCorrect } = recordErrorReattempt(current.id, runnerSelection);
      setRunnerResults((prev) => ({ ...prev, [current.id]: isCorrect }));
    };

    const goNext = (nextIdx: number) => {
      setErrorRunner({ ...errorRunner, index: nextIdx });
      setRunnerSelection(null);
      setRunnerText('');
    };

    return (
      <div className="space-y-4 pb-12">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setErrorRunner(null)}
              className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer inline-flex items-center gap-1.5"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Error Notebook</span>
            </button>
            <div>
              <div className="text-sm font-extrabold text-slate-950 dark:text-white">
                {errorRunner.section} Error Re-Test
              </div>
              <div className="text-xs font-mono-num text-slate-500 dark:text-slate-400">
                Mistake {errorRunner.index + 1} of {errorRunner.entries.length}
              </div>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-4 max-w-3xl">
          <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">
            {current.section} · {current.domain} · {current.skill}
          </div>

          {current.passage && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 p-4 text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
              {current.passage}
            </div>
          )}

          {current.tableData && <SatTableFigure table={current.tableData} />}

          <div className="text-sm sm:text-base font-medium text-slate-950 dark:text-white leading-relaxed">
            <SatMathText text={current.questionText} />
          </div>

          {isCurrentSpr ? (
            <input
              type="text"
              disabled={isAnswered}
              value={runnerText}
              onChange={(e) => setRunnerText(e.target.value)}
              placeholder="Enter numeric or fraction answer..."
              className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono-num text-sm font-bold text-slate-950 dark:text-white"
            />
          ) : (
            <div className="space-y-2.5">
              {current.options.map((opt, idx) => {
                const chosen = runnerSelection === idx;
                const isCorrect = idx === current.correctIndex;
                let cls = 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900';
                if (isAnswered) {
                  if (isCorrect) cls = 'border-emerald-500 bg-emerald-50/80 dark:bg-emerald-950/40';
                  else if (chosen) cls = 'border-rose-500 bg-rose-50/80 dark:bg-rose-950/40';
                } else if (chosen) {
                  cls = 'border-blue-600 bg-blue-50/80 dark:bg-blue-950/40';
                }

                return (
                  <button
                    key={idx}
                    disabled={isAnswered}
                    onClick={() => setRunnerSelection(idx)}
                    className={`w-full text-left flex items-start gap-3 px-4 py-3 rounded-xl border text-sm cursor-pointer disabled:cursor-default ${cls}`}
                  >
                    <span
                      className={`w-6 h-6 rounded-full border flex items-center justify-center text-xs font-bold shrink-0 mt-0.5 ${
                        chosen
                          ? 'border-blue-600 bg-blue-600 text-white'
                          : 'border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {letters[idx] || idx + 1}
                    </span>
                    <span className="flex-1 text-slate-800 dark:text-slate-200">
                      <SatMathText text={opt} />
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {!isAnswered ? (
            <button
              disabled={isCurrentSpr ? !runnerText.trim() : runnerSelection === null}
              onClick={handleSubmitRunner}
              className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white text-sm font-bold cursor-pointer"
            >
              Submit Re-attempt
            </button>
          ) : (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 p-4 space-y-2 text-xs sm:text-sm">
              <div className="font-bold flex items-center gap-2 text-slate-950 dark:text-white">
                {resultForCurrent ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>Mastered! Marked complete in your Error Notebook.</span>
                  </>
                ) : (
                  <>
                    <XCircle className="w-4 h-4 text-rose-600" />
                    <span>
                      Still tricky — kept in To review. Correct:{' '}
                      {isCurrentSpr ? current.correctAnswerText : letters[current.correctIndex]}
                    </span>
                  </>
                )}
              </div>
              <p className="text-slate-600 dark:text-slate-300">
                <SatMathText text={current.explanation} />
              </p>
            </div>
          )}

          <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
            <button
              disabled={errorRunner.index === 0}
              onClick={() => goNext(errorRunner.index - 1)}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold disabled:opacity-40 cursor-pointer inline-flex items-center gap-1"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Previous</span>
            </button>

            {errorRunner.index < errorRunner.entries.length - 1 ? (
              <button
                onClick={() => goNext(errorRunner.index + 1)}
                className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold cursor-pointer inline-flex items-center gap-1"
              >
                <span>Next</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                onClick={() => setErrorRunner(null)}
                className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-blue-600 text-white text-xs font-bold cursor-pointer"
              >
                Finish Review
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5 pb-12">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-extrabold text-slate-950 dark:text-white tracking-tight">
          Error Notebook
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
          Every wrong answer from Practice Tests, Daily Challenges, and the Question Bank is automatically logged here.
        </p>
      </div>

      {/* Top Grid: Mastery Card + Distractor Patterns */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Turn mistakes into mastery */}
        <div className="lg:col-span-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <div className="space-y-1">
            <h2 className="text-base font-bold text-slate-950 dark:text-white">
              Turn mistakes into mastery
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Re-solve missed questions until they flip to Mastered.
            </p>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="text-slate-700 dark:text-slate-200 font-mono-num">
                {masteryPct}% Mastered
              </span>
              <span className="text-slate-400 dark:text-slate-500 font-mono-num">
                {masteredCount} of {totalCount} mastered
              </span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                style={{ width: `${masteryPct}%` }}
                className="h-full rounded-full bg-emerald-500 transition-all duration-300"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              disabled={rwPending.length === 0}
              onClick={() =>
                setErrorRunner({
                  section: 'R&W',
                  entries: rwPending,
                  index: 0,
                })
              }
              className="py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 dark:disabled:bg-slate-800 text-white text-xs font-bold transition-colors cursor-pointer disabled:cursor-not-allowed inline-flex items-center justify-center gap-1.5"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>R&W error test ({rwPending.length})</span>
            </button>

            <button
              disabled={mathPending.length === 0}
              onClick={() =>
                setErrorRunner({
                  section: 'Math',
                  entries: mathPending,
                  index: 0,
                })
              }
              className="py-2.5 px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-40 text-slate-800 dark:text-slate-100 text-xs font-bold transition-colors cursor-pointer disabled:cursor-not-allowed inline-flex items-center justify-center gap-1.5"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Math error test ({mathPending.length})</span>
            </button>
          </div>

          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" />
              <span>SAT Test Countdown</span>
            </span>
            <span className="font-mono-num font-bold text-slate-800 dark:text-slate-200">
              {countdown}
            </span>
          </div>
        </div>

        {/* Distractor Patterns */}
        <div className="lg:col-span-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <div className="space-y-1">
            <h2 className="text-base font-bold text-slate-950 dark:text-white">
              Your distractor patterns
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Topics where you repeatedly gravitate toward the same wrong answer letter.
            </p>
          </div>

          {distractorPatterns.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-800 p-6 text-center text-xs text-slate-500 dark:text-slate-400">
              No distractor patterns recorded yet. Solve questions in the Question Bank or Practice Tests to uncover option traps.
            </div>
          ) : (
            <div className="space-y-3">
              {distractorPatterns.map((pat, i) => (
                <div key={i} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-slate-800 dark:text-slate-100 truncate">
                      {pat.section} · {pat.skill}
                    </span>
                    <span className="font-mono-num text-rose-600 dark:text-rose-400 shrink-0 font-semibold">
                      Picked '{pat.mostChosenLetter}' {pat.letterCount}/{pat.totalWrong} ({pat.percentage}%)
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      style={{ width: `${pat.percentage}%` }}
                      className="h-full rounded-full bg-rose-500"
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Filters Row */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
              Section
            </label>
            <select
              value={sectionFilter}
              onChange={(e) => setSectionFilter(e.target.value as any)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-100"
            >
              <option value="All">All</option>
              <option value="R&W">R&amp;W</option>
              <option value="Math">Math</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
              Source
            </label>
            <select
              value={sourceFilter}
              onChange={(e) => setSourceFilter(e.target.value as any)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-100"
            >
              <option value="All">All Sources</option>
              <option value="Q. Bank">Q. Bank</option>
              <option value="Practice Test">Practice Test</option>
              <option value="Daily Challenge">Daily Challenge</option>
              <option value="Chapter Practice">Chapter Practice</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
              Status
            </label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-100"
            >
              <option value="All">All</option>
              <option value="To review">To review</option>
              <option value="Mastered">Mastered</option>
            </select>
          </div>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={showMastered}
              onChange={(e) => setShowMastered(e.target.checked)}
              className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
            />
            <span>Show mastered ({masteredCount})</span>
          </label>

          <button
            onClick={() => setTick((t) => t + 1)}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Mistakes Feed */}
      {filteredEntries.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center space-y-3">
          <div className="text-base font-bold text-slate-950 dark:text-white">
            {totalCount === 0 ? 'Your Error Notebook is clean!' : 'No mistakes match your current filters'}
          </div>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            {totalCount === 0
              ? 'Any incorrect answers from the Question Bank, Daily Challenge, or Practice Tests will automatically appear here for targeted re-solving.'
              : 'Adjust your Section, Source, or Status filter above to view your saved mistakes.'}
          </p>
          {totalCount === 0 && (
            <button
              onClick={onOpenQuestionBank}
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer"
            >
              Drill in Question Bank
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {filteredEntries.map((entry) => {
            const isReattempting = reattemptingId === entry.id;
            const letters = ['A', 'B', 'C', 'D'];
            const dateLabel = new Date(entry.updatedAt).toLocaleDateString('en-US', {
              month: 'short',
              day: 'numeric',
              year: 'numeric',
            });

            return (
              <div
                key={entry.id}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
              >
                {/* Unboxed metadata header */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
                  <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    <span className="font-bold text-slate-800 dark:text-slate-200">{entry.section}</span>
                    <span> · {entry.source}</span>
                    <span
                      className={` · font-bold ${
                        entry.status === 'Mastered'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-amber-600 dark:text-amber-400'
                      }`}
                    >
                      {' · '}{entry.status}
                    </span>
                    <span className="font-mono-num"> · {dateLabel}</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => {
                        setReattemptingId(isReattempting ? null : entry.id);
                        setReattemptSelection(null);
                        setReattemptText('');
                      }}
                      className="px-3 py-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 text-xs font-bold cursor-pointer inline-flex items-center gap-1"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>{isReattempting ? 'Close' : 'Re-solve'}</span>
                    </button>

                    <button
                      onClick={() => toggleErrorMastered(entry.id)}
                      className={`px-3 py-1.5 rounded-lg border text-xs font-bold cursor-pointer transition-colors ${
                        entry.status === 'Mastered'
                          ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                          : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                      }`}
                    >
                      {entry.status === 'Mastered' ? 'Mastered ✓' : 'Mark Mastered'}
                    </button>

                    <button
                      onClick={() => removeErrorEntry(entry.id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                      title="Delete error log"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Topic line */}
                <div className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  {entry.domain} — {entry.skill}
                </div>

                {entry.passage && (
                  <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3.5 text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line max-h-52 overflow-y-auto">
                    {entry.passage}
                  </div>
                )}

                {entry.tableData && <SatTableFigure table={entry.tableData} />}

                <div className="text-sm font-medium text-slate-950 dark:text-white leading-relaxed">
                  <SatMathText text={entry.questionText} />
                </div>

                {isReattempting ? (
                  <div className="space-y-2.5 pt-1">
                    {entry.options.length === 0 ? (
                      <input
                        type="text"
                        value={reattemptText}
                        onChange={(e) => setReattemptText(e.target.value)}
                        placeholder="Enter numeric or fraction answer..."
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono-num text-sm font-bold text-slate-950 dark:text-white"
                      />
                    ) : (
                      entry.options.map((opt, idx) => (
                        <button
                          key={idx}
                          onClick={() => setReattemptSelection(idx)}
                          className={`w-full text-left flex items-start gap-3 px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm cursor-pointer ${
                            reattemptSelection === idx
                              ? 'border-blue-600 bg-blue-50/80 dark:bg-blue-950/40 text-slate-950 dark:text-white'
                              : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200'
                          }`}
                        >
                          <span className="w-5 h-5 rounded-full border border-slate-300 dark:border-slate-600 flex items-center justify-center text-[11px] font-bold shrink-0 mt-0.5">
                            {letters[idx] || idx + 1}
                          </span>
                          <span className="flex-1">
                            <SatMathText text={opt} />
                          </span>
                        </button>
                      ))
                    )}
                    <button
                      disabled={entry.options.length === 0 ? !reattemptText.trim() : reattemptSelection === null}
                      onClick={() => {
                        if (entry.options.length === 0) {
                          if (!reattemptText.trim()) return;
                          const { isCorrect } = recordErrorReattempt(entry.id, null, reattemptText);
                          setReattemptFeedback((prev) => ({ ...prev, [entry.id]: isCorrect }));
                          setReattemptingId(null);
                          return;
                        }
                        if (reattemptSelection === null) return;
                        const { isCorrect } = recordErrorReattempt(entry.id, reattemptSelection);
                        setReattemptFeedback((prev) => ({ ...prev, [entry.id]: isCorrect }));
                        setReattemptingId(null);
                      }}
                      className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white text-xs font-bold cursor-pointer"
                    >
                      Verify Answer
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2 text-xs sm:text-sm">
                    <div className="flex flex-wrap gap-3">
                      <span className="text-rose-600 dark:text-rose-400 font-semibold">
                        Your choice: <SatMathText text={entry.selectedAnswerText} />
                      </span>
                      <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                        Correct:{' '}
                        {entry.options.length > 0 && letters[entry.correctIndex]
                          ? `${letters[entry.correctIndex]} — `
                          : ''}
                        <SatMathText text={entry.correctAnswerText} />
                      </span>
                    </div>

                    {reattemptFeedback[entry.id] !== undefined && (
                      <div
                        className={`text-xs font-bold ${
                          reattemptFeedback[entry.id]
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {reattemptFeedback[entry.id]
                          ? 'Re-attempt solved correctly — moved to Mastered!'
                          : 'Missed again — review the explanation below.'}
                      </div>
                    )}

                    {entry.explanation && (
                      <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                        <SatMathText text={entry.explanation} />
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
