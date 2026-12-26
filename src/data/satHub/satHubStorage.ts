// Centralized client-side store for the Uni Route SAT Hub
// Persists Error Notebook, Weekly Activity & Streak, Exam Goals, Daily Challenge,
// Question Bank responses/flags, Saved Papers, Vocabulary Mastery, and AI Study Plans.

export const SAT_HUB_UPDATED_EVENT = 'uniroute-sat-hub-updated';

const STORAGE_KEYS = {
  DARK_MODE: 'uniroute_sat_dark_mode_v1',
  ERRORS: 'uniroute_sat_error_notebook_v1',
  ACTIVITY: 'uniroute_sat_activity_stats_v1',
  GOALS: 'uniroute_sat_goal_settings_v1',
  DAILY_CHALLENGE: 'uniroute_sat_daily_challenge_v1',
  STUDY_PLAN: 'uniroute_sat_ai_study_plan_v1',
  ARCHIVED_PLANS: 'uniroute_sat_archived_plans_v1',
  QBANK_RESPONSES: 'uniroute_sat_qbank_responses_v1',
  MARKED_QUESTIONS: 'uniroute_sat_marked_questions_v1',
  SAVED_PAPERS: 'uniroute_sat_saved_papers_v1',
  VOCAB_MASTERED: 'uniroute_sat_vocab_mastered_v1',
};

export interface ErrorLogEntry {
  id: string;
  questionId: string;
  section: 'R&W' | 'Math';
  source: 'Q. Bank' | 'Practice Test' | 'Daily Challenge' | 'Chapter Practice';
  domain: string;
  skill: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  passage?: string;
  tableData?: {
    title?: string;
    headers: string[];
    rows: (string | number)[][];
    note?: string;
  };
  questionText: string;
  options: string[];
  correctIndex: number;
  correctAnswerText: string;
  selectedIndex: number | null;
  selectedAnswerText: string;
  explanation: string;
  wrongAttemptsCount: number;
  wrongLettersHistory: string[];
  status: 'To review' | 'Mastered';
  loggedAt: string;
  updatedAt: string;
}

export interface SatActivityStats {
  points: number;
  correctCount: number;
  totalAttempted: number;
  streakDays: number;
  lastActiveDate: string | null;
  dailyCounts: Record<string, number>;
}

export interface SatGoalSettings {
  examDate: string; // ISO date YYYY-MM-DD
  customExamLabel?: string;
  targetScore: number;
  targetRw: number;
  targetMath: number;
}

export interface DailyChallengeResponse {
  selectedIndex: number;
  submitted: boolean;
  isCorrect: boolean;
}

export interface DailyChallengeState {
  dateKey: string;
  questionIds: string[];
  responses: Record<string, DailyChallengeResponse>;
}

export interface StudyPlanSession {
  id: string;
  week: number;
  dayLabel: string;
  scheduledDate: string;
  title: string;
  section: 'Reading & Writing' | 'Math' | 'Full Review';
  domain: string;
  actionTab: 'study-theory' | 'question-bank' | 'practice-tests' | 'error-notebook';
  durationMinutes: number;
  completed: boolean;
  notes: string;
}

export interface SatStudyPlan {
  id: string;
  targetScore: number;
  currentScore: number;
  examDate: string;
  hoursPerWeek: number;
  weakDomains: string[];
  createdAt: string;
  summary: string;
  isAiGenerated: boolean;
  sessions: StudyPlanSession[];
}

export interface QBankResponse {
  selectedIndex: number;
  isCorrect: boolean;
  answeredAt: string;
}

export function getLocalDateKey(d: Date = new Date()): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function emitSatHubUpdate(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(SAT_HUB_UPDATED_EVENT));
  }
}

function readJson<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
    emitSatHubUpdate();
  } catch (e) {
    console.warn('SAT Hub storage write failed:', key, e);
  }
}

// --- Dark Mode ---
export function getDarkModePreference(): boolean {
  return readJson<boolean>(STORAGE_KEYS.DARK_MODE, false);
}

export function applyDarkModePreference(isDark: boolean): void {
  if (typeof document !== 'undefined') {
    document.documentElement.classList.toggle('dark', isDark);
  }
  writeJson(STORAGE_KEYS.DARK_MODE, isDark);
}

export function initDarkModeFromStorage(): boolean {
  const isDark = getDarkModePreference();
  if (typeof document !== 'undefined') {
    document.documentElement.classList.toggle('dark', isDark);
  }
  return isDark;
}

