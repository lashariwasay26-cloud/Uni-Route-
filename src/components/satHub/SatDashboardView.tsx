import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  Flame,
  Calendar,
  ArrowRight,
  Trophy,
  Zap,
  Check,
  Sparkles,
  BookOpen,
} from 'lucide-react';
import {
  getSatActivityStats,
  getWeeklyActivitySeries,
  getSatGoalSettings,
  saveSatGoalSettings,
  UPCOMING_SAT_DATES,
  getDailyChallengeState,
  saveDailyChallengeResponse,
  getActiveStudyPlan,
  toggleStudyPlanSession,
  saveQBankResponse,
  logSatMistake,
  getLocalDateKey,
  SAT_HUB_UPDATED_EVENT,
} from '../../data/satHub/satHubStorage';
import { pickDailyChallengeQuestions, UnifiedSatQuestion } from '../../data/satHub/satQuestionBank';
import { SatMathText, SatTableFigure } from './SatMathText';

export type SatHubTabId =
  | 'dashboard'
  | 'question-bank'
  | 'practice-tests'
  | 'error-notebook'
  | 'study-theory'
  | 'vocabulary'
  | 'formula-sheet'
  | 'metrics'
  | 'score-calculator'
  | 'study-plan';

interface SatDashboardViewProps {
  bankQuestions: UnifiedSatQuestion[];
  user?: { email: string; id: string } | null;
  onNavigateTab: (tab: SatHubTabId) => void;
}

const COMMUNITY_PEERS = [
  { id: 'peer-1', name: 'Amina K.', weeklyBase: 480, monthlyBase: 1920, target: 1550 },
  { id: 'peer-2', name: 'Daniel S.', weeklyBase: 410, monthlyBase: 1640, target: 1510 },
  { id: 'peer-3', name: 'Zayd R.', weeklyBase: 340, monthlyBase: 1380, target: 1490 },
  { id: 'peer-4', name: 'Sofia M.', weeklyBase: 260, monthlyBase: 1050, target: 1460 },
  { id: 'peer-5', name: 'Haris N.', weeklyBase: 180, monthlyBase: 720, target: 1420 },
  { id: 'peer-6', name: 'Elena P.', weeklyBase: 110, monthlyBase: 440, target: 1400 },
  { id: 'peer-7', name: 'Omar T.', weeklyBase: 60, monthlyBase: 240, target: 1380 },
];

