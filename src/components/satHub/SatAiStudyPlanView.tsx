import React, { useEffect, useMemo, useState } from 'react';
import {
  Sparkles,
  Check,
  Archive,
  RotateCcw,
  ArrowRight,
  Calendar,
  AlertCircle,
  Loader2,
  Clock,
} from 'lucide-react';
import {
  archiveActiveStudyPlan,
  getActiveStudyPlan,
  getErrorNotebookEntries,
  getLocalDateKey,
  getSatGoalSettings,
  SAT_HUB_UPDATED_EVENT,
  saveActiveStudyPlan,
  saveSatGoalSettings,
  SatStudyPlan,
  StudyPlanSession,
  toggleStudyPlanSession,
} from '../../data/satHub/satHubStorage';
import { getCompletedDrillHistory } from '../../data/satDrills';
import { SatHubTabId } from './SatDashboardView';

interface SatAiStudyPlanViewProps {
  onNavigateTab: (tab: SatHubTabId, filter?: { section?: string; domain?: string }) => void;
}

const DOMAIN_FOCUS_OPTIONS = [
  'Algebra',
  'Advanced Math',
  'Problem-Solving and Data Analysis',
  'Geometry and Trigonometry',
  'Craft and Structure',
  'Information and Ideas',
  'Standard English Conventions',
  'Expression of Ideas',
];

function buildOfflineStandardPlan({
  targetScore,
  currentScore,
  examDate,
  hoursPerWeek,
  weakDomains,
}: {
  targetScore: number;
  currentScore: number;
  examDate: string;
  hoursPerWeek: number;
  weakDomains: string[];
}): SatStudyPlan {
  const focus = weakDomains.length > 0 ? weakDomains : ['Algebra', 'Craft and Structure', 'Standard English Conventions'];
  const sessionsCount = Math.min(20, Math.max(12, Math.round(hoursPerWeek * 1.8)));
  const sessions: StudyPlanSession[] = [];
  const baseDate = new Date();

  const templates: {
    title: string;
    section: 'Reading & Writing' | 'Math' | 'Full Review';
    actionTab: StudyPlanSession['actionTab'];
    durationMinutes: number;
    notes: string;
  }[] = [
    {
      title: `Core Concept Review: ${focus[0]}`,
      section: focus[0].includes('Structure') || focus[0].includes('Idea') || focus[0].includes('Convention') ? 'Reading & Writing' : 'Math',
      actionTab: 'study-theory',
      durationMinutes: 45,
      notes: 'Read worked examples carefully and summarize key formulas or grammar rules.',
    },
    {
      title: `Targeted Question Bank Drill: ${focus[0]}`,
      section: focus[0].includes('Structure') || focus[0].includes('Idea') || focus[0].includes('Convention') ? 'Reading & Writing' : 'Math',
      actionTab: 'question-bank',
      durationMinutes: 40,
      notes: 'Complete 20 timed questions and flag any uncertain traps for review.',
    },
    {
      title: 'Error Notebook Re-Solve Sprint',
      section: 'Full Review',
      actionTab: 'error-notebook',
      durationMinutes: 30,
      notes: 'Clear at least 5 pending items in your Error Notebook until marked Mastered.',
    },
    {
      title: `Concept Mastery: ${focus[1 % focus.length]}`,
      section: focus[1 % focus.length].includes('Structure') || focus[1 % focus.length].includes('Idea') || focus[1 % focus.length].includes('Convention') ? 'Reading & Writing' : 'Math',
      actionTab: 'study-theory',
      durationMinutes: 45,
      notes: 'Work through step-by-step examples and visual diagrams without skipping proofs.',
    },
    {
      title: 'Full-Length Adaptive Practice Test',
      section: 'Full Review',
      actionTab: 'practice-tests',
      durationMinutes: 90,
      notes: 'Simulate test-day pacing with built-in calculator and automatic mistake capture.',
    },
  ];

  for (let i = 0; i < sessionsCount; i++) {
    const t = templates[i % templates.length];
    const d = new Date(baseDate);
    d.setDate(baseDate.getDate() + i * 2);
    sessions.push({
      id: `sess_std_${Date.now()}_${i}`,
      week: Math.floor(i / 4) + 1,
      dayLabel: i === 0 ? 'Today' : `Day ${i * 2 + 1}`,
      scheduledDate: getLocalDateKey(d),
      title: t.title,
      section: t.section,
      domain: focus[i % focus.length],
      actionTab: t.actionTab,
      durationMinutes: t.durationMinutes,
      completed: false,
      notes: t.notes,
    });
  }

  return {
    id: `plan_std_${Date.now()}`,
    targetScore,
    currentScore,
    examDate,
    hoursPerWeek,
    weakDomains: focus,
    createdAt: new Date().toISOString(),
    summary: `Standard ${sessionsCount}-session Digital SAT roadmap targeting ${targetScore} from ${currentScore} at ${hoursPerWeek} hrs/week.`,
    isAiGenerated: false,
    sessions,
  };
}

