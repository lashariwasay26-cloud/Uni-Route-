import { SAT_QUESTIONS } from '../satData';
import { SAT_READING_ELITE_PASSAGES } from '../reading/satReadingElitePassages';
import { getAllLoadedDrillQuestions, loadDrillQuestions, SatDrillQuestion } from '../satDrills/index';
import {
  supabase,
  isSupabaseConfigured,
  getLocalStorageCache,
  fetchSatReadingChapter1FromSupabase,
  fetchSatReadingChapter2FromSupabase,
  fetchSatReadingChapter3FromSupabase,
  fetchSatReadingChapter4FromSupabase,
  fetchSatReadingChapter5FromSupabase,
  fetchSatReadingChapter6FromSupabase,
} from '../../lib/supabase';
import { ReadingQuestion, ReadingSectionItem } from '../reading/readingTypes';
import { FullSatWritingChapter, WritingExerciseQuestion } from '../writing/satWritingTypes';
import { FullSatMathChapter, MathDiagramSpec, MathExerciseQuestion, MathTableData } from '../satMathConcepts';

export interface DomainTaxonomyItem {
  domain: string;
  section: 'Reading & Writing' | 'Math';
  skills: string[];
}

export const RW_DOMAIN_TAXONOMY: DomainTaxonomyItem[] = [
  {
    domain: 'Craft and Structure',
    section: 'Reading & Writing',
    skills: ['Words in Context', 'Text Structure and Purpose', 'Cross-Text Connections'],
  },
  {
    domain: 'Expression of Ideas',
    section: 'Reading & Writing',
    skills: ['Rhetorical Synthesis', 'Transitions'],
  },
  {
    domain: 'Information and Ideas',
    section: 'Reading & Writing',
    skills: ['Central Ideas and Details', 'Command of Evidence', 'Inferences'],
  },
  {
    domain: 'Standard English Conventions',
    section: 'Reading & Writing',
    skills: ['Boundaries', 'Form, Structure, and Sense'],
  },
];

export const MATH_DOMAIN_TAXONOMY: DomainTaxonomyItem[] = [
  {
    domain: 'Algebra',
    section: 'Math',
    skills: [
      'Linear equations in one variable',
      'Linear equations in two variables',
      'Linear functions',
      'Systems of two linear equations in two variables',
      'Linear inequalities in one or two variables',
    ],
  },
  {
    domain: 'Advanced Math',
    section: 'Math',
    skills: [
      'Equivalent expressions',
      'Nonlinear equations in one variable and systems of equations in two variables',
      'Nonlinear functions',
    ],
  },
  {
    domain: 'Problem-Solving and Data Analysis',
    section: 'Math',
    skills: [
      'Ratios, rates, proportional relationships, and units',
      'Percentages',
      'One-variable data: Distributions and measures of center and spread',
      'Two-variable data: Models and scatterplots',
      'Probability and conditional probability',
      'Inference from sample statistics and margin of error',
      'Evaluating statistical claims: Observational studies and experiments',
    ],
  },
  {
    domain: 'Geometry and Trigonometry',
    section: 'Math',
    skills: [
      'Area and volume',
      'Lines, angles, and triangles',
      'Right triangles and trigonometry',
      'Circles',
    ],
  },
];

export interface UnifiedSatQuestion {
  id: string;
  section: 'Reading & Writing' | 'Math';
  domain: string;
  skill: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  sourceLabel: string;
  responseType: 'MCQ' | 'SPR';
  passage?: string;
  passageTitle?: string;
  prompt: string;
  expression?: string;
  tableData?: {
    title?: string;
    headers: string[];
    rows: (string | number)[][];
    note?: string;
  };
  diagram?: MathDiagramSpec;
  diagrams?: MathDiagramSpec[];
  options: string[];
  correctIndex: number;
  correctAnswerText?: string;
  explanation: string;
  whyCorrect?: string;
  distractorNotes?: { label: string; text: string }[];
  trapToAvoid?: string;
  eliminationShortcut?: string;
}

export interface SatBankPrefetchStatus {
  loadedSources: number;
  totalSources: number;
  isLoading: boolean;
}

// In-memory registries bypass browser localStorage 5MB quota limits so every chapter + drill stays loaded
const memoryReadingChapters: Record<number, any> = {};
const memoryWritingChapters: Record<number, FullSatWritingChapter> = {};
const memoryMathChapters: Record<number, FullSatMathChapter> = {};
const memoryDrills: Record<number, SatDrillQuestion[]> = {};

const directReadingExercises: Record<number, any[]> = {};
const directWritingExercises: Record<number, any[]> = {};
const directMathExercises: Record<number, any[]> = {};

