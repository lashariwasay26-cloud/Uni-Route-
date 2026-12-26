import React, { useState, useEffect, Suspense } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Analytics } from '@vercel/analytics/react';
import { SpeedInsights } from '@vercel/speed-insights/react';
import { Navbar } from './components/Navbar';
import { AuthModal } from './components/AuthModal';
import { SignOutConfirmModal } from './components/SignOutConfirmModal';
import { supabase, isSupabaseConfigured, prefetchScholarshipData } from './lib/supabase';
import { syncDrillDataFromSupabase } from './data/satDrills/progressStorage';
import { fetchSavedUniversityIds, loadSatPracticeProgress } from './lib/userStorage';
import { isPublicInternationalUniversity, isPublicGovernmentScholarship } from './config/previewAccess';
import { FloatingIconsGateway } from './components/FloatingIconsGateway';
import { FloatingAssistantBubble } from './components/FloatingAssistantBubble';
import { InteractivePageLoader } from './components/InteractivePageLoader';
import { SatHubTabId } from './components/satHub/SatDashboardView';
import { initDarkModeFromStorage } from './data/satHub/satHubStorage';

// Route-Based Code Splitting (Lazy-loaded Pages)
const ScholarshipPage = React.lazy(() => import('./components/ScholarshipPage').then(module => ({ default: module.ScholarshipPage })));
const UniversityListView = React.lazy(() => import('./components/UniversityListView').then(module => ({ default: module.UniversityListView })));
const UniversityMatchView = React.lazy(() => import('./components/UniversityMatchView').then(module => ({ default: module.UniversityMatchView })));
const SatLandingView = React.lazy(() => import('./components/SatLandingView').then(module => ({ default: module.SatLandingView })));
const SatIntroductionView = React.lazy(() => import('./components/SatIntroductionView').then(module => ({ default: module.SatIntroductionView })));
const SatPreparationHub = React.lazy(() => import('./components/hubs/SatPreparationHub').then(module => ({ default: module.SatPreparationHub })));

const getAppLoaderDetails = (view: string, satCat?: string) => {
  if (view === 'sat-learning') {
    if (satCat === 'reading') {
      return {
        title: 'Loading Reading Section',
        subtitle: 'Assembling passages, comprehension modules, and practice questions...'
      };
    }
    if (satCat === 'writing') {
      return {
        title: 'Loading Writing Section',
        subtitle: 'Loading grammar rules, passage edits, and question banks...'
      };
    }
    if (satCat === 'math') {
      return {
        title: 'Loading Math Section',
        subtitle: 'Loading formulas, interactive graphs, and problem sets...'
      };
    }
    return {
      title: 'Loading SAT Preparation Hub',
      subtitle: 'Initializing SAT practice modules, chapter index, and curriculum roadmap...'
    };
  }
  if (view === 'sat-landing' || view === 'sat-intro') {
    return {
      title: 'Loading SAT Preparation Hub',
      subtitle: 'Initializing SAT practice modules, chapter index, and curriculum roadmap...'
    };
  }
  if (view === 'scholarship') {
    return {
      title: 'Loading Scholarships & Universities',
      subtitle: 'Searching global university financial aid and government scholarship databases...'
    };
  }
  if (view === 'university-match') {
    return {
      title: 'Loading Best Match Finder',
      subtitle: 'Preparing live university catalog for preference matching...'
    };
  }
  if (view === 'pakistani-scholarships') {
    return {
      title: 'Loading Pakistani Universities Directory',
      subtitle: 'Fetching local university scholarships, HEC/Ehsaas programs, and grant options...'
    };
  }
  return {
    title: 'Loading Content',
    subtitle: 'Assembling requested modules and resources...'
  };
};

type ViewType =
  | 'home'
  | 'scholarship'
  | 'university-match'
  | 'pakistani-scholarships'
  | 'sat-landing'
  | 'sat-intro'
  | 'sat-learning'
  | 'tools';

interface NavigationTarget {
  view: ViewType;
  uniId?: string;
  scholarshipId?: string;
  satCategory?: 'reading' | 'writing' | 'math' | 'drills' | 'stats';
  satTab?: SatHubTabId;
  subView?: 'selection' | 'university' | 'government';
}

