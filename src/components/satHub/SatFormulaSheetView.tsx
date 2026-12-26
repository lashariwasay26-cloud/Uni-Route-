import React, { useState } from 'react';
import { Calculator, Copy, Check } from 'lucide-react';
import { SAT_FORMULAS } from '../../data/satData';
import { SatCalculatorView } from '../math/SatCalculatorView';

interface FormulaEntry {
  category: 'Algebra' | 'Quadratics & Functions' | 'Geometry & Trigonometry' | 'Statistics & Rates';
  title: string;
  formula: string;
  note: string;
}

const DIGITAL_SAT_FORMULAS: FormulaEntry[] = [
  ...SAT_FORMULAS.map((f) => ({
    category: (f.title.includes('Circle') || f.title.includes('Triangle') || f.title.includes('Pythagorean')
      ? 'Geometry & Trigonometry'
      : f.title.includes('Quadratic')
      ? 'Quadratics & Functions'
      : f.title.includes('Exponential')
      ? 'Statistics & Rates'
      : 'Algebra') as FormulaEntry['category'],
    title: f.title,
    formula: f.formula,
    note: f.note,
  })),
  {
    category: 'Algebra',
    title: 'Slope Between Two Points',
    formula: 'm = (y₂ - y₁) / (x₂ - x₁)',
    note: 'Parallel lines share m₁ = m₂; perpendicular lines satisfy m₁ · m₂ = -1.',
  },
  {
    category: 'Algebra',
    title: 'Infinite vs Zero Solutions (Linear Systems)',
    formula: 'a₁/a₂ = b₁/b₂ = c₁/c₂ (Infinite) | a₁/a₂ = b₁/b₂ ≠ c₁/c₂ (Zero)',
    note: 'Compare coefficients in ax + by = c form immediately.',
  },
  {
    category: 'Quadratics & Functions',
    title: 'Sum & Product of Roots (Vieta)',
    formula: 'Sum = -b / a   |   Product = c / a',
    note: 'Fastest shortcut for ax² + bx + c = 0 root questions without factoring.',
  },
  {
    category: 'Quadratics & Functions',
    title: 'Vertex Form & Axis of Symmetry',
    formula: 'y = a(x - h)² + k   |   h = -b / (2a)',
    note: 'Vertex is (h, k); parabola opens up if a > 0, down if a < 0.',
  },
  {
    category: 'Geometry & Trigonometry',
    title: 'Complementary Angle Identity',
    formula: 'sin(x°) = cos(90° - x°)',
    note: 'One of the highest-frequency Digital SAT trigonometry questions.',
  },
  {
    category: 'Geometry & Trigonometry',
    title: 'Arc Length & Sector Area',
    formula: 'Arc = (θ / 360) · 2πr   |   Sector = (θ / 360) · πr²',
    note: 'For radians θ: Arc = rθ and Sector = ½ r²θ.',
  },
  {
    category: 'Geometry & Trigonometry',
    title: 'Polygon Interior Angle Sum',
    formula: 'Sum = (n - 2) × 180°',
    note: 'n = number of sides.',
  },
  {
    category: 'Statistics & Rates',
    title: 'Percent Change',
    formula: '% Change = ((New - Old) / Old) × 100%',
    note: 'Successive increases of p% and q% multiply: (1 + p)(1 + q).',
  },
  {
    category: 'Statistics & Rates',
    title: 'Mean, Median & Standard Deviation',
    formula: 'Mean = Sum / Count',
    note: 'Standard deviation measures spread from the mean; adding a constant c leaves SD unchanged.',
  },
];

export const SatFormulaSheetView: React.FC = () => {
  const [category, setCategory] = useState<'All' | FormulaEntry['category']>('All');
  const [showCalculator, setShowCalculator] = useState(false);
  const [copiedTitle, setCopiedTitle] = useState<string | null>(null);

  const visible = DIGITAL_SAT_FORMULAS.filter(
    (f) => category === 'All' || f.category === category
  );

  const handleCopy = (item: FormulaEntry) => {
    navigator.clipboard?.writeText(`${item.title}: ${item.formula}`).catch(() => {});
    setCopiedTitle(item.title);
    setTimeout(() => setCopiedTitle(null), 1500);
  };

  return (
    <div className="space-y-5 pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-950 dark:text-white tracking-tight">
            Formula Sheet
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Essential Digital SAT Algebra, Quadratics, Geometry, Trigonometry, and Statistics equations.
          </p>
        </div>

        <button
          onClick={() => setShowCalculator(true)}
          className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <Calculator className="w-4 h-4" />
          <span>Open Scientific Calculator</span>
        </button>
      </div>

      {/* Category Filter */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {(
          [
            'All',
            'Algebra',
            'Quadratics & Functions',
            'Geometry & Trigonometry',
            'Statistics & Rates',
          ] as const
        ).map((cat) => (
          <button
            key={cat}
            onClick={() => setCategory(cat)}
            className={`px-3.5 py-2 rounded-xl border text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              category === cat
                ? 'bg-slate-900 dark:bg-blue-600 text-white border-slate-900 dark:border-blue-600'
                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {visible.map((item) => (
          <div
            key={item.title}
            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-[11px] font-semibold text-blue-600 dark:text-blue-400">
                  {item.category}
                </div>
                <h3 className="text-sm sm:text-base font-bold text-slate-950 dark:text-white">
                  {item.title}
                </h3>
              </div>
              <button
                onClick={() => handleCopy(item)}
                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                title="Copy formula"
              >
                {copiedTitle === item.title ? (
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
              </button>
            </div>

            <div className="px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700 font-mono-num text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100">
              {item.formula}
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              {item.note}
            </p>
          </div>
        ))}
      </div>

      {showCalculator && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden">
            <SatCalculatorView onClose={() => setShowCalculator(false)} />
          </div>
        </div>
      )}
    </div>
  );
};
