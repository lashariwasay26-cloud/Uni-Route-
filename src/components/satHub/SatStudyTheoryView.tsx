import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  BookOpen,
  PenTool,
  Calculator,
  ArrowRight,
  ChevronDown,
  ChevronRight,
  Layers,
  Target,
} from 'lucide-react';
import { SatReadingSectionExplorer } from '../reading/SatReadingSectionExplorer';
import { SatWritingSectionExplorer } from '../writing/SatWritingSectionExplorer';
import { SatMathSectionExplorer } from '../math/SatMathSectionExplorer';
import {
  RW_THEORY_DOMAINS,
  MATH_THEORY_DOMAINS,
  SatTheoryDomain,
  SatTheoryExplorer,
  SatTheoryChapterLink,
} from '../../data/satHub/satTheoryTaxonomy';

export type StudyTheorySection = 'reading' | 'writing' | 'math';

type DirectoryFilter = 'all' | 'rw' | 'math';

interface ActiveChapterState {
  explorer: SatTheoryExplorer;
  chapterId: string;
  domainName: string;
  questionBankDomain: string;
  subdomainName: string;
}

interface SatStudyTheoryViewProps {
  initialSection?: StudyTheorySection;
  user?: { email: string; id: string } | null;
  onOpenAuth?: (message?: string) => void;
  onOpenQuestionBank: (filter?: { section?: string; domain?: string }) => void;
}

function getExplorerMeta(explorer: SatTheoryExplorer) {
  if (explorer === 'reading') {
    return {
      icon: <BookOpen className="w-3.5 h-3.5" />,
      sectionLabel: 'Reading & Writing',
      accentClass: 'text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-500/10 border-blue-200 dark:border-blue-500/25',
    };
  }
  if (explorer === 'writing') {
    return {
      icon: <PenTool className="w-3.5 h-3.5" />,
      sectionLabel: 'Reading & Writing',
      accentClass: 'text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-500/10 border-blue-200 dark:border-blue-500/25',
    };
  }
  return {
    icon: <Calculator className="w-3.5 h-3.5" />,
    sectionLabel: 'Math',
    accentClass: 'text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-500/10 border-blue-200 dark:border-blue-500/25',
  };
}