interface RouteState {
  view: ViewType;
  satCategory?: 'reading' | 'writing' | 'math' | 'drills' | 'stats';
  satTab?: SatHubTabId;
  uniId?: string;
  scholarshipId?: string;
  subView?: 'selection' | 'university' | 'government';
}

const VALID_SAT_TABS: SatHubTabId[] = [
  'dashboard',
  'question-bank',
  'practice-tests',
  'error-notebook',
  'study-theory',
  'vocabulary',
  'formula-sheet',
  'metrics',
  'score-calculator',
  'study-plan',
];

const VALID_VIEWS: ViewType[] = [
  'home',
  'scholarship',
  'university-match',
  'pakistani-scholarships',
  'sat-landing',
  'sat-intro',
  'sat-learning',
  'tools',
];

const parseRouteFromLocation = (): RouteState => {
  if (typeof window === 'undefined') return { view: 'home' };
  try {
    const rawHash = window.location.hash.replace(/^#\/?/, '').trim();
    if (rawHash) {
      const [path, queryString] = rawHash.split('?');
      const params = new URLSearchParams(queryString || '');

      if (VALID_VIEWS.includes(path as ViewType)) {
        const view = path as ViewType;
        const satCat = params.get('cat');
        const validSatCats = ['reading', 'writing', 'math', 'drills', 'stats'];
        const satCategory = validSatCats.includes(satCat || '') ? (satCat as any) : undefined;
        const rawTab = params.get('tab');
        const satTab = VALID_SAT_TABS.includes(rawTab as SatHubTabId) ? (rawTab as SatHubTabId) : undefined;
        const uniId = params.get('uni') || undefined;
        const scholarshipId = params.get('sch') || undefined;
        const sub = params.get('sub');
        const subView = sub === 'university' || sub === 'government' || sub === 'selection' ? sub : undefined;

        return { view, satCategory, satTab, uniId, scholarshipId, subView };
      }
    }

    // Fallback: check localStorage for last active view (only if still valid)
    const saved = localStorage.getItem('uniroute_active_route');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed?.view && VALID_VIEWS.includes(parsed.view as ViewType)) {
        return parsed;
      }
    }
  } catch (e) {
    console.error('Failed to parse route:', e);
  }
  return { view: 'home' };
};

const isOAuthHash = (hash: string) =>
  /(access_token|refresh_token|provider_token|error_description|error)=/.test(hash);

const updateLocationHash = (state: RouteState) => {
  if (typeof window === 'undefined') return;
  try {
    // Never overwrite OAuth callback hash tokens before Supabase reads them
    if (isOAuthHash(window.location.hash)) {
      return;
    }

    if (state.view === 'home') {
      if (window.location.hash) {
        history.replaceState(null, '', window.location.pathname + window.location.search);
      }
      localStorage.setItem('uniroute_active_route', JSON.stringify({ view: 'home' }));
      return;
    }

    const params = new URLSearchParams();
    if (state.view === 'sat-learning') {
      if (state.satTab) params.set('tab', state.satTab);
      if (state.satCategory) params.set('cat', state.satCategory);
    }
    if (state.view === 'scholarship') {
      if (state.subView && state.subView !== 'selection') params.set('sub', state.subView);
      if (state.uniId) params.set('uni', state.uniId);
      if (state.scholarshipId) params.set('sch', state.scholarshipId);
    }

    const paramStr = params.toString() ? `?${params.toString()}` : '';
    const newHash = `#/${state.view}${paramStr}`;

    if (window.location.hash !== newHash) {
      history.replaceState(null, '', newHash);
    }
    localStorage.setItem('uniroute_active_route', JSON.stringify(state));
  } catch (e) {
    console.error('Failed to update route hash:', e);
  }
};

