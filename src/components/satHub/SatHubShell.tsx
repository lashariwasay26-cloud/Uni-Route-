import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import {
  LayoutGrid,
  HelpCircle,
  ClipboardCheck,
  FileWarning,
  BookOpen,
  BookA,
  Sigma,
  TrendingUp,
  Calculator,
  Sparkles,
  Moon,
  Sun,
  Menu,
  X,
  ArrowLeft,
  UserCheck,
} from 'lucide-react';
import {
  applyDarkModePreference,
  getErrorNotebookEntries,
  initDarkModeFromStorage,
  SAT_HUB_UPDATED_EVENT,
} from '../../data/satHub/satHubStorage';
import {
  collectAvailableBankQuestions,
  getPrefetchStatus,
  prefetchAllSatQuestionSources,
  SatBankPrefetchStatus,
  UnifiedSatQuestion,
} from '../../data/satHub/satQuestionBank';
import { SatDashboardView, SatHubTabId } from './SatDashboardView';
import { SatQuestionBankView } from './SatQuestionBankView';
import { SatPracticeTestsView } from './SatPracticeTestsView';
import { SatErrorNotebookView } from './SatErrorNotebookView';
import { SatStudyTheoryView, StudyTheorySection } from './SatStudyTheoryView';
import { SatVocabularyView } from './SatVocabularyView';
import { SatFormulaSheetView } from './SatFormulaSheetView';
import { SatMetricsView } from './SatMetricsView';
import { SatScoreCalculatorView } from './SatScoreCalculatorView';
import { SatAiStudyPlanView } from './SatAiStudyPlanView';

interface SatHubShellProps {
  initialTab?: SatHubTabId;
  initialTheorySection?: StudyTheorySection;
  onBackToHome: () => void;
  user?: { email: string; id: string } | null;
  onOpenAuth?: (message?: string) => void;
}