export const SatStudyTheoryView: React.FC<SatStudyTheoryViewProps> = ({
  initialSection,
  user,
  onOpenAuth,
  onOpenQuestionBank,
}) => {
  const [directoryFilter, setDirectoryFilter] = useState<DirectoryFilter>(() => {
    if (initialSection === 'math') return 'math';
    if (initialSection === 'reading' || initialSection === 'writing') return 'rw';
    return 'all';
  });
  const [activeChapter, setActiveChapter] = useState<ActiveChapterState | null>(null);
  const [expandedDomainIds, setExpandedDomainIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (initialSection === 'math') {
      setDirectoryFilter('math');
    } else if (initialSection === 'reading' || initialSection === 'writing') {
      setDirectoryFilter('rw');
    }
    setActiveChapter(null);
  }, [initialSection]);

  const visibleDomains: SatTheoryDomain[] = useMemo(() => {
    if (directoryFilter === 'rw') return RW_THEORY_DOMAINS;
    if (directoryFilter === 'math') return MATH_THEORY_DOMAINS;
    return [...RW_THEORY_DOMAINS, ...MATH_THEORY_DOMAINS];
  }, [directoryFilter]);

  const toggleDomain = (domainId: string) => {
    setExpandedDomainIds((prev) => ({
      ...prev,
      [domainId]: !prev[domainId],
    }));
  };

  const openChapter = (
    domain: SatTheoryDomain,
    subdomainName: string,
    chapter: SatTheoryChapterLink
  ) => {
    setActiveChapter({
      explorer: chapter.explorer,
      chapterId: chapter.chapterId,
      domainName: domain.name,
      questionBankDomain: domain.questionBankDomain,
      subdomainName,
    });
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  };

  const handleBackToDirectory = () => {
    setActiveChapter(null);
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  };

  const filterTabs: { id: DirectoryFilter; label: string; count: string; icon: React.ReactNode }[] = [
    {
      id: 'all',
      label: 'All SAT Domains',
      count: '24 Chs',
      icon: <Layers className="w-3.5 h-3.5" />,
    },
    {
      id: 'rw',
      label: 'Reading & Writing',
      count: '13 Chs',
      icon: <BookOpen className="w-3.5 h-3.5" />,
    },
    {
      id: 'math',
      label: 'Math',
      count: '11 Chs',
      icon: <Calculator className="w-3.5 h-3.5" />,
    },
  ];

  const qbFilter = activeChapter
    ? activeChapter.questionBankDomain && activeChapter.questionBankDomain !== 'all'
      ? {
          section: activeChapter.explorer === 'math' ? 'Math' : 'Reading & Writing',
          domain: activeChapter.questionBankDomain,
        }
      : {
          section: activeChapter.explorer === 'math' ? 'Math' : 'Reading & Writing',
        }
    : undefined;

  return (
    <AnimatePresence mode="wait" initial={false}>
      {activeChapter ? (
        <motion.div
          key={`chapter-${activeChapter.explorer}-${activeChapter.chapterId}`}
          initial={{ opacity: 0, x: -32 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: 20, transition: { duration: 0.14, ease: 'easeIn' } }}
          transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
          className="space-y-4 pb-12"
        >
          {/* Domain / Subdomain breadcrumb context */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-3">
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <button
                onClick={handleBackToDirectory}
                className="font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
              >
                Study &amp; Theory
              </button>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
              <span className="font-semibold text-slate-700 dark:text-slate-200">
                {activeChapter.domainName}
              </span>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
              <span className="text-slate-500 dark:text-slate-400">
                {activeChapter.subdomainName}
              </span>
            </div>

            <button
              onClick={() => onOpenQuestionBank(qbFilter)}
              className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 self-start sm:self-auto"
            >
              <Target className="w-3.5 h-3.5" />
              <span>Practice Domain</span>
            </button>
          </div>

          {/* Live Supabase Chapter Explorer */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 sm:p-6">
            {activeChapter.explorer === 'reading' && (
              <SatReadingSectionExplorer
                user={user}
                onOpenAuth={onOpenAuth}
                mode="theory-only"
                initialChapterId={activeChapter.chapterId}
                onBackToDirectory={handleBackToDirectory}
                backLabel="Back to SAT Domains"
                onOpenQuestionBank={() => onOpenQuestionBank(qbFilter)}
              />
            )}

            {activeChapter.explorer === 'writing' && (
              <SatWritingSectionExplorer
                user={user}
                onOpenAuth={onOpenAuth}
                mode="theory-only"
                initialChapterId={activeChapter.chapterId}
                onBackToDirectory={handleBackToDirectory}
                backLabel="Back to SAT Domains"
                onOpenQuestionBank={() => onOpenQuestionBank(qbFilter)}
              />
            )}

            {activeChapter.explorer === 'math' && (
              <SatMathSectionExplorer
                user={user}
                onOpenAuth={onOpenAuth}
                mode="theory-only"
                initialChapterId={activeChapter.chapterId}
                onBackToDirectory={handleBackToDirectory}
                backLabel="Back to SAT Domains"
                onOpenQuestionBank={() => onOpenQuestionBank(qbFilter)}
              />
            )}
          </div>
        </motion.div>
      ) : (
        <motion.div
          key="theory-directory"
          initial={{ opacity: 0, x: -32 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: 20, transition: { duration: 0.14, ease: 'easeIn' } }}
          transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
          className="space-y-6 pb-12"
        >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-950 dark:text-white tracking-tight">
            Study &amp; Theory
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            All 24 chapters organized by official Digital SAT domains and subdomains.
          </p>
        </div>

        <button
          onClick={() =>
            onOpenQuestionBank(
              directoryFilter === 'math'
                ? { section: 'Math' }
                : directoryFilter === 'rw'
                ? { section: 'Reading & Writing' }
                : undefined
            )
          }
          className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-colors cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <span>Switch to Question Bank</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Section Filter Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="inline-flex items-center gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-x-auto max-w-full">
          {filterTabs.map((tab) => {
            const isActive = directoryFilter === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setDirectoryFilter(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  isActive
                    ? 'bg-white dark:bg-blue-600 text-slate-950 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
                <span
                  className={`font-mono-num text-[10px] px-1.5 py-0.5 rounded-md ${
                    isActive
                      ? 'bg-slate-100 dark:bg-blue-500/40 text-slate-700 dark:text-blue-50'
                      : 'text-slate-500 dark:text-slate-500'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
          <button
            onClick={() => {
              const next: Record<string, boolean> = {};
              visibleDomains.forEach((d) => {
                next[d.id] = true;
              });
              setExpandedDomainIds((prev) => ({ ...prev, ...next }));
            }}
            className="font-semibold hover:text-blue-600 dark:hover:text-blue-400 cursor-pointer transition-colors"
          >
            Expand all
          </button>
          <span className="text-slate-300 dark:text-slate-700">·</span>
          <button
            onClick={() => {
              const next: Record<string, boolean> = {};
              visibleDomains.forEach((d) => {
                next[d.id] = false;
              });
              setExpandedDomainIds((prev) => ({ ...prev, ...next }));
            }}
            className="font-semibold hover:text-blue-600 dark:hover:text-blue-400 cursor-pointer transition-colors"
          >
            Collapse all
          </button>
        </div>
      </div>

      {/* Sectioned Domain Lists */}
      <div className="space-y-8">
        {(directoryFilter === 'all' || directoryFilter === 'rw') && (
          <section className="space-y-3">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2">
              <div className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-900 dark:text-white">
                  Reading &amp; Writing Domains
                </h2>
              </div>
              <span className="text-xs font-mono-num text-slate-500 dark:text-slate-400">
                4 official domains · 13 chapters
              </span>
            </div>

            <div className="space-y-3">
              {RW_THEORY_DOMAINS.map((domain) => (
                <DomainAccordionCard
                  key={domain.id}
                  domain={domain}
                  isExpanded={Boolean(expandedDomainIds[domain.id])}
                  onToggle={() => toggleDomain(domain.id)}
                  onOpenChapter={openChapter}
                  onPracticeDomain={() =>
                    onOpenQuestionBank(
                      domain.questionBankDomain === 'all'
                        ? { section: 'Reading & Writing' }
                        : { section: 'Reading & Writing', domain: domain.questionBankDomain }
                    )
                  }
                />
              ))}
            </div>
          </section>
        )}

        {(directoryFilter === 'all' || directoryFilter === 'math') && (
          <section className="space-y-3">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2">
              <div className="flex items-center gap-2">
                <Calculator className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-900 dark:text-white">
                  Math Domains
                </h2>
              </div>
              <span className="text-xs font-mono-num text-slate-500 dark:text-slate-400">
                4 official domains · 11 chapters
              </span>
            </div>

            <div className="space-y-3">
              {MATH_THEORY_DOMAINS.map((domain) => (
                <DomainAccordionCard
                  key={domain.id}
                  domain={domain}
                  isExpanded={Boolean(expandedDomainIds[domain.id])}
                  onToggle={() => toggleDomain(domain.id)}
                  onOpenChapter={openChapter}
                  onPracticeDomain={() =>
                    onOpenQuestionBank({
                      section: 'Math',
                      domain: domain.questionBankDomain,
                    })
                  }
                />
              ))}
            </div>
          </section>
        )}
        </div>
      </motion.div>
      )}
    </AnimatePresence>
  );
};

interface DomainAccordionCardProps {
  domain: SatTheoryDomain;
  isExpanded: boolean;
  onToggle: () => void;
  onOpenChapter: (
    domain: SatTheoryDomain,
    subdomainName: string,
    chapter: SatTheoryChapterLink
  ) => void;
  onPracticeDomain: () => void;
}

const DomainAccordionCard: React.FC<DomainAccordionCardProps> = ({
  domain,
  isExpanded,
  onToggle,
  onOpenChapter,
  onPracticeDomain,
}) => {
  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden transition-colors">
      {/* Domain Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 px-4 sm:px-5 py-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors">
        <button
          onClick={onToggle}
          className="flex-1 text-left flex items-start gap-3 cursor-pointer min-w-0"
        >
          <span className="mt-0.5 w-6 h-6 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-500 dark:text-slate-400 shrink-0">
            {isExpanded ? (
              <ChevronDown className="w-3.5 h-3.5" />
            ) : (
              <ChevronRight className="w-3.5 h-3.5" />
            )}
          </span>
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-extrabold text-slate-950 dark:text-white tracking-tight">
                {domain.name}
              </h3>
              <span className="font-mono-num text-[11px] font-bold text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-500/10 border border-blue-200/80 dark:border-blue-500/25 px-2 py-0.5 rounded-md">
                {domain.examWeight}
              </span>
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                {domain.questionCountHint}
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed max-w-3xl">
              {domain.description}
            </p>
          </div>
        </button>

        <div className="flex items-center gap-2 pl-9 sm:pl-0 shrink-0">
          <span className="text-[11px] font-mono-num font-semibold text-slate-500 dark:text-slate-400 mr-1">
            {domain.subdomains.length} {domain.subdomains.length === 1 ? 'skill' : 'skills'}
          </span>
          <button
            onClick={onPracticeDomain}
            className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 hover:border-blue-500 dark:hover:border-blue-500 hover:text-blue-600 dark:hover:text-blue-400 text-slate-700 dark:text-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Target className="w-3.5 h-3.5" />
            <span>Practice</span>
          </button>
        </div>
      </div>

      {/* Subdomains List */}
      {isExpanded && (
        <div className="border-t border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800/80 bg-slate-50/50 dark:bg-slate-950/40">
          {domain.subdomains.map((sub) => (
            <div
              key={sub.id}
              className="px-4 sm:px-5 py-3.5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3"
            >
              <div className="min-w-0 sm:pl-9 space-y-0.5">
                <div className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100">
                  {sub.name}
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-snug">
                  {sub.description}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 sm:pl-9 lg:pl-0 lg:justify-end shrink-0">
                {sub.chapters.map((chapter) => {
                  const meta = getExplorerMeta(chapter.explorer);
                  return (
                    <button
                      key={`${sub.id}-${chapter.id}`}
                      onClick={() => onOpenChapter(domain, sub.name, chapter)}
                      className="group text-left px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-blue-500 dark:hover:border-blue-500 transition-colors cursor-pointer flex items-center gap-2.5 max-w-full sm:max-w-[300px]"
                    >
                      <span
                        className={`w-7 h-7 rounded-lg border flex items-center justify-center shrink-0 ${meta.accentClass}`}
                      >
                        {meta.icon}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                          {chapter.chapterLabel}
                        </div>
                        <div className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 truncate transition-colors">
                          {chapter.title}
                        </div>
                      </div>
                      <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-blue-600 dark:group-hover:text-blue-400 shrink-0 transition-colors" />
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