export const SatDashboardView: React.FC<SatDashboardViewProps> = ({
  bankQuestions,
  user,
  onNavigateTab,
}) => {
  const [, setTick] = useState(0);
  const [countdownNow, setCountdownNow] = useState(() => Date.now());
  const [leaderboardPeriod, setLeaderboardPeriod] = useState<'weekly' | 'monthly'>('weekly');
  const [customDateOpen, setCustomDateOpen] = useState(false);

  // Pending option selection per Daily Challenge question before clicking "Answer"
  const [draftSelections, setDraftSelections] = useState<Record<string, number>>({});

  useEffect(() => {
    const refresh = () => setTick((t) => t + 1);
    window.addEventListener(SAT_HUB_UPDATED_EVENT, refresh);
    return () => window.removeEventListener(SAT_HUB_UPDATED_EVENT, refresh);
  }, []);

  useEffect(() => {
    const interval = setInterval(() => setCountdownNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, []);

  const activity = getSatActivityStats();
  const weeklySeries = getWeeklyActivitySeries();
  const goals = getSatGoalSettings();
  const studyPlan = getActiveStudyPlan();

  const todayKey = getLocalDateKey();
  const dailyQuestions = useMemo(
    () => pickDailyChallengeQuestions(bankQuestions, todayKey),
    [bankQuestions, todayKey]
  );
  const dailyIds = useMemo(() => dailyQuestions.map((q) => q.id), [dailyQuestions]);
  const dailyState = getDailyChallengeState(dailyIds);

  const accuracyPct =
    activity.totalAttempted > 0
      ? Math.round((activity.correctCount / activity.totalAttempted) * 100)
      : 0;

  const weeklyQuestionsTotal = weeklySeries.reduce((acc, d) => acc + d.count, 0);
  const maxDailyCount = Math.max(1, ...weeklySeries.map((d) => d.count));

  // Countdown parts
  const countdown = useMemo(() => {
    const targetMs = new Date(`${goals.examDate}T08:00:00`).getTime();
    const diff = Math.max(0, targetMs - countdownNow);
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
    const minutes = Math.floor((diff / (1000 * 60)) % 60);
    const seconds = Math.floor((diff / 1000) % 60);
    return { days, hours, minutes, seconds };
  }, [goals.examDate, countdownNow]);

  // Leaderboard ranked with user's actual points
  const leaderboardRows = useMemo(() => {
    const userDisplayName = user?.email ? user.email.split('@')[0] : 'You (Guest)';
    const userPoints =
      leaderboardPeriod === 'weekly'
        ? Math.min(activity.points, weeklyQuestionsTotal * 12 + activity.points)
        : activity.points;

    const all = [
      ...COMMUNITY_PEERS.map((p) => ({
        id: p.id,
        name: p.name,
        points: leaderboardPeriod === 'weekly' ? p.weeklyBase : p.monthlyBase,
        isUser: false,
      })),
      {
        id: 'current-user',
        name: userDisplayName,
        points: userPoints,
        isUser: true,
      },
    ].sort((a, b) => b.points - a.points);

    return all.map((row, idx) => ({ ...row, rank: idx + 1 }));
  }, [activity.points, weeklyQuestionsTotal, leaderboardPeriod, user]);

  // Today's study plan tasks (prefer incomplete or scheduled for Today)
  const todaysTasks = useMemo(() => {
    if (!studyPlan?.sessions?.length) return [];
    const incomplete = studyPlan.sessions.filter((s) => !s.completed);
    return (incomplete.length > 0 ? incomplete : studyPlan.sessions).slice(0, 3);
  }, [studyPlan]);

  const dailyAnsweredCount = dailyQuestions.filter((q) => dailyState.responses[q.id]?.submitted).length;
  const streakMultiplier = activity.streakDays >= 3 ? 2 : 1;

  const handleSubmitDailyAnswer = (q: UnifiedSatQuestion) => {
    const selectedIndex = draftSelections[q.id];
    if (selectedIndex === undefined) return;
    const isCorrect = selectedIndex === q.correctIndex;

    saveDailyChallengeResponse(dailyIds, q.id, {
      selectedIndex,
      submitted: true,
      isCorrect,
    });
    saveQBankResponse(q.id, selectedIndex, isCorrect);

    if (!isCorrect) {
      logSatMistake({
        questionId: q.id,
        section: q.section === 'Math' ? 'Math' : 'R&W',
        source: 'Daily Challenge',
        domain: q.domain,
        skill: q.skill,
        difficulty: q.difficulty,
        passage: q.passage,
        tableData: q.tableData,
        questionText: q.prompt,
        options: q.options,
        correctIndex: q.correctIndex,
        selectedIndex,
        explanation: q.explanation,
      });
    }
  };

  return (
    <div className="space-y-5 pb-12">
      {/* Page Title */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-950 dark:text-white tracking-tight">
            Dashboard
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Track your daily Digital SAT momentum, exam timeline, and targeted drills.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => onNavigateTab('question-bank')}
            className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-colors cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <span>Open Question Bank</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Top Row: KPIs + Weekly Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: Accuracy, Total Points, Streak + Weekly Activity */}
        <div className="lg:col-span-7 space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {/* Accuracy */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-1">
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">Accuracy</div>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-extrabold font-mono-num text-slate-950 dark:text-white">
                  {accuracyPct}%
                </span>
                <span className="text-xs font-mono-num text-slate-400 dark:text-slate-500">
                  {activity.correctCount}/{activity.totalAttempted}
                </span>
              </div>
            </div>

            {/* Total Points */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-1">
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">Total points</div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-2xl font-extrabold font-mono-num text-slate-950 dark:text-white">
                  {activity.points}
                </span>
                <span className="text-xs text-slate-400 dark:text-slate-500 font-medium">pts</span>
              </div>
            </div>

            {/* Streak */}
            <div className="col-span-2 sm:col-span-1 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-1">
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1">
                <span>Streak</span>
                <Flame className="w-3.5 h-3.5 text-amber-500" />
              </div>
              <div className="text-2xl font-extrabold font-mono-num text-slate-950 dark:text-white">
                {activity.streakDays} {activity.streakDays === 1 ? 'day' : 'days'}
              </div>
            </div>
          </div>

          {/* Weekly Activity Bar Chart */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-950 dark:text-white">Weekly Activity</h2>
              <span className="text-xs font-semibold font-mono-num text-slate-500 dark:text-slate-400">
                {weeklyQuestionsTotal} solved this week
              </span>
            </div>

            <div className="h-36 flex items-end justify-between gap-2 pt-4">
              {weeklySeries.map((day) => {
                const heightPct = day.count > 0 ? Math.max(18, Math.round((day.count / maxDailyCount) * 100)) : 8;
                return (
                  <div key={day.dateKey} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                    <span className="text-[11px] font-mono-num font-semibold text-slate-400 dark:text-slate-500">
                      {day.count > 0 ? day.count : ''}
                    </span>
                    <div className="w-full max-w-[34px] flex-1 flex items-end">
                      <div
                        style={{ height: `${heightPct}%` }}
                        className={`w-full rounded-t-lg transition-all duration-300 ${
                          day.isToday
                            ? 'bg-blue-600'
                            : day.count > 0
                            ? 'bg-blue-200 dark:bg-blue-900/70'
                            : 'bg-slate-100 dark:bg-slate-800'
                        }`}
                      />
                    </div>
                    <span
                      className={`text-xs font-semibold ${
                        day.isToday
                          ? 'text-blue-600 dark:text-blue-400 font-bold'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {day.dayLabel}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Exam Countdown & Today's Plan */}
        <div className="lg:col-span-5 space-y-4">
          {/* Exam Countdown */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                <h2 className="text-base font-bold text-slate-950 dark:text-white">Exam Countdown</h2>
              </div>
              <button
                onClick={() => setCustomDateOpen((v) => !v)}
                className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
              >
                {customDateOpen ? 'Done' : 'Custom date'}
              </button>
            </div>

            <div className="space-y-2">
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                Select test date
              </label>
              {!customDateOpen ? (
                <select
                  value={
                    UPCOMING_SAT_DATES.some((d) => d.id === goals.examDate) ? goals.examDate : 'custom'
                  }
                  onChange={(e) => {
                    if (e.target.value === 'custom') {
                      setCustomDateOpen(true);
                    } else {
                      saveSatGoalSettings({ examDate: e.target.value });
                    }
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-semibold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                >
                  {UPCOMING_SAT_DATES.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.label}
                    </option>
                  ))}
                  {!UPCOMING_SAT_DATES.some((d) => d.id === goals.examDate) && (
                    <option value="custom">Custom: {goals.examDate}</option>
                  )}
                </select>
              ) : (
                <input
                  type="date"
                  value={goals.examDate}
                  min={todayKey}
                  onChange={(e) => {
                    if (e.target.value) saveSatGoalSettings({ examDate: e.target.value });
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-semibold text-slate-900 dark:text-slate-100 font-mono-num"
                />
              )}
            </div>

            <div className="grid grid-cols-4 gap-2 pt-1">
              {[
                { val: countdown.days, label: 'Days' },
                { val: countdown.hours, label: 'Hours' },
                { val: countdown.minutes, label: 'Minutes' },
                { val: countdown.seconds, label: 'Seconds' },
              ].map((unit) => (
                <div
                  key={unit.label}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 py-2.5 px-1 text-center"
                >
                  <div className="text-xl sm:text-2xl font-extrabold font-mono-num text-slate-950 dark:text-white leading-none">
                    {String(unit.val).padStart(2, '0')}
                  </div>
                  <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mt-1">
                    {unit.label}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Today's Plan */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-950 dark:text-white">Today's Plan</h2>
              <button
                onClick={() => onNavigateTab('study-plan')}
                className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <span>Open plan</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {todaysTasks.length > 0 ? (
              <div className="space-y-2">
                {todaysTasks.map((session) => (
                  <div
                    key={session.id}
                    className="flex items-start justify-between gap-2.5 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40"
                  >
                    <button
                      onClick={() => toggleStudyPlanSession(session.id)}
                      className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                        session.completed
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900'
                      }`}
                      aria-label="Toggle session complete"
                    >
                      {session.completed && <Check className="w-3 h-3" />}
                    </button>
                    <div className="flex-1 min-w-0">
                      <div
                        className={`text-xs font-bold truncate ${
                          session.completed
                            ? 'line-through text-slate-400 dark:text-slate-500'
                            : 'text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {session.title}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono-num">
                        {session.section} · {session.durationMinutes} min
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-700 p-4 text-center space-y-2">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  No active AI study plan yet. Generate a schedule tailored to your target score.
                </p>
                <button
                  onClick={() => onNavigateTab('study-plan')}
                  className="px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-blue-600 text-white text-xs font-bold cursor-pointer inline-flex items-center gap-1.5"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Build AI Plan</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Row: Leaderboard & Daily Challenge */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Leaderboard */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Trophy className="w-4 h-4 text-amber-500" />
              <h2 className="text-base font-bold text-slate-950 dark:text-white">Leaderboard</h2>
            </div>
            <div className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-800 p-1 border border-slate-200 dark:border-slate-700">
              <button
                onClick={() => setLeaderboardPeriod('weekly')}
                className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                  leaderboardPeriod === 'weekly'
                    ? 'bg-white dark:bg-slate-900 text-slate-950 dark:text-white shadow-2xs'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                Weekly
              </button>
              <button
                onClick={() => setLeaderboardPeriod('monthly')}
                className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                  leaderboardPeriod === 'monthly'
                    ? 'bg-white dark:bg-slate-900 text-slate-950 dark:text-white shadow-2xs'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                Monthly
              </button>
            </div>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {leaderboardRows.map((row) => (
              <div
                key={row.id}
                className={`flex items-center justify-between py-2.5 px-2.5 rounded-lg ${
                  row.isUser ? 'bg-blue-50/80 dark:bg-blue-950/40 font-bold' : ''
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`w-6 text-xs font-mono-num font-bold text-center ${
                      row.rank <= 3
                        ? 'text-amber-600 dark:text-amber-400'
                        : 'text-slate-400 dark:text-slate-500'
                    }`}
                  >
                    #{row.rank}
                  </span>
                  <span className="text-sm text-slate-900 dark:text-slate-100 truncate">
                    {row.name}
                  </span>
                </div>
                <span className="text-xs font-mono-num font-bold text-slate-700 dark:text-slate-300 shrink-0">
                  {row.points} pts
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Daily Challenge (4 Interactive Questions) */}
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-extrabold text-slate-950 dark:text-white">Daily Challenge</h2>
              <p className="text-xs font-mono-num text-slate-500 dark:text-slate-400">
                {dailyAnsweredCount} of {dailyQuestions.length} answered today
              </p>
            </div>
            <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-mono-num font-bold text-slate-800 dark:text-slate-200">
              <Zap className="w-3.5 h-3.5 text-amber-500" />
              <span>x{streakMultiplier}</span>
            </div>
          </div>

          {/* 4-segment completion bar */}
          <div className="grid grid-cols-4 gap-1.5">
            {dailyQuestions.map((q) => {
              const resp = dailyState.responses[q.id];
              return (
                <div
                  key={q.id}
                  className={`h-1.5 rounded-full transition-colors ${
                    !resp?.submitted
                      ? 'bg-slate-200 dark:bg-slate-800'
                      : resp.isCorrect
                      ? 'bg-emerald-500'
                      : 'bg-rose-500'
                  }`}
                />
              );
            })}
          </div>

          <div className="space-y-5">
            {dailyQuestions.map((q, qIdx) => {
              const submitted = dailyState.responses[q.id];
              const selectedOpt = submitted ? submitted.selectedIndex : draftSelections[q.id];
              const letters = ['A', 'B', 'C', 'D'];

              return (
                <div
                  key={q.id}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-950/40 p-4 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-bold text-slate-800 dark:text-slate-200">
                      {q.section === 'Math' ? 'Math' : 'R&W'} · {q.domain} · Q{qIdx + 1}
                    </span>
                    <span className="font-mono-num">{q.difficulty}</span>
                  </div>

                  {q.passage && (
                    <div className="rounded-lg bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-3 text-xs sm:text-[13px] text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line max-h-56 overflow-y-auto">
                      {q.passage}
                    </div>
                  )}

                  {q.tableData && <SatTableFigure table={q.tableData} />}

                  <div className="text-sm font-medium text-slate-900 dark:text-slate-100 leading-relaxed">
                    <SatMathText text={q.prompt} />
                  </div>

                  <div className="space-y-2">
                    {q.options.map((opt, oIdx) => {
                      const isChosen = selectedOpt === oIdx;
                      const isCorrectOpt = oIdx === q.correctIndex;
                      let optionStyle =
                        'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-blue-400 dark:hover:border-blue-500';
                      if (submitted?.submitted) {
                        if (isCorrectOpt) {
                          optionStyle =
                            'border-emerald-500 bg-emerald-50/80 dark:bg-emerald-950/40 text-emerald-950 dark:text-emerald-200';
                        } else if (isChosen && !isCorrectOpt) {
                          optionStyle =
                            'border-rose-500 bg-rose-50/80 dark:bg-rose-950/40 text-rose-950 dark:text-rose-200';
                        }
                      } else if (isChosen) {
                        optionStyle =
                          'border-blue-600 bg-blue-50/80 dark:bg-blue-950/40 text-slate-950 dark:text-white';
                      }

                      return (
                        <button
                          key={oIdx}
                          disabled={Boolean(submitted?.submitted)}
                          onClick={() =>
                            setDraftSelections((prev) => ({
                              ...prev,
                              [q.id]: oIdx,
                            }))
                          }
                          className={`w-full text-left flex items-start gap-3 px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm transition-colors cursor-pointer disabled:cursor-default ${optionStyle}`}
                        >
                          <span
                            className={`w-6 h-6 rounded-full border flex items-center justify-center text-xs font-bold shrink-0 mt-0.5 ${
                              isChosen
                                ? 'border-blue-600 bg-blue-600 text-white'
                                : 'border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-300'
                            }`}
                          >
                            {letters[oIdx] || oIdx + 1}
                          </span>
                          <span className="flex-1 text-slate-800 dark:text-slate-200 leading-snug">
                            <SatMathText text={opt} />
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {!submitted?.submitted ? (
                    <button
                      disabled={draftSelections[q.id] === undefined}
                      onClick={() => handleSubmitDailyAnswer(q)}
                      className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 dark:disabled:bg-slate-800 disabled:text-white/80 dark:disabled:text-slate-500 text-white text-sm font-bold transition-colors cursor-pointer disabled:cursor-not-allowed"
                    >
                      Answer
                    </button>
                  ) : (
                    <div
                      className={`rounded-xl p-3 border text-xs leading-relaxed space-y-1 ${
                        submitted.isCorrect
                          ? 'border-emerald-200 dark:border-emerald-900 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-200'
                          : 'border-rose-200 dark:border-rose-900 bg-rose-50/70 dark:bg-rose-950/30 text-rose-900 dark:text-rose-200'
                      }`}
                    >
                      <div className="font-bold flex items-center gap-1.5">
                        {submitted.isCorrect ? (
                          <>
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                            <span>Correct (+{10 * streakMultiplier} pts)</span>
                          </>
                        ) : (
                          <>
                            <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
                            <span>Incorrect — Added to your Error Notebook</span>
                          </>
                        )}
                      </div>
                      <p className="text-slate-700 dark:text-slate-300">
                        <SatMathText text={q.explanation} />
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="pt-1 flex items-center justify-between border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5" />
              <span>Want to review concepts first?</span>
            </span>
            <button
              onClick={() => onNavigateTab('study-theory')}
              className="font-bold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
            >
              Open Study & Theory
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