export const SatAiStudyPlanView: React.FC<SatAiStudyPlanViewProps> = ({
  onNavigateTab,
}) => {
  const [, setTick] = useState(0);
  const [isRebuilding, setIsRebuilding] = useState(false);

  const goals = getSatGoalSettings();
  const drillHistory = getCompletedDrillHistory();
  const errors = getErrorNotebookEntries();

  const avgDrillScore = useMemo(() => {
    if (drillHistory.length === 0) return 1180;
    return Math.round(
      drillHistory.reduce((acc, r) => acc + r.estimatedTotalScore, 0) / drillHistory.length
    );
  }, [drillHistory]);

  const [targetScore, setTargetScore] = useState(goals.targetScore || 1500);
  const [currentScore, setCurrentScore] = useState(avgDrillScore);
  const [examDate, setExamDate] = useState(goals.examDate || '2026-12-05');
  const [hoursPerWeek, setHoursPerWeek] = useState(8);
  const [selectedDomains, setSelectedDomains] = useState<string[]>(() => {
    const topErrDomains = Array.from(new Set(errors.map((e) => e.domain))).slice(0, 3);
    return topErrDomains.length > 0 ? topErrDomains : ['Algebra', 'Craft and Structure'];
  });
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  useEffect(() => {
    const refresh = () => setTick((t) => t + 1);
    window.addEventListener(SAT_HUB_UPDATED_EVENT, refresh);
    return () => window.removeEventListener(SAT_HUB_UPDATED_EVENT, refresh);
  }, []);

  const activePlan = getActiveStudyPlan();

  const toggleDomain = (domain: string) => {
    setSelectedDomains((prev) =>
      prev.includes(domain) ? prev.filter((d) => d !== domain) : [...prev, domain]
    );
  };

  const handleGenerateAiPlan = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setApiError(null);

    try {
      saveSatGoalSettings({ targetScore, examDate });
      const pendingErrors = errors.filter((er) => er.status === 'To review');
      const errorSummary = pendingErrors
        .slice(0, 8)
        .map((er) => `${er.section} (${er.domain} - ${er.skill})`)
        .join('; ');

      const resp = await fetch('/api/sat-study-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          currentScore,
          targetScore,
          examDate,
          hoursPerWeek,
          weakDomains: selectedDomains,
          errorSummary,
        }),
      });

      const data = await resp.json();
      if (!resp.ok || !Array.isArray(data.sessions)) {
        throw new Error(data?.error || data?.message || 'Unable to generate AI study plan.');
      }

      const plan: SatStudyPlan = {
        id: `plan_ai_${Date.now()}`,
        targetScore,
        currentScore,
        examDate,
        hoursPerWeek,
        weakDomains: selectedDomains,
        createdAt: new Date().toISOString(),
        summary: data.summary || `Personalized plan targeting ${targetScore}.`,
        isAiGenerated: true,
        sessions: data.sessions.map((s: any, idx: number) => ({
          id: `sess_ai_${Date.now()}_${idx}`,
          week: Number(s.week) || Math.floor(idx / 4) + 1,
          dayLabel: String(s.dayLabel || (idx === 0 ? 'Today' : `Session ${idx + 1}`)),
          scheduledDate: String(s.scheduledDate || getLocalDateKey()),
          title: String(s.title || `Study Session ${idx + 1}`),
          section:
            s.section === 'Math' || s.section === 'Reading & Writing'
              ? s.section
              : 'Full Review',
          domain: String(s.domain || 'Algebra'),
          actionTab: ['study-theory', 'question-bank', 'practice-tests', 'error-notebook'].includes(
            s.actionTab
          )
            ? s.actionTab
            : 'question-bank',
          durationMinutes: Number(s.durationMinutes) || 45,
          completed: false,
          notes: String(s.notes || ''),
        })),
      };

      saveActiveStudyPlan(plan);
      setIsRebuilding(false);
    } catch (err: any) {
      setApiError(err?.message || 'Could not reach AI Study Plan service.');
    } finally {
      setLoading(false);
    }
  };

  const handleUseStandardOfflineTemplate = () => {
    saveSatGoalSettings({ targetScore, examDate });
    const plan = buildOfflineStandardPlan({
      targetScore,
      currentScore,
      examDate,
      hoursPerWeek,
      weakDomains: selectedDomains,
    });
    saveActiveStudyPlan(plan);
    setApiError(null);
    setIsRebuilding(false);
  };

  // Show Plan Builder form if no plan exists or user clicked Rebuild
  if (!activePlan || isRebuilding) {
    return (
      <div className="space-y-5 pb-12 max-w-3xl">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-950 dark:text-white tracking-tight">
              AI Study Plan Builder
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              Build a personalized Digital SAT schedule synced directly with your Dashboard and Error Notebook.
            </p>
          </div>
          {activePlan && (
            <button
              onClick={() => setIsRebuilding(false)}
              className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              Cancel
            </button>
          )}
        </div>

        <form
          onSubmit={handleGenerateAiPlan}
          className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-5"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                Current Score (Estimated)
              </label>
              <input
                type="number"
                min={400}
                max={1600}
                step={10}
                value={currentScore}
                onChange={(e) => setCurrentScore(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono-num text-sm font-bold text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                Target SAT Score
              </label>
              <input
                type="number"
                min={400}
                max={1600}
                step={10}
                value={targetScore}
                onChange={(e) => setTargetScore(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono-num text-sm font-bold text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                Exam Date
              </label>
              <input
                type="date"
                value={examDate}
                onChange={(e) => setExamDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono-num text-sm font-semibold text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                Weekly Study Hours ({hoursPerWeek} hrs/week)
              </label>
              <input
                type="range"
                min={3}
                max={25}
                value={hoursPerWeek}
                onChange={(e) => setHoursPerWeek(Number(e.target.value))}
                className="w-full accent-blue-600 mt-2.5"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">
              Priority Domains ({selectedDomains.length} selected)
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {DOMAIN_FOCUS_OPTIONS.map((dom) => {
                const active = selectedDomains.includes(dom);
                return (
                  <button
                    type="button"
                    key={dom}
                    onClick={() => toggleDomain(dom)}
                    className={`px-3 py-2 rounded-xl border text-left text-xs font-semibold cursor-pointer transition-colors flex items-center justify-between gap-2 ${
                      active
                        ? 'border-blue-600 bg-blue-50/80 dark:bg-blue-950/40 text-blue-800 dark:text-blue-200'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <span className="truncate">{dom}</span>
                    {active && <Check className="w-3.5 h-3.5 text-blue-600 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>

          {apiError && (
            <div className="rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50/70 dark:bg-rose-950/40 p-3.5 space-y-2.5 text-xs">
              <div className="flex items-start gap-2 text-rose-700 dark:text-rose-300 font-semibold">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{apiError}</span>
              </div>
              <button
                type="button"
                onClick={handleUseStandardOfflineTemplate}
                className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 font-bold cursor-pointer"
              >
                Use Standard Curriculum Schedule (Offline Template)
              </button>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-bold transition-colors cursor-pointer inline-flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Generating AI Plan...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>Generate AI Study Plan</span>
              </>
            )}
          </button>
        </form>
      </div>
    );
  }

  // --- ACTIVE STUDY PLAN VIEW (matches screenshot 144800) ---
  const completedCount = activePlan.sessions.filter((s) => s.completed).length;
  const totalSessions = activePlan.sessions.length;
  const completePct = totalSessions > 0 ? Math.round((completedCount / totalSessions) * 100) : 0;
  const totalTicks = 40;
  const filledTicks = Math.round((completePct / 100) * totalTicks);
  const formattedExamDate = new Date(`${activePlan.examDate}T12:00:00`).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <div className="space-y-5 pb-12">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-950 dark:text-white tracking-tight">
          Study Plan
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
          {activePlan.summary}
        </p>
      </div>

      {/* Summary Progress Card matching screenshot 144800 */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-4">
        <div className="space-y-1 border-b border-slate-100 dark:border-slate-800 pb-4">
          <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            {activePlan.isAiGenerated ? 'AI-generated plan' : 'Standard curriculum plan'}
          </div>
          <div className="text-lg sm:text-xl font-extrabold text-slate-950 dark:text-white tracking-tight">
            Target <span className="font-mono-num">{activePlan.targetScore}</span> · exam {formattedExamDate}
          </div>
        </div>

        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div className="text-sm text-slate-600 dark:text-slate-300">
            <span className="text-xl font-extrabold font-mono-num text-slate-950 dark:text-white">
              {completedCount} of {totalSessions}
            </span>{' '}
            <span>sessions done · </span>
            <span className="font-mono-num font-bold">{completePct}% complete</span>
          </div>
          <div className="text-xs font-mono-num text-slate-400 dark:text-slate-500">
            {activePlan.hoursPerWeek} hrs/week
          </div>
        </div>

        {/* Segmented vertical progress bar */}
        <div
          className="grid gap-1 h-9 py-1"
          style={{ gridTemplateColumns: `repeat(${totalTicks}, minmax(0, 1fr))` }}
        >
          {Array.from({ length: totalTicks }).map((_, i) => (
            <div
              key={i}
              className={`rounded-xs transition-colors ${
                i < filledTicks ? 'bg-blue-600' : 'bg-slate-200 dark:bg-slate-800'
              }`}
            />
          ))}
        </div>

        <div className="grid grid-cols-2 gap-3 pt-1">
          <button
            onClick={() => setIsRebuilding(true)}
            className="py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-bold cursor-pointer inline-flex items-center justify-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Rebuild plan</span>
          </button>

          <button
            onClick={() => archiveActiveStudyPlan()}
            className="py-2.5 px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs sm:text-sm font-bold cursor-pointer inline-flex items-center justify-center gap-1.5"
          >
            <Archive className="w-3.5 h-3.5" />
            <span>Archive</span>
          </button>
        </div>
      </div>

      {/* Sessions Roadmap */}
      <div className="space-y-3">
        {activePlan.sessions.map((session) => (
          <div
            key={session.id}
            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="flex items-start gap-3 min-w-0">
              <button
                onClick={() => toggleStudyPlanSession(session.id)}
                className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                  session.completed
                    ? 'bg-emerald-600 border-emerald-600 text-white'
                    : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800'
                }`}
                aria-label="Toggle session completion"
              >
                {session.completed && <Check className="w-3.5 h-3.5" />}
              </button>

              <div className="min-w-0 space-y-1">
                <div className="text-xs font-mono-num text-slate-500 dark:text-slate-400">
                  Week {session.week} · {session.dayLabel} · {session.section} ·{' '}
                  <span className="inline-flex items-center gap-0.5">
                    <Clock className="w-3 h-3 inline" /> {session.durationMinutes}m
                  </span>
                </div>
                <div
                  className={`text-sm font-bold ${
                    session.completed
                      ? 'line-through text-slate-400 dark:text-slate-500'
                      : 'text-slate-950 dark:text-white'
                  }`}
                >
                  {session.title}
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400">{session.notes}</p>
              </div>
            </div>

            <button
              onClick={() =>
                onNavigateTab(session.actionTab, {
                  section: session.section === 'Full Review' ? undefined : session.section,
                  domain: session.domain,
                })
              }
              className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-blue-600 hover:text-white hover:border-blue-600 text-xs font-bold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer inline-flex items-center gap-1 whitespace-nowrap shrink-0 self-end sm:self-center"
            >
              <span>Start</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
