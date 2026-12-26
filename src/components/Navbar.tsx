import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import { Menu, X, GraduationCap, BookOpen, Home, Compass, Building2, LogOut, User } from 'lucide-react';

interface NavbarProps {
  onNavigateHome?: () => void;
  onNavigateScholarships?: () => void;
  onNavigateGovernmentScholarships?: () => void;
  onNavigateSat?: () => void;
  onNavigateBestMatch?: () => void;
  onNavigateUniversityCatalog?: () => void;
  currentView?: string;
  user?: { email: string; id: string } | null;
  onOpenAuth?: () => void;
  onLogout?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  onNavigateHome,
  onNavigateScholarships,
  onNavigateGovernmentScholarships,
  onNavigateSat,
  onNavigateBestMatch,
  onNavigateUniversityCatalog,
  currentView = 'home',
  user = null,
  onOpenAuth,
  onLogout,
}) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const isHome = currentView === 'home';

  useEffect(() => {
    if (!isMenuOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsMenuOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isMenuOpen]);

  const headerClass = isHome
    ? 'w-full bg-white/80 dark:bg-slate-950/55 backdrop-blur-md border-b border-slate-200/75 dark:border-white/15 text-slate-950 dark:text-white transition-colors duration-300'
    : 'w-full bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 transition-colors duration-300';

  const desktopLinkClass = (active: boolean) => {
    if (isHome) {
      return `text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer py-1 border-b-2 ${
        active
          ? 'text-blue-700 dark:text-white border-blue-600 dark:border-white'
          : 'text-slate-700 dark:text-white/85 border-transparent hover:text-slate-950 dark:hover:text-white hover:border-slate-300 dark:hover:border-white/50'
      }`;
    }
    return `text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer py-1 border-b-2 ${
      active
        ? 'text-blue-700 dark:text-blue-400 border-blue-600 dark:border-blue-400'
        : 'text-slate-600 dark:text-slate-300 border-transparent hover:text-slate-950 dark:hover:text-white'
    }`;
  };

  return (
    <header id="app-navbar" className={headerClass}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand Wordmark */}
        <button
          id="nav-brand-logo"
          type="button"
          onClick={onNavigateHome}
          className="flex items-center gap-2.5 cursor-pointer group shrink-0 whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded-lg"
        >
          <span
            className={`w-8 h-8 rounded-lg font-extrabold text-sm flex items-center justify-center transition-colors ${
              isHome
                ? 'bg-slate-950 dark:bg-white text-white dark:text-slate-950'
                : 'bg-slate-950 dark:bg-white text-white dark:text-slate-950'
            }`}
          >
            U
          </span>
          <span
            className={`font-extrabold text-lg tracking-tight ${
              isHome ? 'text-slate-950 dark:text-white' : 'text-slate-950 dark:text-white'
            }`}
          >
            Uni Route
          </span>
        </button>

        {/* Zone 2: Clean Single-Line Nav Links */}
        <nav className="hidden md:flex items-center gap-7" aria-label="Primary navigation">
          <button type="button" onClick={onNavigateHome} className={desktopLinkClass(isHome)}>
            Home
          </button>
          <button
            type="button"
            onClick={onNavigateSat}
            className={desktopLinkClass(Boolean(currentView?.startsWith('sat')))}
          >
            SAT Prep
          </button>
          <button
            type="button"
            onClick={onNavigateGovernmentScholarships || onNavigateScholarships}
            className={desktopLinkClass(currentView === 'scholarship')}
          >
            Scholarships
          </button>
          <button
            type="button"
            onClick={onNavigateUniversityCatalog}
            className={desktopLinkClass(currentView === 'university-match')}
          >
            Universities
          </button>
        </nav>

        {/* Zone 3: Single Primary Account Action + Mobile Menu Trigger */}
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="hidden md:block">
            {user ? (
              <div
                className={`flex items-center gap-2 pl-3 pr-1.5 py-1 rounded-full border ${
                  isHome
                    ? 'bg-slate-100/80 dark:bg-white/15 border-slate-200 dark:border-white/25 text-slate-900 dark:text-white'
                    : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100'
                }`}
              >
                <span className="text-xs font-semibold truncate max-w-[100px]" title={user.email}>
                  {user.email.split('@')[0]}
                </span>
                <button
                  type="button"
                  onClick={onLogout}
                  className={`p-1 rounded-full transition-colors cursor-pointer ${
                    isHome
                      ? 'text-slate-600 dark:text-white/80 hover:text-rose-600 dark:hover:text-white hover:bg-rose-50 dark:hover:bg-white/20'
                      : 'text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40'
                  }`}
                  title="Sign Out"
                  aria-label="Sign Out"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={onOpenAuth}
                className={`px-5 py-2 rounded-full text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  isHome
                    ? 'bg-blue-600 hover:bg-blue-700 text-white'
                    : 'bg-slate-950 dark:bg-blue-600 hover:bg-slate-800 dark:hover:bg-blue-700 text-white'
                }`}
              >
                Sign In
              </button>
            )}
          </div>

          <button
            id="btn-hamburger-menu"
            type="button"
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            className={`md:hidden w-10 h-10 rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
              isHome
                ? 'bg-white/90 dark:bg-white/15 border border-slate-200 dark:border-white/25 text-slate-800 dark:text-white hover:bg-slate-100 dark:hover:bg-white/25'
                : 'bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100'
            }`}
            aria-label={isMenuOpen ? 'Close menu' : 'Open menu'}
          >
            {isMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu Slide-Out Drawer (portaled to body for crisp fixed positioning) */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {isMenuOpen && (
              <motion.div
                key="nav-drawer-backdrop"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.22, ease: 'easeOut' }}
                onClick={() => setIsMenuOpen(false)}
                className="md:hidden fixed inset-0 z-[1000] bg-slate-950/40 backdrop-blur-xs"
              />
            )}
            {isMenuOpen && (
              <motion.aside
                key="nav-drawer-panel"
                initial={{ x: '-100%' }}
                animate={{ x: 0 }}
                exit={{ x: '-100%' }}
                transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                className="md:hidden fixed top-0 left-0 bottom-0 z-[1001] w-72 max-w-[85vw] h-[100dvh] bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 shadow-2xl overflow-y-auto px-4 py-4 flex flex-col will-change-transform"
              >
                  <div className="flex items-center justify-between pb-4 mb-3 border-b border-slate-200 dark:border-slate-800">
                    <div className="flex items-center gap-2.5">
                      <span className="w-8 h-8 rounded-lg bg-slate-950 dark:bg-white text-white dark:text-slate-950 font-extrabold text-sm flex items-center justify-center">
                        U
                      </span>
                      <span className="font-extrabold text-lg tracking-tight text-slate-950 dark:text-white">
                        Uni Route
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsMenuOpen(false)}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white cursor-pointer"
                      aria-label="Close menu"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  <div className="flex flex-col gap-1.5 text-sm font-semibold">
                    <div className="px-3 py-2.5 mb-2 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700 flex items-center justify-between text-xs gap-2">
                      {user ? (
                        <>
                          <div className="flex items-center gap-2 text-slate-700 dark:text-slate-200 min-w-0">
                            <User className="w-4 h-4 text-slate-500 shrink-0" />
                            <span className="truncate" title={user.email}>
                              {user.email}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setIsMenuOpen(false);
                              onLogout?.();
                            }}
                            className="px-2.5 py-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 font-bold cursor-pointer shrink-0"
                          >
                            Sign Out
                          </button>
                        </>
                      ) : (
                        <>
                          <span className="text-slate-500 dark:text-slate-400">Guest Mode</span>
                          <button
                            type="button"
                            onClick={() => {
                              setIsMenuOpen(false);
                              onOpenAuth?.();
                            }}
                            className="px-3.5 py-1.5 rounded-full bg-blue-600 text-white font-bold cursor-pointer"
                          >
                            Sign In
                          </button>
                        </>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setIsMenuOpen(false);
                        onNavigateHome?.();
                      }}
                      className="text-left px-3 py-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2.5 cursor-pointer"
                    >
                      <Home className="w-4 h-4 text-slate-500" />
                      <span>Home</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsMenuOpen(false);
                        onNavigateSat?.();
                      }}
                      className="text-left px-3 py-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2.5 cursor-pointer"
                    >
                      <BookOpen className="w-4 h-4 text-blue-600" />
                      <span>Prepare for SAT</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsMenuOpen(false);
                        (onNavigateGovernmentScholarships || onNavigateScholarships)?.();
                      }}
                      className="text-left px-3 py-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2.5 cursor-pointer"
                    >
                      <GraduationCap className="w-4 h-4 text-emerald-600" />
                      <span>Government Scholarships</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsMenuOpen(false);
                        onNavigateBestMatch?.();
                      }}
                      className="text-left px-3 py-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2.5 cursor-pointer"
                    >
                      <Compass className="w-4 h-4 text-blue-600" />
                      <span>Find Your Best Match</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsMenuOpen(false);
                        onNavigateUniversityCatalog?.();
                      }}
                      className="text-left px-3 py-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2.5 cursor-pointer"
                    >
                      <Building2 className="w-4 h-4 text-slate-600 dark:text-slate-300" />
                      <span>Open University Catalog</span>
                    </button>
                  </div>
                </motion.aside>
            )}
          </AnimatePresence>,
          document.body
        )}
    </header>
  );
};
