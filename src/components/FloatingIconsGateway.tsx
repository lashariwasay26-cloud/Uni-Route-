import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, ArrowRight, Compass, BookOpen, GraduationCap } from 'lucide-react';
import { Footer } from './Footer';
import satHeroImg from '../assets/images/home_sat_students_1798285016473.webp';
import govScholarshipsHeroImg from '../assets/images/home_gov_scholarships_1798285016057.webp';
import universityMatchHeroImg from '../assets/images/home_university_match_1798285017025.webp';

// Immediately preload optimized hero images on module load so they appear with zero lag
if (typeof document !== 'undefined') {
  [
    { href: satHeroImg, priority: 'high' },
    { href: govScholarshipsHeroImg, priority: 'auto' },
    { href: universityMatchHeroImg, priority: 'auto' },
  ].forEach(({ href, priority }) => {
    const existing = document.querySelector(`link[rel="preload"][href="${href}"]`);
    if (!existing) {
      const link = document.createElement('link');
      link.rel = 'preload';
      link.as = 'image';
      link.type = 'image/webp';
      link.href = href;
      if (priority === 'high') link.setAttribute('fetchpriority', 'high');
      document.head.appendChild(link);
    }
    const img = new Image();
    img.src = href;
  });
}

interface FloatingIconsGatewayProps {
  onOpenSatPrep?: () => void;
  onOpenGovernmentScholarships?: () => void;
  onOpenBestMatch?: () => void;
  onOpenUniversityCatalog?: () => void;
  onOpenPakistaniScholarships?: () => void;
  onOpenScholarships?: () => void;
}

const HERO_IMAGES = {
  sat: satHeroImg,
  scholarships: govScholarshipsHeroImg,
  match: universityMatchHeroImg,
};

const SECTION_IDS = ['home-sat', 'home-scholarships', 'home-match'] as const;

