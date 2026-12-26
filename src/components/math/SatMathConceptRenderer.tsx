import React from 'react';
import { BookOpen, AlertTriangle, Zap, CheckCircle2, Calculator, Lightbulb, ListOrdered, Sparkles, ChevronRight } from 'lucide-react';

/**
 * Clean LaTeX symbols to crisp native Unicode and mathematical characters
 * without losing bold/italic markdown formatting.
 */
export function cleanMathSymbols(text: string | undefined | null): string {
  if (!text) return '';

  let formatted = text;

  // LaTeX environments
  formatted = formatted.replace(/\\begin\s*\{[^}]+\}/g, '');
  formatted = formatted.replace(/\\end\s*\{[^}]+\}/g, '');
  formatted = formatted.replace(/\\left\s*[\{\(\[\.\|]/g, '');
  formatted = formatted.replace(/\\right\s*[\}\)\]\.\|]/g, '');

  // Escaped special characters
  formatted = formatted.replace(/\\%/g, '%');
  formatted = formatted.replace(/\\_/g, '_');
  formatted = formatted.replace(/\\&/g, '&');
  formatted = formatted.replace(/\\#/g, '#');
  formatted = formatted.replace(/\\\$/g, '$');
  formatted = formatted.replace(/\\\{/g, '{');
  formatted = formatted.replace(/\\\}/g, '}');

  // Font styles
  formatted = formatted.replace(/\\mathbf\s*\{([^}]+)\}/g, '$1');
  formatted = formatted.replace(/\\mathit\s*\{([^}]+)\}/g, '$1');
  formatted = formatted.replace(/\\mathrm\s*\{([^}]+)\}/g, '$1');
  formatted = formatted.replace(/\\boldsymbol\s*\{([^}]+)\}/g, '$1');
  formatted = formatted.replace(/\\mathbb\s*\{([^}]+)\}/g, '$1');
  formatted = formatted.replace(/\\mathcal\s*\{([^}]+)\}/g, '$1');
  formatted = formatted.replace(/\\textbf\s*\{([^}]+)\}/g, '**$1**');
  formatted = formatted.replace(/\\textit\s*\{([^}]+)\}/g, '*$1*');
  formatted = formatted.replace(/\\text\s*\{([^}]+)\}/g, '$1');

  // Math decorations
  formatted = formatted.replace(/\\bar\s*\{?x\}?/g, 'x̄');
  formatted = formatted.replace(/\\bar\s*\{?y\}?/g, 'ȳ');
  formatted = formatted.replace(/\\bar\s*\{?X\}?/g, 'X̄');
  formatted = formatted.replace(/\\bar\s*\{?Y\}?/g, 'Ȳ');
  formatted = formatted.replace(/\\bar\s*\{([^}]+)\}/g, '$1̄');
  formatted = formatted.replace(/\\hat\s*\{?y\}?/g, 'ŷ');
  formatted = formatted.replace(/\\hat\s*\{?x\}?/g, 'x̂');
  formatted = formatted.replace(/\\hat\s*\{?Y\}?/g, 'Ŷ');
  formatted = formatted.replace(/\\hat\s*\{([^}]+)\}/g, '$1̂');
  formatted = formatted.replace(/\\vec\s*\{([^}]+)\}/g, '$1');

  // Square roots and fractions
  formatted = formatted.replace(/\\sqrt\s*\{([^}]+)\}/g, '√($1)');
  formatted = formatted.replace(/\\sqrt\s+(\w+)/g, '√$1');

  for (let i = 0; i < 4; i++) {
    formatted = formatted.replace(/\\frac\s*\{([^{}]+)\}\s*\{([^{}]+)\}/g, '($1)/($2)');
  }
  formatted = formatted.replace(/\(([^()]+)\)\/\(([^()]+)\)/g, (match, p1, p2) => {
    const cleanP1 = p1.trim();
    const cleanP2 = p2.trim();
    return `${cleanP1} / ${cleanP2}`;
  });

  // Common math operators
  formatted = formatted.replace(/\\times/g, '×');
  formatted = formatted.replace(/\\cdot/g, '·');
  formatted = formatted.replace(/\\div/g, '÷');
  formatted = formatted.replace(/\\pm/g, '±');
  formatted = formatted.replace(/\\mp/g, '∓');
  formatted = formatted.replace(/\\leq/g, '≤');
  formatted = formatted.replace(/\\geq/g, '≥');
  formatted = formatted.replace(/\\le\b/g, '≤');
  formatted = formatted.replace(/\\ge\b/g, '≥');
  formatted = formatted.replace(/\\neq/g, '≠');
  formatted = formatted.replace(/\\approx/g, '≈');
  formatted = formatted.replace(/\\propto\b/g, '∝');
  formatted = formatted.replace(/\\sum\b/g, '∑');
  formatted = formatted.replace(/\\prod\b/g, '∏');
  formatted = formatted.replace(/\\dots\b/g, '...');
  formatted = formatted.replace(/\\cdots\b/g, '...');
  formatted = formatted.replace(/\\ldots\b/g, '...');
  formatted = formatted.replace(/\\cup/g, '∪');
  formatted = formatted.replace(/\\cap/g, '∩');
  formatted = formatted.replace(/\\mid\b/g, '|');
  formatted = formatted.replace(/\\infty/g, '∞');
  formatted = formatted.replace(/\\emptyset/g, '∅');
  formatted = formatted.replace(/\\in\b/g, '∈');
  formatted = formatted.replace(/\\notin\b/g, '∉');
  formatted = formatted.replace(/\\subset\b/g, '⊂');
  formatted = formatted.replace(/\\subseteq\b/g, '⊆');
  formatted = formatted.replace(/\\implies/g, '⇒');
  formatted = formatted.replace(/\\iff/g, '⇔');
  formatted = formatted.replace(/==>/g, '⇒');
  formatted = formatted.replace(/<==/g, '⇐');
  formatted = formatted.replace(/<=>/g, '⇔');
  formatted = formatted.replace(/->/g, '→');

  // Greek letters & symbols
  formatted = formatted.replace(/\\Delta/g, 'Δ');
  formatted = formatted.replace(/\\pi/g, 'π');
  formatted = formatted.replace(/\\theta/g, 'θ');
  formatted = formatted.replace(/\\sigma/g, 'σ');
  formatted = formatted.replace(/\\mu/g, 'μ');
  formatted = formatted.replace(/\\alpha/g, 'α');
  formatted = formatted.replace(/\\beta/g, 'β');
  formatted = formatted.replace(/\\lambda/g, 'λ');
  formatted = formatted.replace(/\\circ/g, '°');

  // Subscripts
  formatted = formatted.replace(/([a-zA-Z])_\{?\\text\{([^}]+)\}\}?/g, '$1($2)');
  formatted = formatted.replace(/([a-zA-Z])_\{([^}]+)\}/g, '$1($2)');

  // Common exponents to Unicode superscripts where appropriate
  formatted = formatted.replace(/\^2\b/g, '²');
  formatted = formatted.replace(/\^3\b/g, '³');
  formatted = formatted.replace(/\^x\b/g, 'ˣ');
  formatted = formatted.replace(/\^n\b/g, 'ⁿ');
  formatted = formatted.replace(/\^y\b/g, 'ʸ');
  formatted = formatted.replace(/\^\{-1\}/g, '⁻¹');
  formatted = formatted.replace(/_1\b/g, '₁');
  formatted = formatted.replace(/_2\b/g, '₂');
  formatted = formatted.replace(/_n\b/g, 'ₙ');
  formatted = formatted.replace(/_x\b/g, 'ₓ');
  formatted = formatted.replace(/_y\b/g, 'ᵧ');
  formatted = formatted.replace(/_i\b/g, 'ᵢ');

  // Spacing & escapes
  formatted = formatted.replace(/\\quad/g, '  ');
  formatted = formatted.replace(/\\qquad/g, '    ');
  formatted = formatted.replace(/\\,/g, ' ');
  formatted = formatted.replace(/\\;/g, ' ');
  formatted = formatted.replace(/\\!/g, '');
  formatted = formatted.replace(/\\\\/g, '\n');

  // Dollar signs
  formatted = formatted.replace(/\$\$/g, '');
  formatted = formatted.replace(/\$/g, '');

  // Final cleanup of stray backslashes
  formatted = formatted.replace(/\\([a-zA-Z]+)/g, '$1');

  return formatted;
}