const TOTAL_SOURCE_COUNT = 6 + 7 + 11 + 5; // 29 remote datasets

let isPrefetching = false;
let activePrefetchPromise: Promise<void> | null = null;
const progressListeners = new Set<() => void>();

function notifyListeners() {
  progressListeners.forEach((cb) => {
    try {
      cb();
    } catch {
      // ignore listener errors
    }
  });
}

function hydrateFromLocalStorageCaches() {
  for (let ch = 1; ch <= 6; ch++) {
    if (!memoryReadingChapters[ch]) {
      const cached = getLocalStorageCache<any>(`sat_reading_ch${ch}_cache`);
      if (cached) memoryReadingChapters[ch] = cached;
    }
  }
  for (let ch = 1; ch <= 7; ch++) {
    if (!memoryWritingChapters[ch]) {
      const cached = getLocalStorageCache<FullSatWritingChapter>(`sat_writing_ch${ch}_cache`);
      if (cached) memoryWritingChapters[ch] = cached;
    }
  }
  for (let ch = 1; ch <= 11; ch++) {
    if (!memoryMathChapters[ch]) {
      const cached = getLocalStorageCache<FullSatMathChapter>(`sat_math_ch${ch}_cache`);
      if (cached) memoryMathChapters[ch] = cached;
    }
  }
  for (let d = 1; d <= 5; d++) {
    if (!memoryDrills[d]) {
      const cached = getLocalStorageCache<SatDrillQuestion[]>(`sat_drill_${d}_cache`);
      if (cached && Array.isArray(cached) && cached.length > 0) {
        memoryDrills[d] = cached;
      }
    }
  }
}

export function getPrefetchStatus(): SatBankPrefetchStatus {
  hydrateFromLocalStorageCaches();
  let loaded = 0;
  for (let ch = 1; ch <= 6; ch++) {
    if (memoryReadingChapters[ch] || directReadingExercises[ch]?.length) loaded++;
  }
  for (let ch = 1; ch <= 7; ch++) {
    if (memoryWritingChapters[ch] || directWritingExercises[ch]?.length) loaded++;
  }
  for (let ch = 1; ch <= 11; ch++) {
    if (memoryMathChapters[ch] || directMathExercises[ch]?.length) loaded++;
  }
  for (let d = 1; d <= 5; d++) {
    if (memoryDrills[d]?.length) loaded++;
  }
  return {
    loadedSources: loaded,
    totalSources: TOTAL_SOURCE_COUNT,
    isLoading: isPrefetching,
  };
}

function normalizeDifficulty(raw?: string | number): 'Easy' | 'Medium' | 'Hard' {
  if (typeof raw === 'number') {
    if (raw <= 2) return 'Easy';
    if (raw >= 4) return 'Hard';
    return 'Medium';
  }
  const lower = (raw || '').toLowerCase();
  if (lower.includes('easy') || lower.includes('found')) return 'Easy';
  if (lower.includes('hard') || lower.includes('elite') || lower.includes('adv')) return 'Hard';
  return 'Medium';
}

function letterToIndex(letter?: string | null): number {
  if (!letter) return 0;
  const clean = String(letter).trim().toUpperCase().replace(/[^A-D]/g, '');
  const idx = ['A', 'B', 'C', 'D'].indexOf(clean.charAt(0));
  return idx >= 0 ? idx : 0;
}

function extractOptionTexts(rawOptions: any): string[] {
  if (!Array.isArray(rawOptions)) return [];
  return rawOptions
    .map((o) => {
      if (typeof o === 'string') return o;
      if (o && typeof o === 'object') return o.text ?? o.label ?? o.value ?? '';
      return String(o ?? '');
    })
    .filter((s) => s.length > 0);
}