export const FloatingIconsGateway: React.FC<FloatingIconsGatewayProps> = ({
  onOpenSatPrep,
  onOpenGovernmentScholarships,
  onOpenBestMatch,
  onOpenUniversityCatalog,
  onOpenScholarships,
  onOpenPakistaniScholarships,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const sectionRefs = useRef<(HTMLElement | null)[]>([null, null, null]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [imgErrors, setImgErrors] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const root = containerRef.current;
    if (!root || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.5) {
            const idx = SECTION_IDS.indexOf(entry.target.id as (typeof SECTION_IDS)[number]);
            if (idx !== -1) setActiveIndex(idx);
          }
        });
      },
      { root, threshold: [0.5] }
    );

    sectionRefs.current.forEach((el) => {
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, []);

  const scrollToSection = (index: number) => {
    const target = sectionRefs.current[index];
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="relative h-[100dvh] w-full overflow-hidden bg-[#f6f8fc] dark:bg-slate-950">
      {/* Subtle Right-Side Section Rail (Desktop & Tablet) */}
      <nav
        aria-label="Homepage sections"
        className="hidden sm:flex flex-col items-center gap-3 absolute right-5 lg:right-8 top-1/2 -translate-y-1/2 z-30"
      >
        {[
          { label: 'Prepare for SAT', idx: 0 },
          { label: 'Find Scholarships', idx: 1 },
          { label: 'Find Your Best Match', idx: 2 },
        ].map((item) => {
          const isActive = activeIndex === item.idx;
          return (
            <button
              key={item.label}
              type="button"
              onClick={() => scrollToSection(item.idx)}
              aria-label={`Jump to ${item.label}`}
              title={item.label}
              className="group p-1 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded-full"
            >
              <span
                className={`block rounded-full transition-all duration-200 ${
                  isActive
                    ? 'w-2 h-7 bg-blue-600 dark:bg-white shadow-sm'
                    : 'w-2 h-2 bg-slate-400/70 group-hover:bg-slate-600 dark:bg-white/45 dark:group-hover:bg-white/80'
                }`}
              />
            </button>
          );
        })}
      </nav>

      <div
        ref={containerRef}
        id="home-scroll-container"
        className="relative h-[100dvh] w-full overflow-y-auto snap-y snap-mandatory bg-[#f6f8fc] dark:bg-slate-950 scroll-smooth"
      >
      {/* SCREEN 1: PREPARE FOR SAT */}
      <section
        id="home-sat"
        ref={(el) => {
          sectionRefs.current[0] = el;
        }}
        className="relative h-[100dvh] w-full shrink-0 snap-start snap-always flex items-center justify-center overflow-hidden bg-gradient-to-br from-[#eef3fb] via-white to-blue-50 dark:from-slate-900 dark:via-blue-950 dark:to-slate-950"
      >
        {!imgErrors.sat ? (
          <img
            src={HERO_IMAGES.sat}
            alt="Students studying together in a modern university library preparing for the SAT"
            loading="eager"
            decoding="sync"
            fetchPriority="high"
            referrerPolicy="no-referrer"
            onError={() => setImgErrors((prev) => ({ ...prev, sat: true }))}
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center opacity-15 pointer-events-none">
            <BookOpen className="w-40 h-40 text-blue-600 dark:text-blue-300" />
          </div>
        )}

        {/* Airy Light-Mode Veil / Soft Dark Scrim */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-white/75 via-white/58 to-white/85 dark:from-slate-950/65 dark:via-slate-950/55 dark:to-slate-950/82"
        />

        <div className="relative z-10 max-w-3xl mx-auto px-6 text-center text-slate-950 dark:text-white">
          <h1
            className="font-extrabold tracking-tight text-slate-950 dark:text-white leading-[1.06] text-balance drop-shadow-[0_1px_1px_rgba(255,255,255,0.6)] dark:drop-shadow-none"
            style={{ fontSize: 'clamp(2.5rem, 6vw, 4.75rem)' }}
          >
            Prepare for SAT
          </h1>
          <p className="mt-4 sm:mt-5 text-base sm:text-xl text-slate-800 dark:text-slate-100/95 max-w-xl mx-auto leading-relaxed font-medium text-balance">
            Master Digital SAT reading, writing, and math with Bluebook-style practice tests and focused study guides.
          </p>
          <div className="mt-8 sm:mt-10 flex items-center justify-center">
            <button
              type="button"
              onClick={onOpenSatPrep}
              className="inline-flex items-center justify-center gap-2.5 px-8 py-3.5 sm:px-9 sm:py-4 rounded-full bg-blue-600 hover:bg-blue-700 active:bg-blue-700 text-white text-sm sm:text-base font-bold shadow-lg shadow-blue-600/20 dark:shadow-slate-950/30 transition-all duration-200 cursor-pointer whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-slate-950"
            >
              <span>Start SAT Prep</span>
              <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={() => scrollToSection(1)}
          aria-label="Scroll down to Find Scholarships"
          className="absolute bottom-7 left-1/2 -translate-x-1/2 z-10 flex flex-col items-center gap-1.5 text-slate-700 hover:text-slate-950 dark:text-white/80 dark:hover:text-white transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded-lg px-3 py-1"
        >
          <span className="text-xs font-semibold tracking-wide">Scroll for Scholarships</span>
          <ChevronDown className="w-5 h-5" />
        </button>
      </section>

      {/* SCREEN 2: FIND SCHOLARSHIPS (Government Scholarships) */}
      <section
        id="home-scholarships"
        ref={(el) => {
          sectionRefs.current[1] = el;
        }}
        className="relative h-[100dvh] w-full shrink-0 snap-start snap-always flex items-center justify-center overflow-hidden bg-gradient-to-br from-[#eef6f5] via-white to-blue-50 dark:from-slate-900 dark:via-emerald-950 dark:to-slate-950"
      >
        {!imgErrors.scholarships ? (
          <img
            src={HERO_IMAGES.scholarships}
            alt="Historic university campus courtyard representing government scholarship opportunities"
            loading="eager"
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => setImgErrors((prev) => ({ ...prev, scholarships: true }))}
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center opacity-15 pointer-events-none">
            <GraduationCap className="w-40 h-40 text-blue-600 dark:text-emerald-300" />
          </div>
        )}

        {/* Airy Light-Mode Veil / Soft Dark Scrim */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-white/75 via-white/58 to-white/85 dark:from-slate-950/60 dark:via-slate-950/55 dark:to-slate-950/82"
        />

        <div className="relative z-10 max-w-3xl mx-auto px-6 text-center text-slate-950 dark:text-white">
          <p className="text-xs sm:text-sm font-bold tracking-[0.14em] text-blue-700 dark:text-blue-300 uppercase mb-3">
            Government Scholarships
          </p>
          <h2
            className="font-extrabold tracking-tight text-slate-950 dark:text-white leading-[1.06] text-balance drop-shadow-[0_1px_1px_rgba(255,255,255,0.6)] dark:drop-shadow-none"
            style={{ fontSize: 'clamp(2.5rem, 6vw, 4.75rem)' }}
          >
            Find Scholarships
          </h2>
          <p className="mt-4 sm:mt-5 text-base sm:text-xl text-slate-800 dark:text-slate-100/95 max-w-2xl mx-auto leading-relaxed font-medium text-balance">
            Explore government-funded scholarships, national grants, and bilateral sponsorships including Fulbright, Chevening, DAAD, and HEC programs.
          </p>
          <div className="mt-8 sm:mt-10 flex items-center justify-center">
            <button
              type="button"
              onClick={onOpenGovernmentScholarships || onOpenScholarships}
              className="inline-flex items-center justify-center gap-2.5 px-8 py-3.5 sm:px-9 sm:py-4 rounded-full bg-blue-600 hover:bg-blue-700 active:bg-blue-700 text-white text-sm sm:text-base font-bold shadow-lg shadow-blue-600/20 dark:shadow-slate-950/30 transition-all duration-200 cursor-pointer whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-slate-950"
            >
              <span>Explore Government Scholarships</span>
              <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={() => scrollToSection(2)}
          aria-label="Scroll down to Find Your Best Match"
          className="absolute bottom-7 left-1/2 -translate-x-1/2 z-10 flex flex-col items-center gap-1.5 text-slate-700 hover:text-slate-950 dark:text-white/80 dark:hover:text-white transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded-lg px-3 py-1"
        >
          <span className="text-xs font-semibold tracking-wide">Scroll to University Match</span>
          <ChevronDown className="w-5 h-5" />
        </button>
      </section>

      {/* SCREEN 3: FIND YOUR BEST MATCH + OPEN UNIVERSITY CATALOG */}
      <section
        id="home-match"
        ref={(el) => {
          sectionRefs.current[2] = el;
        }}
        className="relative h-[100dvh] w-full shrink-0 snap-start snap-always flex items-center justify-center overflow-hidden bg-gradient-to-br from-[#eef3fb] via-white to-slate-100 dark:from-slate-950 dark:via-slate-900 dark:to-blue-950"
      >
        {!imgErrors.match ? (
          <img
            src={HERO_IMAGES.match}
            alt="Modern international university library atrium representing university matching and discovery"
            loading="eager"
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => setImgErrors((prev) => ({ ...prev, match: true }))}
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center opacity-15 pointer-events-none">
            <Compass className="w-40 h-40 text-blue-600 dark:text-blue-300" />
          </div>
        )}

        {/* Airy Light-Mode Veil / Soft Dark Scrim */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-white/75 via-white/58 to-white/85 dark:from-slate-950/65 dark:via-slate-950/58 dark:to-slate-950/88"
        />

        <div className="relative z-10 max-w-3xl mx-auto px-6 text-center text-slate-950 dark:text-white">
          <h2
            className="font-extrabold tracking-tight text-slate-950 dark:text-white leading-[1.06] text-balance drop-shadow-[0_1px_1px_rgba(255,255,255,0.6)] dark:drop-shadow-none"
            style={{ fontSize: 'clamp(2.5rem, 6vw, 4.75rem)' }}
          >
            Find Your Best Match
          </h2>
          <p className="mt-4 sm:mt-5 text-base sm:text-xl text-slate-800 dark:text-slate-100/95 max-w-xl mx-auto leading-relaxed font-medium text-balance">
            Tell us your preferences — country, major, budget, and test scores — and see universities that fit you best.
          </p>

          <div className="mt-8 sm:mt-10 flex flex-col items-center justify-center gap-3.5">
            <button
              type="button"
              onClick={onOpenBestMatch}
              className="w-full sm:w-auto min-w-[240px] inline-flex items-center justify-center gap-2.5 px-8 py-3.5 sm:px-9 sm:py-4 rounded-full bg-blue-600 hover:bg-blue-700 active:bg-blue-700 text-white text-sm sm:text-base font-bold shadow-lg shadow-blue-600/20 dark:shadow-slate-950/30 transition-all duration-200 cursor-pointer whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-slate-950"
            >
              <span>Find Your Best Match</span>
              <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>

            <button
              type="button"
              onClick={onOpenUniversityCatalog}
              className="w-full sm:w-auto min-w-[240px] inline-flex items-center justify-center gap-2 px-8 py-3 rounded-full border border-slate-300 dark:border-white/75 bg-white/90 dark:bg-slate-950/30 backdrop-blur-xs hover:bg-white dark:hover:bg-white/15 active:bg-slate-100 dark:active:bg-white/25 text-slate-900 dark:text-white text-sm sm:text-base font-semibold shadow-xs transition-all duration-200 cursor-pointer whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-slate-950"
            >
              <span>Open University Catalog</span>
            </button>
          </div>
        </div>
      </section>

      {/* Quiet Footer below Screen 3 */}
      <div className="snap-end">
        <Footer
          onNavigateSat={onOpenSatPrep}
          onNavigateGovernment={onOpenGovernmentScholarships}
          onNavigateBestMatch={onOpenBestMatch}
          onNavigateCatalog={onOpenUniversityCatalog}
          onNavigatePakistani={onOpenPakistaniScholarships}
        />
      </div>
      </div>
    </div>
  );
};
