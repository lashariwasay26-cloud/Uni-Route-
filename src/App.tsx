import React, { useState, useEffect, Suspense } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Analytics } from '@vercel/analytics/react';
import { SpeedInsights } from '@vercel/speed-insights/react';
import { Navbar } from './components/Navbar';
import { AuthModal } from './components/AuthModal';
import { SignOutConfirmModal } from './components/SignOutConfirmModal';
import { supabase, isSupabaseConfigured, prefetchScholarshipData } from './lib/supabase';
import { syncEssaysFromSupabase } from './lib/essayStorage';
import { syncDrillDataFromSupabase } from './data/satDrills/progressStorage';
import { fetchSavedUniversityIds, loadSatPracticeProgress } from './lib/userStorage';
import { isPublicInternationalUniversity, isPublicGovernmentScholarship } from './config/previewAccess';
import { FloatingIconsGateway } from './components/FloatingIconsGateway';
import { SearchGroundingWidget } from './components/SearchGroundingWidget';
import { VoiceRecorderWidget } from './components/VoiceRecorderWidget';
import { FloatingAssistantBubble } from './components/FloatingAssistantBubble';
import { FaqSection } from './components/FaqSection';
import { Footer } from './components/Footer';
import { InteractivePageLoader } from './components/InteractivePageLoader';

