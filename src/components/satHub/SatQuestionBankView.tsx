import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Play,
  Shuffle,
  Search,
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  ChevronUp,
  Bookmark,
  CheckCircle2,
  XCircle,
  Calculator,
  BookOpen,
  X,
  Grid,
  ArrowLeft,
  RotateCcw,
  Type,
  Strikethrough,
  MapPin,
} from 'lucide-react';
import {
  MATH_DOMAIN_TAXONOMY,
  RW_DOMAIN_TAXONOMY,
  SatBankPrefetchStatus,
  UnifiedSatQuestion,
} from '../../data/satHub/satQuestionBank';
import {
  getMarkedQuestionIds,
  getQBankResponses,
  isEquivalentSatSprAnswer,
  logSatMistake,
  SAT_HUB_UPDATED_EVENT,
  saveQBankResponse,
  toggleMarkedQuestionId,
} from '../../data/satHub/satHubStorage';
import { SatMathText, SatTableFigure } from './SatMathText';
import { SatMathGraph } from '../math/SatMathGraph';
import { SatCalculatorView } from '../math/SatCalculatorView';

interface SatQuestionBankViewProps {
  bankQuestions: UnifiedSatQuestion[];
  prefetchStatus?: SatBankPrefetchStatus;
  onRetrySync?: () => void;
  initialFilter?: { section?: string; domain?: string } | null;
  onOpenStudyTheory: (section: 'reading' | 'writing' | 'math') => void;
}