function classifyRwDomainSkill(rawTopic: string, chapterNum?: number): { domain: string; skill: string } {
  const t = (rawTopic || '').toLowerCase();

  if (t.includes('vocab') || t.includes('word') || t.includes('context') || chapterNum === 3) {
    return { domain: 'Craft and Structure', skill: 'Words in Context' };
  }
  if (t.includes('cross-text') || t.includes('paired') || t.includes('relationship') || chapterNum === 5) {
    return { domain: 'Craft and Structure', skill: 'Cross-Text Connections' };
  }
  if (t.includes('purpose') || t.includes('structure') || t.includes('tone') || t.includes('rhetor') || chapterNum === 4) {
    if (t.includes('synthes')) {
      return { domain: 'Expression of Ideas', skill: 'Rhetorical Synthesis' };
    }
    return { domain: 'Craft and Structure', skill: 'Text Structure and Purpose' };
  }
  if (t.includes('transition')) {
    return { domain: 'Expression of Ideas', skill: 'Transitions' };
  }
  if (t.includes('synthes') || t.includes('note') || t.includes('concise') || t.includes('modifier')) {
    return { domain: 'Expression of Ideas', skill: 'Rhetorical Synthesis' };
  }
  if (
    t.includes('boundary') ||
    t.includes('boundaries') ||
    t.includes('punctuation') ||
    t.includes('clause') ||
    t.includes('semicolon') ||
    t.includes('comma')
  ) {
    return { domain: 'Standard English Conventions', skill: 'Boundaries' };
  }
  if (
    t.includes('pronoun') ||
    t.includes('verb') ||
    t.includes('tense') ||
    t.includes('agreement') ||
    t.includes('convention') ||
    t.includes('grammar') ||
    t.includes('parallel') ||
    t.includes('apostrophe')
  ) {
    return { domain: 'Standard English Conventions', skill: 'Form, Structure, and Sense' };
  }
  if (t.includes('infer')) {
    return { domain: 'Information and Ideas', skill: 'Inferences' };
  }
  if (t.includes('evidence') || t.includes('data') || t.includes('table') || t.includes('graph') || chapterNum === 2 || chapterNum === 6) {
    return { domain: 'Information and Ideas', skill: 'Command of Evidence' };
  }
  return { domain: 'Information and Ideas', skill: 'Central Ideas and Details' };
}

function classifyMathDomainSkill(rawTopic: string, chapterNum?: number): { domain: string; skill: string } {
  const t = (rawTopic || '').toLowerCase();

  if (t.includes('circle')) {
    return { domain: 'Geometry and Trigonometry', skill: 'Circles' };
  }
  if (t.includes('trig') || t.includes('sine') || t.includes('cosine') || t.includes('right triangle')) {
    return { domain: 'Geometry and Trigonometry', skill: 'Right triangles and trigonometry' };
  }
  if (t.includes('volume') || t.includes('area') || t.includes('surface')) {
    return { domain: 'Geometry and Trigonometry', skill: 'Area and volume' };
  }
  if (t.includes('angle') || t.includes('triangle') || t.includes('geometry') || t.includes('parallel') || chapterNum === 9) {
    return { domain: 'Geometry and Trigonometry', skill: 'Lines, angles, and triangles' };
  }
  if (t.includes('percent')) {
    return { domain: 'Problem-Solving and Data Analysis', skill: 'Percentages' };
  }
  if (t.includes('probab')) {
    return { domain: 'Problem-Solving and Data Analysis', skill: 'Probability and conditional probability' };
  }
  if (t.includes('margin of error') || t.includes('sample') || t.includes('confidence')) {
    return { domain: 'Problem-Solving and Data Analysis', skill: 'Inference from sample statistics and margin of error' };
  }
  if (t.includes('observational') || t.includes('experiment') || t.includes('causation') || t.includes('bias')) {
    return { domain: 'Problem-Solving and Data Analysis', skill: 'Evaluating statistical claims: Observational studies and experiments' };
  }
  if (t.includes('scatter') || t.includes('line of best fit') || t.includes('two-variable')) {
    return { domain: 'Problem-Solving and Data Analysis', skill: 'Two-variable data: Models and scatterplots' };
  }
  if (t.includes('mean') || t.includes('median') || t.includes('standard deviation') || t.includes('stat') || t.includes('data') || chapterNum === 8) {
    return { domain: 'Problem-Solving and Data Analysis', skill: 'One-variable data: Distributions and measures of center and spread' };
  }
  if (t.includes('ratio') || t.includes('rate') || t.includes('proportion') || t.includes('unit') || chapterNum === 7) {
    return { domain: 'Problem-Solving and Data Analysis', skill: 'Ratios, rates, proportional relationships, and units' };
  }
  if (t.includes('exponent') || t.includes('polynomial') || t.includes('factor') || t.includes('equivalent') || chapterNum === 2 || chapterNum === 6) {
    return { domain: 'Advanced Math', skill: 'Equivalent expressions' };
  }
  if (t.includes('quadratic') || t.includes('parabola') || t.includes('nonlinear') || t.includes('radical') || t.includes('rational') || chapterNum === 4 || chapterNum === 5) {
    if (t.includes('function') || t.includes('graph') || t.includes('transform')) {
      return { domain: 'Advanced Math', skill: 'Nonlinear functions' };
    }
    return { domain: 'Advanced Math', skill: 'Nonlinear equations in one variable and systems of equations in two variables' };
  }
  if (t.includes('inequalit')) {
    return { domain: 'Algebra', skill: 'Linear inequalities in one or two variables' };
  }
  if (t.includes('system')) {
    return { domain: 'Algebra', skill: 'Systems of two linear equations in two variables' };
  }
  if (t.includes('two variable') || t.includes('slope') || t.includes('intercept')) {
    return { domain: 'Algebra', skill: 'Linear equations in two variables' };
  }
  if (t.includes('function') || chapterNum === 10 || chapterNum === 11) {
    return { domain: 'Algebra', skill: 'Linear functions' };
  }
  if (chapterNum === 3) {
    return { domain: 'Algebra', skill: 'Systems of two linear equations in two variables' };
  }
  return { domain: 'Algebra', skill: 'Linear equations in one variable' };
}

