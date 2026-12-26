import React from 'react';

interface FooterProps {
  onNavigateSat?: () => void;
  onNavigateGovernment?: () => void;
  onNavigateBestMatch?: () => void;
  onNavigateCatalog?: () => void;
  onNavigatePakistani?: () => void;
}

export const Footer: React.FC<FooterProps> = ({
  onNavigateSat,
  onNavigateGovernment,
  onNavigateBestMatch,
  onNavigateCatalog,
  onNavigatePakistani,
}) => {
  return (
    <footer
      id="app-footer"
      className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-600 dark:text-slate-400 text-xs py-12"
    >
      <div className="max-w-5xl mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-8 mb-10">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-slate-950 dark:bg-white text-white dark:text-slate-950 font-extrabold text-sm flex items-center justify-center">
                U
              </div>
              <span className="font-extrabold text-base tracking-tight text-slate-950 dark:text-white">
                Uni Route
              </span>
            </div>
            <p className="text-slate-500 dark:text-slate-400 leading-relaxed text-xs max-w-xs">
              Prepare for the Digital SAT, explore government scholarships, and discover universities that match your goals and budget.
            </p>
          </div>

          <div>
            <h4 className="font-bold text-slate-900 dark:text-white mb-3 text-xs">
              Explore
            </h4>
            <ul className="space-y-2 font-medium">
              <li>
                <button
                  type="button"
                  onClick={onNavigateSat}
                  className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer"
                >
                  Prepare for SAT
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onNavigateGovernment}
                  className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer"
                >
                  Government Scholarships
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onNavigateBestMatch}
                  className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer"
                >
                  Find Your Best Match
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-bold text-slate-900 dark:text-white mb-3 text-xs">
              Directories
            </h4>
            <ul className="space-y-2 font-medium">
              <li>
                <button
                  type="button"
                  onClick={onNavigateCatalog}
                  className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer"
                >
                  University Catalog
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onNavigatePakistani}
                  className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer"
                >
                  Pakistani Scholarships
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-6 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
          <p>© {new Date().getFullYear()} Uni Route. All rights reserved.</p>
          <p>Global Admissions, SAT Prep & Scholarships</p>
        </div>
      </div>
    </footer>
  );
};