// --- Error Notebook ---
export function getErrorNotebookEntries(): ErrorLogEntry[] {
  const entries = readJson<ErrorLogEntry[]>(STORAGE_KEYS.ERRORS, []);
  return Array.isArray(entries)
    ? [...entries].sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    : [];
}

export interface LogMistakePayload {
  questionId: string;
  section: 'R&W' | 'Math';
  source: 'Q. Bank' | 'Practice Test' | 'Daily Challenge' | 'Chapter Practice';
  domain: string;
  skill: string;
  difficulty?: 'Easy' | 'Medium' | 'Hard';
  passage?: string;
  tableData?: {
    title?: string;
    headers: string[];
    rows: (string | number)[][];
    note?: string;
  };
  questionText: string;
  options: string[];
  correctIndex: number;
  correctAnswerText?: string;
  selectedIndex: number | null;
  selectedAnswerText?: string;
  explanation: string;
}

export function logSatMistake(payload: LogMistakePayload): ErrorLogEntry {
  const entries = readJson<ErrorLogEntry[]>(STORAGE_KEYS.ERRORS, []);
  const now = new Date().toISOString();
  const letters = ['A', 'B', 'C', 'D', 'E'];
  const chosenLetter =
    payload.selectedIndex !== null && payload.selectedIndex >= 0 && payload.selectedIndex < letters.length
      ? letters[payload.selectedIndex]
      : payload.selectedAnswerText?.trim().charAt(0).toUpperCase() || '?';

  const existingIdx = entries.findIndex((e) => e.questionId === payload.questionId);
  const resolvedCorrectText =
    payload.correctAnswerText ||
    (payload.options[payload.correctIndex] ?? `Option ${letters[payload.correctIndex] || 'A'}`);
  const resolvedSelectedText =
    payload.selectedAnswerText ||
    (payload.selectedIndex !== null && payload.options[payload.selectedIndex]
      ? payload.options[payload.selectedIndex]
      : 'No selection');

  if (existingIdx >= 0) {
    const existing = entries[existingIdx];
    const updated: ErrorLogEntry = {
      ...existing,
      source: payload.source,
      domain: payload.domain || existing.domain,
      skill: payload.skill || existing.skill,
      difficulty: payload.difficulty || existing.difficulty,
      passage: payload.passage || existing.passage,
      tableData: payload.tableData || existing.tableData,
      questionText: payload.questionText || existing.questionText,
      options: payload.options.length > 0 ? payload.options : existing.options,
      correctIndex: payload.correctIndex,
      correctAnswerText: resolvedCorrectText,
      selectedIndex: payload.selectedIndex,
      selectedAnswerText: resolvedSelectedText,
      explanation: payload.explanation || existing.explanation,
      wrongAttemptsCount: (existing.wrongAttemptsCount || 1) + 1,
      wrongLettersHistory: [...(existing.wrongLettersHistory || []), chosenLetter],
      status: 'To review',
      updatedAt: now,
    };
    const next = [...entries];
    next[existingIdx] = updated;
    writeJson(STORAGE_KEYS.ERRORS, next);
    return updated;
  }

  const created: ErrorLogEntry = {
    id: `err_${payload.questionId}_${Date.now()}`,
    questionId: payload.questionId,
    section: payload.section,
    source: payload.source,
    domain: payload.domain || (payload.section === 'Math' ? 'Algebra' : 'Information and Ideas'),
    skill: payload.skill || 'General',
    difficulty: payload.difficulty || 'Medium',
    passage: payload.passage,
    tableData: payload.tableData,
    questionText: payload.questionText,
    options: payload.options,
    correctIndex: payload.correctIndex,
    correctAnswerText: resolvedCorrectText,
    selectedIndex: payload.selectedIndex,
    selectedAnswerText: resolvedSelectedText,
    explanation: payload.explanation,
    wrongAttemptsCount: 1,
    wrongLettersHistory: [chosenLetter],
    status: 'To review',
    loggedAt: now,
    updatedAt: now,
  };

  writeJson(STORAGE_KEYS.ERRORS, [created, ...entries]);
  return created;
}

export function toggleErrorMastered(entryId: string): void {
  const entries = readJson<ErrorLogEntry[]>(STORAGE_KEYS.ERRORS, []);
  const next = entries.map((e) =>
    e.id === entryId
      ? {
          ...e,
          status: e.status === 'Mastered' ? ('To review' as const) : ('Mastered' as const),
          updatedAt: new Date().toISOString(),
        }
      : e
  );
  writeJson(STORAGE_KEYS.ERRORS, next);
}

