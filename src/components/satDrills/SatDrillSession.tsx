import React, { useState, useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import { SatCalculatorView } from '../math/SatCalculatorView';
import { shuffleExerciseGroupQuestions } from '../../utils/questionShuffler';
import { InteractivePageLoader } from '../InteractivePageLoader';
import { logSatMistake, recordQuestionAttempt } from '../../data/satHub/satHubStorage';
import {
  Clock,
  Eye,
  EyeOff,
  Calculator,
  BookOpen,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Grid,
  X,
  ArrowRight,
  RotateCcw,
  Sparkles,
  FileText,
  Save,
  Check,
  Type,
  Columns,
  List,
  ZoomIn,
  ZoomOut,
  ChevronUp,
  ChevronDown,
  Strikethrough,
  MapPin
} from 'lucide-react';
import {
  SatDrillQuestion,
  SatSection,
  SatModuleType,
  SatRouteType,
  StudentQuestionResponse,
  ModuleSessionResult,
  FullDrillResult
} from '../../data/satDrills/types';
import {
  getDrillModuleQuestions,
  getLoadedDrillQuestions,
  loadDrillQuestions,
  calculateRoutingScore,
  calculateEstimatedSectionScore,
  getActiveDrillSession,
  saveActiveDrillSession,
  clearActiveDrillSession,
  saveCompletedDrillResult
} from '../../data/satDrills';

interface SatDrillSessionProps {
  drillId: number;
  onComplete: (
    rwM1: ModuleSessionResult,
    rwM2: ModuleSessionResult,
    mathM1: ModuleSessionResult,
    mathM2: ModuleSessionResult,
    estimatedRwScore: number,
    estimatedMathScore: number
  ) => void;
  onExit: () => void;
}

export const SatDrillSession: React.FC<SatDrillSessionProps> = ({
  drillId,
  onComplete,
  onExit
}) => {
  // 1. Dynamic Drill Questions State (loaded from Supabase with max 5s timeout)
  const [drillQuestions, setDrillQuestions] = useState<SatDrillQuestion[]>(() => {
    return getLoadedDrillQuestions(drillId) || [];
  });
  const [isLoadingQuestions, setIsLoadingQuestions] = useState<boolean>(() => {
    const existing = getLoadedDrillQuestions(drillId);
    return !existing || existing.length !== 147;
  });
  const [fetchError, setFetchError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;
    const existing = getLoadedDrillQuestions(drillId);
    if (existing && existing.length === 147) {
      setDrillQuestions(existing);
      setIsLoadingQuestions(false);
      setFetchError(null);
      return;
    }

    setIsLoadingQuestions(true);
    setFetchError(null);

    loadDrillQuestions(drillId)
      .then(({ questions, error }) => {
        if (!isMounted) return;
        if (error || !questions || questions.length === 0) {
          setFetchError(error?.message || 'Could not load questions from Supabase within 5s');
          setIsLoadingQuestions(false);
        } else {
          setDrillQuestions(questions);
          setIsLoadingQuestions(false);
          setFetchError(null);
        }
      })
      .catch((err) => {
        if (!isMounted) return;
        setFetchError(err?.message || 'Failed to fetch drill questions');
        setIsLoadingQuestions(false);
      });

    return () => {
      isMounted = false;
    };
  }, [drillId]);

  // Lock body scroll while drill session is active
  useEffect(() => {
    if (typeof document !== 'undefined') {
      const originalOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = originalOverflow;
      };
    }
  }, []);

  // Check for existing saved session on initial load
  const savedSession = useMemo(() => getActiveDrillSession(drillId), [drillId]);

  // Active Section & Module Flow State
  const [currentSection, setCurrentSection] = useState<SatSection>(
    savedSession?.currentSection || 'Reading & Writing'
  );
  const [currentModule, setCurrentModule] = useState<SatModuleType>(
    savedSession?.currentModule || 'Module 1'
  );
  const [currentRoute, setCurrentRoute] = useState<SatRouteType>(
    savedSession?.currentRoute || 'base'
  );

  // Completed module results
  const [rwM1Result, setRwM1Result] = useState<ModuleSessionResult | null>(
    savedSession?.rwM1Result || null
  );
  const [rwM2Result, setRwM2Result] = useState<ModuleSessionResult | null>(
    savedSession?.rwM2Result || null
  );
  const [mathM1Result, setMathM1Result] = useState<ModuleSessionResult | null>(
    savedSession?.mathM1Result || null
  );

  // Active question bank for current module (memoized and stable)
  const moduleQuestions = useMemo(() => {
    if (!drillQuestions || drillQuestions.length === 0) return [];
    return getDrillModuleQuestions(drillQuestions, currentSection, currentModule, currentRoute);
  }, [drillQuestions, currentSection, currentModule, currentRoute]);

  // Current Question Navigation Index
  const [activeQuestionIndex, setActiveQuestionIndex] = useState(
    savedSession?.activeQuestionIndex !== undefined ? Math.min(savedSession.activeQuestionIndex, Math.max(0, moduleQuestions.length - 1)) : 0
  );

  // Student Responses State: questionId -> StudentQuestionResponse
  const [responses, setResponses] = useState<Record<string, StudentQuestionResponse>>(
    savedSession?.responses || {}
  );

  // Timer State (32 mins for R&W = 1920s, 35 mins for Math = 2100s)
  const defaultTime = currentSection === 'Reading & Writing' ? 32 * 60 : 35 * 60;
  const [timeRemaining, setTimeRemaining] = useState<number>(
    savedSession?.timeRemaining !== undefined ? savedSession.timeRemaining : defaultTime
  );
  const [showTimer, setShowTimer] = useState(true);

  // Restored notification flag
  const [hasRestoredBanner, setHasRestoredBanner] = useState<boolean>(!!savedSession);

  // Zoom / Text Density State ('compact' = zoomed out, 'standard' = normal, 'large' = comfortable)
  const [zoomLevel, setZoomLevel] = useState<'compact' | 'standard' | 'large'>('compact');

  // Mobile View Mode ('split' | 'passage' | 'question') for comfortable reading on phones
  const [mobileTab, setMobileTab] = useState<'split' | 'passage' | 'question'>('split');

  // UI Tool Overlays & Bluebook Controls
  const [isGridOpen, setIsGridOpen] = useState(false);
  const [isCalculatorOpen, setIsCalculatorOpen] = useState(false);
  const [isFormulaSheetOpen, setIsFormulaSheetOpen] = useState(false);
  const [isDirectionsOpen, setIsDirectionsOpen] = useState(false);
  const [isSubmitModalOpen, setIsSubmitModalOpen] = useState(false);
  const [isExitConfirmModalOpen, setIsExitConfirmModalOpen] = useState(false);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [eliminatorMode, setEliminatorMode] = useState(false);
  const [eliminatedChoices, setEliminatedChoices] = useState<Record<string, string[]>>({});

  // Toggle strikethrough elimination for a choice letter on a question
  const handleToggleEliminate = (questionId: string, letter: string) => {
    setEliminatedChoices((prev) => {
      const current = prev[questionId] || [];
      const exists = current.includes(letter);
      return {
        ...prev,
        [questionId]: exists ? current.filter((l) => l !== letter) : [...current, letter],
      };
    });
  };

  // Simple Embedded Calculator State
  const [calcDisplay, setCalcDisplay] = useState('0');

  // DOM Refs for instant seamless scrolling on question change
  const passageScrollRef = useRef<HTMLDivElement>(null);
  const questionScrollRef = useRef<HTMLDivElement>(null);

  // Active Question
  const activeQuestion: SatDrillQuestion | undefined = moduleQuestions[activeQuestionIndex];

  // Seamless question change: instantaneously reset scroll to top
  useEffect(() => {
    if (passageScrollRef.current) {
      passageScrollRef.current.scrollTop = 0;
    }
    if (questionScrollRef.current) {
      questionScrollRef.current.scrollTop = 0;
    }
  }, [activeQuestionIndex]);

  // Fast keyboard navigation between questions (ArrowRight / ArrowLeft / A-D / 1-4 / F)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        return;
      }
      if (isSubmitModalOpen || isExitConfirmModalOpen || isTransitioning || isGridOpen) return;

      if (e.key === 'ArrowRight' || e.key === 'Enter') {
        if (activeQuestionIndex < moduleQuestions.length - 1) {
          e.preventDefault();
          setActiveQuestionIndex((prev) => prev + 1);
        }
      } else if (e.key === 'ArrowLeft') {
        if (activeQuestionIndex > 0) {
          e.preventDefault();
          setActiveQuestionIndex((prev) => prev - 1);
        }
      } else if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        handleToggleFlag();
      } else if (activeQuestion?.choices && activeQuestion.choices.length > 0) {
        const keyUpper = e.key.toUpperCase();
        if (['A', 'B', 'C', 'D'].includes(keyUpper)) {
          e.preventDefault();
          handleAnswerSelect(keyUpper);
        } else if (['1', '2', '3', '4'].includes(e.key)) {
          e.preventDefault();
          const mapNumToLetter: Record<string, string> = { '1': 'A', '2': 'B', '3': 'C', '4': 'D' };
          handleAnswerSelect(mapNumToLetter[e.key]);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeQuestionIndex, moduleQuestions.length, activeQuestion, isSubmitModalOpen, isExitConfirmModalOpen, isTransitioning, isGridOpen]);

  // Auto-save session continuously
  useEffect(() => {
    if (isTransitioning || isLoadingQuestions) return;
    const timeout = setTimeout(() => {
      saveActiveDrillSession({
        drillId,
        lastUpdated: new Date().toISOString(),
        currentSection,
        currentModule,
        currentRoute,
        activeQuestionIndex,
        timeRemaining,
        responses,
        rwM1Result,
        rwM2Result,
        mathM1Result,
      });
    }, 400);

    return () => clearTimeout(timeout);
  }, [
    drillId,
    currentSection,
    currentModule,
    currentRoute,
    activeQuestionIndex,
    timeRemaining,
    responses,
    rwM1Result,
    rwM2Result,
    mathM1Result,
    isTransitioning,
    isLoadingQuestions
  ]);

  // Sync Timer when module changes (skip on first mount if restored)
  const isInitialMount = useRef(true);
  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }
    const time = currentSection === 'Reading & Writing' ? 32 * 60 : 35 * 60;
    setTimeRemaining(time);
    setActiveQuestionIndex(0);
  }, [currentSection, currentModule, currentRoute]);

  // Timer Countdown Effect
  useEffect(() => {
    if (isTransitioning || isSubmitModalOpen || isExitConfirmModalOpen) return;
    const timer = setInterval(() => {
      setTimeRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          handleAutoSubmitModule();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [currentSection, currentModule, isTransitioning, isSubmitModalOpen, isExitConfirmModalOpen]);

  // Save Response Handler
  const handleAnswerSelect = (answer: string) => {
    if (!activeQuestion) return;
    const isCorrect = answer.trim().toUpperCase() === activeQuestion.correctAnswer.trim().toUpperCase();
    const existing = responses[activeQuestion.id];

    setResponses((prev) => ({
      ...prev,
      [activeQuestion.id]: {
        questionId: activeQuestion.id,
        studentAnswer: answer,
        isCorrect,
        timeSpentSeconds: (existing?.timeSpentSeconds || 0) + 5,
        flaggedForReview: existing?.flaggedForReview || false,
      }
    }));
  };

  // Toggle Flag for Review
  const handleToggleFlag = () => {
    if (!activeQuestion) return;
    const existing = responses[activeQuestion.id];
    setResponses((prev) => ({
      ...prev,
      [activeQuestion.id]: {
        questionId: activeQuestion.id,
        studentAnswer: existing?.studentAnswer || '',
        isCorrect: existing?.isCorrect || false,
        timeSpentSeconds: existing?.timeSpentSeconds || 0,
        flaggedForReview: !existing?.flaggedForReview,
      }
    }));
  };

  // Format seconds into MM:SS
  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  // Auto-Submit when time reaches zero
  const handleAutoSubmitModule = () => {
    handleConfirmSubmitModule();
  };

  // Confirm Submit Module
  const handleConfirmSubmitModule = () => {
    setIsSubmitModalOpen(false);
    setIsTransitioning(true);

    // Calculate score for this module and sync activity + Error Notebook
    let correct = 0;
    const letters = ['A', 'B', 'C', 'D'];
    moduleQuestions.forEach((q) => {
      const resp = responses[q.id];
      if (resp?.isCorrect) {
        correct++;
        recordQuestionAttempt({ isCorrect: true, points: 10 });
      } else if (resp && resp.studentAnswer) {
        recordQuestionAttempt({ isCorrect: false, points: 2 });
        const correctIdx = Math.max(0, letters.indexOf((q.correctAnswer || 'A').trim().toUpperCase()));
        const chosenIdx = letters.indexOf(resp.studentAnswer.trim().toUpperCase());
        logSatMistake({
          questionId: `drill_${q.id}`,
          section: q.section === 'Math' ? 'Math' : 'R&W',
          source: 'Practice Test',
          domain: q.domain,
          skill: q.skill,
          difficulty: q.difficulty <= 2 ? 'Easy' : q.difficulty >= 4 ? 'Hard' : 'Medium',
          passage: q.passage || q.stimulus,
          questionText: q.questionText,
          options: q.choices || [resp.studentAnswer, q.correctAnswer],
          correctIndex: q.responseType === 'MCQ' ? correctIdx : 0,
          correctAnswerText: q.choices?.[correctIdx] || q.correctAnswer,
          selectedIndex: chosenIdx >= 0 ? chosenIdx : null,
          selectedAnswerText: (chosenIdx >= 0 && q.choices?.[chosenIdx]) ? q.choices[chosenIdx] : resp.studentAnswer,
          explanation: q.explanation,
        });
      }
    });

    const sessionResult: ModuleSessionResult = {
      drillId,
      section: currentSection,
      module: currentModule,
      route: currentRoute,
      responses,
      totalQuestions: moduleQuestions.length,
      totalCorrect: correct,
      accuracyPercent: Math.round((correct / (moduleQuestions.length || 1)) * 100),
      timeRemainingSeconds: timeRemaining,
      completedAt: new Date().toISOString(),
    };

    setTimeout(() => {
      if (currentSection === 'Reading & Writing' && currentModule === 'Module 1') {
        // Evaluate Module 1 routing score
        setRwM1Result(sessionResult);
        const { isHigherRoute } = calculateRoutingScore(moduleQuestions, responses);
        const nextRoute: SatRouteType = isHigherRoute ? 'Higher' : 'Lower';

        setCurrentModule('Module 2');
        setCurrentRoute(nextRoute);
        setIsTransitioning(false);
      } else if (currentSection === 'Reading & Writing' && currentModule === 'Module 2') {
        setRwM2Result(sessionResult);

        // Move to Math Module 1
        setCurrentSection('Math');
        setCurrentModule('Module 1');
        setCurrentRoute('base');
        setIsTransitioning(false);
      } else if (currentSection === 'Math' && currentModule === 'Module 1') {
        setMathM1Result(sessionResult);
        const { isHigherRoute } = calculateRoutingScore(moduleQuestions, responses);
        const nextRoute: SatRouteType = isHigherRoute ? 'Higher' : 'Lower';

        setCurrentModule('Module 2');
        setCurrentRoute(nextRoute);
        setIsTransitioning(false);
      } else if (currentSection === 'Math' && currentModule === 'Module 2') {
        const mathM2Res = sessionResult;

        // Final completion! Calculate estimated scores
        const finalRwEst = calculateEstimatedSectionScore(
          {
            totalCorrect: rwM1Result?.totalCorrect || 0,
            totalQuestions: rwM1Result?.totalQuestions || 27,
            routeChosen: (rwM2Result?.route as 'Higher' | 'Lower') || 'Higher',
          },
          {
            totalCorrect: rwM2Result?.totalCorrect || 0,
            totalQuestions: rwM2Result?.totalQuestions || 27,
          },
          'Reading & Writing'
        );

        const finalMathEst = calculateEstimatedSectionScore(
          {
            totalCorrect: mathM1Result?.totalCorrect || 0,
            totalQuestions: mathM1Result?.totalQuestions || 22,
            routeChosen: (mathM2Res.route as 'Higher' | 'Lower') || 'Higher',
          },
          {
            totalCorrect: mathM2Res.totalCorrect,
            totalQuestions: mathM2Res.totalQuestions,
          },
          'Math'
        );

        if (rwM1Result && rwM2Result && mathM1Result) {
          // Save completed test to history and clear active in-progress session
          const fullResultRecord: FullDrillResult = {
            drillId,
            completedAt: new Date().toISOString(),
            rwModule1: rwM1Result,
            rwModule2: rwM2Result,
            mathModule1: mathM1Result,
            mathModule2: mathM2Res,
            estimatedRwScore: finalRwEst,
            estimatedMathScore: finalMathEst,
            estimatedTotalScore: finalRwEst + finalMathEst,
            domainBreakdown: {},
            skillBreakdown: {},
          };
          saveCompletedDrillResult(fullResultRecord);

          onComplete(rwM1Result, rwM2Result, mathM1Result, mathM2Res, finalRwEst, finalMathEst);
        }
      }
    }, 1200);
  };

  // Calculator button handler
  const handleCalcClick = (val: string) => {
    if (val === 'C') setCalcDisplay('0');
    else if (val === '=') {
      try {
        // Safe evaluation for basic math
        const sanitized = calcDisplay.replace(/×/g, '*').replace(/÷/g, '/');
        const res = Function(`'use strict'; return (${sanitized})`)();
        setCalcDisplay(String(res));
      } catch (e) {
        setCalcDisplay('Error');
      }
    } else {
      setCalcDisplay((prev) => (prev === '0' || prev === 'Error' ? val : prev + val));
    }
  };

  // If still loading questions from Supabase within the 5s window, show the interactive app loader (NO blank page!)
  if (isLoadingQuestions) {
    const loadingContent = (
      <div className="fixed inset-0 z-[99999] bg-[#f8fafc] flex items-center justify-center p-4 select-none h-screen h-[100dvh] w-screen">
        <div className="w-full max-w-lg bg-white border border-slate-200/90 rounded-3xl p-6 sm:p-8 shadow-xl">
          <InteractivePageLoader
            title={`Loading SAT Drill #${drillId}`}
            subtitle="Fetching verified questions from Supabase..."
          />
        </div>
      </div>
    );
    return typeof document !== 'undefined' ? createPortal(loadingContent, document.body) : loadingContent;
  }

  // If Supabase fetch timed out or errored
  if (fetchError || moduleQuestions.length === 0) {
    const errorContent = (
      <div className="fixed inset-0 z-[99999] bg-[#f8fafc] flex items-center justify-center p-4 select-none h-screen h-[100dvh] w-screen">
        <div className="w-full max-w-md bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 text-center shadow-xl space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-amber-50 text-amber-600 border border-amber-200 flex items-center justify-center mx-auto">
            <AlertCircle className="w-7 h-7" />
          </div>
          <div>
            <h2 className="text-lg font-black text-slate-900">Drill Data Unavailable</h2>
            <p className="text-xs text-slate-600 mt-1 leading-relaxed">
              {fetchError || 'Could not retrieve drill questions within the 5-second window.'}
            </p>
          </div>
          <div className="flex gap-3 pt-2">
            <button
              onClick={() => {
                setIsLoadingQuestions(true);
                setFetchError(null);
                loadDrillQuestions(drillId).then(({ questions, error }) => {
                  if (error || !questions || questions.length === 0) {
                    setFetchError(error?.message || 'Could not load questions within 5 seconds.');
                    setIsLoadingQuestions(false);
                  } else {
                    setDrillQuestions(questions);
                    setIsLoadingQuestions(false);
                  }
                });
              }}
              className="flex-1 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center justify-center gap-2 cursor-pointer shadow-xs transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Retry Fetch</span>
            </button>
            <button
              onClick={onExit}
              className="flex-1 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs cursor-pointer border border-slate-200 transition-colors"
            >
              Back to Hub
            </button>
          </div>
        </div>
      </div>
    );
    return typeof document !== 'undefined' ? createPortal(errorContent, document.body) : errorContent;
  }

  const sectionNumberLabel = currentSection === 'Reading & Writing' ? 'Section 1' : 'Section 2';
  const moduleDisplayTitle = `${sectionNumberLabel}, ${currentModule}: ${
    currentSection === 'Reading & Writing' ? 'Reading and Writing' : 'Math'
  }`;
  const answeredInModuleCount = moduleQuestions.filter(
    (q) => !!responses[q.id]?.studentAnswer?.trim()
  ).length;
  const flaggedInModuleCount = moduleQuestions.filter(
    (q) => !!responses[q.id]?.flaggedForReview
  ).length;
  const isActiveFlagged = activeQuestion ? !!responses[activeQuestion.id]?.flaggedForReview : false;
  const activeEliminated = activeQuestion ? eliminatedChoices[activeQuestion.id] || [] : [];

  const sessionContent = (
    <div className="fixed inset-0 z-[99999] bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col font-sans select-none overflow-hidden h-full h-[100dvh] w-screen max-w-full">
      {/* Authentic Bluebook Top Exam Header */}
      <header className="relative bg-white dark:bg-slate-900 px-3 sm:px-5 md:px-6 h-16 sm:h-[70px] flex items-center justify-between shrink-0 gap-2 w-full max-w-full z-30">
        {/* Left: Section Title & Directions Toggle */}
        <div className="flex flex-col items-start justify-center min-w-0 flex-1">
          <div className="text-xs sm:text-sm md:text-[15px] font-bold text-slate-900 dark:text-white tracking-tight truncate max-w-full leading-tight">
            <span className="sm:hidden">
              {currentSection === 'Reading & Writing' ? 'RW' : 'Math'} {currentModule.replace('Module ', 'M')}
            </span>
            <span className="hidden sm:inline">{moduleDisplayTitle}</span>
          </div>
          <button
            onClick={() => setIsDirectionsOpen((v) => !v)}
            className="mt-0.5 inline-flex items-center gap-0.5 text-[11px] sm:text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white cursor-pointer transition-colors"
          >
            <span>Directions</span>
            {isDirectionsOpen ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>
        </div>

        {/* Center: Bluebook Timer + Hide/Show Pill */}
        <div className="flex flex-col items-center justify-center shrink-0 px-1">
          {showTimer ? (
            <span
              className={`text-base sm:text-xl font-mono-num font-bold leading-none tracking-tight ${
                timeRemaining < 300
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-slate-900 dark:text-white'
              }`}
            >
              {formatTime(timeRemaining)}
            </span>
          ) : (
            <Clock className="w-4 h-4 sm:w-5 sm:h-5 text-slate-500 dark:text-slate-400 mb-0.5" />
          )}
          <button
            onClick={() => setShowTimer((v) => !v)}
            className="mt-1 px-2.5 py-[2px] rounded-full border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-[10px] font-bold text-slate-700 dark:text-slate-300 leading-tight cursor-pointer transition-colors"
          >
            {showTimer ? 'Hide' : 'Show'}
          </button>
        </div>

        {/* Right: Bluebook Tools (Calc, Ref, Text Size, Exit) */}
        <div className="flex items-center justify-end gap-1 sm:gap-2 flex-1 min-w-0">
          {currentSection === 'Math' && (
            <>
              <button
                onClick={() => setIsCalculatorOpen(true)}
                className="flex flex-col items-center justify-center px-1.5 sm:px-2.5 py-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer transition-colors shrink-0"
                title="Calculator"
              >
                <Calculator className="w-4 h-4" />
                <span className="hidden sm:inline text-[10px] font-semibold mt-0.5">Calculator</span>
              </button>
              <button
                onClick={() => setIsFormulaSheetOpen(true)}
                className="flex flex-col items-center justify-center px-1.5 sm:px-2.5 py-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer transition-colors shrink-0"
                title="Reference Sheet"
              >
                <BookOpen className="w-4 h-4" />
                <span className="hidden sm:inline text-[10px] font-semibold mt-0.5">Reference</span>
              </button>
            </>
          )}

          <button
            onClick={() => {
              setZoomLevel((prev) =>
                prev === 'compact' ? 'standard' : prev === 'standard' ? 'large' : 'compact'
              );
            }}
            className="flex flex-col items-center justify-center px-1.5 sm:px-2.5 py-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer transition-colors shrink-0"
            title={`Text Size: ${zoomLevel.toUpperCase()} (Click to cycle)`}
          >
            <Type className="w-4 h-4" />
            <span className="hidden sm:inline text-[10px] font-semibold mt-0.5 capitalize">
              {zoomLevel === 'compact' ? 'Small' : zoomLevel === 'standard' ? 'Normal' : 'Large'}
            </span>
          </button>

          <button
            onClick={() => setIsExitConfirmModalOpen(true)}
            className="flex flex-col items-center justify-center px-1.5 sm:px-2.5 py-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer transition-colors shrink-0"
            title="Save & Exit"
          >
            <X className="w-4 h-4" />
            <span className="hidden sm:inline text-[10px] font-semibold mt-0.5">Save &amp; Exit</span>
          </button>
        </div>

        {/* Directions Dropdown Panel */}
        {isDirectionsOpen && (
          <div className="absolute left-3 sm:left-6 top-full mt-1 w-[calc(100%-24px)] max-w-md rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl p-4 sm:p-5 z-50 text-left space-y-3">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2">
              <span className="text-sm font-bold text-slate-900 dark:text-white">
                {currentSection} Directions
              </span>
              <button
                onClick={() => setIsDirectionsOpen(false)}
                className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs sm:text-[13px] text-slate-600 dark:text-slate-300 leading-relaxed">
              {currentSection === 'Reading & Writing'
                ? 'The questions in this section address a number of important reading and writing skills. Each question includes one or more passages, which may include a table or graph. Read each passage and question carefully, and then choose the best answer to the question based on the passage(s).'
                : 'The questions in this section address a number of important math skills. Use of a calculator is permitted for all questions. For student-produced responses, enter a simplified fraction, decimal, or integer.'}
            </p>
            <div className="flex justify-end">
              <button
                onClick={() => setIsDirectionsOpen(false)}
                className="px-4 py-1.5 rounded-full bg-amber-300 hover:bg-amber-400 text-slate-950 text-xs font-bold cursor-pointer transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Signature Bluebook Dashed Top Border */}
      <div className="bluebook-divider shrink-0" />

      {/* Mobile View Switcher (when passage exists) */}
      {activeQuestion?.passage && !isTransitioning && (
        <div className="md:hidden flex items-center bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-3 shrink-0">
          {[
            { id: 'passage' as const, label: 'Passage' },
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

      {/* Main Bluebook Exam Workspace */}
      <main className="flex-1 min-h-0 flex flex-col overflow-y-auto md:overflow-hidden bg-white dark:bg-slate-950">
        {isTransitioning ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
            <Sparkles className="w-10 h-10 text-blue-700 dark:text-blue-400 animate-spin mb-4" />
            <h2 className="text-xl font-bold text-slate-950 dark:text-white mb-2">
              Preparing Next Module...
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 max-w-sm">
              Calculating your routing performance and loading the next adaptive module.
            </p>
          </div>
        ) : !activeQuestion ? (
          <div className="p-8 text-center text-slate-500 dark:text-slate-400">
            Loading module questions...
          </div>
        ) : (
          <div className="flex-1 flex flex-col md:flex-row md:min-h-0 md:overflow-hidden w-full">
            {/* Left Pane: Passage / Stimulus */}
            {activeQuestion.passage && (mobileTab === 'passage' || mobileTab === 'split') && (
              <div
                ref={passageScrollRef}
                className="w-full md:w-1/2 md:h-full md:overflow-y-auto md:border-r-2 border-b md:border-b-0 border-dashed md:border-solid border-slate-300 dark:border-slate-700 px-5 sm:px-8 md:px-10 py-6 md:py-8 shrink-0 md:shrink"
              >
                <div
                  className={`${
                    zoomLevel === 'compact'
                      ? 'text-[14px] sm:text-[15px] leading-[1.75]'
                      : zoomLevel === 'standard'
                      ? 'text-[15.5px] sm:text-[16.5px] leading-[1.8]'
                      : 'text-[17px] sm:text-[18.5px] leading-[1.85]'
                  } text-slate-900 dark:text-slate-100 font-serif whitespace-pre-line max-w-[65ch] mx-auto`}
                >
                  {activeQuestion.passage}
                </div>
              </div>
            )}

            {/* Right Pane: Bluebook Question Header Strip + Prompt + Choices */}
            {(mobileTab === 'question' || mobileTab === 'split' || !activeQuestion.passage) && (
              <div
                ref={questionScrollRef}
                className={`w-full md:h-full md:overflow-y-auto px-5 sm:px-8 md:px-10 py-5 md:py-8 ${
                  activeQuestion.passage ? 'md:w-1/2' : 'max-w-3xl mx-auto'
                }`}
              >
                <motion.div
                  key={activeQuestion.id}
                  initial={{ opacity: 0.9 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.08 }}
                  className="max-w-[65ch] mx-auto w-full pb-6"
                >
                  {/* Authentic Bluebook Question Number Bar */}
                  <div className="flex items-center justify-between gap-2 bg-slate-100 dark:bg-slate-800/80 border-b-2 border-dashed border-slate-300 dark:border-slate-600 pr-2 mb-4">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-8 h-8 bg-slate-900 dark:bg-blue-600 text-white font-bold text-sm flex items-center justify-center shrink-0 font-mono-num">
                        {activeQuestionIndex + 1}
                      </span>

                      <button
                        onClick={handleToggleFlag}
                        className={`inline-flex items-center gap-1.5 text-xs font-semibold py-1.5 px-1 cursor-pointer transition-colors whitespace-nowrap ${
                          isActiveFlagged
                            ? 'text-rose-700 dark:text-rose-400'
                            : 'text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
                        }`}
                        title="Shortcut: F"
                      >
                        <Bookmark
                          className={`w-3.5 h-3.5 shrink-0 ${
                            isActiveFlagged ? 'fill-rose-600 text-rose-600 dark:fill-rose-400 dark:text-rose-400' : ''
                          }`}
                        />
                        <span>{isActiveFlagged ? 'Marked for Review' : 'Mark for Review'}</span>
                      </button>
                    </div>

                    {/* ABC Option Eliminator (Strikethrough) Toggle */}
                    {activeQuestion.responseType === 'MCQ' && activeQuestion.choices && (
                      <button
                        onClick={() => setEliminatorMode((v) => !v)}
                        className={`inline-flex items-center gap-1 px-2 py-1 rounded border text-[11px] font-bold cursor-pointer transition-colors shrink-0 ${
                          eliminatorMode
                            ? 'bg-blue-700 border-blue-700 text-white'
                            : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                        }`}
                        title="Toggle Option Eliminator (cross out wrong choices)"
                      >
                        <span className="line-through tracking-tight">ABC</span>
                      </button>
                    )}
                  </div>

                  {/* Subtle Domain / Skill Metadata */}
                  <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-3">
                    {activeQuestion.domain} · {activeQuestion.skill}
                  </div>

                  {/* Question Prompt */}
                  <div
                    className={`${
                      zoomLevel === 'compact'
                        ? 'text-[14.5px] sm:text-[15.5px] mb-5'
                        : zoomLevel === 'standard'
                        ? 'text-[15.5px] sm:text-[16.5px] mb-6'
                        : 'text-[17px] sm:text-[18px] mb-7'
                    } font-medium text-slate-950 dark:text-white leading-relaxed`}
                  >
                    {activeQuestion.questionText}
                  </div>

                  {/* Answer Choices (Bluebook crisp rectangular rows) */}
                  {activeQuestion.responseType === 'MCQ' && activeQuestion.choices ? (
                    <div className="space-y-3">
                      {activeQuestion.choices.map((choiceText, index) => {
                        const letter = ['A', 'B', 'C', 'D'][index];
                        const isSelected = responses[activeQuestion.id]?.studentAnswer === letter;
                        const isEliminated = activeEliminated.includes(letter);

                        return (
                          <div key={letter} className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleAnswerSelect(letter)}
                              className={`flex-1 rounded-lg border-[1.5px] px-3.5 sm:px-4 py-3 text-left flex items-start gap-3 transition-colors cursor-pointer ${
                                isSelected
                                  ? 'border-blue-700 dark:border-blue-500 bg-blue-50/70 dark:bg-blue-500/15 text-slate-950 dark:text-white'
                                  : isEliminated
                                  ? 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 text-slate-400 dark:text-slate-500'
                                  : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-blue-600 dark:hover:border-blue-500 text-slate-900 dark:text-slate-100'
                              }`}
                            >
                              <span
                                className={`w-6 h-6 rounded-full border-[1.5px] text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 transition-colors font-mono-num ${
                                  isSelected
                                    ? 'bg-blue-700 dark:bg-blue-600 border-blue-700 dark:border-blue-600 text-white'
                                    : isEliminated
                                    ? 'border-slate-300 dark:border-slate-700 text-slate-400 line-through'
                                    : 'border-slate-700 dark:border-slate-400 text-slate-900 dark:text-slate-100'
                                }`}
                              >
                                {letter}
                              </span>
                              <span
                                className={`flex-1 leading-snug ${
                                  zoomLevel === 'compact'
                                    ? 'text-[13.5px] sm:text-[14.5px]'
                                    : zoomLevel === 'standard'
                                    ? 'text-[14.5px] sm:text-[15.5px]'
                                    : 'text-[16px] sm:text-[17px]'
                                } ${isEliminated ? 'line-through opacity-60' : ''}`}
                              >
                                {choiceText.replace(/^[A-D]\)\s*/, '')}
                              </span>
                            </button>

                            {eliminatorMode && (
                              <button
                                type="button"
                                onClick={() => handleToggleEliminate(activeQuestion.id, letter)}
                                className={`w-8 h-8 rounded-full border text-[11px] font-bold flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                                  isEliminated
                                    ? 'border-slate-900 dark:border-blue-500 bg-slate-900 dark:bg-blue-600 text-white'
                                    : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                                }`}
                                title={isEliminated ? `Undo eliminate ${letter}` : `Eliminate ${letter}`}
                              >
                                {isEliminated ? '↺' : <Strikethrough className="w-3.5 h-3.5" />}
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    /* Student-Produced Response (SPR) Input */
                    <div className="space-y-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg p-4">
                      <label className="block text-xs font-bold text-slate-800 dark:text-slate-200">
                        Student-Produced Response (Enter a fraction, decimal, or integer):
                      </label>
                      <input
                        type="text"
                        value={responses[activeQuestion.id]?.studentAnswer || ''}
                        onChange={(e) => handleAnswerSelect(e.target.value)}
                        placeholder="e.g. 123.75 or 7/2"
                        className="w-full max-w-xs bg-white dark:bg-slate-950 border-[1.5px] border-slate-400 dark:border-slate-600 rounded-md px-3.5 py-2.5 text-base text-slate-950 dark:text-white font-mono-num font-bold focus:border-blue-700 focus:ring-2 focus:ring-blue-500/20 focus:outline-none"
                      />
                    </div>
                  )}
                </motion.div>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Signature Bluebook Dashed Bottom Border */}
      <div className="bluebook-divider shrink-0" />

      {/* Authentic Bluebook Bottom Footer Bar */}
      <footer className="h-14 sm:h-16 bg-white dark:bg-slate-900 px-3 sm:px-6 flex items-center justify-between shrink-0 z-30 gap-2">
        {/* Left: Student / Platform label */}
        <div className="hidden sm:flex items-center flex-1 min-w-0">
          <span className="text-xs md:text-sm font-bold text-slate-900 dark:text-white truncate">
            Uni Route SAT
          </span>
        </div>

        {/* Center: Signature Dark Question Navigator Button */}
        <div className="flex items-center justify-start sm:justify-center flex-1 sm:flex-initial">
          <button
            onClick={() => setIsGridOpen(true)}
            className="px-3.5 sm:px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-700 text-white text-xs sm:text-[13px] font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap font-mono-num"
          >
            <span>
              Question {activeQuestionIndex + 1} of {moduleQuestions.length}
            </span>
            <ChevronUp className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Right: Bluebook Back & Next Pill Buttons */}
        <div className="flex items-center justify-end gap-2 sm:flex-1">
          <button
            onClick={() => setActiveQuestionIndex((prev) => Math.max(0, prev - 1))}
            disabled={activeQuestionIndex === 0}
            className="px-4 sm:px-5 py-2 rounded-full border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-35 disabled:pointer-events-none text-blue-700 dark:text-blue-400 text-xs sm:text-sm font-bold cursor-pointer transition-colors"
          >
            Back
          </button>

          {activeQuestionIndex < moduleQuestions.length - 1 ? (
            <button
              onClick={() =>
                setActiveQuestionIndex((prev) => Math.min(moduleQuestions.length - 1, prev + 1))
              }
              className="px-5 sm:px-7 py-2 rounded-full bg-blue-700 hover:bg-blue-800 text-white text-xs sm:text-sm font-bold cursor-pointer transition-colors"
            >
              Next
            </button>
          ) : (
            <button
              onClick={() => setIsSubmitModalOpen(true)}
              className="px-5 sm:px-6 py-2 rounded-full bg-blue-700 hover:bg-blue-800 text-white text-xs sm:text-sm font-bold cursor-pointer transition-colors whitespace-nowrap"
            >
              Review &amp; Submit
            </button>
          )}
        </div>
      </footer>

      {/* Save & Exit Confirmation Modal */}
      <AnimatePresence>
        {isExitConfirmModalOpen && (
          <div className="fixed inset-0 z-50 bg-slate-950/45 backdrop-blur-xs flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-sm w-full p-6 text-center space-y-4 shadow-2xl text-slate-900 dark:text-slate-100"
            >
              <div className="w-11 h-11 rounded-xl bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-400 border border-blue-200 dark:border-blue-500/25 flex items-center justify-center mx-auto">
                <Save className="w-5 h-5" />
              </div>

              <div>
                <h3 className="text-base font-bold text-slate-950 dark:text-white mb-1">
                  Save Progress &amp; Exit?
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  Your current module, answered questions, and timer are automatically saved so you can resume anytime.
                </p>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  onClick={() => setIsExitConfirmModalOpen(false)}
                  className="flex-1 py-2.5 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold text-xs transition-colors cursor-pointer"
                >
                  Keep Testing
                </button>
                <button
                  onClick={onExit}
                  className="flex-1 py-2.5 rounded-full bg-blue-700 hover:bg-blue-800 text-white font-bold text-xs transition-colors cursor-pointer"
                >
                  Save &amp; Exit
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Authentic Bluebook Question Navigator Popover */}
      <AnimatePresence>
        {isGridOpen && (
          <div
            className="fixed inset-0 z-50 bg-slate-950/35 flex items-end sm:items-center justify-center p-3 sm:p-4"
            onClick={() => setIsGridOpen(false)}
          >
            <motion.div
              initial={{ y: 12, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 12, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl max-w-md w-full p-5 sm:p-6 space-y-4 shadow-2xl text-slate-900 dark:text-slate-100 mb-14 sm:mb-0"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-slate-950 dark:text-white leading-snug">
                    {moduleDisplayTitle}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-mono-num">
                    {answeredInModuleCount} of {moduleQuestions.length} answered · {flaggedInModuleCount} marked
                  </p>
                </div>
                <button
                  onClick={() => setIsGridOpen(false)}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Legend */}
              <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 py-2 border-y border-slate-200 dark:border-slate-800 text-[11px] font-medium text-slate-600 dark:text-slate-400">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-slate-800 dark:text-slate-200" />
                  Current
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3.5 h-3.5 rounded-[3px] border border-dashed border-slate-500 dark:border-slate-400 inline-block" />
                  Unanswered
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3.5 h-3.5 rounded-[3px] bg-blue-700 inline-block" />
                  Answered
                </span>
                <span className="inline-flex items-center gap-1">
                  <Bookmark className="w-3.5 h-3.5 fill-rose-600 text-rose-600" />
                  For Review
                </span>
              </div>

              {/* Question Number Grid */}
              <div className="grid grid-cols-6 sm:grid-cols-8 gap-2 max-h-[45vh] overflow-y-auto p-1">
                {moduleQuestions.map((q, idx) => {
                  const resp = responses[q.id];
                  const isAnswered = !!resp?.studentAnswer?.trim();
                  const isFlagged = !!resp?.flaggedForReview;
                  const isCurrent = idx === activeQuestionIndex;

                  return (
                    <button
                      key={q.id}
                      onClick={() => {
                        setActiveQuestionIndex(idx);
                        setIsGridOpen(false);
                      }}
                      className={`h-9 rounded-[4px] font-bold text-xs flex items-center justify-center relative cursor-pointer transition-colors font-mono-num ${
                        isCurrent
                          ? 'ring-2 ring-slate-900 dark:ring-white ring-offset-1 dark:ring-offset-slate-900 '
                          : ''
                      }${
                        isAnswered
                          ? 'bg-blue-700 text-white border border-blue-700 hover:bg-blue-800'
                          : 'bg-white dark:bg-slate-950 text-blue-700 dark:text-blue-400 border border-dashed border-slate-400 dark:border-slate-600 hover:border-blue-600'
                      }`}
                    >
                      {idx + 1}
                      {isFlagged && (
                        <Bookmark className="w-3 h-3 fill-rose-600 text-rose-600 absolute -top-1.5 -right-1" />
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="flex justify-center pt-1">
                <button
                  onClick={() => {
                    setIsGridOpen(false);
                    setIsSubmitModalOpen(true);
                  }}
                  className="px-6 py-2 rounded-full border-[1.5px] border-blue-700 dark:border-blue-500 text-blue-700 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-500/10 text-xs font-bold cursor-pointer transition-colors"
                >
                  Go to Review &amp; Submit
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Embedded Math Calculator Modal */}
      <AnimatePresence>
        {isCalculatorOpen && (
          <SatCalculatorView onClose={() => setIsCalculatorOpen(false)} />
        )}
      </AnimatePresence>

      {/* Formula Reference Sheet Modal */}
      <AnimatePresence>
        {isFormulaSheetOpen && (
          <div className="fixed inset-0 z-50 bg-slate-950/45 backdrop-blur-xs flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl max-h-[80vh] overflow-y-auto text-slate-900 dark:text-slate-100"
            >
              <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
                <h3 className="text-sm font-bold text-slate-950 dark:text-white flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  <span>SAT Math Reference Sheet</span>
                </h3>
                <button
                  onClick={() => setIsFormulaSheetOpen(false)}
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
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Submit Confirmation Modal */}
      <AnimatePresence>
        {isSubmitModalOpen && (
          <div className="fixed inset-0 z-50 bg-slate-950/45 backdrop-blur-xs flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-sm w-full p-6 text-center space-y-4 shadow-2xl text-slate-900 dark:text-slate-100"
            >
              <div className="w-11 h-11 rounded-xl bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-400 border border-blue-200 dark:border-blue-500/25 flex items-center justify-center mx-auto">
                <AlertCircle className="w-5 h-5" />
              </div>

              <div>
                <h3 className="text-base font-bold text-slate-950 dark:text-white mb-1">
                  Submit {currentModule}?
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed font-mono-num">
                  You have answered {answeredInModuleCount} of {moduleQuestions.length} questions in this module
                  {flaggedInModuleCount > 0 ? ` (${flaggedInModuleCount} marked for review)` : ''}.
                </p>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  onClick={() => setIsSubmitModalOpen(false)}
                  className="flex-1 py-2.5 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold text-xs transition-colors cursor-pointer"
                >
                  Return to Test
                </button>
                <button
                  onClick={handleConfirmSubmitModule}
                  className="flex-1 py-2.5 rounded-full bg-blue-700 hover:bg-blue-800 text-white font-bold text-xs transition-colors cursor-pointer"
                >
                  Submit Module
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(sessionContent, document.body) : sessionContent;
};