function mapDrillDomainSkill(section: 'Reading & Writing' | 'Math', rawDomain: string, rawSkill: string): { domain: string; skill: string } {
  const taxonomy = section === 'Math' ? MATH_DOMAIN_TAXONOMY : RW_DOMAIN_TAXONOMY;
  const domainLower = (rawDomain || '').toLowerCase();
  const skillLower = (rawSkill || '').toLowerCase();

  for (const dom of taxonomy) {
    if (dom.domain.toLowerCase() === domainLower || domainLower.includes(dom.domain.toLowerCase())) {
      const matchedSkill = dom.skills.find(
        (s) => s.toLowerCase() === skillLower || s.toLowerCase().includes(skillLower) || skillLower.includes(s.toLowerCase().split(':')[0])
      );
      return { domain: dom.domain, skill: matchedSkill || dom.skills[0] };
    }
  }

  return section === 'Math'
    ? classifyMathDomainSkill(`${rawDomain} ${rawSkill}`)
    : classifyRwDomainSkill(`${rawDomain} ${rawSkill}`);
}

function convertReadingTable(q: any, sectionItem?: ReadingSectionItem) {
  const raw = q?.dataFigure || q?.tableData || sectionItem?.dataFigure || sectionItem?.tableData;
  if (!raw || !Array.isArray(raw.rows) || raw.rows.length === 0) return undefined;
  const headers = raw.headers || raw.columns || [];
  return {
    title: raw.title,
    headers,
    rows: raw.rows,
    note: raw.note || raw.notes || raw.caption,
  };
}

function convertMathTable(q: any): UnifiedSatQuestion['tableData'] {
  const t: MathTableData | undefined = q?.table || q?.tableData || q?.tables?.[0] || q?.tablesData?.[0];
  if (!t || !Array.isArray(t.rows) || t.rows.length === 0) return undefined;
  return {
    title: t.title,
    headers: t.headers || [],
    rows: t.rows,
  };
}