export function isEquivalentSatSprAnswer(userInput: string, expectedRaw: string): boolean {
  const clean = (s: string) => s.trim().replace(/\s+/g, '').replace(/^\+/, '');
  const u = clean(userInput);
  if (!u) return false;

  const parseNum = (expr: string): number | null => {
    if (!expr) return null;
    if (/^-?\d+(\.\d+)?$/.test(expr)) return Number(expr);
    if (/^-?\.\d+$/.test(expr)) return Number(expr);
    const fracMatch = expr.match(/^(-?\d+(?:\.\d+)?)\/(-?\d+(?:\.\d+)?)$/);
    if (fracMatch) {
      const denom = Number(fracMatch[2]);
      if (denom === 0) return null;
      return Number(fracMatch[1]) / denom;
    }
    return null;
  };

  const candidates = expectedRaw
    .split(/\s*(?:,|;|\bor\b)\s*/i)
    .map((c) => clean(c))
    .filter(Boolean);

  for (const cand of candidates) {
    if (u.toLowerCase() === cand.toLowerCase()) return true;
    const uNum = parseNum(u);
    const cNum = parseNum(cand);
    if (uNum !== null && cNum !== null && Math.abs(uNum - cNum) <= 1e-4) {
      return true;
    }
  }
  return false;
}

export function recordErrorReattempt(
  entryId: string,
  selectedIndex: number | null,
  customAnswerText?: string
): { isCorrect: boolean } {
  const entries = readJson<ErrorLogEntry[]>(STORAGE_KEYS.ERRORS, []);
  const letters = ['A', 'B', 'C', 'D', 'E'];
  let wasCorrect = false;
  const next = entries.map((e) => {
    if (e.id !== entryId) return e;
    const isSpr = e.options.length === 0;
    if (isSpr) {
      const txt = (customAnswerText ?? '').trim();
      wasCorrect = isEquivalentSatSprAnswer(txt, e.correctAnswerText || '');
      return {
        ...e,
        selectedIndex: null,
        selectedAnswerText: txt || 'No answer',
        wrongAttemptsCount: wasCorrect ? e.wrongAttemptsCount : e.wrongAttemptsCount + 1,
        wrongLettersHistory: wasCorrect
          ? e.wrongLettersHistory
          : [...e.wrongLettersHistory, txt.charAt(0).toUpperCase() || '?'],
        status: wasCorrect ? ('Mastered' as const) : ('To review' as const),
        updatedAt: new Date().toISOString(),
      };
    }

    const idx = selectedIndex ?? -1;
    wasCorrect = idx === e.correctIndex;
    const chosenLetter = letters[idx] || '?';
    return {
      ...e,
      selectedIndex: idx,
      selectedAnswerText: e.options[idx] || chosenLetter,
      wrongAttemptsCount: wasCorrect ? e.wrongAttemptsCount : e.wrongAttemptsCount + 1,
      wrongLettersHistory: wasCorrect ? e.wrongLettersHistory : [...e.wrongLettersHistory, chosenLetter],
      status: wasCorrect ? ('Mastered' as const) : ('To review' as const),
      updatedAt: new Date().toISOString(),
    };
  });
  writeJson(STORAGE_KEYS.ERRORS, next);
  recordQuestionAttempt({ isCorrect: wasCorrect, points: wasCorrect ? 15 : 3 });
  return { isCorrect: wasCorrect };
}

export function removeErrorEntry(entryId: string): void {
  const entries = readJson<ErrorLogEntry[]>(STORAGE_KEYS.ERRORS, []);
  writeJson(
    STORAGE_KEYS.ERRORS,
    entries.filter((e) => e.id !== entryId)
  );
}

export interface DistractorPatternStat {
  section: 'R&W' | 'Math';
  domain: string;
  skill: string;
  mostChosenLetter: string;
  letterCount: number;
  totalWrong: number;
  percentage: number;
}

