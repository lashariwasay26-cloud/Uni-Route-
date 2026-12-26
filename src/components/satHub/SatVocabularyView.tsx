import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Check, RotateCw, Search } from 'lucide-react';
import { SAT_FLASHCARDS } from '../../data/satData';
import {
  getMasteredVocabIds,
  SAT_HUB_UPDATED_EVENT,
  toggleMasteredVocabId,
} from '../../data/satHub/satHubStorage';
import { SatFlashcard } from '../../types';

const EXTENDED_SAT_VOCAB: SatFlashcard[] = [
  ...SAT_FLASHCARDS,
  {
    id: 'v-6',
    word: 'Corroborate',
    phonetic: '/kəˈräbəˌrāt/',
    partOfSpeech: 'Verb',
    definition: 'Confirm or give support to a statement, theory, or finding.',
    exampleSentence: 'Sediment core samples corroborated the geologist’s hypothesis about ancient flood cycles.',
    synonyms: ['substantiate', 'verify', 'confirm', 'validate'],
  },
  {
    id: 'v-7',
    word: 'Mitigate',
    phonetic: '/ˈmidəˌɡāt/',
    partOfSpeech: 'Verb',
    definition: 'Make something harmful, severe, or painful less intense or serious.',
    exampleSentence: 'Coastal wetlands mitigate storm surge damage during seasonal hurricanes.',
    synonyms: ['alleviate', 'attenuate', 'diminish', 'ease'],
  },
  {
    id: 'v-8',
    word: 'Equivocal',
    phonetic: '/əˈkwivək(ə)l/',
    partOfSpeech: 'Adjective',
    definition: 'Open to more than one interpretation; ambiguous or uncertain.',
    exampleSentence: 'The clinic released equivocal trial data, prompting regulators to ask for a larger study.',
    synonyms: ['ambiguous', 'inconclusive', 'indefinite', 'cryptic'],
  },
  {
    id: 'v-9',
    word: 'Ubiquitous',
    phonetic: '/yo͞oˈbikwədəs/',
    partOfSpeech: 'Adjective',
    definition: 'Present, appearing, or found everywhere.',
    exampleSentence: 'Microplastics have become ubiquitous across deep-ocean trenches.',
    synonyms: ['omnipresent', 'pervasive', 'universal', 'widespread'],
  },
  {
    id: 'v-10',
    word: 'Disparate',
    phonetic: '/ˈdispərət/',
    partOfSpeech: 'Adjective',
    definition: 'Essentially different in kind; not allowing comparison.',
    exampleSentence: 'The anthology brings together disparate poetic traditions from three continents.',
    synonyms: ['divergent', 'contrasting', 'distinct', 'dissimilar'],
  },
  {
    id: 'v-11',
    word: 'Bolster',
    phonetic: '/ˈbōlstər/',
    partOfSpeech: 'Verb',
    definition: 'Support or strengthen an argument, claim, or structure.',
    exampleSentence: 'New archival letters bolstered the historian’s reassessment of the treaty.',
    synonyms: ['reinforce', 'buttress', 'fortify', 'strengthen'],
  },
  {
    id: 'v-12',
    word: 'Preclude',
    phonetic: '/prəˈklo͞od/',
    partOfSpeech: 'Verb',
    definition: 'Prevent from happening; make impossible.',
    exampleSentence: 'Thick cloud cover precluded direct optical observation of the eclipse.',
    synonyms: ['prevent', 'foreclose', 'rule out', 'prohibit'],
  },
  {
    id: 'v-13',
    word: 'Tenuous',
    phonetic: '/ˈtenyo͞oəs/',
    partOfSpeech: 'Adjective',
    definition: 'Very weak, slight, or poorly substantiated.',
    exampleSentence: 'Critics noted only a tenuous link between the two distant archaeological sites.',
    synonyms: ['flimsy', 'insubstantial', 'fragile', 'marginal'],
  },
  {
    id: 'v-14',
    word: 'Indifferent',
    phonetic: '/inˈdif(ə)rənt/',
    partOfSpeech: 'Adjective',
    definition: 'Having no particular interest or sympathy; unconcerned.',
    exampleSentence: 'Unlike rival composers, she remained indifferent to public acclaim.',
    synonyms: ['unconcerned', 'apathetic', 'detached', 'aloof'],
  },
];