export const SatQuestionBankView: React.FC<SatQuestionBankViewProps> = ({
  bankQuestions,
  prefetchStatus,
  onRetrySync,
  initialFilter,
  onOpenStudyTheory,
}) => {
  const [, setTick] = useState(0);
  const [sectionTab, setSectionTab] = useState<'all' | 'Reading & Writing' | 'Math'>(() => {
    if (initialFilter?.section === 'Math') return 'Math';
    if (initialFilter?.section === 'Reading & Writing') return 'Reading & Writing';
    return 'all';
  });
  const [difficultyFilter, setDifficultyFilter] = useState<'All' | 'Easy' | 'Medium' | 'Hard'>('All');
  const [solvedFilter, setSolvedFilter] = useState<'All' | 'Unsolved' | 'Solved'>('All');
  const [answerStatusFilter, setAnswerStatusFilter] = useState<'All' | 'Correct' | 'Incorrect'>('All');
  const [markedFilter, setMarkedFilter] = useState<'All' | 'Marked'>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedDomains, setExpandedDomains] = useState<Record<string, boolean>>({
    'Craft and Structure': true,
    'Expression of Ideas': true,
    'Information and Ideas': true,
    'Standard English Conventions': true,
    Algebra: true,
    'Advanced Math': true,
    'Problem-Solving and Data Analysis': true,
    'Geometry and Trigonometry': true,
  });

  // Active Practice Runner state
  const [runnerState, setRunnerState] = useState<{
    title: string;
    questions: UnifiedSatQuestion[];
    index: number;
  } | null>(null);
  const [draftChoice, setDraftChoice] = useState<number | null>(null);
  const [sprDraftInput, setSprDraftInput] = useState<string>('');
  const [submittedInSession, setSubmittedInSession] = useState<
    Record<string, { selectedIndex: number; textAnswer?: string; isCorrect: boolean }>
  >({});
  const [showCalculator, setShowCalculator] = useState(false);
  const [showReference, setShowReference] = useState(false);
  const [showNavigator, setShowNavigator] = useState(false);
  const [eliminatorMode, setEliminatorMode] = useState(false);
  const [eliminatedByQ, setEliminatedByQ] = useState<Record<string, number[]>>({});
  const [zoomLevel, setZoomLevel] = useState<'compact' | 'standard' | 'large'>('standard');
  const [mobileTab, setMobileTab] = useState<'split' | 'passage' | 'question'>('split');
  const passageRef = useRef<HTMLDivElement>(null);
  const questionRef = useRef<HTMLDivElement>(null);

  const toggleEliminateOption = (questionId: string, optionIdx: number) => {
    setEliminatedByQ((prev) => {
      const current = prev[questionId] || [];
      return {
        ...prev,
        [questionId]: current.includes(optionIdx)
          ? current.filter((i) => i !== optionIdx)
          : [...current, optionIdx],
      };
    });
  };

  useEffect(() => {
    if (runnerState && typeof document !== 'undefined') {
      const prev = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = prev;
      };
    }
  }, [Boolean(runnerState)]);

  useEffect(() => {
    if (passageRef.current) passageRef.current.scrollTop = 0;
    if (questionRef.current) questionRef.current.scrollTop = 0;
  }, [runnerState?.index]);

  useEffect(() => {
    if (initialFilter?.section === 'Math') setSectionTab('Math');
    else if (initialFilter?.section === 'Reading & Writing') setSectionTab('Reading & Writing');
  }, [initialFilter]);

  useEffect(() => {
    const refresh = () => setTick((t) => t + 1);
    window.addEventListener(SAT_HUB_UPDATED_EVENT, refresh);
    return () => window.removeEventListener(SAT_HUB_UPDATED_EVENT, refresh);
  }, []);

  const responses = getQBankResponses();
  const markedIds = getMarkedQuestionIds();

  // Apply global Question Bank filters
  const filteredPool = useMemo(() => {
    const qLower = searchQuery.trim().toLowerCase();
    return bankQuestions.filter((q) => {
      if (difficultyFilter !== 'All' && q.difficulty !== difficultyFilter) return false;

      const resp = responses[q.id];
      if (solvedFilter === 'Unsolved' && resp) return false;
      if (solvedFilter === 'Solved' && !resp) return false;

      if (answerStatusFilter === 'Correct' && (!resp || !resp.isCorrect)) return false;
      if (answerStatusFilter === 'Incorrect' && (!resp || resp.isCorrect)) return false;

      if (markedFilter === 'Marked' && !markedIds.includes(q.id)) return false;

      if (qLower) {
        const hay = `${q.prompt} ${q.domain} ${q.skill} ${q.sourceLabel} ${q.passage || ''}`.toLowerCase();
        if (!hay.includes(qLower)) return false;
      }

      return true;
    });
  }, [bankQuestions, difficultyFilter, solvedFilter, answerStatusFilter, markedFilter, searchQuery, responses, markedIds]);

  const startSession = (title: string, pool: UnifiedSatQuestion[], shuffle = false) => {
    if (pool.length === 0) return;
    const list = shuffle ? [...pool].sort(() => Math.random() - 0.5) : [...pool];
    setRunnerState({ title, questions: list, index: 0 });
    setDraftChoice(null);
    setSprDraftInput('');
    setSubmittedInSession({});
    setShowNavigator(false);
  };

  const toggleDomainExpand = (domain: string) => {
    setExpandedDomains((prev) => ({ ...prev, [domain]: !prev[domain] }));
  };

  const resetFilters = () => {
    setDifficultyFilter('All');
    setSolvedFilter('All');
    setAnswerStatusFilter('All');
    setMarkedFilter('All');
    setSearchQuery('');
  };

  const hasActiveFilter =
    difficultyFilter !== 'All' ||
    solvedFilter !== 'All' ||
    answerStatusFilter !== 'All' ||
    markedFilter !== 'All' ||
    searchQuery.trim().length > 0;

  // --- RUNNER WORKSPACE ---
  if (runnerState) {
    const activeQ = runnerState.questions[runnerState.index];
    const letters = ['A', 'B', 'C', 'D'];
    const sessionSubmitted = submittedInSession[activeQ.id];
    const storedResp = responses[activeQ.id];
    const isAnswered = Boolean(sessionSubmitted);
    const activeSelection = sessionSubmitted ? sessionSubmitted.selectedIndex : draftChoice;
    const isFlagged = markedIds.includes(activeQ.id);

    const isSpr = activeQ.responseType === 'SPR' || activeQ.options.length === 0;

    const handleAnswer = () => {
      if (isSpr) {
        const trimmed = sprDraftInput.trim();
        if (!trimmed) return;
        const expected = activeQ.correctAnswerText || '';
        const isCorrect = isEquivalentSatSprAnswer(trimmed, expected);
        setSubmittedInSession((prev) => ({
          ...prev,
          [activeQ.id]: { selectedIndex: -1, textAnswer: trimmed, isCorrect },
        }));
        saveQBankResponse(activeQ.id, -1, isCorrect);
        if (!isCorrect) {
          logSatMistake({
            questionId: activeQ.id,
            section: activeQ.section === 'Math' ? 'Math' : 'R&W',
            source: 'Q. Bank',
            domain: activeQ.domain,
            skill: activeQ.skill,
            difficulty: activeQ.difficulty,
            passage: activeQ.passage,
            tableData: activeQ.tableData,
            questionText: activeQ.prompt,
            options: [],
            correctIndex: 0,
            correctAnswerText: expected,
            selectedIndex: null,
            selectedAnswerText: trimmed,
            explanation: activeQ.explanation,
          });
        }
        return;
      }

      if (draftChoice === null) return;
      const isCorrect = draftChoice === activeQ.correctIndex;
      setSubmittedInSession((prev) => ({
        ...prev,
        [activeQ.id]: { selectedIndex: draftChoice, isCorrect },
      }));
      saveQBankResponse(activeQ.id, draftChoice, isCorrect);
      if (!isCorrect) {
        logSatMistake({
          questionId: activeQ.id,
          section: activeQ.section === 'Math' ? 'Math' : 'R&W',
          source: 'Q. Bank',
          domain: activeQ.domain,
          skill: activeQ.skill,
          difficulty: activeQ.difficulty,
          passage: activeQ.passage,
          tableData: activeQ.tableData,
          questionText: activeQ.prompt,
          options: activeQ.options,
          correctIndex: activeQ.correctIndex,
          selectedIndex: draftChoice,
          explanation: activeQ.explanation,
        });
      }
    };

    const goToQuestion = (nextIdx: number) => {
      if (nextIdx < 0 || nextIdx >= runnerState.questions.length) return;
      setRunnerState({ ...runnerState, index: nextIdx });
      const nextQ = runnerState.questions[nextIdx];
      const nextSub = submittedInSession[nextQ.id];
      setDraftChoice(nextSub?.selectedIndex !== undefined && nextSub.selectedIndex >= 0 ? nextSub.selectedIndex : null);
      setSprDraftInput(nextSub?.textAnswer ?? '');
    };

    const sessionEntries = Object.values(submittedInSession) as {
      selectedIndex: number;
      textAnswer?: string;
      isCorrect: boolean;
    }[];
    const sessionCorrectCount = sessionEntries.filter((s) => s.isCorrect).length;
    const sessionAnsweredCount = sessionEntries.length;

    const hasStimulus = Boolean(
      activeQ.passage || activeQ.diagram || activeQ.diagrams?.length || activeQ.tableData
    );
    const activeEliminated = eliminatedByQ[activeQ.id] || [];

    const runnerContent = (
      <div className="fixed inset-0 z-[9999] bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col font-sans overflow-hidden h-full h-[100dvh] w-screen max-w-full">
        {/* Authentic Bluebook Top Header */}
        <header className="bg-white dark:bg-slate-900 px-3 sm:px-5 md:px-6 h-16 sm:h-[70px] flex items-center justify-between shrink-0 gap-2 w-full z-30">
          {/* Left: Session title & section */}
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <button
              onClick={() => {
                setShowCalculator(false);
                setShowReference(false);
                setShowNavigator(false);
                setRunnerState(null);
              }}
              className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer shrink-0 transition-colors"
              title="Back to Question Bank"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <div className="text-xs sm:text-sm md:text-[15px] font-bold text-slate-900 dark:text-white tracking-tight truncate leading-tight">
                {runnerState.title}
              </div>
              <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate mt-0.5">
                {activeQ.section} · {activeQ.difficulty}
                {storedResp && !sessionSubmitted
                  ? storedResp.isCorrect
                    ? ' · Solved earlier'
                    : ' · Missed earlier'
                  : ''}
              </div>
            </div>
          </div>

          {/* Center: Practice Session Score Counter */}
          <div className="hidden sm:flex flex-col items-center justify-center shrink-0 px-2">
            <span className="text-sm font-mono-num font-bold text-slate-900 dark:text-white leading-none">
              {sessionCorrectCount} / {sessionAnsweredCount}
            </span>
            <span className="mt-1 px-2 py-[1px] rounded-full border border-slate-300 dark:border-slate-700 text-[10px] font-semibold text-slate-600 dark:text-slate-400 leading-tight">
              Correct
            </span>
          </div>

          {/* Right: Bluebook Tools */}
          <div className="flex items-center justify-end gap-1 sm:gap-2 flex-1 min-w-0">
            {activeQ.section === 'Math' && (
              <>
                <button
                  onClick={() => setShowCalculator(true)}
                  className="flex flex-col items-center justify-center px-1.5 sm:px-2.5 py-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer transition-colors shrink-0"
                  title="Calculator"
                >
                  <Calculator className="w-4 h-4" />
                  <span className="hidden sm:inline text-[10px] font-semibold mt-0.5">Calculator</span>
                </button>
                <button
                  onClick={() => setShowReference(true)}
                  className="flex flex-col items-center justify-center px-1.5 sm:px-2.5 py-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer transition-colors shrink-0"
                  title="Reference Sheet"
                >
                  <BookOpen className="w-4 h-4" />
                  <span className="hidden sm:inline text-[10px] font-semibold mt-0.5">Reference</span>
                </button>
              </>
            )}

            <button
              onClick={() =>
                setZoomLevel((prev) =>
                  prev === 'compact' ? 'standard' : prev === 'standard' ? 'large' : 'compact'
                )
              }
              className="flex flex-col items-center justify-center px-1.5 sm:px-2.5 py-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer transition-colors shrink-0"
              title={`Text Size: ${zoomLevel.toUpperCase()}`}
            >
              <Type className="w-4 h-4" />
              <span className="hidden sm:inline text-[10px] font-semibold mt-0.5 capitalize">
                {zoomLevel === 'compact' ? 'Small' : zoomLevel === 'standard' ? 'Normal' : 'Large'}
              </span>
            </button>

            <button
              onClick={() => {
                setShowCalculator(false);
                setShowReference(false);
                setShowNavigator(false);
                setRunnerState(null);
              }}
              className="flex flex-col items-center justify-center px-1.5 sm:px-2.5 py-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer transition-colors shrink-0"
              title="Exit to Question Bank"
            >
              <X className="w-4 h-4" />
              <span className="hidden sm:inline text-[10px] font-semibold mt-0.5">Exit</span>
            </button>
          </div>
        </header>

        {/* Signature Bluebook Dashed Top Border */}
        <div className="bluebook-divider shrink-0" />

        {/* Mobile View Switcher (when passage/stimulus exists) */}
        {hasStimulus && (
          <div className="md:hidden flex items-center bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-3 shrink-0">
            {[
              { id: 'passage' as const, label: activeQ.passage ? 'Passage' : 'Figure' },
              { id: 'question' as const, label: 'Question' },
              { id: 'split' as const, label: 'Both' },
            ].map((tab) => {
              const active = mobileTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setMobileTab(tab.id)}
                  className={`flex-1 py-2.5 text-xs font-bold border-b-2 transition-colors cursor-pointer ${
                    active
                      ? 'border-blue-700 dark:border-blue-400 text-blue-700 dark:text-blue-300'
                      : 'border-transparent text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        )}

        {/* Main Split-Screen Workspace */}
        <main className="flex-1 min-h-0 flex flex-col overflow-y-auto md:overflow-hidden bg-white dark:bg-slate-950">
          <div className="flex-1 flex flex-col md:flex-row md:min-h-0 md:overflow-hidden w-full">
            {/* Left Stimulus Pane */}
            {hasStimulus && (mobileTab === 'passage' || mobileTab === 'split') && (
              <div
                ref={passageRef}
                className="w-full md:w-1/2 md:h-full md:overflow-y-auto md:border-r-2 border-b md:border-b-0 border-dashed md:border-solid border-slate-300 dark:border-slate-700 px-5 sm:px-8 md:px-10 py-6 md:py-8 shrink-0 md:shrink"
              >
                <div className="max-w-[65ch] mx-auto space-y-4">
                  {activeQ.passageTitle && (
                    <div className="text-sm font-bold text-slate-950 dark:text-white font-serif">
                      {activeQ.passageTitle}
                    </div>
                  )}
                  {activeQ.passage && (
                    <div
                      className={`${
                        zoomLevel === 'compact'
                          ? 'text-[14px] sm:text-[15px] leading-[1.75]'
                          : zoomLevel === 'standard'
                          ? 'text-[15.5px] sm:text-[16.5px] leading-[1.8]'
                          : 'text-[17px] sm:text-[18.5px] leading-[1.85]'
                      } text-slate-900 dark:text-slate-100 font-serif whitespace-pre-line`}
                    >
                      {activeQ.passage}
                    </div>
                  )}
                  {activeQ.tableData && <SatTableFigure table={activeQ.tableData} />}
                  {activeQ.diagram && (
                    <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white p-3">
                      <SatMathGraph diagram={activeQ.diagram} isSubmitted={isAnswered} />
                    </div>
                  )}
                  {activeQ.diagrams?.map((diag, dIdx) => (
                    <div key={dIdx} className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white p-3">
                      <SatMathGraph diagram={diag} isSubmitted={isAnswered} />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Right Question & Choices Pane */}
            {(mobileTab === 'question' || mobileTab === 'split' || !hasStimulus) && (
              <div
                ref={questionRef}
                className={`w-full md:h-full md:overflow-y-auto px-5 sm:px-8 md:px-10 py-5 md:py-8 ${
                  hasStimulus ? 'md:w-1/2' : 'max-w-3xl mx-auto'
                }`}
              >
                <div className="max-w-[65ch] mx-auto w-full space-y-4 pb-8">
                  {/* Authentic Bluebook Question Number Bar */}
                  <div className="flex items-center justify-between gap-2 bg-slate-100 dark:bg-slate-800/80 border-b-2 border-dashed border-slate-300 dark:border-slate-600 pr-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-8 h-8 bg-slate-900 dark:bg-blue-600 text-white font-bold text-sm flex items-center justify-center shrink-0 font-mono-num">
                        {runnerState.index + 1}
                      </span>

                      <button
                        onClick={() => toggleMarkedQuestionId(activeQ.id)}
                        className={`inline-flex items-center gap-1.5 text-xs font-semibold py-1.5 px-1 cursor-pointer transition-colors whitespace-nowrap ${
                          isFlagged
                            ? 'text-rose-700 dark:text-rose-400'
                            : 'text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
                        }`}
                      >
                        <Bookmark
                          className={`w-3.5 h-3.5 shrink-0 ${
                            isFlagged ? 'fill-rose-600 text-rose-600 dark:fill-rose-400 dark:text-rose-400' : ''
                          }`}
                        />
                        <span>{isFlagged ? 'Marked for Review' : 'Mark for Review'}</span>
                      </button>
                    </div>

                    {!isSpr && (
                      <button
                        onClick={() => setEliminatorMode((v) => !v)}
                        className={`inline-flex items-center gap-1 px-2 py-1 rounded border text-[11px] font-bold cursor-pointer transition-colors shrink-0 ${
                          eliminatorMode
                            ? 'bg-blue-700 border-blue-700 text-white'
                            : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                        }`}
                        title="Toggle Option Eliminator"
                      >
                        <span className="line-through tracking-tight">ABC</span>
                      </button>
                    )}
                  </div>

                  {/* Subtle Domain / Skill Metadata */}
                  <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    {activeQ.domain} · {activeQ.skill} · {activeQ.sourceLabel}
                  </div>

                  {activeQ.expression && (
                    <div className="px-4 py-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 font-mono-num text-sm font-bold text-slate-900 dark:text-slate-100 text-center">
                      <SatMathText text={activeQ.expression} />
                    </div>
                  )}

                  {/* Question Prompt */}
                  <div
                    className={`${
                      zoomLevel === 'compact'
                        ? 'text-[14.5px] sm:text-[15.5px]'
                        : zoomLevel === 'standard'
                        ? 'text-[15.5px] sm:text-[16.5px]'
                        : 'text-[17px] sm:text-[18px]'
                    } font-medium text-slate-950 dark:text-white leading-relaxed whitespace-pre-line`}
                  >
                    <SatMathText text={activeQ.prompt} />
                  </div>

                  {/* Answer Inputs */}
                  {isSpr ? (
                    <div className="space-y-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg p-4">
                      <label className="block text-xs font-bold text-slate-800 dark:text-slate-200">
                        Student-Produced Response (Enter a number or simplified fraction, e.g. 12, 3/4, 0.75)
                      </label>
                      <input
                        type="text"
                        disabled={isAnswered}
                        value={sessionSubmitted?.textAnswer ?? sprDraftInput}
                        onChange={(e) => setSprDraftInput(e.target.value)}
                        placeholder="Type your exact answer..."
                        className="w-full max-w-xs px-3.5 py-2.5 rounded-md border-[1.5px] border-slate-400 dark:border-slate-600 bg-white dark:bg-slate-950 font-mono-num text-base font-bold text-slate-950 dark:text-white focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:opacity-75"
                      />
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {activeQ.options.map((opt, idx) => {
                        const chosen = activeSelection === idx;
                        const isCorrect = idx === activeQ.correctIndex;
                        const isEliminated = activeEliminated.includes(idx);

                        let rowCls =
                          'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-blue-600 dark:hover:border-blue-500 text-slate-900 dark:text-slate-100';
                        let circleCls =
                          'border-slate-700 dark:border-slate-400 text-slate-900 dark:text-slate-100';

                        if (isAnswered) {
                          if (isCorrect) {
                            rowCls =
                              'border-emerald-600 bg-emerald-50/80 dark:bg-emerald-500/15 text-emerald-950 dark:text-emerald-200';
                            circleCls = 'border-emerald-600 bg-emerald-600 text-white';
                          } else if (chosen && !isCorrect) {
                            rowCls =
                              'border-rose-600 bg-rose-50/80 dark:bg-rose-500/15 text-rose-950 dark:text-rose-200';
                            circleCls = 'border-rose-600 bg-rose-600 text-white';
                          } else {
                            rowCls =
                              'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400';
                            circleCls = 'border-slate-300 dark:border-slate-600 text-slate-500';
                          }
                        } else if (chosen) {
                          rowCls =
                            'border-blue-700 dark:border-blue-500 bg-blue-50/70 dark:bg-blue-500/15 text-slate-950 dark:text-white';
                          circleCls =
                            'border-blue-700 dark:border-blue-600 bg-blue-700 dark:bg-blue-600 text-white';
                        } else if (isEliminated) {
                          rowCls =
                            'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 text-slate-400 dark:text-slate-500';
                          circleCls = 'border-slate-300 dark:border-slate-700 text-slate-400 line-through';
                        }

                        return (
                          <div key={idx} className="flex items-center gap-2">
                            <button
                              disabled={isAnswered}
                              onClick={() => setDraftChoice(idx)}
                              className={`flex-1 text-left flex items-start gap-3 px-3.5 sm:px-4 py-3 rounded-lg border-[1.5px] transition-colors cursor-pointer disabled:cursor-default ${rowCls}`}
                            >
                              <span
                                className={`w-6 h-6 rounded-full border-[1.5px] flex items-center justify-center text-xs font-bold shrink-0 mt-0.5 font-mono-num transition-colors ${circleCls}`}
                              >
                                {letters[idx] || idx + 1}
                              </span>
                              <span
                                className={`flex-1 leading-snug ${
                                  zoomLevel === 'compact'
                                    ? 'text-[13.5px] sm:text-[14.5px]'
                                    : zoomLevel === 'standard'
                                    ? 'text-[14.5px] sm:text-[15.5px]'
                                    : 'text-[16px] sm:text-[17px]'
                                } ${!isAnswered && isEliminated ? 'line-through opacity-60' : ''}`}
                              >
                                <SatMathText text={opt} />
                              </span>
                            </button>

                            {eliminatorMode && !isAnswered && (
                              <button
                                type="button"
                                onClick={() => toggleEliminateOption(activeQ.id, idx)}
                                className={`w-8 h-8 rounded-full border text-[11px] font-bold flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                                  isEliminated
                                    ? 'border-slate-900 dark:border-blue-500 bg-slate-900 dark:bg-blue-600 text-white'
                                    : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                                }`}
                                title={isEliminated ? 'Undo eliminate' : 'Eliminate option'}
                              >
                                {isEliminated ? '↺' : <Strikethrough className="w-3.5 h-3.5" />}
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Check Answer Button / Explanation Card */}
                  {!isAnswered ? (
                    <button
                      disabled={isSpr ? sprDraftInput.trim().length === 0 : draftChoice === null}
                      onClick={handleAnswer}
                      className="w-full py-2.5 rounded-full bg-blue-700 hover:bg-blue-800 disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-400 text-white text-sm font-bold transition-colors cursor-pointer disabled:cursor-not-allowed"
                    >
                      Check Answer
                    </button>
                  ) : (
                    <div
                      className={`rounded-xl border p-4 space-y-2.5 text-xs sm:text-sm ${
                        sessionSubmitted.isCorrect
                          ? 'border-emerald-200 dark:border-emerald-500/30 bg-emerald-50/70 dark:bg-emerald-500/10'
                          : 'border-rose-200 dark:border-rose-500/30 bg-rose-50/70 dark:bg-rose-500/10'
                      }`}
                    >
                      <div className="font-bold flex items-center gap-2 text-slate-900 dark:text-white">
                        {sessionSubmitted.isCorrect ? (
                          <>
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                            <span>
                              {isSpr
                                ? `Correct! Answer: ${activeQ.correctAnswerText}`
                                : `Correct! Option ${letters[activeQ.correctIndex]}`}
                            </span>
                          </>
                        ) : (
                          <>
                            <XCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
                            <span>
                              {isSpr
                                ? `Incorrect — Correct Answer is ${activeQ.correctAnswerText} (Saved to Error Notebook)`
                                : `Incorrect — Correct Answer is ${letters[activeQ.correctIndex]} (Saved to Error Notebook)`}
                            </span>
                          </>
                        )}
                      </div>

                      {activeQ.explanation && (
                        <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                          <SatMathText text={activeQ.explanation} />
                        </p>
                      )}

                      {activeQ.eliminationShortcut && (
                        <div className="pt-2 border-t border-slate-200/70 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300">
                          <span className="font-bold text-slate-800 dark:text-slate-100">Shortcut: </span>
                          <SatMathText text={activeQ.eliminationShortcut} />
                        </div>
                      )}

                      {activeQ.distractorNotes && activeQ.distractorNotes.length > 0 && (
                        <div className="pt-2 border-t border-slate-200/70 dark:border-slate-700 space-y-1 text-xs">
                          <div className="font-bold text-slate-800 dark:text-slate-100">
                            Why other options fail:
                          </div>
                          {activeQ.distractorNotes.map((d, i) => (
                            <div key={i} className="text-slate-600 dark:text-slate-300">
                              <span className="font-bold">{d.label}: </span>
                              <SatMathText text={d.text} />
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </main>

        {/* Signature Bluebook Dashed Bottom Border */}
        <div className="bluebook-divider shrink-0" />

        {/* Authentic Bluebook Bottom Footer Bar */}
        <footer className="h-14 sm:h-16 bg-white dark:bg-slate-900 px-3 sm:px-6 flex items-center justify-between shrink-0 z-30 gap-2">
          <div className="hidden sm:flex items-center flex-1 min-w-0">
            <span className="text-xs md:text-sm font-bold text-slate-900 dark:text-white truncate">
              Uni Route Q. Bank
            </span>
          </div>

          <div className="flex items-center justify-start sm:justify-center flex-1 sm:flex-initial">
            <button
              onClick={() => setShowNavigator((v) => !v)}
              className="px-3.5 sm:px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-700 text-white text-xs sm:text-[13px] font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap font-mono-num"
            >
              <span>
                Question {runnerState.index + 1} of {runnerState.questions.length}
              </span>
              <ChevronUp className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex items-center justify-end gap-2 sm:flex-1">
            <button
              disabled={runnerState.index === 0}
              onClick={() => goToQuestion(runnerState.index - 1)}
              className="px-4 sm:px-5 py-2 rounded-full border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-35 disabled:pointer-events-none text-blue-700 dark:text-blue-400 text-xs sm:text-sm font-bold cursor-pointer transition-colors"
            >
              Back
            </button>

            <button
              disabled={runnerState.index >= runnerState.questions.length - 1}
              onClick={() => goToQuestion(runnerState.index + 1)}
              className="px-5 sm:px-7 py-2 rounded-full bg-blue-700 hover:bg-blue-800 disabled:opacity-40 disabled:pointer-events-none text-white text-xs sm:text-sm font-bold cursor-pointer transition-colors"
            >
              Next
            </button>
          </div>
        </footer>

        {/* Bluebook Question Navigator Popover */}
        {showNavigator && (
          <div
            className="fixed inset-0 z-50 bg-slate-950/35 flex items-end sm:items-center justify-center p-3 sm:p-4"
            onClick={() => setShowNavigator(false)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl max-w-md w-full p-5 sm:p-6 space-y-4 shadow-2xl text-slate-900 dark:text-slate-100 mb-14 sm:mb-0"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-slate-950 dark:text-white leading-snug">
                    {runnerState.title}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-mono-num">
                    {sessionCorrectCount}/{sessionAnsweredCount} correct · {runnerState.questions.length} total
                  </p>
                </div>
                <button
                  onClick={() => setShowNavigator(false)}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 py-2 border-y border-slate-200 dark:border-slate-800 text-[11px] font-medium text-slate-600 dark:text-slate-400">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-slate-800 dark:text-slate-200" />
                  Current
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3.5 h-3.5 rounded-[3px] border border-dashed border-slate-500 inline-block" />
                  Unsolved
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3.5 h-3.5 rounded-[3px] bg-emerald-600 inline-block" />
                  Correct
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3.5 h-3.5 rounded-[3px] bg-rose-600 inline-block" />
                  Missed
                </span>
                <span className="inline-flex items-center gap-1">
                  <Bookmark className="w-3.5 h-3.5 fill-rose-600 text-rose-600" />
                  Marked
                </span>
              </div>

              <div className="grid grid-cols-6 sm:grid-cols-8 gap-2 max-h-[45vh] overflow-y-auto p-1">
                {runnerState.questions.map((item, idx) => {
                  const sub = submittedInSession[item.id];
                  const flagged = markedIds.includes(item.id);
                  const isCurrent = idx === runnerState.index;
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        goToQuestion(idx);
                        setShowNavigator(false);
                      }}
                      className={`h-9 rounded-[4px] font-bold text-xs flex items-center justify-center relative cursor-pointer transition-colors font-mono-num ${
                        isCurrent
                          ? 'ring-2 ring-slate-900 dark:ring-white ring-offset-1 dark:ring-offset-slate-900 '
                          : ''
                      }${
                        sub?.isCorrect
                          ? 'bg-emerald-600 text-white border border-emerald-600'
                          : sub && !sub.isCorrect
                          ? 'bg-rose-600 text-white border border-rose-600'
                          : 'bg-white dark:bg-slate-950 text-blue-700 dark:text-blue-400 border border-dashed border-slate-400 dark:border-slate-600 hover:border-blue-600'
                      }`}
                    >
                      {idx + 1}
                      {flagged && (
                        <Bookmark className="w-3 h-3 fill-rose-600 text-rose-600 absolute -top-1.5 -right-1" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Scientific Calculator Modal */}
        {showCalculator && <SatCalculatorView onClose={() => setShowCalculator(false)} />}

        {/* Reference Sheet Modal */}
        {showReference && (
          <div className="fixed inset-0 z-50 bg-slate-950/45 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl max-h-[80vh] overflow-y-auto">
              <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
                <h3 className="text-sm font-bold text-slate-950 dark:text-white flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  <span>SAT Math Reference Sheet</span>
                </h3>
                <button
                  onClick={() => setShowReference(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="space-y-3 text-xs text-slate-700 dark:text-slate-300">
                <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-xl border border-slate-200 dark:border-slate-800">
                  <span className="font-bold text-blue-700 dark:text-blue-400 block mb-1">Circles &amp; Area</span>
                  <p className="font-mono-num text-slate-900 dark:text-slate-100">A = πr², C = 2πr</p>
                </div>
                <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-xl border border-slate-200 dark:border-slate-800">
                  <span className="font-bold text-blue-700 dark:text-blue-400 block mb-1">Rectangles &amp; Triangles</span>
                  <p className="font-mono-num text-slate-900 dark:text-slate-100">A = lw, A = ½bh, c² = a² + b²</p>
                </div>
                <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-xl border border-slate-200 dark:border-slate-800">
                  <span className="font-bold text-blue-700 dark:text-blue-400 block mb-1">Special Right Triangles</span>
                  <p className="font-mono-num text-slate-900 dark:text-slate-100">30°-60°-90°: x, x√3, 2x | 45°-45°-90°: x, x, x√2</p>
                </div>
                <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-xl border border-slate-200 dark:border-slate-800">
                  <span className="font-bold text-blue-700 dark:text-blue-400 block mb-1">3D Volume</span>
                  <p className="font-mono-num text-slate-900 dark:text-slate-100">Prism: V = lwh, Cylinder: V = πr²h, Sphere: V = ⁴⁄₃πr³, Cone: V = ⅓πr²h</p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    );

    return typeof document !== 'undefined' ? createPortal(runnerContent, document.body) : runnerContent;
  }

  // --- QUESTION BANK TAXONOMY DIRECTORY ---
  const rwQuestions = filteredPool.filter((q) => q.section === 'Reading & Writing');
  const mathQuestions = filteredPool.filter((q) => q.section === 'Math');

  const renderSectionGroup = (
    title: string,
    sectionPool: UnifiedSatQuestion[],
    taxonomy: typeof RW_DOMAIN_TAXONOMY,
    theoryTarget: 'reading' | 'math'
  ) => (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <h2 className="text-xl font-extrabold text-slate-950 dark:text-white tracking-tight">
            {title}
          </h2>
          <span className="text-xs font-mono-num font-bold text-slate-500 dark:text-slate-400">
            {sectionPool.length} questions
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => onOpenStudyTheory(theoryTarget)}
            className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer inline-flex items-center gap-1.5"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Study concepts</span>
          </button>

          <button
            disabled={sectionPool.length === 0}
            onClick={() => startSession(`${title} · Shuffled`, sectionPool, true)}
            className="w-9 h-9 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer flex items-center justify-center"
            title={`Shuffle & practice ${title}`}
          >
            <Shuffle className="w-4 h-4" />
          </button>

          <button
            disabled={sectionPool.length === 0}
            onClick={() => startSession(title, sectionPool, false)}
            className="w-9 h-9 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white cursor-pointer flex items-center justify-center"
            title={`Practice all ${title}`}
          >
            <Play className="w-4 h-4 fill-current" />
          </button>
        </div>
      </div>

      <div className="space-y-3">
        {taxonomy.map((dom) => {
          const domPool = sectionPool.filter((q) => q.domain === dom.domain);
          const isOpen = expandedDomains[dom.domain] ?? true;

          return (
            <div
              key={dom.domain}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden"
            >
              {/* Domain Row */}
              <div className="px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3">
                <button
                  onClick={() => toggleDomainExpand(dom.domain)}
                  className="flex items-center gap-2.5 text-left min-w-0 flex-1 cursor-pointer"
                >
                  {isOpen ? (
                    <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                  )}
                  <span className="text-sm sm:text-base font-bold text-slate-950 dark:text-white truncate">
                    {dom.domain}
                  </span>
                </button>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-xs font-mono-num font-bold text-slate-500 dark:text-slate-400">
                    {domPool.length} Qs
                  </span>
                  <button
                    disabled={domPool.length === 0}
                    onClick={() => startSession(dom.domain, domPool, false)}
                    className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-blue-600 hover:text-white text-slate-700 dark:text-slate-300 disabled:opacity-40 cursor-pointer flex items-center justify-center transition-colors"
                    title={`Practice ${dom.domain}`}
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                  </button>
                </div>
              </div>

              {/* Skills List */}
              {isOpen && (
                <div className="border-t border-slate-100 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
                  {dom.skills.map((skillName) => {
                    const skillPool = domPool.filter((q) => q.skill === skillName);
                    const solvedInSkill = skillPool.filter((q) => responses[q.id]).length;

                    return (
                      <button
                        key={skillName}
                        disabled={skillPool.length === 0}
                        onClick={() => startSession(`${dom.domain} — ${skillName}`, skillPool, false)}
                        className="w-full px-4 sm:px-5 py-3 flex items-center justify-between gap-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed transition-colors"
                      >
                        <div className="min-w-0 pl-6">
                          <div className="text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200">
                            {skillName}
                          </div>
                          {solvedInSkill > 0 && (
                            <div className="text-[11px] font-mono-num text-emerald-600 dark:text-emerald-400">
                              {solvedInSkill}/{skillPool.length} completed
                            </div>
                          )}
                        </div>

                        <div className="flex items-center gap-2 shrink-0 text-xs font-mono-num text-slate-500 dark:text-slate-400">
                          <span>{skillPool.length} Qs</span>
                          <ChevronRight className="w-4 h-4 text-slate-400" />
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-950 dark:text-white tracking-tight">
            Question Bank
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Practice {bankQuestions.length} organized SAT questions across every official Digital SAT domain and skill.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            disabled={filteredPool.length === 0}
            onClick={() => startSession('Mixed Digital SAT Practice', filteredPool, true)}
            className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white text-xs font-bold transition-colors cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Shuffle className="w-3.5 h-3.5" />
            <span>Quick Shuffle ({filteredPool.length})</span>
          </button>
        </div>
      </div>

      {/* Live bank module loading progress / retry if partial */}
      {prefetchStatus && (prefetchStatus.isLoading || prefetchStatus.loadedSources < prefetchStatus.totalSources) && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1 flex-1 min-w-[200px]">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-200">
              <span>
                {prefetchStatus.isLoading
                  ? `Loading full SAT database (${prefetchStatus.loadedSources}/${prefetchStatus.totalSources} modules)...`
                  : `${prefetchStatus.loadedSources}/${prefetchStatus.totalSources} question bank modules loaded`}
              </span>
              <span className="font-mono-num text-blue-600 dark:text-blue-400">
                {bankQuestions.length} Qs ready
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                style={{
                  width: `${Math.min(
                    100,
                    Math.round((prefetchStatus.loadedSources / Math.max(1, prefetchStatus.totalSources)) * 100)
                  )}%`,
                }}
                className="h-full bg-blue-600 transition-all duration-300"
              />
            </div>
          </div>

          {!prefetchStatus.isLoading && onRetrySync && (
            <button
              onClick={onRetrySync}
              className="px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-blue-600 text-white text-xs font-bold cursor-pointer inline-flex items-center gap-1.5 shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Load remaining modules</span>
            </button>
          )}
        </div>
      )}

      {/* Section Switcher + Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="inline-flex rounded-xl bg-white dark:bg-slate-900 p-1 border border-slate-200 dark:border-slate-800 self-start">
          {[
            { id: 'all' as const, label: 'All Sections' },
            { id: 'Reading & Writing' as const, label: 'Reading & Writing' },
            { id: 'Math' as const, label: 'Math' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setSectionTab(tab.id)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                sectionTab === tab.id
                  ? 'bg-slate-900 dark:bg-blue-600 text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search keyword, skill, or topic..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs sm:text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
          />
        </div>
      </div>

      {/* 4 Filter Dropdowns matching screenshot */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div>
          <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
            Difficulty
          </label>
          <select
            value={difficultyFilter}
            onChange={(e) => setDifficultyFilter(e.target.value as any)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-100"
          >
            <option value="All">All</option>
            <option value="Easy">Easy</option>
            <option value="Medium">Medium</option>
            <option value="Hard">Hard</option>
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
            Solved
          </label>
          <select
            value={solvedFilter}
            onChange={(e) => setSolvedFilter(e.target.value as any)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-100"
          >
            <option value="All">All</option>
            <option value="Unsolved">Unsolved</option>
            <option value="Solved">Solved</option>
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
            Answer status
          </label>
          <select
            value={answerStatusFilter}
            onChange={(e) => setAnswerStatusFilter(e.target.value as any)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-100"
          >
            <option value="All">All</option>
            <option value="Correct">Correct</option>
            <option value="Incorrect">Incorrect</option>
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
            Marked for Review
          </label>
          <select
            value={markedFilter}
            onChange={(e) => setMarkedFilter(e.target.value as any)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-100"
          >
            <option value="All">All</option>
            <option value="Marked">Marked ({markedIds.length})</option>
          </select>
        </div>
      </div>

      {hasActiveFilter && (
        <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <span>
            Showing <strong className="text-slate-900 dark:text-white font-mono-num">{filteredPool.length}</strong> matching questions
          </span>
          <button
            onClick={resetFilters}
            className="inline-flex items-center gap-1 font-bold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset filters</span>
          </button>
        </div>
      )}

      {/* Sections & Domains */}
      <div className="space-y-8">
        {(sectionTab === 'all' || sectionTab === 'Reading & Writing') &&
          renderSectionGroup('Reading & Writing', rwQuestions, RW_DOMAIN_TAXONOMY, 'reading')}

        {(sectionTab === 'all' || sectionTab === 'Math') &&
          renderSectionGroup('Math', mathQuestions, MATH_DOMAIN_TAXONOMY, 'math')}
      </div>
    </div>
  );
};