export function collectAvailableBankQuestions(): UnifiedSatQuestion[] {
  hydrateFromLocalStorageCaches();
  const byId = new Map<string, UnifiedSatQuestion>();
  const add = (q: UnifiedSatQuestion) => {
    if (!q.id || !q.prompt?.trim()) return;
    if (q.responseType === 'MCQ' && (!Array.isArray(q.options) || q.options.length < 2)) return;
    if (q.responseType === 'SPR' && !q.correctAnswerText?.trim()) return;
    if (!byId.has(q.id)) {
      byId.set(q.id, q);
    }
  };

  // 1. Core SAT_QUESTIONS (instant static)
  SAT_QUESTIONS.forEach((sq) => {
    const isMath = sq.section === 'Math' || (sq.section === 'Drills' && sq.topic.toLowerCase().includes('math'));
    const sec: 'Reading & Writing' | 'Math' = isMath ? 'Math' : 'Reading & Writing';
    const mapped = isMath ? classifyMathDomainSkill(sq.topic) : classifyRwDomainSkill(sq.topic);
    add({
      id: `core_${sq.id}`,
      section: sec,
      domain: mapped.domain,
      skill: mapped.skill,
      difficulty: sq.difficulty,
      sourceLabel: 'Core Practice Matrix',
      responseType: 'MCQ',
      prompt: sq.question,
      options: sq.options,
      correctIndex: sq.correctIndex,
      explanation: sq.explanation,
    });
  });

  // 2. Elite Reading Passages (instant static)
  SAT_READING_ELITE_PASSAGES.forEach((ep) => {
    ep.questions.forEach((q) => {
      const opts = extractOptionTexts(q.options);
      if (opts.length < 2 || !q.prompt?.trim()) return;
      const mapped = classifyRwDomainSkill(`${ep.domain} ${q.skillTag} ${q.label || ''}`);
      add({
        id: `elite_${ep.id}_${q.id}`,
        section: 'Reading & Writing',
        domain: mapped.domain,
        skill: mapped.skill,
        difficulty: normalizeDifficulty(q.difficulty),
        sourceLabel: `Elite Passage #${ep.passageNumber}`,
        responseType: 'MCQ',
        passageTitle: ep.title,
        passage: ep.passageText,
        prompt: q.prompt,
        options: opts,
        correctIndex: q.correctAnswerIndex ?? letterToIndex(q.correctAnswer),
        explanation: q.whyCorrect || q.coreReasoning || '',
        whyCorrect: q.whyCorrect,
        distractorNotes: q.distractorExplanations?.map((d) => ({
          label: d.optionLabel,
          text: d.explanation,
        })),
        trapToAvoid: q.trapToAvoid,
        eliminationShortcut: q.eliminationShortcut,
      });
    });
  });

  // 3. Reading Chapters 1-6 (in-memory + localStorage + direct fallback)
  for (let ch = 1; ch <= 6; ch++) {
    const chapterData = memoryReadingChapters[ch];
    const seenReadingIds = new Set<string>();

    const pushReadingQuestion = (q: any, modLabel: string, sec?: ReadingSectionItem) => {
      if (!q?.prompt?.trim()) return;
      const opts = extractOptionTexts(q.options);
      if (opts.length < 2) return;
      const qKey = String(q.id || q.questionNumber || q.prompt.slice(0, 40));
      if (seenReadingIds.has(qKey)) return;
      seenReadingIds.add(qKey);

      const passageObj = q.passage || sec?.passage;
      const passageText = passageObj?.text || q.passageText || q.passage_text;
      const passageTitle = passageObj?.title || q.passageTitle || q.passage_title;
      const mapped = classifyRwDomainSkill(`${modLabel} ${q.label || ''}`, ch);
      const corrIdx =
        typeof q.correctAnswerIndex === 'number'
          ? q.correctAnswerIndex
          : typeof q.correct_answer_index === 'number'
          ? q.correct_answer_index
          : letterToIndex(q.correctAnswer || q.correct_answer);

      add({
        id: `rch${ch}_${qKey}`,
        section: 'Reading & Writing',
        domain: mapped.domain,
        skill: mapped.skill,
        difficulty: ch >= 5 ? 'Hard' : ch >= 3 ? 'Medium' : 'Easy',
        sourceLabel: `Reading Ch.${ch}${modLabel ? ` · ${modLabel}` : ''}`,
        responseType: 'MCQ',
        passageTitle,
        passage: passageText,
        tableData: convertReadingTable(q, sec),
        prompt: q.prompt,
        options: opts,
        correctIndex: Math.max(0, corrIdx),
        explanation: q.whyCorrect || q.why_correct || '',
        whyCorrect: q.whyCorrect || q.why_correct,
        distractorNotes: (q.distractorExplanations || q.distractor_explanations)?.map((d: any) => ({
          label: d.optionLabel || d.label || '',
          text: d.explanation || d.whyWrong || '',
        })),
        trapToAvoid: q.trapToAvoid,
        eliminationShortcut: q.eliminationShortcut,
      });
    };

    if (chapterData?.modules && Array.isArray(chapterData.modules)) {
      chapterData.modules.forEach((mod: any) => {
        const modTitle = mod.title || mod.moduleTitle || `Module ${mod.moduleNumber || ''}`;
        (mod.sections || []).forEach((s: ReadingSectionItem) => {
          (s.questions || []).forEach((q: ReadingQuestion) => pushReadingQuestion(q, modTitle, s));
        });
        (mod.practiceQuestions || []).forEach((q: ReadingQuestion) => pushReadingQuestion(q, modTitle));
      });
    }

    if (Array.isArray(chapterData?.practiceQuestions)) {
      chapterData.practiceQuestions.forEach((q: any) => {
        pushReadingQuestion(q, q.moduleNumber ? `Module ${q.moduleNumber}` : 'Chapter Practice');
      });
    }

    if (Array.isArray(directReadingExercises[ch])) {
      directReadingExercises[ch].forEach((row: any) => {
        pushReadingQuestion(
          row,
          row.module_number ? `Module ${row.module_number}` : 'Chapter Practice'
        );
      });
    }
  }

  // 4. Writing Chapters 1-7 (in-memory + localStorage + direct fallback)
  for (let ch = 1; ch <= 7; ch++) {
    const cached = memoryWritingChapters[ch];
    if (cached?.exerciseBlocks && Array.isArray(cached.exerciseBlocks)) {
      cached.exerciseBlocks.forEach((blk) => {
        (blk.questions || []).forEach((q: WritingExerciseQuestion) => {
          const opts = extractOptionTexts(q.options);
          if (!q?.prompt?.trim() || opts.length < 2) return;
          const mapped = classifyRwDomainSkill(`${q.skillTag || ''} ${blk.title || ''} ${cached.chapterTitle || ''}`);
          add({
            id: `wch${ch}_b${blk.blockNumber}_${q.id}`,
            section: 'Reading & Writing',
            domain: mapped.domain,
            skill: mapped.skill,
            difficulty: normalizeDifficulty(q.difficulty),
            sourceLabel: `Writing Ch.${ch} · ${blk.title}`,
            responseType: 'MCQ',
            passage: q.contextSentence || undefined,
            tableData: q.dataFigure
              ? {
                  title: q.dataFigure.title,
                  headers: q.dataFigure.headers,
                  rows: q.dataFigure.rows,
                  note: q.dataFigure.note,
                }
              : undefined,
            prompt: q.prompt,
            options: opts,
            correctIndex: Math.max(0, q.correctAnswer ?? 0),
            explanation: q.explanation?.whyCorrect || q.explanation?.coreReasoning || '',
            whyCorrect: q.explanation?.whyCorrect,
            distractorNotes: q.explanation?.distractorAnalysis?.map((d) => ({
              label: d.optionLabel,
              text: d.whyWrong,
            })),
            trapToAvoid: q.explanation?.trapToAvoid,
            eliminationShortcut: q.explanation?.eliminationShortcut,
          });
        });
      });
    } else if (Array.isArray(directWritingExercises[ch])) {
      directWritingExercises[ch].forEach((row: any) => {
        const opts = extractOptionTexts(row.options);
        if (!row?.prompt?.trim() || opts.length < 2) return;
        const mapped = classifyRwDomainSkill(`${row.skill_tag || ''} ${row.block_title || ''}`);
        add({
          id: `wch${ch}_raw_${row.id || row.question_number}`,
          section: 'Reading & Writing',
          domain: mapped.domain,
          skill: mapped.skill,
          difficulty: normalizeDifficulty(row.difficulty),
          sourceLabel: `Writing Ch.${ch} · ${row.block_title || 'Exercise'}`,
          responseType: 'MCQ',
          passage: row.context_sentence || undefined,
          tableData: row.data_figure || undefined,
          prompt: row.prompt,
          options: opts,
          correctIndex: typeof row.correct_answer === 'number' ? row.correct_answer : letterToIndex(row.correct_answer),
          explanation: row.why_correct || row.core_reasoning || '',
          whyCorrect: row.why_correct,
          distractorNotes: Array.isArray(row.distractor_analysis)
            ? row.distractor_analysis.map((d: any) => ({
                label: d.optionLabel || d.label || '',
                text: d.whyWrong || d.explanation || '',
              }))
            : undefined,
          trapToAvoid: row.trap_to_avoid,
          eliminationShortcut: row.elimination_shortcut,
        });
      });
    }
  }

  // 5. Math Chapters 1-11 (in-memory + localStorage + direct fallback)
  for (let ch = 1; ch <= 11; ch++) {
    const cached = memoryMathChapters[ch];
    if (cached?.exerciseGroups && Array.isArray(cached.exerciseGroups)) {
      cached.exerciseGroups.forEach((grp) => {
        (grp.questions || []).forEach((q: MathExerciseQuestion) => {
          if (!q?.question?.trim()) return;
          const opts = extractOptionTexts(q.options);
          const isSpr = opts.length < 2;
          if (isSpr && !q.correctAnswerText?.trim()) return;

          const mapped = classifyMathDomainSkill(`${grp.title || ''} ${cached.chapterTitle || ''} ${q.question}`, ch);
          const distractorNotes = q.distractorExplanations
            ? Object.entries(q.distractorExplanations).map(([idx, text]) => ({
                label: ['A', 'B', 'C', 'D'][Number(idx)] || idx,
                text,
              }))
            : undefined;
          add({
            id: `mch${ch}_ex${grp.exerciseNumber}_${q.id}`,
            section: 'Math',
            domain: mapped.domain,
            skill: mapped.skill,
            difficulty: grp.title.toLowerCase().includes('hard') || grp.exerciseNumber >= 2 ? 'Hard' : 'Medium',
            sourceLabel: `Math Ch.${ch} · ${cached.chapterTitle}`,
            responseType: isSpr ? 'SPR' : 'MCQ',
            prompt: q.question,
            expression: q.expression,
            tableData: convertMathTable(q),
            diagram: q.diagram,
            diagrams: q.diagrams,
            options: isSpr ? [] : opts,
            correctIndex: Math.max(0, q.correctIndex ?? 0),
            correctAnswerText: q.correctAnswerText,
            explanation: q.explanation || (q.correctAnswerText ? `Correct Answer: ${q.correctAnswerText}` : ''),
            distractorNotes,
          });
        });
      });
    } else if (Array.isArray(directMathExercises[ch])) {
      directMathExercises[ch].forEach((row: any) => {
        if (!row?.question?.trim()) return;
        const opts = extractOptionTexts(row.options);
        const isSpr = opts.length < 2;
        if (isSpr && !row.correct_answer_text?.trim()) return;

        const mapped = classifyMathDomainSkill(`${row.exercise_title || ''} ${row.question}`, ch);
        const distractorNotes =
          row.distractor_explanations && typeof row.distractor_explanations === 'object'
            ? Object.entries(row.distractor_explanations).map(([idx, text]) => ({
                label: ['A', 'B', 'C', 'D'][Number(idx)] || idx,
                text: String(text || ''),
              }))
            : undefined;
        add({
          id: `mch${ch}_raw_${row.id || row.question_number}`,
          section: 'Math',
          domain: mapped.domain,
          skill: mapped.skill,
          difficulty:
            String(row.exercise_title || '').toLowerCase().includes('hard') || (row.exercise_number || 1) >= 2
              ? 'Hard'
              : 'Medium',
          sourceLabel: `Math Ch.${ch}${row.exercise_title ? ` · ${row.exercise_title}` : ''}`,
          responseType: isSpr ? 'SPR' : 'MCQ',
          prompt: row.question,
          expression: row.expression || undefined,
          tableData: convertMathTable({
            table: row.table_data,
            tablesData: row.tables_data,
          }),
          diagram: row.diagram || undefined,
          diagrams: row.diagrams || undefined,
          options: isSpr ? [] : opts,
          correctIndex: Math.max(0, row.correct_index ?? 0),
          correctAnswerText: row.correct_answer_text || undefined,
          explanation: row.explanation || (row.correct_answer_text ? `Correct Answer: ${row.correct_answer_text}` : ''),
          distractorNotes,
        });
      });
    }
  }

  // 6. Adaptive Drills 1-5 (ALL 735 questions: BOTH MCQ and Math SPR!)
  const drillPool: SatDrillQuestion[] = [];
  const seenDrillIds = new Set<string>();
  for (let d = 1; d <= 5; d++) {
    const list = memoryDrills[d];
    if (Array.isArray(list)) {
      list.forEach((dq) => {
        if (!seenDrillIds.has(dq.id)) {
          seenDrillIds.add(dq.id);
          drillPool.push(dq);
        }
      });
    }
  }
  getAllLoadedDrillQuestions().forEach((dq) => {
    if (!seenDrillIds.has(dq.id)) {
      seenDrillIds.add(dq.id);
      drillPool.push(dq);
    }
  });

  drillPool.forEach((dq) => {
    if (!dq.questionText?.trim()) return;
    const opts = extractOptionTexts(dq.choices);
    const isSpr = dq.responseType === 'SPR' || opts.length < 2;
    const ansText = String(dq.correctAnswer ?? '').trim();
    if (isSpr && !ansText) return;

    const mapped = mapDrillDomainSkill(dq.section, dq.domain, dq.skill);
    add({
      id: `drill_${dq.id}`,
      section: dq.section,
      domain: mapped.domain,
      skill: mapped.skill,
      difficulty: normalizeDifficulty(dq.difficulty),
      sourceLabel: `SAT Drill ${dq.drillId} · ${dq.module}`,
      responseType: isSpr ? 'SPR' : 'MCQ',
      passage: dq.passage || dq.stimulus,
      prompt: dq.questionText,
      options: isSpr ? [] : opts,
      correctIndex: isSpr ? 0 : letterToIndex(ansText),
      correctAnswerText: isSpr ? ansText : opts[letterToIndex(ansText)] || ansText,
      explanation: dq.explanation || '',
    });
  });

  return Array.from(byId.values());
}

