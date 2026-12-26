import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Compass,
  RotateCcw,
  Search,
  RefreshCw,
  AlertCircle,
  BookOpen,
} from 'lucide-react';
import { UniversityTrackItem } from '../types';
import {
  fetchUniversityScholarshipsFromSupabase,
  getCachedUniversityScholarships,
  isSupabaseConfigured,
} from '../lib/supabase';
import { isPublicInternationalUniversity } from '../config/previewAccess';
import { getUniversityLogo, getSatSummary } from '../utils/universityUtils';
import { UniversityProfile } from './UniversityProfile';

interface UniversityMatchViewProps {
  onBackToHome: () => void;
  onOpenCatalog: () => void;
  user?: { email: string; id: string } | null;
  onRequestAuth?: (pendingAction?: any, message?: string) => void;
}

interface MatchedResult {
  university: UniversityTrackItem;
  score: number;
  reasons: string[];
}

const parseFirstNumber = (value?: string): number | null => {
  if (!value) return null;
  const match = value.replace(/,/g, '').match(/\d+(\.\d+)?/);
  return match ? Number(match[0]) : null;
};

const parseSatRange = (value?: string): number | null => {
  if (!value) return null;
  const matches = value.replace(/,/g, '').match(/\b(1[0-6]\d{2}|[4-9]\d{2})\b/g);
  if (!matches || matches.length === 0) return null;
  return Number(matches[0]);
};