export const SatHubShell: React.FC<SatHubShellProps> = ({
  initialTab = 'dashboard',
  initialTheorySection = 'reading',
  onBackToHome,
  user = null,
  onOpenAuth,
}) => {
  const [activeTab, setActiveTab] = useState<SatHubTabId>(initialTab);
  const [theorySection, setTheorySection] = useState<StudyTheorySection>(initialTheorySection);
  const [qbankFilter, setQbankFilter] = useState<{ section?: string; domain?: string } | null>(null);
  const [isDark, setIsDark] = useState<boolean>(() => initDarkModeFromStorage());
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [bankQuestions, setBankQuestions] = useState<UnifiedSatQuestion[]>(() =>
    collectAvailableBankQuestions()
  );
  const [prefetchStatus, setPrefetchStatus] = useState<SatBankPrefetchStatus>(() =>
    getPrefetchStatus()
  );
  const [pendingErrorsCount, setPendingErrorsCount] = useState<number>(
    () => getErrorNotebookEntries().filter((e) => e.status === 'To review').length
  );

  // Sync external tab prop updates
  useEffect(() => {
    if (initialTab) setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (initialTheorySection) setTheorySection(initialTheorySection);
  }, [initialTheorySection]);

  // Background prefetch of Supabase Reading, Writing, Math chapters + Drills
  useEffect(() => {
    let active = true;
    prefetchAllSatQuestionSources(() => {
      if (active) {
        setBankQuestions(collectAvailableBankQuestions());
        setPrefetchStatus(getPrefetchStatus());
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const handleRetrySync = () => {
    prefetchAllSatQuestionSources(() => {
      setBankQuestions(collectAvailableBankQuestions());
      setPrefetchStatus(getPrefetchStatus());
    }, true);
  };

  // Listen for error notebook & storage updates
  useEffect(() => {
    const sync = () => {
      setPendingErrorsCount(
        getErrorNotebookEntries().filter((e) => e.status === 'To review').length
      );
    };
    window.addEventListener(SAT_HUB_UPDATED_EVENT, sync);
    return () => window.removeEventListener(SAT_HUB_UPDATED_EVENT, sync);
  }, []);

  // Close mobile sidebar drawer on Escape key
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileMenuOpen]);

  const handleToggleDark = () => {
    const next = !isDark;
    setIsDark(next);
    applyDarkModePreference(next);
  };

  const navigateTab = (tab: SatHubTabId, filter?: { section?: string; domain?: string }) => {
    if (tab === 'question-bank' && filter) {
      setQbankFilter(filter);
    }
    setActiveTab(tab);
    setMobileMenuOpen(false);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    }
  };

  const navSections: {
    groupLabel?: string;
    items: {
      id: SatHubTabId;
      label: string;
      icon: React.ReactNode;
      badge?: number;
    }[];
  }[] = [
    {
      items: [
        { id: 'dashboard', label: 'Dashboard', icon: <LayoutGrid className="w-4 h-4" /> },
      ],
    },
    {
      groupLabel: 'Practice',
      items: [
        { id: 'question-bank', label: 'Question Bank', icon: <HelpCircle className="w-4 h-4" /> },
        { id: 'practice-tests', label: 'Practice Tests', icon: <ClipboardCheck className="w-4 h-4" /> },
        {
          id: 'error-notebook',
          label: 'Error Notebook',
          icon: <FileWarning className="w-4 h-4" />,
          badge: pendingErrorsCount > 0 ? pendingErrorsCount : undefined,
        },
      ],
    },
    {
      groupLabel: 'Study',
      items: [
        { id: 'study-theory', label: 'Study & Theory', icon: <BookOpen className="w-4 h-4" /> },
        { id: 'vocabulary', label: 'Vocabulary', icon: <BookA className="w-4 h-4" /> },
        { id: 'formula-sheet', label: 'Formula Sheet', icon: <Sigma className="w-4 h-4" /> },
      ],
    },
    {
      groupLabel: 'Progress',
      items: [
        { id: 'metrics', label: 'My Metrics', icon: <TrendingUp className="w-4 h-4" /> },
        { id: 'score-calculator', label: 'Calculate Score', icon: <Calculator className="w-4 h-4" /> },
        { id: 'study-plan', label: 'AI Study Plan', icon: <Sparkles className="w-4 h-4" /> },
      ],
    },
  ];

  const renderSidebarContent = () => (
    <div className="flex flex-col min-h-full justify-between gap-4 py-4 px-3">
      <div className="space-y-4">
        {/* Brand Header */}
        <div className="px-2 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-slate-950 dark:bg-white text-white dark:text-slate-950 font-black text-sm flex items-center justify-center">
              U
            </div>
            <div className="flex items-center gap-1.5">
              <span className="font-extrabold text-base text-slate-950 dark:text-white tracking-tight">
                Uni Route
              </span>
              <span className="px-1.5 py-0.5 rounded-md bg-slate-950 dark:bg-blue-600 text-white text-[10px] font-black tracking-wider">
                SAT
              </span>
            </div>
          </div>

          <button
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white cursor-pointer"
            aria-label="Close navigation menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Back to Uni Route (pinned at top for quick access to Scholarships & Universities) */}
        <button
          onClick={() => {
            setMobileMenuOpen(false);
            onBackToHome();
          }}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 bg-slate-100/90 dark:bg-slate-800/80 hover:bg-slate-200/80 dark:hover:bg-slate-700 hover:text-slate-950 dark:hover:text-white cursor-pointer transition-colors"
        >
          <ArrowLeft className="w-4 h-4 shrink-0" />
          <span>Back to Uni Route</span>
        </button>

        {/* Navigation Links */}
        <nav className="space-y-4">
          {navSections.map((group, gIdx) => (
            <div key={gIdx} className="space-y-1">
              {group.groupLabel && (
                <div className="px-3 pt-1 pb-0.5 text-[11px] font-semibold text-slate-400 dark:text-slate-500">
                  {group.groupLabel}
                </div>
              )}
              {group.items.map((item) => {
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => navigateTab(item.id)}
                    className={`w-full flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl text-xs sm:text-[13px] font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                      active
                        ? 'bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-400 font-bold'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-slate-950 dark:hover:text-white'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      {item.icon}
                      <span>{item.label}</span>
                    </span>
                    {item.badge !== undefined && (
                      <span className="text-[11px] font-mono-num font-bold text-slate-500 dark:text-slate-400">
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>
      </div>

      {/* Sidebar Footer: Dark Mode Toggle & Sign In */}
      <div className="space-y-2 pt-4 border-t border-slate-200 dark:border-slate-800">
        <button
          onClick={handleToggleDark}
          className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer transition-colors"
        >
          <span className="flex items-center gap-2.5">
            {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
            <span>{isDark ? 'Light mode' : 'Dark mode'}</span>
          </span>
          <span
            className={`w-9 h-5 rounded-full p-0.5 transition-colors flex items-center ${
              isDark ? 'bg-blue-600 justify-end' : 'bg-slate-300 justify-start'
            }`}
          >
            <span className="w-4 h-4 rounded-full bg-white block" />
          </span>
        </button>

        {!user && onOpenAuth && (
          <button
            onClick={() => {
              setMobileMenuOpen(false);
              onOpenAuth();
            }}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-blue-700 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 cursor-pointer transition-colors"
          >
            <UserCheck className="w-4 h-4" />
            <span>Sign in to sync progress</span>
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#f6f8fc] dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col lg:flex-row">
      {/* Desktop Persistent Sidebar */}
      <aside className="hidden lg:block w-60 shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 sticky top-0 h-screen overflow-y-auto">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Header */}
      <header className="lg:hidden sticky top-0 z-40 h-14 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-slate-950 dark:bg-white text-white dark:text-slate-950 font-black text-sm flex items-center justify-center">
            U
          </div>
          <span className="font-extrabold text-base text-slate-950 dark:text-white tracking-tight">
            Uni Route
          </span>
          <span className="px-1.5 py-0.5 rounded-md bg-slate-950 dark:bg-blue-600 text-white text-[10px] font-black tracking-wider">
            SAT
          </span>
        </div>

        <button
          onClick={() => setMobileMenuOpen(true)}
          className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer"
          aria-label="Open SAT navigation drawer"
        >
          <Menu className="w-5 h-5" />
        </button>
      </header>

      {/* Mobile Slide-Out Drawer (portaled to body so parent transform never stretches it) */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {mobileMenuOpen && (
              <motion.div
                key="sat-drawer-backdrop"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.22, ease: 'easeOut' }}
                onClick={() => setMobileMenuOpen(false)}
                className="lg:hidden fixed inset-0 z-[1000] bg-slate-950/40 backdrop-blur-xs"
              />
            )}
            {mobileMenuOpen && (
              <motion.aside
                key="sat-drawer-panel"
                initial={{ x: '-100%' }}
                animate={{ x: 0 }}
                exit={{ x: '-100%' }}
                transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                className="lg:hidden fixed top-0 left-0 bottom-0 z-[1001] w-72 max-w-[85vw] h-[100dvh] bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 overflow-y-auto shadow-2xl will-change-transform"
              >
                {renderSidebarContent()}
              </motion.aside>
            )}
          </AnimatePresence>,
          document.body
        )}

      {/* Main Content Workspace */}
      <main className="flex-1 min-w-0 px-4 sm:px-6 lg:px-8 py-5 sm:py-7 overflow-x-clip">
        <div className="max-w-6xl mx-auto">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, x: -32 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{
                opacity: 0,
                x: 20,
                transition: { duration: 0.14, ease: 'easeIn' },
              }}
              transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
              className="w-full"
            >
              {activeTab === 'dashboard' && (
                <SatDashboardView
                  bankQuestions={bankQuestions}
                  user={user}
                  onNavigateTab={(t) => navigateTab(t)}
                />
              )}

              {activeTab === 'question-bank' && (
                <SatQuestionBankView
                  bankQuestions={bankQuestions}
                  prefetchStatus={prefetchStatus}
                  onRetrySync={handleRetrySync}
                  initialFilter={qbankFilter}
                  onOpenStudyTheory={(section) => {
                    setTheorySection(section);
                    navigateTab('study-theory');
                  }}
                />
              )}

              {activeTab === 'practice-tests' && (
                <SatPracticeTestsView
                  onOpenErrorNotebook={() => navigateTab('error-notebook')}
                />
              )}

              {activeTab === 'error-notebook' && (
                <SatErrorNotebookView
                  onOpenQuestionBank={() => navigateTab('question-bank')}
                />
              )}

              {activeTab === 'study-theory' && (
                <SatStudyTheoryView
                  initialSection={theorySection}
                  user={user}
                  onOpenAuth={onOpenAuth}
                  onOpenQuestionBank={(filter) => navigateTab('question-bank', filter)}
                />
              )}

              {activeTab === 'vocabulary' && <SatVocabularyView />}

              {activeTab === 'formula-sheet' && <SatFormulaSheetView />}

              {activeTab === 'metrics' && (
                <SatMetricsView
                  bankQuestions={bankQuestions}
                  onStartPracticeTests={() => navigateTab('practice-tests')}
                />
              )}

              {activeTab === 'score-calculator' && <SatScoreCalculatorView />}

              {activeTab === 'study-plan' && (
                <SatAiStudyPlanView
                  onNavigateTab={(t, filter) => navigateTab(t, filter)}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
};