export function computeDistractorPatterns(entries: ErrorLogEntry[]): DistractorPatternStat[] {
  const map = new Map<
    string,
    { section: 'R&W' | 'Math'; domain: string; skill: string; letterCounts: Record<string, number>; total: number }
  >();

  entries.forEach((entry) => {
    const key = `${entry.section}::${entry.skill}`;
    if (!map.has(key)) {
      map.set(key, {
        section: entry.section,
        domain: entry.domain,
        skill: entry.skill,
        letterCounts: {},
        total: 0,
      });
    }
    const group = map.get(key)!;
    const history = entry.wrongLettersHistory?.length ? entry.wrongLettersHistory : ['A'];
    history.forEach((letter) => {
      if (['A', 'B', 'C', 'D'].includes(letter)) {
        group.letterCounts[letter] = (group.letterCounts[letter] || 0) + 1;
        group.total += 1;
      }
    });
  });

  const stats: DistractorPatternStat[] = [];
  map.forEach((group) => {
    if (group.total === 0) return;
    let topLetter = 'A';
    let topCount = 0;
    Object.entries(group.letterCounts).forEach(([letter, count]) => {
      if (count > topCount) {
        topLetter = letter;
        topCount = count;
      }
    });
    stats.push({
      section: group.section,
      domain: group.domain,
      skill: group.skill,
      mostChosenLetter: topLetter,
      letterCount: topCount,
      totalWrong: group.total,
      percentage: Math.round((topCount / group.total) * 100),
    });
  });

  return stats.sort((a, b) => b.totalWrong - a.totalWrong).slice(0, 4);
}

// --- Activity, Streak, & Points ---
const DEFAULT_ACTIVITY: SatActivityStats = {
  points: 0,
  correctCount: 0,
  totalAttempted: 0,
  streakDays: 0,
  lastActiveDate: null,
  dailyCounts: {},
};

export function getSatActivityStats(): SatActivityStats {
  const stats = readJson<SatActivityStats>(STORAGE_KEYS.ACTIVITY, DEFAULT_ACTIVITY);
  return {
    ...DEFAULT_ACTIVITY,
    ...stats,
    dailyCounts: stats?.dailyCounts || {},
  };
}

export function recordQuestionAttempt({
  isCorrect,
  points,
  dateKey,
}: {
  isCorrect: boolean;
  points?: number;
  dateKey?: string;
}): SatActivityStats {
  const stats = getSatActivityStats();
  const today = dateKey || getLocalDateKey();
  const earned = points ?? (isCorrect ? 10 : 2);

  let nextStreak = stats.streakDays || 0;
  if (stats.lastActiveDate !== today) {
    if (!stats.lastActiveDate) {
      nextStreak = 1;
    } else {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const yKey = getLocalDateKey(yesterday);
      nextStreak = stats.lastActiveDate === yKey ? nextStreak + 1 : 1;
    }
  }

  const next: SatActivityStats = {
    points: (stats.points || 0) + earned,
    correctCount: (stats.correctCount || 0) + (isCorrect ? 1 : 0),
    totalAttempted: (stats.totalAttempted || 0) + 1,
    streakDays: Math.max(1, nextStreak),
    lastActiveDate: today,
    dailyCounts: {
      ...(stats.dailyCounts || {}),
      [today]: ((stats.dailyCounts && stats.dailyCounts[today]) || 0) + 1,
    },
  };

  writeJson(STORAGE_KEYS.ACTIVITY, next);
  return next;
}

export function getWeeklyActivitySeries(): {
  dayLabel: string;
  dateKey: string;
  count: number;
  isToday: boolean;
}[] {
  const stats = getSatActivityStats();
  const now = new Date();
  const todayKey = getLocalDateKey(now);
  const startOfWeek = new Date(now);
  startOfWeek.setDate(now.getDate() - now.getDay()); // Sunday start
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  return dayNames.map((dayLabel, idx) => {
    const d = new Date(startOfWeek);
    d.setDate(startOfWeek.getDate() + idx);
    const key = getLocalDateKey(d);
    return {
      dayLabel,
      dateKey: key,
      count: stats.dailyCounts[key] || 0,
      isToday: key === todayKey,
    };
  });
}

// --- Exam Countdown & Target Score Goals ---
export const UPCOMING_SAT_DATES = [
  { id: '2026-12-05', label: 'December 5, 2026' },
  { id: '2027-03-06', label: 'March 6, 2027' },
  { id: '2027-05-01', label: 'May 1, 2027' },
  { id: '2027-06-05', label: 'June 5, 2027' },
];

const DEFAULT_GOALS: SatGoalSettings = {
  examDate: '2026-12-05',
  targetScore: 1500,
  targetRw: 750,
  targetMath: 750,
};

export function getSatGoalSettings(): SatGoalSettings {
  return { ...DEFAULT_GOALS, ...readJson<Partial<SatGoalSettings>>(STORAGE_KEYS.GOALS, {}) };
}

export function saveSatGoalSettings(patch: Partial<SatGoalSettings>): SatGoalSettings {
  const next = { ...getSatGoalSettings(), ...patch };
  writeJson(STORAGE_KEYS.GOALS, next);
  return next;
}