export const UniversityMatchView: React.FC<UniversityMatchViewProps> = ({
  onBackToHome,
  onOpenCatalog,
  user = null,
  onRequestAuth,
}) => {
  const [universities, setUniversities] = useState<UniversityTrackItem[]>(() => {
    const intl = getCachedUniversityScholarships('international') || [];
    const pak = getCachedUniversityScholarships('pakistani') || [];
    return [...intl, ...pak];
  });
  const [loading, setLoading] = useState<boolean>(universities.length === 0);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [activeUni, setActiveUni] = useState<UniversityTrackItem | null>(null);

  // User Preferences
  const [trackPreference, setTrackPreference] = useState<'all' | 'international' | 'pakistani'>('all');
  const [selectedCountry, setSelectedCountry] = useState<string>('all');
  const [fundingPreference, setFundingPreference] = useState<'any' | 'full-ride' | 'aid' | 'low-tuition'>('any');
  const [degreePreference, setDegreePreference] = useState<string>('any');
  const [satScoreInput, setSatScoreInput] = useState<string>('');
  const [testOptionalOnly, setTestOptionalOnly] = useState<boolean>(false);
  const [ieltsInput, setIeltsInput] = useState<string>('any');
  const [majorKeyword, setMajorKeyword] = useState<string>('');
  const [hasSubmitted, setHasSubmitted] = useState<boolean>(false);

  const loadData = async () => {
    setLoading(true);
    setLoadError(null);
    if (!isSupabaseConfigured()) {
      setLoading(false);
      setLoadError('Database connection is not configured right now. Please try opening the catalog later.');
      return;
    }
    try {
      const [intlRes, pakRes] = await Promise.all([
        fetchUniversityScholarshipsFromSupabase('international'),
        fetchUniversityScholarshipsFromSupabase('pakistani'),
      ]);
      const combined = [...(intlRes.data || []), ...(pakRes.data || [])];
      // Deduplicate by id
      const map = new Map<string, UniversityTrackItem>();
      combined.forEach((u) => map.set(u.id, u));
      const unique = Array.from(map.values());
      setUniversities(unique);
      if (unique.length === 0 && (intlRes.error || pakRes.error)) {
        setLoadError('Unable to load universities right now. Please retry.');
      }
    } catch {
      setLoadError('Unable to load universities right now. Please retry.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    if (universities.length === 0) {
      loadData();
    } else {
      // Refresh silently in background if cache only has one track
      const hasIntl = universities.some((u) => u.track_category !== 'pakistani');
      const hasPak = universities.some((u) => u.track_category === 'pakistani');
      if (!hasIntl || !hasPak) {
        loadData();
      }
    }
  }, []);

  const availableCountries = useMemo(() => {
    const filtered = universities.filter((u) => {
      if (trackPreference === 'pakistani') return u.track_category === 'pakistani';
      if (trackPreference === 'international') return u.track_category !== 'pakistani';
      return true;
    });
    const set = new Set<string>();
    filtered.forEach((u) => {
      if (u.country && u.country.trim()) set.add(u.country.trim());
    });
    return Array.from(set).sort();
  }, [universities, trackPreference]);

  useEffect(() => {
    if (selectedCountry !== 'all' && !availableCountries.includes(selectedCountry)) {
      setSelectedCountry('all');
    }
  }, [availableCountries, selectedCountry]);

  const matches: MatchedResult[] = useMemo(() => {
    const satVal = satScoreInput.trim() ? Number(satScoreInput) : null;
    const ieltsVal = ieltsInput !== 'any' ? Number(ieltsInput) : null;
    const keyword = majorKeyword.trim().toLowerCase();

    const pool = universities.filter((u) => {
      if (trackPreference === 'pakistani' && u.track_category !== 'pakistani') return false;
      if (trackPreference === 'international' && u.track_category === 'pakistani') return false;
      if (selectedCountry !== 'all' && u.country.trim() !== selectedCountry) return false;
      return true;
    });

    const scored: MatchedResult[] = pool.map((u) => {
      let score = 0;
      const reasons: string[] = [];

      if (selectedCountry !== 'all' && u.country.trim() === selectedCountry) {
        score += 20;
        reasons.push(`Located in ${u.country}`);
      } else if (trackPreference !== 'all') {
        score += 10;
      }

      // Funding match
      if (fundingPreference === 'full-ride') {
        if (u.hasFullRide || /full[\s-]?ride|100%|full tuition/i.test(u.coverage || '')) {
          score += 30;
          reasons.push('Offers full-ride or full-tuition funding');
        } else if (u.hasFinancialAid) {
          score += 10;
          reasons.push('Offers financial aid');
        } else {
          score -= 15;
        }
      } else if (fundingPreference === 'aid') {
        if (u.hasFinancialAid || u.hasFullRide || u.hasPartialAid) {
          score += 25;
          reasons.push(u.financialAidType || 'Financial aid available');
        }
      } else if (fundingPreference === 'low-tuition') {
        const numeric = u.tuitionAmountNumeric;
        if (typeof numeric === 'number' && numeric > 0 && numeric <= 15000) {
          score += 28;
          reasons.push(`Lower tuition (${u.tuitionFee})`);
        } else if (typeof numeric === 'number' && numeric === 0) {
          score += 28;
          reasons.push('Tuition-free or fully covered option');
        } else if (u.track_category === 'pakistani') {
          score += 20;
          reasons.push('Domestic tuition range');
        }
      } else if (u.hasFullRide) {
        score += 6;
        reasons.push('Full funding available');
      }

      // Degree match
      if (degreePreference !== 'any') {
        const degreesText = (u.degreesOffered || []).join(' ').toLowerCase();
        const combinedText = `${degreesText} ${u.description || ''} ${u.scholarshipTitle || ''}`.toLowerCase();
        if (
          combinedText.includes(degreePreference.toLowerCase()) ||
          (degreePreference === 'Undergraduate' && /bachelor|undergrad|bs\b|ba\b/.test(combinedText)) ||
          (degreePreference === 'Masters' && /master|graduate|msc|ms\b/.test(combinedText))
        ) {
          score += 20;
          reasons.push(`Offers ${degreePreference} programs`);
        }
      }

      // SAT preference match
      const satCategory = (u.satRequirementCategory || '').toLowerCase();
      const satPolicy = (u.satPolicyDetails || '').toLowerCase();
      const isTestOptional =
        satCategory.includes('optional') ||
        satCategory.includes('test-free') ||
        satCategory.includes('blind') ||
        satCategory.includes('not required') ||
        satPolicy.includes('optional') ||
        satPolicy.includes('test-free') ||
        satPolicy.includes('test-blind') ||
        satPolicy.includes('score-free') ||
        satPolicy.includes('not required');

      if (testOptionalOnly) {
        if (isTestOptional) {
          score += 25;
          reasons.push('Test-optional or SAT not required');
        } else {
          score -= 12;
        }
      } else if (satVal && !Number.isNaN(satVal) && satVal >= 400 && satVal <= 1600) {
        const reqSat = parseSatRange(u.minSat);
        if (reqSat) {
          if (satVal >= reqSat) {
            score += 25;
            reasons.push(`Your SAT (${satVal}) meets listed range (${u.minSat})`);
          } else if (satVal >= reqSat - 80) {
            score += 12;
            reasons.push(`Close to SAT range (${u.minSat})`);
          } else {
            score -= 8;
          }
        } else if (isTestOptional) {
          score += 16;
          reasons.push('Flexible / test-optional SAT policy');
        }
      }

      // IELTS match
      if (ieltsVal && !Number.isNaN(ieltsVal)) {
        const reqIelts = parseFirstNumber(u.minIelts);
        if (reqIelts && reqIelts >= 4 && reqIelts <= 9) {
          if (ieltsVal >= reqIelts) {
            score += 15;
            reasons.push(`IELTS ${ieltsVal} meets ${u.minIelts}`);
          } else {
            score -= 10;
          }
        }
      }

      // Major / field keyword match
      if (keyword) {
        const programNames = (u.topProgramsList || []).map((p) => `${p.name} ${p.description || ''}`).join(' ');
        const haystack = `${programNames} ${(u.tags || []).join(' ')} ${u.description || ''} ${u.scholarshipTitle || ''} ${u.universityName}`.toLowerCase();
        const terms = keyword.split(/\s+/).filter(Boolean);
        const matchedTerms = terms.filter((t) => haystack.includes(t));
        if (matchedTerms.length === terms.length) {
          score += 30;
          reasons.push(`Matches "${majorKeyword.trim()}"`);
        } else if (matchedTerms.length > 0) {
          score += 15;
          reasons.push(`Related to "${majorKeyword.trim()}"`);
        } else {
          score -= 10;
        }
      }

      // Tie-break gently using real presence of scholarship info
      if (reasons.length === 0 && u.scholarshipTitle) {
        reasons.push(u.coverage || 'Scholarship options listed');
      }

      return { university: u, score, reasons };
    });

    return scored
      .filter((item) => item.score >= 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 18);
  }, [
    universities,
    trackPreference,
    selectedCountry,
    fundingPreference,
    degreePreference,
    satScoreInput,
    testOptionalOnly,
    ieltsInput,
    majorKeyword,
  ]);

  const handleOpenUniversity = (uni: UniversityTrackItem) => {
    if (!user && !isPublicInternationalUniversity(uni.id)) {
      if (onRequestAuth) {
        onRequestAuth(
          { view: 'scholarship', uniId: uni.id },
          `Accessing ${uni.universityName} requires a free Uni Route account. Sign in to view the full profile.`
        );
      }
      return;
    }
    setActiveUni(uni);
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  };

  const handleReset = () => {
    setTrackPreference('all');
    setSelectedCountry('all');
    setFundingPreference('any');
    setDegreePreference('any');
    setSatScoreInput('');
    setTestOptionalOnly(false);
    setIeltsInput('any');
    setMajorKeyword('');
    setHasSubmitted(false);
  };

  if (activeUni) {
    return (
      <UniversityProfile
        university={activeUni}
        onBack={() => {
          setActiveUni(null);
          window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
        }}
      />
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-6 pb-16">
      {/* Top Action Row */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <button
          type="button"
          onClick={onBackToHome}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Home</span>
        </button>

        <button
          type="button"
          onClick={onOpenCatalog}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-blue-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer"
        >
          <BookOpen className="w-3.5 h-3.5" />
          <span>Open University Catalog</span>
        </button>
      </div>

      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl sm:text-4xl font-extrabold text-slate-950 dark:text-white tracking-tight text-balance">
          Find Your Best Match
        </h1>
        <p className="mt-2 text-sm sm:text-base text-slate-600 dark:text-slate-400 max-w-2xl">
          Set your preferences below to rank universities directly from the live catalog based on funding, region, test policy, and intended field.
        </p>
      </div>

      {/* Preferences Panel */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setHasSubmitted(true);
        }}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-7 space-y-6 mb-8"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {/* Region / Track */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
              Region
            </label>
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
              {[
                { id: 'all', label: 'All' },
                { id: 'international', label: 'International' },
                { id: 'pakistani', label: 'Pakistan' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setTrackPreference(opt.id as 'all' | 'international' | 'pakistani')}
                  className={`flex-1 px-2.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    trackPreference === opt.id
                      ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-400 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Country */}
          <div>
            <label
              htmlFor="match-country"
              className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2"
            >
              Country
            </label>
            <select
              id="match-country"
              value={selectedCountry}
              onChange={(e) => setSelectedCountry(e.target.value)}
              className="w-full h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="all">Any Country</option>
              {availableCountries.map((country) => (
                <option key={country} value={country}>
                  {country}
                </option>
              ))}
            </select>
          </div>

          {/* Funding Priority */}
          <div>
            <label
              htmlFor="match-funding"
              className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2"
            >
              Funding Priority
            </label>
            <select
              id="match-funding"
              value={fundingPreference}
              onChange={(e) => setFundingPreference(e.target.value as typeof fundingPreference)}
              className="w-full h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="any">Any Funding Option</option>
              <option value="full-ride">Full Ride / Full Tuition</option>
              <option value="aid">Financial Aid Available</option>
              <option value="low-tuition">Lower Tuition / Affordable</option>
            </select>
          </div>

          {/* Degree Level */}
          <div>
            <label
              htmlFor="match-degree"
              className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2"
            >
              Degree Level
            </label>
            <select
              id="match-degree"
              value={degreePreference}
              onChange={(e) => setDegreePreference(e.target.value)}
              className="w-full h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="any">Any Level</option>
              <option value="Undergraduate">Undergraduate</option>
              <option value="Masters">Masters</option>
              <option value="PhD">PhD</option>
            </select>
          </div>

          {/* SAT Score */}
          <div>
            <label
              htmlFor="match-sat"
              className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2"
            >
              SAT Score (Optional)
            </label>
            <input
              id="match-sat"
              type="number"
              min={400}
              max={1600}
              step={10}
              disabled={testOptionalOnly}
              value={satScoreInput}
              onChange={(e) => setSatScoreInput(e.target.value)}
              placeholder="e.g. 1380"
              className="w-full h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-blue-600 tabular-nums"
            />
            <label className="mt-2 inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400 cursor-pointer">
              <input
                type="checkbox"
                checked={testOptionalOnly}
                onChange={(e) => setTestOptionalOnly(e.target.checked)}
                className="rounded border-slate-300 text-blue-600 focus:ring-blue-600"
              />
              <span>Prefer test-optional / no SAT required</span>
            </label>
          </div>

          {/* IELTS */}
          <div>
            <label
              htmlFor="match-ielts"
              className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2"
            >
              IELTS Score (Optional)
            </label>
            <select
              id="match-ielts"
              value={ieltsInput}
              onChange={(e) => setIeltsInput(e.target.value)}
              className="w-full h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="any">Any / Not Taken</option>
              <option value="6">6.0</option>
              <option value="6.5">6.5</option>
              <option value="7">7.0</option>
              <option value="7.5">7.5</option>
              <option value="8">8.0+</option>
            </select>
          </div>
        </div>

        {/* Major / Field Keyword */}
        <div>
          <label
            htmlFor="match-major"
            className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2"
          >
            Intended Major or Keyword (Optional)
          </label>
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="match-major"
              type="text"
              value={majorKeyword}
              onChange={(e) => setMajorKeyword(e.target.value)}
              placeholder="e.g. Computer Science, Engineering, Medicine, Economics"
              className="w-full h-11 pl-10 pr-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Preferences</span>
          </button>

          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold transition-colors cursor-pointer whitespace-nowrap"
          >
            <Compass className="w-4 h-4" />
            <span>Show Best Matches</span>
          </button>
        </div>
      </form>

      {/* Results Area */}
      {loading && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center">
          <RefreshCw className="w-6 h-6 text-blue-600 animate-spin mx-auto mb-3" />
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
            Loading live university catalog...
          </p>
        </div>
      )}

      {!loading && loadError && (
        <div className="bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-900/50 rounded-2xl p-8 text-center">
          <AlertCircle className="w-7 h-7 text-rose-600 mx-auto mb-3" />
          <p className="text-sm font-semibold text-slate-900 dark:text-white mb-4">{loadError}</p>
          <button
            type="button"
            onClick={loadData}
            className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-blue-600 text-white text-xs font-bold hover:bg-blue-700 transition-colors cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Retry</span>
          </button>
        </div>
      )}

      {!loading && !loadError && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-slate-950 dark:text-white">
              {hasSubmitted ? 'Your Recommended Matches' : 'Preview Matches from Live Catalog'}
            </h2>
            <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              Showing {matches.length} of {universities.length} universities
            </span>
          </div>

          {matches.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center space-y-3">
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                No universities matched all of those filters.
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Try loosening your SAT, funding, or major keyword preferences, or browse the complete catalog.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleReset}
                  className="px-4 py-2 rounded-full border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Reset Filters
                </button>
                <button
                  type="button"
                  onClick={onOpenCatalog}
                  className="px-4 py-2 rounded-full bg-blue-600 text-white text-xs font-bold hover:bg-blue-700 cursor-pointer"
                >
                  Open University Catalog
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {matches.map(({ university, reasons }) => {
                const logo = getUniversityLogo(university);
                const satText = getSatSummary(university)?.headline || '';
                return (
                  <article
                    key={university.id}
                    className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col justify-between gap-4 hover:border-blue-300 dark:hover:border-blue-700 transition-colors"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start gap-3">
                        <div
                          className={`w-11 h-11 rounded-xl shrink-0 flex items-center justify-center font-extrabold text-sm text-white ${logo.logoBg || 'bg-slate-900'}`}
                          style={logo.logoStyle}
                        >
                          {logo.logoText || university.universityName.slice(0, 2).toUpperCase()}
                        </div>
                        <div className="min-w-0 flex-1">
                          <h3 className="text-base font-bold text-slate-950 dark:text-white leading-snug">
                            {university.universityName}
                          </h3>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            {university.location || university.country}
                            {university.country && university.location !== university.country
                              ? ` · ${university.country}`
                              : ''}
                          </p>
                        </div>
                      </div>

                      <div className="text-xs text-slate-600 dark:text-slate-300 flex flex-wrap items-center gap-x-2 gap-y-1 tabular-nums">
                        {university.coverage && <span>{university.coverage}</span>}
                        {satText && (
                          <>
                            <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                              ·
                            </span>
                            <span>{satText}</span>
                          </>
                        )}
                        {university.acceptanceRate && (
                          <>
                            <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                              ·
                            </span>
                            <span>Acceptance: {university.acceptanceRate}</span>
                          </>
                        )}
                      </div>

                      {reasons.length > 0 && (
                        <p className="text-xs text-blue-700 dark:text-blue-400 font-medium leading-relaxed">
                          {reasons.slice(0, 3).join(' · ')}
                        </p>
                      )}
                    </div>

                    <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                      <span className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {university.scholarshipTitle || university.tuitionFee || 'Admissions Profile'}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleOpenUniversity(university)}
                        className="inline-flex items-center gap-1 text-xs font-bold text-blue-700 dark:text-blue-400 hover:underline cursor-pointer shrink-0 whitespace-nowrap"
                      >
                        <span>View Profile</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