export const SatVocabularyView: React.FC = () => {
  const [, setTick] = useState(0);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [query, setQuery] = useState('');

  useEffect(() => {
    const refresh = () => setTick((t) => t + 1);
    window.addEventListener(SAT_HUB_UPDATED_EVENT, refresh);
    return () => window.removeEventListener(SAT_HUB_UPDATED_EVENT, refresh);
  }, []);

  const masteredIds = getMasteredVocabIds();
  const filteredDeck = EXTENDED_SAT_VOCAB.filter((card) => {
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return (
      card.word.toLowerCase().includes(q) ||
      card.definition.toLowerCase().includes(q) ||
      card.synonyms.some((s) => s.toLowerCase().includes(q))
    );
  });

  const activeCard = filteredDeck[Math.min(index, Math.max(0, filteredDeck.length - 1))];
  const isMastered = activeCard ? masteredIds.includes(activeCard.id) : false;

  return (
    <div className="space-y-5 pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-950 dark:text-white tracking-tight">
            Vocabulary
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            High-frequency Digital SAT Words-in-Context vocabulary with usage examples and mastery tracking.
          </p>
        </div>

        <div className="text-xs font-mono-num font-bold text-slate-600 dark:text-slate-300">
          {masteredIds.length} / {EXTENDED_SAT_VOCAB.length} mastered
        </div>
      </div>

      {/* Interactive Flashcard */}
      {activeCard && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 max-w-2xl mx-auto space-y-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span className="font-mono-num">
              Card {Math.min(index + 1, filteredDeck.length)} of {filteredDeck.length} · {activeCard.partOfSpeech}
            </span>
            <button
              onClick={() => toggleMasteredVocabId(activeCard.id)}
              className={`px-3 py-1 rounded-lg border text-xs font-bold cursor-pointer inline-flex items-center gap-1 ${
                isMastered
                  ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
              }`}
            >
              <Check className="w-3.5 h-3.5" />
              <span>{isMastered ? 'Mastered' : 'Mark mastered'}</span>
            </button>
          </div>

          <div
            onClick={() => setFlipped((f) => !f)}
            className="min-h-[210px] rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 p-6 flex flex-col items-center justify-center text-center cursor-pointer transition-colors hover:bg-slate-100/60 dark:hover:bg-slate-800/40 space-y-3"
          >
            {!flipped ? (
              <>
                <div className="text-3xl font-extrabold text-slate-950 dark:text-white tracking-tight">
                  {activeCard.word}
                </div>
                <div className="text-sm font-mono-num text-slate-500 dark:text-slate-400">
                  {activeCard.phonetic}
                </div>
                <div className="text-xs font-semibold text-blue-600 dark:text-blue-400 inline-flex items-center gap-1 pt-2">
                  <RotateCw className="w-3.5 h-3.5" />
                  <span>Click card to reveal definition</span>
                </div>
              </>
            ) : (
              <>
                <div className="text-base sm:text-lg font-bold text-slate-950 dark:text-white">
                  {activeCard.definition}
                </div>
                <p className="text-xs sm:text-sm italic text-slate-600 dark:text-slate-300 max-w-lg">
                  "{activeCard.exampleSentence}"
                </p>
                <div className="text-xs text-slate-500 dark:text-slate-400 pt-1">
                  <span className="font-bold">Synonyms:</span> {activeCard.synonyms.join(', ')}
                </div>
              </>
            )}
          </div>

          <div className="flex items-center justify-between gap-2">
            <button
              disabled={index === 0}
              onClick={() => {
                setIndex((i) => Math.max(0, i - 1));
                setFlipped(false);
              }}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold disabled:opacity-40 cursor-pointer inline-flex items-center gap-1"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Previous</span>
            </button>

            <button
              disabled={index >= filteredDeck.length - 1}
              onClick={() => {
                setIndex((i) => Math.min(filteredDeck.length - 1, i + 1));
                setFlipped(false);
              }}
              className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold disabled:opacity-40 cursor-pointer inline-flex items-center gap-1"
            >
              <span>Next Card</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Searchable Word List */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-base font-bold text-slate-950 dark:text-white">Full Word Bank</h2>
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setIndex(0);
              }}
              placeholder="Filter vocabulary..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100"
            />
          </div>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {filteredDeck.map((card, i) => {
            const done = masteredIds.includes(card.id);
            return (
              <div
                key={card.id}
                onClick={() => {
                  setIndex(i);
                  setFlipped(true);
                }}
                className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40 px-2 rounded-lg"
              >
                <div>
                  <div className="text-sm font-bold text-slate-950 dark:text-white">
                    {card.word}{' '}
                    <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                      ({card.partOfSpeech})
                    </span>
                  </div>
                  <div className="text-xs text-slate-600 dark:text-slate-400">{card.definition}</div>
                </div>
                <span
                  className={`text-xs font-bold shrink-0 ${
                    done ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400 dark:text-slate-500'
                  }`}
                >
                  {done ? 'Mastered ✓' : 'Reviewing'}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