// Route-Based Code Splitting (Lazy-loaded Premium Pages)
const ScholarshipPage = React.lazy(() => import('./components/ScholarshipPage').then(module => ({ default: module.ScholarshipPage })));
const UniversityListView = React.lazy(() => import('./components/UniversityListView').then(module => ({ default: module.UniversityListView })));
const SatLandingView = React.lazy(() => import('./components/SatLandingView').then(module => ({ default: module.SatLandingView })));
const SatIntroductionView = React.lazy(() => import('./components/SatIntroductionView').then(module => ({ default: module.SatIntroductionView })));
const SatPreparationHub = React.lazy(() => import('./components/hubs/SatPreparationHub').then(module => ({ default: module.SatPreparationHub })));
const AiAnalysisHub = React.lazy(() => import('./components/hubs/AiAnalysisHub').then(module => ({ default: module.AiAnalysisHub })));
const EssayHub = React.lazy(() => import('./components/hubs/EssayHub').then(module => ({ default: module.EssayHub })));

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
      title: 'Loading International University Scholarships',
      subtitle: 'Searching global university financial aid database and eligibility matrices...'
    };
  }
  if (view === 'pakistani-scholarships') {
    return {
      title: 'Loading Pakistani Universities Directory',
      subtitle: 'Fetching local university scholarships, HEC/Ehsaas programs, and grant options...'
    };
  }
  if (view === 'ai-analysis') {
    return {
      title: 'Loading AI Diagnostics',
      subtitle: 'Initializing profile analysis tool and admissions counselor engine...'
    };
  }
  if (view === 'essay-hub') {
    return {
      title: 'Loading College Essay Hub',
      subtitle: 'Opening essay topic analyzer, brainstorm stage, and draft builder...'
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
  | 'pakistani-scholarships'
  | 'sat-landing'
  | 'sat-intro'
  | 'sat-learning'
  | 'ai-analysis'
  | 'essay-hub'
  | 'tools';

interface NavigationTarget {
  view: ViewType;
  uniId?: string;
  scholarshipId?: string;
  satCategory?: 'reading' | 'writing' | 'math' | 'drills' | 'stats';
  subView?: 'selection' | 'university' | 'government';
}

interface RouteState {
  view: ViewType;
  satCategory?: 'reading' | 'writing' | 'math' | 'drills' | 'stats';
  uniId?: string;
  scholarshipId?: string;
  subView?: 'selection' | 'university' | 'government';
}

const parseRouteFromLocation = (): RouteState => {
  if (typeof window === 'undefined') return { view: 'home' };
  try {
    const rawHash = window.location.hash.replace(/^#\/?/, '').trim();
    if (rawHash) {
      const [path, queryString] = rawHash.split('?');
      const params = new URLSearchParams(queryString || '');
      
      const validViews: ViewType[] = [
        'home',
        'scholarship',
        'pakistani-scholarships',
        'sat-landing',
        'sat-intro',
        'sat-learning',
        'ai-analysis',
        'essay-hub',
        'tools'
      ];
      
      if (validViews.includes(path as ViewType)) {
        const view = path as ViewType;
        const satCat = params.get('cat');
        const validSatCats = ['reading', 'writing', 'math', 'drills', 'stats'];
        const satCategory = validSatCats.includes(satCat || '') ? (satCat as any) : undefined;
        const uniId = params.get('uni') || undefined;
        const scholarshipId = params.get('sch') || undefined;
        const sub = params.get('sub');
        const subView = sub === 'university' || sub === 'government' || sub === 'selection' ? sub : undefined;
        
        return { view, satCategory, uniId, scholarshipId, subView };
      }
    }
    
    // Fallback: check localStorage for last active view
    const saved = localStorage.getItem('uniroute_active_route');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed?.view) return parsed;
    }
  } catch (e) {
    console.error('Failed to parse route:', e);
  }
  return { view: 'home' };
};

const updateLocationHash = (state: RouteState) => {
  if (typeof window === 'undefined') return;
  try {
    if (state.view === 'home') {
      if (window.location.hash) {
        history.replaceState(null, '', window.location.pathname + window.location.search);
      }
      localStorage.setItem('uniroute_active_route', JSON.stringify({ view: 'home' }));
      return;
    }
    
    const params = new URLSearchParams();
    if (state.view === 'sat-learning' && state.satCategory) {
      params.set('cat', state.satCategory);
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
  const [satCategory, setSatCategory] = useState<'reading' | 'writing' | 'math' | 'drills' | 'stats'>(
    initialRoute.satCategory || 'reading'
  );
  const [user, setUser] = useState<{ email: string; id: string } | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isSignOutModalOpen, setIsSignOutModalOpen] = useState(false);
  const [authModalMessage, setAuthModalMessage] = useState<string | undefined>(undefined);
  
  // Pending target after auth
  const [pendingAuthTarget, setPendingAuthTarget] = useState<NavigationTarget | null>(null);
  const [pendingUniId, setPendingUniId] = useState<string | undefined>(initialRoute.uniId);
  const [pendingScholarshipId, setPendingScholarshipId] = useState<string | undefined>(initialRoute.scholarshipId);
  const [pendingSubView, setPendingSubView] = useState<'selection' | 'university' | 'government'>(
    initialRoute.subView || 'selection'
  );

  // Sync state to URL hash so page refreshes and browser history retain current view
  useEffect(() => {
    updateLocationHash({
      view: currentView,
      satCategory,
      uniId: pendingUniId,
      scholarshipId: pendingScholarshipId,
      subView: pendingSubView,
    });
  }, [currentView, satCategory, pendingUniId, pendingScholarshipId, pendingSubView]);

  // Listen to browser Back / Forward buttons (popstate & hashchange)
  useEffect(() => {
    const handleHashChange = () => {
      const route = parseRouteFromLocation();
      setCurrentView(route.view);
      if (route.satCategory) setSatCategory(route.satCategory);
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
      // Fetch initial user session
      supabase.auth.getSession().then(({ data: { session } }) => {
        if (!mounted) return;
        if (session && session.user) {
          setUser({ email: session.user.email || '', id: session.user.id });
          syncEssaysFromSupabase(session.user.id).catch(() => {});
          syncDrillDataFromSupabase(session.user.id).catch(() => {});
          fetchSavedUniversityIds(session.user.id).catch(() => {});
          loadSatPracticeProgress(session.user.id).catch(() => {});

          // If this is an OAuth popup callback, notify parent and close
          if (window.opener) {
            try {
              window.opener.postMessage({ type: 'OAUTH_AUTH_SUCCESS' }, '*');
              window.close();
            } catch (e) {
              console.warn('Failed to notify parent window:', e);
            }
          }
        }
        setAuthLoading(false);
      }).catch(() => {
        if (mounted) setAuthLoading(false);
      });

      // Bind listener
      const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
        if (!mounted) return;
        if (session && session.user) {
          setUser({ email: session.user.email || '', id: session.user.id });
          setIsAuthModalOpen(false);
          syncEssaysFromSupabase(session.user.id).catch(() => {});
          syncDrillDataFromSupabase(session.user.id).catch(() => {});
          fetchSavedUniversityIds(session.user.id).catch(() => {});
          loadSatPracticeProgress(session.user.id).catch(() => {});
          if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('uniroute-auth-change', { detail: { user: session.user } }));
          }

          // If this is an OAuth popup callback, notify parent and close
          if (window.opener) {
            try {
              window.opener.postMessage({ type: 'OAUTH_AUTH_SUCCESS' }, '*');
              window.close();
            } catch (e) {
              console.warn('Failed to notify parent window:', e);
            }
          }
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
      // Fallback local auth simulation loader
      try {
        const saved = localStorage.getItem('mock_user_session');
        if (saved) setUser(JSON.parse(saved));
      } catch (e) {
        console.error(e);
      }
      setAuthLoading(false);
    }
  }, []);

  // Set up message listener for OAuth Popup completion
  useEffect(() => {
    const handleOAuthMessage = async (event: MessageEvent) => {
      // Validate origin
      const origin = event.origin;
      const isAllowedOrigin =
        !origin ||
        origin === window.location.origin ||
        origin.endsWith('.run.app') ||
        origin.endsWith('.vercel.app') ||
        origin.includes('localhost') ||
        origin.includes('127.0.0.1');
      if (!isAllowedOrigin) {
        return;
      }
      
      if (event.data?.type === 'OAUTH_AUTH_SUCCESS') {
        console.log('Google OAuth successful via popup postMessage!');
        setIsAuthModalOpen(false);
        if (isSupabaseConfigured() && supabase) {
          const { data: { session } } = await supabase.auth.getSession();
          if (session && session.user) {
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

    if (target.view === 'scholarship' && !target.uniId && !target.scholarshipId) {
      setCurrentView('scholarship');
      if (target.subView) setPendingSubView(target.subView);
      return;
    }

    if (!user) {
      // Allow public preview international unis & gov scholarships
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

      // Lock protected view & prompt Auth Modal
      setPendingAuthTarget(target);
      setAuthModalMessage(
        message || 'A free Uni Route account is required to unlock full access to this university profile and features.'
      );
      setIsAuthModalOpen(true);
      return;
    }

    // Authenticated -> allow navigation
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

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#f6f8fc] flex items-center justify-center p-6">
        <div className="flex flex-col items-center justify-center text-center">
          <div className="w-12 h-12 rounded-2xl bg-slate-950 text-white font-black text-xl flex items-center justify-center shadow-lg animate-pulse mb-4">
            U
          </div>
          <p className="text-slate-600 text-sm font-semibold">Verifying secure session...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f6f8fc] text-slate-900 font-sans flex flex-col selection:bg-indigo-500 selection:text-white relative">
      {/* Sticky Navigation Bar */}
      <Navbar
        currentView={currentView}
        user={user}
        onOpenAuth={() => {
          setAuthModalMessage(undefined);
          setIsAuthModalOpen(true);
        }}
        onLogout={() => setIsSignOutModalOpen(true)}
        onNavigateHome={() => setCurrentView('home')}
        onNavigateScholarships={() => handleProtectedNavigate({ view: 'scholarship' }, 'Please sign in to unlock access to our extensive database of global merit scholarships and matching university profiles.')}
        onNavigateSat={() => setCurrentView('sat-landing')}
        onNavigateAiAnalysis={() => setCurrentView('ai-analysis')}
        onNavigateEssayHub={() => setCurrentView('essay-hub')}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 pt-2 sm:pt-4 overflow-x-hidden">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentView}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.12, ease: "easeOut" }}
            className="w-full transform-gpu"
          >
            <Suspense fallback={<InteractivePageLoader {...getAppLoaderDetails(currentView, satCategory)} />}>
              {currentView === 'home' && (
                <>
                  <FloatingIconsGateway
                    onOpenScholarships={() => handleProtectedNavigate({ view: 'scholarship' }, 'Please sign in to unlock access to our extensive database of global merit scholarships and matching university profiles.')}
                    onOpenSatPrep={() => setCurrentView('sat-landing')}
                    onOpenPakistaniScholarships={() => handleProtectedNavigate({ view: 'pakistani-scholarships' }, 'Please sign in to unlock access to the Pakistani Scholarship Directory and explore fully-funded need-based local grants.')}
                    onOpenAiAnalysis={() => setCurrentView('ai-analysis')}
                    onOpenEssayHub={() => setCurrentView('essay-hub')}
                  />
                  <FaqSection />
                </>
              )}

              {currentView === 'scholarship' && (
                <ScholarshipPage
                  onBackToHome={() => setCurrentView('home')}
                  user={user}
                  onRequestAuth={(target, msg) => handleProtectedNavigate(target || { view: 'scholarship' }, msg)}
                  initialSubView={pendingSubView}
                  pendingUniId={pendingUniId}
                  pendingScholarshipId={pendingScholarshipId}
                />
              )}

              {currentView === 'pakistani-scholarships' && (
                <UniversityListView
                  onBackToTracks={() => setCurrentView('home')}
                  title="Pakistani Scholarship Directory"
                  description="Explore Pakistan's leading higher education institutions, fully funded local grants, need-based programs, and HEC/Ehsaas/PEEF funding options."
                  user={user}
                  onRequestAuth={(target, msg) => handleProtectedNavigate(target || { view: 'pakistani-scholarships' }, msg)}
                />
              )}

              {currentView === 'sat-landing' && (
                <SatLandingView
                  onBackToHome={() => setCurrentView('home')}
                  onSelectIntro={() => setCurrentView('sat-intro')}
                  onSelectLearning={(category) => {
                    if (category) setSatCategory(category);
                    setCurrentView('sat-learning');
                  }}
                />
              )}

              {currentView === 'sat-intro' && (
                <SatIntroductionView
                  onBackToHome={() => setCurrentView('sat-landing')}
                  onStartLearning={() => {
                    setSatCategory('writing');
                    setCurrentView('sat-learning');
                  }}
                />
              )}

              {currentView === 'sat-learning' && (
                <SatPreparationHub
                  initialCategory={satCategory}
                  onBackToHome={() => setCurrentView('sat-landing')}
                  user={user}
                  onOpenAuth={(msg) => {
                    setAuthModalMessage(msg || 'Create a free Uni Route account to unlock unlimited practice questions, full mock exams, and persistent score stats.');
                    setIsAuthModalOpen(true);
                  }}
                />
              )}

              {currentView === 'ai-analysis' && (
                <AiAnalysisHub
                  onBackToHome={() => setCurrentView('home')}
                  onSelectUniversity={(uniName) => setCurrentView('scholarship')}
                  user={user}
                  onOpenAuth={(msg) => {
                    setAuthModalMessage(msg || 'Unlock unlimited profile diagnostics, Ivy League admissions odds modeling, and interactive chats with the counselor by creating your free account.');
                    setIsAuthModalOpen(true);
                  }}
                />
              )}

              {currentView === 'essay-hub' && (
                <EssayHub
                  onBackToHome={() => setCurrentView('home')}
                  user={user}
                  onOpenAuth={(msg) => {
                    setAuthModalMessage(msg || 'Draft college admission personal statements and receive unlimited AI-powered structured reviews with a free Uni Route account.');
                    setIsAuthModalOpen(true);
                  }}
                />
              )}
            </Suspense>
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Footer shown only on home */}
      {currentView === 'home' && <Footer />}

      {/* Floating AI Counselor Chatbot */}
      <FloatingAssistantBubble onOpenScholarships={() => handleProtectedNavigate({ view: 'scholarship' }, 'Please sign in to unlock access to our extensive database of global merit scholarships and matching university profiles.')} />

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

      {/* Vercel Web Analytics */}
      <Analytics />
      
      {/* Vercel Speed Insights */}
      <SpeedInsights />
    </div>
  );
}