// --- Daily Challenge ---
export function getDailyChallengeState(todayQuestionIds: string[]): DailyChallengeState {
  const todayKey = getLocalDateKey();
  const saved = readJson<DailyChallengeState | null>(STORAGE_KEYS.DAILY_CHALLENGE, null);
  if (saved && saved.dateKey === todayKey && saved.questionIds?.length === todayQuestionIds.length) {
    return saved;
  }
  return {
    dateKey: todayKey,
    questionIds: todayQuestionIds,
    responses: {},
  };
}

export function saveDailyChallengeResponse(
  todayQuestionIds: string[],
  questionId: string,
  response: DailyChallengeResponse
): DailyChallengeState {
  const current = getDailyChallengeState(todayQuestionIds);
  const next: DailyChallengeState = {
    ...current,
    questionIds: todayQuestionIds,
    responses: {
      ...current.responses,
      [questionId]: response,
    },
  };
  writeJson(STORAGE_KEYS.DAILY_CHALLENGE, next);
  return next;
}

// --- Question Bank Responses & Review Flags ---
export function getQBankResponses(): Record<string, QBankResponse> {
  return readJson<Record<string, QBankResponse>>(STORAGE_KEYS.QBANK_RESPONSES, {});
}

export function saveQBankResponse(questionId: string, selectedIndex: number, isCorrect: boolean): void {
  const map = getQBankResponses();
  map[questionId] = {
    selectedIndex,
    isCorrect,
    answeredAt: new Date().toISOString(),
  };
  writeJson(STORAGE_KEYS.QBANK_RESPONSES, map);
  recordQuestionAttempt({ isCorrect, points: isCorrect ? 10 : 2 });
}

export function getMarkedQuestionIds(): string[] {
  return readJson<string[]>(STORAGE_KEYS.MARKED_QUESTIONS, []);
}

export function toggleMarkedQuestionId(questionId: string): string[] {
  const list = getMarkedQuestionIds();
  const exists = list.includes(questionId);
  const next = exists ? list.filter((id) => id !== questionId) : [...list, questionId];
  writeJson(STORAGE_KEYS.MARKED_QUESTIONS, next);
  return next;
}

// --- Saved Practice Papers ---
export function getSavedPaperIds(): number[] {
  return readJson<number[]>(STORAGE_KEYS.SAVED_PAPERS, []);
}

export function toggleSavedPaperId(drillId: number): number[] {
  const current = getSavedPaperIds();
  const exists = current.includes(drillId);
  const next = exists ? current.filter((id) => id !== drillId) : [...current, drillId];
  writeJson(STORAGE_KEYS.SAVED_PAPERS, next);
  return next;
}

// --- Vocabulary Mastery ---
export function getMasteredVocabIds(): string[] {
  return readJson<string[]>(STORAGE_KEYS.VOCAB_MASTERED, []);
}

export function toggleMasteredVocabId(id: string): string[] {
  const current = getMasteredVocabIds();
  const next = current.includes(id) ? current.filter((x) => x !== id) : [...current, id];
  writeJson(STORAGE_KEYS.VOCAB_MASTERED, next);
  return next;
}

// --- AI Study Plan ---
export function getActiveStudyPlan(): SatStudyPlan | null {
  return readJson<SatStudyPlan | null>(STORAGE_KEYS.STUDY_PLAN, null);
}

export function saveActiveStudyPlan(plan: SatStudyPlan): void {
  writeJson(STORAGE_KEYS.STUDY_PLAN, plan);
}

export function toggleStudyPlanSession(sessionId: string): SatStudyPlan | null {
  const plan = getActiveStudyPlan();
  if (!plan) return null;
  const next: SatStudyPlan = {
    ...plan,
    sessions: plan.sessions.map((s) => (s.id === sessionId ? { ...s, completed: !s.completed } : s)),
  };
  writeJson(STORAGE_KEYS.STUDY_PLAN, next);
  return next;
}

export function archiveActiveStudyPlan(): void {
  const current = getActiveStudyPlan();
  if (current) {
    const archived = readJson<SatStudyPlan[]>(STORAGE_KEYS.ARCHIVED_PLANS, []);
    writeJson(STORAGE_KEYS.ARCHIVED_PLANS, [current, ...archived].slice(0, 10));
    localStorage.removeItem(STORAGE_KEYS.STUDY_PLAN);
    emitSatHubUpdate();
  }
}

export function getArchivedStudyPlans(): SatStudyPlan[] {
  return readJson<SatStudyPlan[]>(STORAGE_KEYS.ARCHIVED_PLANS, []);
}