/**
 * Parses inline markdown (bold, italic, code, elimination tags) into rich React nodes.
 */
export function cleanMathInlineMarkdown(str: string): React.ReactNode {
  if (!str) return null;
  const cleaned = cleanMathSymbols(str).replace(/^#+\s*/, '').replace(/^>\s*/, '');

  // Check for special elimination/keep tags
  const parts = cleaned.split(/(\*\*.*?\*\*|\*.*?\*|`.*?`|\(Keeps\s+[A-D]\)|\(Eliminate\s+[A-D]\)|\(Matches\s+[A-D]!*?\))/g);

  return (
    <>
      {parts.map((part, i) => {
        if (!part) return null;

        // Bold
        if (part.startsWith('**') && part.endsWith('**') && part.length >= 4) {
          return <strong key={i} className="font-bold text-slate-950 dark:text-white">{part.slice(2, -2)}</strong>;
        }

        // Italic
        if (part.startsWith('*') && part.endsWith('*') && part.length >= 2 && !part.startsWith('**')) {
          return <em key={i} className="italic text-slate-800 dark:text-slate-200">{part.slice(1, -1)}</em>;
        }

        // Inline Code / Math Variable
        if (part.startsWith('`') && part.endsWith('`') && part.length >= 2) {
          return (
            <code key={i} className="font-mono-num px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-blue-700 dark:text-blue-300 font-semibold text-xs">
              {part.slice(1, -1)}
            </code>
          );
        }

        // Keeps tag (e.g. (Keeps A))
        if (/^\(Keeps\s+[A-D]\)$/i.test(part)) {
          return (
            <span key={i} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30 font-bold text-[11px] my-0.5 mx-1">
              ✓ {part.slice(1, -1)}
            </span>
          );
        }

        // Eliminate tag (e.g. (Eliminate D))
        if (/^\(Eliminate\s+[A-D]\)$/i.test(part)) {
          return (
            <span key={i} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-50 dark:bg-rose-500/15 text-rose-800 dark:text-rose-300 border border-rose-200 dark:border-rose-500/30 font-bold text-[11px] my-0.5 mx-1">
              ✗ {part.slice(1, -1)}
            </span>
          );
        }

        // Matches tag (e.g. (Matches C!))
        if (/^\(Matches\s+[A-D]!*?\)$/i.test(part)) {
          return (
            <span key={i} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-600 text-white font-bold text-[11px] my-0.5 mx-1">
              ★ {part.slice(1, -1)}
            </span>
          );
        }

        return part;
      })}
    </>
  );
}

export interface MathParsedBlock {
  type: 'normal' | 'trap' | 'elimination' | 'example' | 'formula' | 'step';
  title: string;
  content: string;
}

/**
 * Parses full theory text into structured cards (Master Principle, Traps, Fast Methods, Worked Examples, Formula boxes).
 */
export function parseMathTheoryBlocks(text: string): MathParsedBlock[] {
  if (!text) return [];

  const lines = text.split('\n');
  const blocks: MathParsedBlock[] = [];
  let currentBlock: MathParsedBlock = { type: 'normal', title: '', content: '' };
  let currentLines: string[] = [];

  const flushBlock = () => {
    const content = currentLines.join('\n').trim();
    if (content) {
      blocks.push({
        type: currentBlock.type,
        title: currentBlock.title,
        content: content,
      });
    }
    currentLines = [];
  };

  const isHeader = (line: string): { type: MathParsedBlock['type']; title: string } | null => {
    const raw = line.trim();
    if (!raw) return null;

    const clean = raw
      .replace(/^#+\s*/, '')
      .replace(/^[\*\-]\s*/, '')
      .replace(/^>\s*/, '')
      .replace(/^\*\*\s*/, '')
      .replace(/\s*\*\*$/, '')
      .trim();

    if (!clean) return null;

    // 1. Critical Rules & SAT Traps
    if (/^(CRITICAL RULE|SAT TRAP|IMPORTANT WARNING|COMMON ERROR|WARNING|PITFALL|DANGLING|CAUTION|FATAL MISTAKE)/i.test(clean)) {
      return { type: 'trap', title: clean };
    }

    // 2. Fast Shortcuts, Elimination & Desmos Techniques
    if (/^(SHORTCUT|DESMOS SHORTCUT|DESMOS TECHNIQUE|SAT SHORTCUT|FAST METHOD|ELIMINATION TECHNIQUE|TABLE ELIMINATION|FAST TEST|PRIME BASE REDUCTION FRAMEWORK|EXPONENTIAL DECONSTRUCTION|CONJUGATE RATIONALIZATION)/i.test(clean)) {
      return { type: 'elimination', title: clean };
    }

    // 3. Examples / Compare / Walkthroughs
    if (/^(EXAMPLE|WORKED EXAMPLE|WORKED WALKTHROUGH|SAMPLE PROBLEM|COMPARE|CLEAR VS|BEFORE VS)/i.test(clean)) {
      return { type: 'example', title: clean };
    }

    return null;
  };

  lines.forEach((line) => {
    const header = isHeader(line);
    if (header) {
      flushBlock();
      currentBlock = { type: header.type, title: header.title, content: '' };
    } else {
      currentLines.push(line);
    }
  });

  flushBlock();
  return blocks;
}

/**
 * Renders lines of math content with step badges, formula callouts, parameter tags, and subheadings.
 */
export function renderRichMathLines(content: string) {
  if (!content) return null;
  const lines = content.split('\n');

  return (
    <div className="space-y-2">
      {lines.map((line, idx) => {
        const trimmed = line.trim();
        if (!trimmed) {
          return <div key={idx} className="h-1.5" />;
        }

        // Markdown Subheaders starting with ### or ## or #
        if (/^#+\s+/.test(trimmed)) {
          const title = trimmed.replace(/^#+\s+/, '');
          return (
            <div key={idx} className="font-bold text-slate-950 dark:text-white text-[12px] sm:text-sm pt-2 pb-1 flex items-center gap-2 border-b border-slate-200 dark:border-slate-800">
              <span className="w-1.5 h-1.5 rounded-full bg-blue-600 dark:bg-blue-400 shrink-0" />
              <span>{cleanMathInlineMarkdown(title)}</span>
            </div>
          );
        }

        // Major Headings / Category labels (e.g. "Order of Operations for Multiple Transformations:", "Where:", "Vertical Transformations (Outside f):")
        if (
          (/^•\s+[A-Z0-9\s—–\-\:\(\)\"\']+\:$/i.test(trimmed) && trimmed.length < 80) ||
          (/^[A-Z0-9\s—–\-\:\(\)\"\']{3,65}\:$/i.test(trimmed) && !trimmed.startsWith('-') && !/^\d+[\.\)]/.test(trimmed))
        ) {
          const headingText = trimmed.replace(/^•\s*/, '');
          return (
            <div key={idx} className="font-bold text-slate-950 dark:text-white text-[11px] sm:text-xs pt-1.5 pb-0.5 flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-blue-600 dark:bg-blue-400 shrink-0" />
              <span className="uppercase tracking-wider text-[10.5px] sm:text-xs text-slate-900 dark:text-slate-100 font-bold">
                {cleanMathInlineMarkdown(headingText)}
              </span>
            </div>
          );
        }

        // Standalone Core Equation / Formula lines (e.g., "g(x) = a · f( b · (x - h) ) + k" or "x² - 5x + 18 = 3x + c")
        const isStandaloneEquation =
          /^(g\(x\)|f\(x\)|h\(x\)|y|x|a\^|D\s*=|\w+\(x\))\s*=\s*.+/i.test(trimmed) &&
          !trimmed.includes(':') &&
          trimmed.length < 80;

        if (isStandaloneEquation) {
          return (
            <div
              key={idx}
              className="my-1.5 p-2.5 sm:p-3.5 rounded-xl bg-slate-900 dark:bg-slate-950 text-slate-100 border border-slate-800 text-[11px] sm:text-sm font-mono-num font-bold tracking-wide flex items-center justify-between overflow-x-auto"
            >
              <span>{cleanMathSymbols(trimmed)}</span>
              <span className="text-[9px] font-bold px-2 py-0.5 rounded bg-slate-800 text-blue-300 uppercase tracking-wider ml-2 shrink-0">
                Formula
              </span>
            </div>
          );
        }

        // Numbered Steps (e.g. "Step 1: Horizontal Shifts (h)" or "1. Test x = 0: f(0) = 5.")
        if (/^(Step\s+\d+|[0-9]+[\.\)])\s*[\:\–\-]?\s*/i.test(trimmed)) {
          const matchStep = trimmed.match(/^(Step\s+\d+|[0-9]+[\.\)])\s*[\:\–\-]?\s*/i);
          const stepPrefix = matchStep ? matchStep[1].replace(/[\.\)]/, '') : '';
          const stepBody = trimmed.replace(/^(Step\s+\d+|[0-9]+[\.\)])\s*[\:\–\-]?\s*/i, '');

          // Check if this step is a test condition with conclusion (e.g. "4. The correct model is...")
          const isConclusion = /correct model|therefore|in conclusion|the answer is/i.test(stepBody);

          return (
            <div
              key={idx}
              className={`flex items-start gap-2 sm:gap-2.5 p-2.5 rounded-xl border my-1 ${
                isConclusion
                  ? 'bg-emerald-50/80 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/30 text-emerald-950 dark:text-emerald-200 font-semibold'
                  : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700/80 text-slate-900 dark:text-slate-100 font-medium'
              }`}
            >
              <span
                className={`w-5 h-5 rounded-full font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5 ${
                  isConclusion
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-900 dark:bg-blue-600 text-white'
                }`}
              >
                {stepPrefix.includes('Step') ? stepPrefix.replace('Step', '').trim() : stepPrefix}
              </span>
              <div className="flex-1 text-[11.5px] sm:text-sm leading-relaxed">
                {isConclusion && (
                  <span className="inline-flex items-center gap-1 font-bold text-emerald-800 dark:text-emerald-300 mr-1.5 uppercase text-[10px] tracking-wider">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 inline" />
                    Conclusion:
                  </span>
                )}
                {cleanMathInlineMarkdown(stepBody)}
              </div>
            </div>
          );
        }

        // Sub-option bullet points in steps / proofs (e.g. "• A: 3(0) + 5 = 5 (Keeps A)" or "• B: (0)^2 + 5 = 5 (Keeps B)")
        if (/^[\*•\-]\s*([A-D])\:\s*/i.test(trimmed)) {
          const matchOpt = trimmed.match(/^[\*•\-]\s*([A-D])\:\s*/i);
          const optLetter = matchOpt ? matchOpt[1].toUpperCase() : '';
          const optBody = trimmed.replace(/^[\*•\-]\s*([A-D])\:\s*/i, '');

          return (
            <div key={idx} className="flex items-center justify-between p-2 sm:p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px] sm:text-xs my-0.5 ml-2 sm:ml-4">
              <div className="flex items-center gap-2 font-mono-num font-semibold text-slate-900 dark:text-slate-100">
                <span className="w-5 h-5 rounded bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-bold text-[11px] flex items-center justify-center border border-slate-200 dark:border-slate-700 shrink-0">
                  {optLetter}
                </span>
                <span>{cleanMathInlineMarkdown(optBody)}</span>
              </div>
            </div>
          );
        }

        // Parameter bullet lists (e.g. "- a: Vertical stretch ...", "- k: Vertical shift ...", "- b: ...", "- h: ...")
        if (/^[\*\-•]\s*([a-z0-9_]+)\:\s*/i.test(trimmed) && trimmed.length < 150) {
          const matchParam = trimmed.match(/^[\*\-•]\s*([a-z0-9_]+)\:\s*/i);
          const paramName = matchParam ? matchParam[1] : '';
          const paramBody = trimmed.replace(/^[\*\-•]\s*([a-z0-9_]+)\:\s*/i, '');

          return (
            <div key={idx} className="flex items-start gap-2 sm:gap-2.5 text-[11.5px] sm:text-sm text-slate-800 dark:text-slate-200 font-medium leading-relaxed pl-2 sm:pl-3 my-0.5">
              <span className="font-mono-num font-bold text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-500/15 border border-blue-200 dark:border-blue-500/30 px-1.5 py-0.5 rounded text-[10.5px] shrink-0 mt-0.5">
                {paramName}
              </span>
              <span className="flex-1 pt-0.5">{cleanMathInlineMarkdown(paramBody)}</span>
            </div>
          );
        }

        // Generic Bullet items (starting with • or - or *)
        if (/^[\*\-•]\s+/.test(trimmed)) {
          const listText = trimmed.replace(/^[\*\-•]\s+/, '');
          return (
            <div key={idx} className="flex items-start gap-2 text-[11.5px] sm:text-sm text-slate-800 dark:text-slate-200 font-medium leading-relaxed pl-1.5 sm:pl-2 my-0.5">
              <span className="text-blue-600 dark:text-blue-400 font-bold text-sm shrink-0 leading-none mt-0.5">•</span>
              <span className="flex-1">{cleanMathInlineMarkdown(listText)}</span>
            </div>
          );
        }

        // Standard text paragraph
        return (
          <p key={idx} className="text-[11.5px] sm:text-sm font-medium text-slate-700 dark:text-slate-300 leading-relaxed my-0.5">
            {cleanMathInlineMarkdown(trimmed)}
          </p>
        );
      })}
    </div>
  );
}

/**
 * Main Concept Text component that formats all Math Theory blocks neatly into cards
 * without removing a single word!
 */
export const FormattedMathConceptText: React.FC<{ text: string }> = ({ text }) => {
  const blocks = parseMathTheoryBlocks(text);

  return (
    <div className="space-y-3">
      {blocks.map((block, idx) => {
        // Rose Box: SAT Traps & Critical Rules
        if (block.type === 'trap') {
          return (
            <div
              key={idx}
              className="bg-rose-50/70 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 rounded-xl sm:rounded-2xl p-3.5 sm:p-5 space-y-2.5 my-2"
            >
              <div className="flex items-center justify-between flex-wrap gap-2 border-b border-rose-200/80 dark:border-rose-500/20 pb-2">
                <span className="text-[11px] sm:text-xs font-bold text-rose-900 dark:text-rose-200 uppercase tracking-wider flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
                  <span>{block.title || 'CRITICAL RULE & HIGH-FREQUENCY SAT TRAP'}</span>
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-rose-100 dark:bg-rose-500/20 text-rose-800 dark:text-rose-200 border border-rose-200 dark:border-rose-500/30 uppercase tracking-wider">
                  Critical Rule
                </span>
              </div>
              <div className="text-[11.5px] sm:text-sm text-rose-950 dark:text-rose-100 font-medium leading-relaxed">
                {renderRichMathLines(block.content)}
              </div>
            </div>
          );
        }

        // Blue Box: SAT Tricks, Elimination & Desmos Techniques
        if (block.type === 'elimination') {
          return (
            <div
              key={idx}
              className="bg-blue-50/70 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/30 rounded-xl sm:rounded-2xl p-3.5 sm:p-5 space-y-2.5 my-2"
            >
              <div className="flex items-center justify-between flex-wrap gap-2 border-b border-blue-200/80 dark:border-blue-500/20 pb-2">
                <span className="text-[11px] sm:text-xs font-bold text-blue-900 dark:text-blue-200 uppercase tracking-wider flex items-center gap-2">
                  <Zap className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                  <span>{block.title || 'SAT SHORTCUT & FAST METHOD'}</span>
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-blue-100 dark:bg-blue-500/20 text-blue-800 dark:text-blue-200 border border-blue-200 dark:border-blue-500/30 uppercase tracking-wider">
                  Fast Method
                </span>
              </div>
              <div className="text-[11.5px] sm:text-sm text-slate-900 dark:text-slate-100 font-medium leading-relaxed">
                {renderRichMathLines(block.content)}
              </div>
            </div>
          );
        }

        // Worked Example Card
        if (block.type === 'example') {
          return (
            <div
              key={idx}
              className="bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-700 rounded-xl sm:rounded-2xl p-3.5 sm:p-5 space-y-3 my-2"
            >
              <div className="flex items-center justify-between flex-wrap gap-2 border-b border-slate-200 dark:border-slate-800 pb-2.5">
                <span className="text-[11px] sm:text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                  <span>{block.title || 'WORKED EXAMPLE'}</span>
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-500/30 uppercase tracking-wider">
                  Worked Example
                </span>
              </div>
              <div className="text-[11.5px] sm:text-sm text-slate-800 dark:text-slate-200 leading-relaxed font-sans space-y-2">
                {renderRichMathLines(block.content)}
              </div>
            </div>
          );
        }

        // Normal content block
        return (
          <div key={idx} className="space-y-1.5 sm:space-y-2">
            {renderRichMathLines(block.content)}
          </div>
        );
      })}
    </div>
  );
};

/**
 * Step-by-Step Solution & Mathematical Proof Formatter for Worked Examples and Practice Questions.
 */
export const FormattedMathExplanation: React.FC<{ text: string }> = ({ text }) => {
  if (!text) return null;

  return (
    <div className="space-y-1.5 sm:space-y-2 text-[11.5px] sm:text-sm leading-relaxed">
      {renderRichMathLines(text)}
    </div>
  );
};