export default function App() {
  const initialRoute = parseRouteFromLocation();
  const [currentView, setCurrentView] = useState<ViewType>(initialRoute.view);
  const [satCategory, setSatCategory] = useState<'reading' | 'writing' | 'math' | 'drills' | 'stats' | undefined>(
    initialRoute.satCategory
  );
  const [satTab, setSatTab] = useState<SatHubTabId>(initialRoute.satTab || 'dashboard');
  const [user, setUser] = useState<{ email: string; id: string } | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isSignOutModalOpen, setIsSignOutModalOpen] = useState(false);
  const [authModalMessage, setAuthModalMessage] = useState<string | undefined>(undefined);
  const [oauthPopupComplete, setOauthPopupComplete] = useState(false);

  // Pending target after auth
  const [pendingAuthTarget, setPendingAuthTarget] = useState<NavigationTarget | null>(null);
  const [pendingUniId, setPendingUniId] = useState<string | undefined>(initialRoute.uniId);
  const [pendingScholarshipId, setPendingScholarshipId] = useState<string | undefined>(initialRoute.scholarshipId);
  const [pendingSubView, setPendingSubView] = useState<'selection' | 'university' | 'government'>(
    initialRoute.subView || 'selection'
  );

  useEffect(() => {
    initDarkModeFromStorage();
  }, []);

  // Sync state to URL hash so page refreshes and browser history retain current view
  useEffect(() => {
    updateLocationHash({
      view: currentView,
      satCategory,
      satTab,
      uniId: pendingUniId,
      scholarshipId: pendingScholarshipId,
      subView: pendingSubView,
    });
  }, [currentView, satCategory, satTab, pendingUniId, pendingScholarshipId, pendingSubView]);

  // Listen to browser Back / Forward buttons (popstate & hashchange)
  useEffect(() => {
    const handleHashChange = () => {
      const route = parseRouteFromLocation();
      setCurrentView(route.view);
      setSatCategory(route.satCategory);
      if (route.satTab) setSatTab(route.satTab);
      if (route.uniId !== undefined) setPendingUniId(route.uniId);
      if (route.scholarshipId !== undefined) setPendingScholarshipId(route.scholarshipId);
      if (route.subView !== undefined) setPendingSubView(route.subView);
    };

    window.addEventListener('hashchange', handleHashChange);
    window.addEventListener('popstate', handleHashChange);
    return () => {
      window.removeEventListener('hashchange', handleHashChange);
      window.removeEventListener('popstate', handleHashChange);
    };
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [currentView]);

  useEffect(() => {
    let mounted = true;

    // Warm up university and scholarship data caches in parallel immediately
    prefetchScholarshipData().catch(() => {});

    if (isSupabaseConfigured() && supabase) {
      const urlParams = new URLSearchParams(window.location.search);
      const oauthNonce = urlParams.get('oauth_nonce');
      const relayHandledRef = { done: false };

      const sendOAuthHandoff = async (session: { access_token: string; refresh_token: string }) => {
        if (relayHandledRef.done) return;
        if (!oauthNonce && !window.opener) return;
        relayHandledRef.done = true;

        if (oauthNonce) {
          try {
            await fetch('/api/auth-handoff', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                nonce: oauthNonce,
                access_token: session.access_token,
                refresh_token: session.refresh_token,
              }),
            });
          } catch (e) {
            console.warn('OAuth handoff relay failed:', e);
          }
        }

        if (window.opener) {
          try {
            window.opener.postMessage(
              {
                type: 'OAUTH_AUTH_SUCCESS',
                access_token: session.access_token,
                refresh_token: session.refresh_token,
              },
              '*'
            );
          } catch (e) {
            console.warn('Failed to notify parent window:', e);
          }
        }

        if (oauthNonce || window.opener) {
          try {
            const cleanUrl = window.location.pathname + window.location.hash;
            window.history.replaceState({}, document.title, cleanUrl);
          } catch {}
          if (mounted) setOauthPopupComplete(true);
          setTimeout(() => {
            try {
              window.close();
            } catch {}
          }, 250);
        }
      };

      supabase.auth.getSession().then(({ data: { session } }) => {
        if (!mounted) return;
        if (session && session.user) {
          setUser({ email: session.user.email || '', id: session.user.id });
          syncDrillDataFromSupabase(session.user.id).catch(() => {});
          fetchSavedUniversityIds(session.user.id).catch(() => {});
          loadSatPracticeProgress(session.user.id).catch(() => {});
          void sendOAuthHandoff(session);
        }
        setAuthLoading(false);
      }).catch(() => {
        if (mounted) setAuthLoading(false);
      });

      const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
        if (!mounted) return;
        if (session && session.user) {
          setUser({ email: session.user.email || '', id: session.user.id });
          setIsAuthModalOpen(false);
          syncDrillDataFromSupabase(session.user.id).catch(() => {});
          fetchSavedUniversityIds(session.user.id).catch(() => {});
          loadSatPracticeProgress(session.user.id).catch(() => {});
          if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('uniroute-auth-change', { detail: { user: session.user } }));
          }
          void sendOAuthHandoff(session);
        } else {
          setUser(null);
          if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('uniroute-auth-change', { detail: { user: null } }));
          }
        }
        setAuthLoading(false);
      });

      return () => {
        mounted = false;
        subscription.unsubscribe();
      };
    } else {
      try {
        const saved = localStorage.getItem('mock_user_session');
        if (saved) setUser(JSON.parse(saved));
      } catch (e) {
        console.error(e);
      }
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    const handleOAuthMessage = async (event: MessageEvent) => {
      if (event.origin !== window.location.origin) {
        return;
      }

      if (event.data?.type === 'OAUTH_AUTH_ERROR') {
        setAuthModalMessage(event.data.error || 'Google sign-in failed. Please try again.');
        return;
      }

      if (event.data?.type === 'OAUTH_AUTH_SUCCESS') {
        if (isSupabaseConfigured() && supabase) {
          let session = null;
          if (event.data.access_token && event.data.refresh_token) {
            const { data } = await supabase.auth.setSession({
              access_token: event.data.access_token,
              refresh_token: event.data.refresh_token,
            });
            session = data.session;
          }
          if (!session) {
            const { data } = await supabase.auth.getSession();
            session = data.session;
          }
          if (session && session.user) {
            setIsAuthModalOpen(false);
            const userObj = { email: session.user.email || '', id: session.user.id };
            setUser(userObj);
            handleAuthSuccess(userObj);
          }
        }
      }
    };

    window.addEventListener('message', handleOAuthMessage);
    return () => window.removeEventListener('message', handleOAuthMessage);
  }, [pendingAuthTarget, user]);

  const handleProtectedNavigate = (target: NavigationTarget, message?: string) => {
    if (target.view === 'home') {
      setCurrentView('home');
      return;
    }

    if (target.view === 'university-match') {
      setCurrentView('university-match');
      return;
    }

    if (target.view === 'scholarship' && !target.uniId && !target.scholarshipId) {
      setCurrentView('scholarship');
      setPendingSubView(target.subView || 'selection');
      return;
    }

    if (!user) {
      if (target.uniId && isPublicInternationalUniversity(target.uniId)) {
        setCurrentView('scholarship');
        setPendingSubView('university');
        setPendingUniId(target.uniId);
        return;
      }

      if (target.scholarshipId && isPublicGovernmentScholarship(target.scholarshipId)) {
        setCurrentView('scholarship');
        setPendingSubView('government');
        setPendingScholarshipId(target.scholarshipId);
        return;
      }

      setPendingAuthTarget(target);
      setAuthModalMessage(
        message || 'A free Uni Route account is required to unlock full access to this university profile and features.'
      );
      setIsAuthModalOpen(true);
      return;
    }

    setCurrentView(target.view);
    if (target.satCategory) setSatCategory(target.satCategory);
    if (target.uniId) setPendingUniId(target.uniId);
    if (target.scholarshipId) setPendingScholarshipId(target.scholarshipId);
    if (target.subView) setPendingSubView(target.subView);
  };

  const handleAuthSuccess = (u: { email: string; id: string }) => {
    setUser(u);
    setIsAuthModalOpen(false);
    if (pendingAuthTarget) {
      setCurrentView(pendingAuthTarget.view);
      if (pendingAuthTarget.satCategory) setSatCategory(pendingAuthTarget.satCategory);
      if (pendingAuthTarget.uniId) setPendingUniId(pendingAuthTarget.uniId);
      if (pendingAuthTarget.scholarshipId) setPendingScholarshipId(pendingAuthTarget.scholarshipId);
      if (pendingAuthTarget.subView) setPendingSubView(pendingAuthTarget.subView);
      setPendingAuthTarget(null);
      setAuthModalMessage(undefined);
    }
  };

  const handleLogout = async () => {
    if (isSupabaseConfigured() && supabase) {
      try {
        await supabase.auth.signOut();
      } catch (e) {
        console.error(e);
      }
    }
    try {
      localStorage.removeItem('mock_user_session');
      localStorage.removeItem('uniroute_saved_universities_v1');
      localStorage.removeItem('sat_reading_answers');
      localStorage.removeItem('sat_writing_answers');
      localStorage.removeItem('sat_math_answers');
      localStorage.removeItem('uniroute_essay_drafts_v1');
      localStorage.removeItem('sat_drills_active_sessions_v1');
      localStorage.removeItem('sat_drills_history_v1');
      localStorage.removeItem('uniroute_active_route');
      if (typeof window !== 'undefined' && window.location.hash) {
        history.replaceState(null, '', window.location.pathname + window.location.search);
      }
    } catch (e) {
      console.error(e);
    }
    setUser(null);
    setPendingAuthTarget(null);
    setCurrentView('home');
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('uniroute-auth-change', { detail: { user: null } }));
      window.dispatchEvent(new CustomEvent('uniroute-bookmarks-updated', { detail: { bookmarkedIds: [] } }));
    }
  };

  if (oauthPopupComplete) {
    return (
      <div className="min-h-screen bg-[#f6f8fc] dark:bg-slate-950 flex items-center justify-center p-6 text-center">
        <div className="max-w-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 shadow-lg space-y-3">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-blue-600 text-white font-black text-xl flex items-center justify-center">
            U
          </div>
          <h1 className="text-lg font-extrabold text-slate-950 dark:text-white">
            Signed in to Uni Route
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            You can close this tab and return to Uni Route — your session is syncing automatically.
          </p>
          <button
            type="button"
            onClick={() => {
              try {
                window.close();
              } catch {}
              setOauthPopupComplete(false);
            }}
            className="mt-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold cursor-pointer"
          >
            Continue in this tab
          </button>
        </div>
      </div>
    );
  }

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#f6f8fc] dark:bg-slate-950 flex items-center justify-center p-6">
        <div className="flex flex-col items-center justify-center text-center">
          <div className="w-12 h-12 rounded-2xl bg-slate-950 dark:bg-white text-white dark:text-slate-950 font-black text-xl flex items-center justify-center shadow-lg animate-pulse mb-4">
            U
          </div>
          <p className="text-slate-600 dark:text-slate-400 text-sm font-semibold">Verifying secure session...</p>
        </div>
      </div>
    );
  }

  const isSatWorkspace = currentView === 'sat-learning';

  const openSatDashboard = () => {
    setSatCategory(undefined);
    setSatTab('dashboard');
    setCurrentView('sat-learning');
  };

  const openGovernmentScholarships = () => {
    handleProtectedNavigate(
      { view: 'scholarship', subView: 'government' },
      'Please sign in to explore government scholarships and bilateral funding programs.'
    );
  };

  const openUniversityCatalog = () => {
    handleProtectedNavigate(
      { view: 'scholarship', subView: 'university' },
      'Please sign in to explore the complete university catalog.'
    );
  };

  const openBestMatch = () => {
    setCurrentView('university-match');
  };

  return (
    <div className="min-h-screen bg-[#f6f8fc] dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans flex flex-col selection:bg-blue-600 selection:text-white relative">
      {/* Top Navigation Bar (hidden inside full-screen SAT workspace sidebar shell) */}
      <AnimatePresence>
        {!isSatWorkspace && (
          <motion.div
            key="global-navbar-wrap"
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="fixed top-0 left-0 right-0 z-40"
          >
            <Navbar
              currentView={currentView}
              user={user}
              onOpenAuth={() => {
                setAuthModalMessage(undefined);
                setIsAuthModalOpen(true);
              }}
              onLogout={() => setIsSignOutModalOpen(true)}
              onNavigateHome={() => setCurrentView('home')}
              onNavigateScholarships={() => handleProtectedNavigate({ view: 'scholarship', subView: 'selection' })}
              onNavigateGovernmentScholarships={openGovernmentScholarships}
              onNavigateSat={openSatDashboard}
              onNavigateBestMatch={openBestMatch}
              onNavigateUniversityCatalog={openUniversityCatalog}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content Area — always full-width so switching views never snaps layout width or padding */}
      <main className="flex-1 w-full overflow-x-clip">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={currentView}
            initial={{ opacity: 0, x: -32 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{
              opacity: 0,
              x: 18,
              transition: { duration: 0.16, ease: 'easeIn' },
            }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="w-full"
          >
            <Suspense fallback={<InteractivePageLoader {...getAppLoaderDetails(currentView, satCategory)} />}>
              {currentView === 'home' && (
                <FloatingIconsGateway
                  onOpenSatPrep={openSatDashboard}
                  onOpenGovernmentScholarships={openGovernmentScholarships}
                  onOpenBestMatch={openBestMatch}
                  onOpenUniversityCatalog={openUniversityCatalog}
                  onOpenScholarships={() => handleProtectedNavigate({ view: 'scholarship', subView: 'selection' })}
                  onOpenPakistaniScholarships={() =>
                    handleProtectedNavigate(
                      { view: 'pakistani-scholarships' },
                      'Please sign in to unlock access to the Pakistani Scholarship Directory and explore fully-funded need-based local grants.'
                    )
                  }
                />
              )}

              {currentView === 'university-match' && (
                <div className="max-w-5xl w-full mx-auto px-4 sm:px-6 pt-[72px] sm:pt-20">
                  <UniversityMatchView
                    onBackToHome={() => setCurrentView('home')}
                    onOpenCatalog={openUniversityCatalog}
                    user={user}
                    onRequestAuth={(target, msg) => handleProtectedNavigate(target || { view: 'scholarship', subView: 'university' }, msg)}
                  />
                </div>
              )}

              {currentView === 'scholarship' && (
                <div className="max-w-5xl w-full mx-auto px-4 sm:px-6 pt-[72px] sm:pt-20">
                  <ScholarshipPage
                    onBackToHome={() => setCurrentView('home')}
                    user={user}
                    onRequestAuth={(target, msg) => handleProtectedNavigate(target || { view: 'scholarship' }, msg)}
                    initialSubView={pendingSubView}
                    pendingUniId={pendingUniId}
                    pendingScholarshipId={pendingScholarshipId}
                  />
                </div>
              )}

              {currentView === 'pakistani-scholarships' && (
                <div className="max-w-5xl w-full mx-auto px-4 sm:px-6 pt-[72px] sm:pt-20">
                  <UniversityListView
                    onBackToTracks={() => setCurrentView('home')}
                    title="Pakistani Scholarship Directory"
                    description="Explore Pakistan's leading higher education institutions, fully funded local grants, need-based programs, and HEC/Ehsaas/PEEF funding options."
                    user={user}
                    onRequestAuth={(target, msg) => handleProtectedNavigate(target || { view: 'pakistani-scholarships' }, msg)}
                  />
                </div>
              )}

              {currentView === 'sat-landing' && (
                <div className="max-w-5xl w-full mx-auto px-4 sm:px-6 pt-[72px] sm:pt-20">
                  <SatLandingView
                    onBackToHome={() => setCurrentView('home')}
                    onSelectIntro={() => setCurrentView('sat-intro')}
                    onSelectLearning={(category) => {
                      setSatCategory(category);
                      setSatTab(category === 'drills' ? 'practice-tests' : 'study-theory');
                      setCurrentView('sat-learning');
                    }}
                  />
                </div>
              )}

              {currentView === 'sat-intro' && (
                <div className="max-w-5xl w-full mx-auto px-4 sm:px-6 pt-[72px] sm:pt-20">
                  <SatIntroductionView
                    onBackToHome={() => setCurrentView('home')}
                    onStartLearning={openSatDashboard}
                  />
                </div>
              )}

              {currentView === 'sat-learning' && (
                <SatPreparationHub
                  initialCategory={satCategory}
                  initialTab={satTab}
                  onBackToHome={() => setCurrentView('home')}
                  user={user}
                  onOpenAuth={(msg) => {
                    setAuthModalMessage(msg || 'Create a free Uni Route account to unlock unlimited practice questions, full mock exams, and persistent score stats.');
                    setIsAuthModalOpen(true);
                  }}
                />
              )}
            </Suspense>
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Floating Admissions Counselor */}
      <FloatingAssistantBubble onOpenScholarships={openGovernmentScholarships} />

      {/* Secure User Authenticator Modal Overlay */}
      <AnimatePresence>
        {isAuthModalOpen && (
          <AuthModal
            isOpen={isAuthModalOpen}
            onClose={() => setIsAuthModalOpen(false)}
            onAuthSuccess={handleAuthSuccess}
            customMessage={authModalMessage}
          />
        )}
      </AnimatePresence>

      {/* Sign Out Confirmation Modal */}
      <SignOutConfirmModal
        isOpen={isSignOutModalOpen}
        onClose={() => setIsSignOutModalOpen(false)}
        onConfirm={handleLogout}
        userEmail={user?.email}
      />

      <Analytics />
      <SpeedInsights />
    </div>
  );
}
