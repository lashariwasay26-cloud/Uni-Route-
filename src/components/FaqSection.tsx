import React, { useState } from 'react';
import { ChevronDown, HelpCircle, Sparkles, GraduationCap, BookOpen, ShieldCheck } from 'lucide-react';

interface FaqItem {
  id: string;
  category: string;
  question: string;
  answer: string;
}

const FAQS: FaqItem[] = [
  {
    id: 'faq-1',
    category: 'Scholarships',
    question: 'How do I find fully funded scholarships matching my country & grade?',
    answer: 'Uni Route provides a curated directory of over 10,000+ global and national grants including Fulbright, Chevening, DAAD, and HEC Pakistan scholarships. You can filter by degree level (Bachelors, Masters, PhD), location, and deadline.',
  },
  {
    id: 'faq-2',
    category: 'SAT Prep',
    question: 'Is the SAT Preparation material updated for the new Digital SAT format?',
    answer: 'Yes! All practice tests, target score calculators, and high-yield flashcard decks are 100% aligned with College Board’s Digital SAT Reading & Writing and Math module standards.',
  },
  {
    id: 'faq-3',
    category: 'Pakistani Grants',
    question: 'Which Pakistani universities & financial aid programs are supported?',
    answer: 'We cover national programs including HEC Overseas & Indigenous PhD, Ehsaas Undergraduate Scholarship, PEEF, LUMS NOP, NUST NEED-based aid, and IBA National Talent Hunt Program with eligibility calculators.',
  },
  {
    id: 'faq-4',
    category: 'Best Match',
    question: 'How does Find Your Best Match recommend universities?',
    answer: 'Enter your region, preferred country, degree level, funding priority, optional SAT/IELTS scores, and intended major. Uni Route ranks live universities from the catalog that fit your criteria and explains why each matched.',
  },
];

export const FaqSection: React.FC = () => {
  const [openId, setOpenId] = useState<string | null>(null);

  const toggleFaq = (id: string) => {
    setOpenId(openId === id ? null : id);
  };

  return (
    <section id="faq-section" className="mt-12 pt-8 border-t border-slate-200 dark:border-slate-800 max-w-2xl mx-auto px-4">
      <div className="text-center mb-6">
        <div className="inline-flex items-center gap-1.5 text-blue-700 dark:text-blue-400 text-xs font-semibold mb-1.5">
          <HelpCircle className="w-3.5 h-3.5" />
          Got Questions?
        </div>
        <h2 className="text-xl sm:text-2xl font-extrabold text-slate-950 dark:text-white tracking-tight">
          Frequently Asked Questions
        </h2>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
          Quick answers about Uni Route, university admissions, and scholarship applications.
        </p>
      </div>

      <div className="space-y-2">
        {FAQS.map((faq) => {
          const isOpen = openId === faq.id;
          return (
            <div
              key={faq.id}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden transition-colors hover:border-blue-300 dark:hover:border-blue-700"
            >
              <button
                onClick={() => toggleFaq(faq.id)}
                className="w-full text-left px-4 py-3 flex items-center justify-between gap-3 font-bold text-xs sm:text-sm text-slate-900 dark:text-slate-100 focus:outline-none cursor-pointer"
              >
                <span className="flex items-center gap-2 min-w-0">
                  <span className="text-blue-700 dark:text-blue-400 font-bold text-[11px] shrink-0">
                    {faq.category} ·
                  </span>
                  <span className="truncate">{faq.question}</span>
                </span>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-slate-400 shrink-0 transition-transform duration-200 ${
                    isOpen ? 'rotate-180 text-blue-600 dark:text-blue-400' : ''
                  }`}
                />
              </button>

              {isOpen && (
                <div className="px-4 pb-3.5 pt-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed border-t border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50">
                  {faq.answer}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
};
