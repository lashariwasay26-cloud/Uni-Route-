import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Building2, Landmark, ArrowLeft, ArrowRight } from 'lucide-react';
import { UniversityListView } from './UniversityListView';
import { GovernmentTrackView } from './GovernmentTrackView';
import { prefetchScholarshipData } from '../lib/supabase';

interface ScholarshipPageProps {
  onBackToHome: () => void;
  user?: { email: string; id: string } | null;
  onRequestAuth?: (pendingAction?: any, message?: string) => void;
  initialSubView?: 'selection' | 'university' | 'government';
  pendingUniId?: string;
  pendingScholarshipId?: string;
}

export const ScholarshipPage: React.FC<ScholarshipPageProps> = ({
  onBackToHome,
  user = null,
  onRequestAuth,
  initialSubView = 'selection',
  pendingUniId,
  pendingScholarshipId,
}) => {
  const [subView, setSubView] = useState<'selection' | 'university' | 'government'>(initialSubView);

  useEffect(() => {
    if (initialSubView) setSubView(initialSubView);
  }, [initialSubView]);

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    prefetchScholarshipData().catch(() => {});
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [subView]);

  return (
    <div className="relative overflow-x-clip">
      <AnimatePresence mode="wait" initial={false}>
        {subView === 'selection' && (
          <motion.div
            key="selection"
            initial={{ opacity: 0, x: -32 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20, transition: { duration: 0.14, ease: 'easeIn' } }}
            transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="py-4 sm:py-8 max-w-4xl mx-auto px-2 sm:px-4">
              {/* Top Navigation Row */}
              <div className="flex items-center justify-between mb-5 sm:mb-8">
                <button
                  onClick={onBackToHome}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 hover:text-blue-600 dark:hover:text-blue-400 hover:border-blue-300 dark:hover:border-blue-700 transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back to Homepage</span>
                </button>

                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Scholarship Tracks
                </span>
              </div>

              {/* Page Header */}
              <div className="text-center max-w-xl mx-auto mb-6 sm:mb-10">
                <h1 className="text-2xl sm:text-4xl font-extrabold text-slate-950 dark:text-white tracking-tight leading-tight text-balance">
                  Choose Your Track
                </h1>
                <p className="mt-2 text-slate-600 dark:text-slate-400 text-sm sm:text-base leading-relaxed">
                  Select between university-specific admissions and aid or government-sponsored scholarship programs.
                </p>
              </div>

              {/* 2 Unified Track Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6 max-w-4xl mx-auto">
                <button
                  type="button"
                  onClick={() => setSubView('university')}
                  className="text-left bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-8 hover:border-blue-500 dark:hover:border-blue-500 hover:shadow-md cursor-pointer transition-all duration-200 flex flex-col justify-between min-h-0 sm:min-h-[300px] group"
                >
                  <div>
                    <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-blue-50 dark:bg-blue-950/60 border border-blue-200/80 dark:border-blue-800/70 text-blue-700 dark:text-blue-400 flex items-center justify-center mb-5 transition-colors group-hover:bg-blue-600 group-hover:border-blue-600 group-hover:text-white">
                      <Building2 className="w-5 h-5 sm:w-6 sm:h-6" />
                    </div>
                    <p className="text-xs font-semibold text-blue-700 dark:text-blue-400 mb-1.5">
                      Institutional Admissions
                    </p>
                    <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-950 dark:text-white mb-2.5">
                      University Track
                    </h2>
                    <p className="text-slate-600 dark:text-slate-400 text-xs sm:text-sm leading-relaxed">
                      Compare worldwide universities, explore degree requirements, find institutional merit scholarships, and review admission criteria.
                    </p>
                  </div>

                  <div className="pt-5 mt-6 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200 group-hover:text-blue-700 dark:group-hover:text-blue-400 transition-colors">
                    <span>Explore Universities</span>
                    <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1 text-blue-600 dark:text-blue-400" />
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setSubView('government')}
                  className="text-left bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-8 hover:border-blue-500 dark:hover:border-blue-500 hover:shadow-md cursor-pointer transition-all duration-200 flex flex-col justify-between min-h-0 sm:min-h-[300px] group"
                >
                  <div>
                    <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-blue-50 dark:bg-blue-950/60 border border-blue-200/80 dark:border-blue-800/70 text-blue-700 dark:text-blue-400 flex items-center justify-center mb-5 transition-colors group-hover:bg-blue-600 group-hover:border-blue-600 group-hover:text-white">
                      <Landmark className="w-5 h-5 sm:w-6 sm:h-6" />
                    </div>
                    <p className="text-xs font-semibold text-blue-700 dark:text-blue-400 mb-1.5">
                      State & National Funding
                    </p>
                    <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-950 dark:text-white mb-2.5">
                      Government Track
                    </h2>
                    <p className="text-slate-600 dark:text-slate-400 text-xs sm:text-sm leading-relaxed">
                      Explore official government scholarships, national grants, fully funded bilateral sponsorships, and public higher education funding.
                    </p>
                  </div>

                  <div className="pt-5 mt-6 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200 group-hover:text-blue-700 dark:group-hover:text-blue-400 transition-colors">
                    <span>Explore Government Grants</span>
                    <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1 text-blue-600 dark:text-blue-400" />
                  </div>
                </button>
              </div>
            </div>
          </motion.div>
        )}

        {subView === 'university' && (
          <motion.div
            key="university"
            initial={{ opacity: 0, x: -32 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20, transition: { duration: 0.14, ease: 'easeIn' } }}
            transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
          >
            <UniversityListView
              onBackToTracks={onBackToHome}
              user={user}
              onRequestAuth={onRequestAuth}
              pendingUniId={pendingUniId}
            />
          </motion.div>
        )}

        {subView === 'government' && (
          <motion.div
            key="government"
            initial={{ opacity: 0, x: -32 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20, transition: { duration: 0.14, ease: 'easeIn' } }}
            transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
          >
            <GovernmentTrackView
              onBackToTracks={onBackToHome}
              user={user}
              onRequestAuth={onRequestAuth}
              pendingScholarshipId={pendingScholarshipId}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
