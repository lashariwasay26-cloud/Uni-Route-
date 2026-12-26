import React, { useMemo, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { calculateEstimatedSectionScore } from '../../data/satDrills/routingEngine';

export const SatScoreCalculatorView: React.FC = () => {
  const [rwM1, setRwM1] = useState(20); // max 27
  const [rwM2, setRwM2] = useState(21); // max 27
  const [rwRoute, setRwRoute] = useState<'Higher' | 'Lower'>('Higher');

  const [mathM1, setMathM1] = useState(18); // max 22
  const [mathM2, setMathM2] = useState(17); // max 22
  const [mathRoute, setMathRoute] = useState<'Higher' | 'Lower'>('Higher');

  const rwScore = useMemo(
    () =>
      calculateEstimatedSectionScore(
        { totalCorrect: rwM1, totalQuestions: 27, routeChosen: rwRoute },
        { totalCorrect: rwM2, totalQuestions: 27 },
        'Reading & Writing'
      ),
    [rwM1, rwM2, rwRoute]
  );

  const mathScore = useMemo(
    () =>
      calculateEstimatedSectionScore(
        { totalCorrect: mathM1, totalQuestions: 22, routeChosen: mathRoute },
        { totalCorrect: mathM2, totalQuestions: 22 },
        'Math'
      ),
    [mathM1, mathM2, mathRoute]
  );

  const totalScore = rwScore + mathScore;

  const percentile = useMemo(() => {
    if (totalScore >= 1550) return '99+';
    if (totalScore >= 1500) return '98';
    if (totalScore >= 1450) return '96';
    if (totalScore >= 1400) return '93';
    if (totalScore >= 1350) return '90';
    if (totalScore >= 1250) return '81';
    if (totalScore >= 1150) return '67';
    if (totalScore >= 1050) return '51';
    return 'Below 50';
  }, [totalScore]);

  return (
    <div className="space-y-5 pb-12 max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-950 dark:text-white tracking-tight">
            Calculate Score
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Estimate your Digital SAT scaled score (400–1600) from Module 1 &amp; Module 2 adaptive accuracy.
          </p>
        </div>

        <button
          onClick={() => {
            setRwM1(20);
            setRwM2(21);
            setRwRoute('Higher');
            setMathM1(18);
            setMathM2(17);
            setMathRoute('Higher');
          }}
          className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer inline-flex items-center gap-1.5"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset</span>
        </button>
      </div>

      {/* Composite Summary */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 grid grid-cols-1 sm:grid-cols-4 gap-4 items-center">
        <div className="sm:col-span-2 space-y-1">
          <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Estimated Composite Score
          </div>
          <div className="text-4xl font-extrabold font-mono-num text-blue-600 dark:text-blue-400">
            {totalScore}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 font-mono-num">
            {percentile}th national percentile estimate
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 p-3.5">
          <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Reading &amp; Writing</div>
          <div className="text-2xl font-extrabold font-mono-num text-slate-950 dark:text-white">{rwScore}</div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 p-3.5">
          <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Math</div>
          <div className="text-2xl font-extrabold font-mono-num text-slate-950 dark:text-white">{mathScore}</div>
        </div>
      </div>

      {/* Interactive Module Sliders */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* R&W Card */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-950 dark:text-white">Reading &amp; Writing</h2>
            <span className="text-sm font-extrabold font-mono-num text-blue-600 dark:text-blue-400">
              {rwScore} / 800
            </span>
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-300">
              <span>Module 1 Correct</span>
              <span className="font-mono-num">{rwM1} / 27</span>
            </div>
            <input
              type="range"
              min={0}
              max={27}
              value={rwM1}
              onChange={(e) => {
                const v = Number(e.target.value);
                setRwM1(v);
                setRwRoute(v >= 15 ? 'Higher' : 'Lower');
              }}
              className="w-full accent-blue-600"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-300">
              <span>Module 2 Correct ({rwRoute} Difficulty)</span>
              <span className="font-mono-num">{rwM2} / 27</span>
            </div>
            <input
              type="range"
              min={0}
              max={27}
              value={rwM2}
              onChange={(e) => setRwM2(Number(e.target.value))}
              className="w-full accent-blue-600"
            />
          </div>

          <div className="flex items-center gap-2 pt-1 text-xs">
            <span className="text-slate-500 dark:text-slate-400 font-semibold">Module 2 Route:</span>
            {(['Higher', 'Lower'] as const).map((r) => (
              <button
                key={r}
                onClick={() => setRwRoute(r)}
                className={`px-3 py-1 rounded-lg border font-bold cursor-pointer ${
                  rwRoute === r
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                {r}
              </button>
            ))}
          </div>
        </div>

        {/* Math Card */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-950 dark:text-white">Math</h2>
            <span className="text-sm font-extrabold font-mono-num text-blue-600 dark:text-blue-400">
              {mathScore} / 800
            </span>
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-300">
              <span>Module 1 Correct</span>
              <span className="font-mono-num">{mathM1} / 22</span>
            </div>
            <input
              type="range"
              min={0}
              max={22}
              value={mathM1}
              onChange={(e) => {
                const v = Number(e.target.value);
                setMathM1(v);
                setMathRoute(v >= 13 ? 'Higher' : 'Lower');
              }}
              className="w-full accent-blue-600"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-300">
              <span>Module 2 Correct ({mathRoute} Difficulty)</span>
              <span className="font-mono-num">{mathM2} / 22</span>
            </div>
            <input
              type="range"
              min={0}
              max={22}
              value={mathM2}
              onChange={(e) => setMathM2(Number(e.target.value))}
              className="w-full accent-blue-600"
            />
          </div>

          <div className="flex items-center gap-2 pt-1 text-xs">
            <span className="text-slate-500 dark:text-slate-400 font-semibold">Module 2 Route:</span>
            {(['Higher', 'Lower'] as const).map((r) => (
              <button
                key={r}
                onClick={() => setMathRoute(r)}
                className={`px-3 py-1 rounded-lg border font-bold cursor-pointer ${
                  mathRoute === r
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                {r}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