async function fetchDirectExercisesTable(tableName: string, orderCol?: string): Promise<any[] | null> {
  if (!isSupabaseConfigured() || !supabase) return null;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      let query = supabase.from(tableName).select('*').range(0, 999);
      if (orderCol) {
        query = query.order(orderCol, { ascending: true });
      }
      const { data, error } = await query;
      if (!error && Array.isArray(data) && data.length > 0) {
        return data;
      }
    } catch {
      // retry once on transient failure
    }
  }
  return null;
}

export async function prefetchAllSatQuestionSources(
  onProgress?: () => void,
  forceRetry = false
): Promise<void> {
  if (onProgress) {
    progressListeners.add(onProgress);
  }

  hydrateFromLocalStorageCaches();
  notifyListeners();

  if (activePrefetchPromise) {
    return activePrefetchPromise;
  }

  const readingFetchers = [
    null,
    fetchSatReadingChapter1FromSupabase,
    fetchSatReadingChapter2FromSupabase,
    fetchSatReadingChapter3FromSupabase,
    fetchSatReadingChapter4FromSupabase,
    fetchSatReadingChapter5FromSupabase,
    fetchSatReadingChapter6FromSupabase,
  ];

  const tasks: (() => Promise<void>)[] = [];

  for (let ch = 1; ch <= 6; ch++) {
    if (forceRetry || (!memoryReadingChapters[ch] && !directReadingExercises[ch])) {
      const fetcher = readingFetchers[ch]!;
      tasks.push(async () => {
        try {
          const res = await fetcher();
          if (res?.data) {
            memoryReadingChapters[ch] = res.data;
          } else {
            const direct = await fetchDirectExercisesTable(`sat_reading_ch${ch}_exercises`, 'question_number');
            if (direct) directReadingExercises[ch] = direct;
          }
        } catch {
          const direct = await fetchDirectExercisesTable(`sat_reading_ch${ch}_exercises`, 'question_number');
          if (direct) directReadingExercises[ch] = direct;
        }
        notifyListeners();
      });
    }
  }

  for (let ch = 1; ch <= 7; ch++) {
    if (forceRetry || (!memoryWritingChapters[ch] && !directWritingExercises[ch])) {
      tasks.push(async () => {
        const direct = await fetchDirectExercisesTable(`sat_writing_ch${ch}_exercises`, 'sort_order');
        if (direct) directWritingExercises[ch] = direct;
        notifyListeners();
      });
    }
  }

  for (let ch = 1; ch <= 11; ch++) {
    if (forceRetry || (!memoryMathChapters[ch] && !directMathExercises[ch])) {
      tasks.push(async () => {
        const direct = await fetchDirectExercisesTable(`sat_math_ch${ch}_exercises`, 'question_number');
        if (direct) directMathExercises[ch] = direct;
        notifyListeners();
      });
    }
  }

  for (let d = 1; d <= 5; d++) {
    if (forceRetry || !memoryDrills[d]?.length) {
      tasks.push(async () => {
        try {
          const res = await loadDrillQuestions(d);
          if (res?.questions?.length) {
            memoryDrills[d] = res.questions;
          } else {
            const direct = await fetchDirectExercisesTable(`sat_drill_${d}`, 'sort_order');
            if (direct) {
              memoryDrills[d] = direct.map((r: any) => ({
                id: r.id,
                drillId: r.drill_id,
                section: r.section,
                module: r.module,
                route: r.route,
                questionNumber: r.question_number,
                domain: r.domain,
                skill: r.skill,
                subskill: r.subskill || undefined,
                difficulty: r.difficulty,
                passage: r.passage || undefined,
                stimulus: r.stimulus || undefined,
                questionText: r.question_text,
                choices: r.choices || [],
                correctAnswer: r.correct_answer,
                explanation: r.explanation,
                responseType: r.response_type,
                discriminationEstimate: Number(r.discrimination_estimate) || 1.0,
                estimatedTimeSeconds: r.estimated_time_seconds || 60,
              }));
            }
          }
        } catch {
          // ignore per-drill transient error
        }
        notifyListeners();
      });
    }
  }

  if (tasks.length === 0) {
    notifyListeners();
    return;
  }

  isPrefetching = true;
  notifyListeners();

  activePrefetchPromise = (async () => {
    let cursor = 0;
    const workers = Array.from({ length: Math.min(3, tasks.length) }, async () => {
      while (cursor < tasks.length) {
        const idx = cursor++;
        await tasks[idx]();
      }
    });
    await Promise.allSettled(workers);
  })().finally(() => {
    isPrefetching = false;
    activePrefetchPromise = null;
    notifyListeners();
  });

  return activePrefetchPromise;
}

export function pickDailyChallengeQuestions(allQuestions: UnifiedSatQuestion[], dateKey: string): UnifiedSatQuestion[] {
  const mcqOnly = allQuestions.filter((q) => q.responseType === 'MCQ' && q.options.length >= 2);
  const rw = mcqOnly.filter((q) => q.section === 'Reading & Writing');
  const math = mcqOnly.filter((q) => q.section === 'Math');

  let seed = 0;
  for (let i = 0; i < dateKey.length; i++) {
    seed = (seed * 31 + dateKey.charCodeAt(i)) >>> 0;
  }

  const pickTwo = (pool: UnifiedSatQuestion[], offset: number): UnifiedSatQuestion[] => {
    if (pool.length === 0) return [];
    if (pool.length <= 2) return pool;
    const first = pool[(seed + offset) % pool.length];
    const secondIdx = (seed + offset + Math.max(1, Math.floor(pool.length / 3))) % pool.length;
    const second = pool[secondIdx].id === first.id ? pool[(secondIdx + 1) % pool.length] : pool[secondIdx];
    return [first, second];
  };

  return [...pickTwo(rw, 0), ...pickTwo(math, 7)].slice(0, 4);
}
