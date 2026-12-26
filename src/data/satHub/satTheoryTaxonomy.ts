export type SatTheoryExplorer = 'reading' | 'writing' | 'math';

export type SatTheorySection = 'rw' | 'math';

export interface SatTheoryChapterLink {
  id: string;
  explorer: SatTheoryExplorer;
  chapterId: string;
  chapterLabel: string;
  title: string;
  subtitle?: string;
}

export interface SatTheorySubdomain {
  id: string;
  name: string;
  description: string;
  chapters: SatTheoryChapterLink[];
}

export interface SatTheoryDomain {
  id: string;
  section: SatTheorySection;
  name: string;
  shortName: string;
  examWeight: string;
  questionCountHint: string;
  description: string;
  /** Exact domain filter string expected by SatQuestionBankView */
  questionBankDomain: string;
  subdomains: SatTheorySubdomain[];
}

const READING_CHAPTERS: Record<string, SatTheoryChapterLink> = {
  ch1: {
    id: 'reading-ch1',
    explorer: 'reading',
    chapterId: 'ch1',
    chapterLabel: 'Reading Ch 1',
    title: 'Foundations of Reading',
    subtitle: 'Main ideas, purpose, and core comprehension',
  },
  ch2: {
    id: 'reading-ch2',
    explorer: 'reading',
    chapterId: 'ch2',
    chapterLabel: 'Reading Ch 2',
    title: 'Evidence & Inference',
    subtitle: 'Textual support, logical claims, and deductions',
  },
  ch3: {
    id: 'reading-ch3',
    explorer: 'reading',
    chapterId: 'ch3',
    chapterLabel: 'Reading Ch 3',
    title: 'Vocabulary in Context',
    subtitle: 'Precision wording, tone, and contextual meaning',
  },
  ch4: {
    id: 'reading-ch4',
    explorer: 'reading',
    chapterId: 'ch4',
    chapterLabel: 'Reading Ch 4',
    title: 'Rhetorical Analysis',
    subtitle: 'Text structure, author intent, and paragraph roles',
  },
  ch5: {
    id: 'reading-ch5',
    explorer: 'reading',
    chapterId: 'ch5',
    chapterLabel: 'Reading Ch 5',
    title: 'Relationships & Synthesis',
    subtitle: 'Paired passages, contrast, and cross-text agreement',
  },
  ch6: {
    id: 'reading-ch6',
    explorer: 'reading',
    chapterId: 'ch6',
    chapterLabel: 'Reading Ch 6',
    title: 'Data & Informational Reading',
    subtitle: 'Tables, charts, and quantitative evidence claims',
  },
};

const WRITING_CHAPTERS: Record<string, SatTheoryChapterLink> = {
  ch1: {
    id: 'writing-ch1',
    explorer: 'writing',
    chapterId: 'ch1',
    chapterLabel: 'Writing Ch 1',
    title: 'Sentence Structure, Clausal Boundaries & Transitions',
    subtitle: 'Run-ons, fragments, clause joining, and flow',
  },
  ch2: {
    id: 'writing-ch2',
    explorer: 'writing',
    chapterId: 'ch2',
    chapterLabel: 'Writing Ch 2',
    title: 'Punctuation, Structural Boundaries & Typographic Logic',
    subtitle: 'Commas, semicolons, colons, dashes, and apostrophes',
  },
  ch3: {
    id: 'writing-ch3',
    explorer: 'writing',
    chapterId: 'ch3',
    chapterLabel: 'Writing Ch 3',
    title: 'Grammar & Agreement',
    subtitle: 'Subject-verb agreement, pronouns, and verb tense',
  },
  ch4: {
    id: 'writing-ch4',
    explorer: 'writing',
    chapterId: 'ch4',
    chapterLabel: 'Writing Ch 4',
    title: 'Modifiers, Comparisons & Parallelism',
    subtitle: 'Dangling modifiers, logical comparisons, and lists',
  },
  ch5: {
    id: 'writing-ch5',
    explorer: 'writing',
    chapterId: 'ch5',
    chapterLabel: 'Writing Ch 5',
    title: 'Advanced Grammar Diagnostics & Error Prioritization',
    subtitle: 'High-difficulty boundary and syntax traps',
  },
  ch6: {
    id: 'writing-ch6',
    explorer: 'writing',
    chapterId: 'ch6',
    chapterLabel: 'Writing Ch 6',
    title: 'Transitions, Sentence Placement & Rhetorical Synthesis',
    subtitle: 'Notes-to-goal synthesis and logical transition words',
  },
  ch7: {
    id: 'writing-ch7',
    explorer: 'writing',
    chapterId: 'ch7',
    chapterLabel: 'Writing Ch 7',
    title: 'Elite Writing: Complete Integration of All SAT Writing Skills',
    subtitle: 'Capstone cross-domain strategies for 750+ scoring',
  },
};

const MATH_CHAPTERS: Record<string, SatTheoryChapterLink> = {
  ch1: {
    id: 'math-ch1',
    explorer: 'math',
    chapterId: 'exponents-and-radicals',
    chapterLabel: 'Math Ch 1',
    title: 'Exponents and Radicals',
    subtitle: 'Power laws, fractional exponents, and radical rewriting',
  },
  ch2: {
    id: 'math-ch2',
    explorer: 'math',
    chapterId: 'linear-expressions',
    chapterLabel: 'Math Ch 2',
    title: 'Linear Expressions & Equations',
    subtitle: 'Algebraic manipulation, slope, and linear modeling',
  },
  ch3: {
    id: 'math-ch3',
    explorer: 'math',
    chapterId: 'equations-and-systems',
    chapterLabel: 'Math Ch 3',
    title: 'Equations and Systems',
    subtitle: 'Substitution, elimination, and solution counts',
  },
  ch4: {
    id: 'math-ch4',
    explorer: 'math',
    chapterId: 'functions-and-quadratics',
    chapterLabel: 'Math Ch 4',
    title: 'Functions and Quadratics',
    subtitle: 'Function notation, parabolas, factoring, and discriminants',
  },
  ch5: {
    id: 'math-ch5',
    explorer: 'math',
    chapterId: 'ch5',
    chapterLabel: 'Math Ch 5',
    title: 'Ratios, Rates, Conversions & Percentages',
    subtitle: 'Unit analysis, proportions, and percent change',
  },
  ch6: {
    id: 'math-ch6',
    explorer: 'math',
    chapterId: 'inequalities',
    chapterLabel: 'Math Ch 6',
    title: 'Inequalities',
    subtitle: 'One- and two-variable inequalities and shaded regions',
  },
  ch7: {
    id: 'math-ch7',
    explorer: 'math',
    chapterId: 'geometry-and-trigonometry',
    chapterLabel: 'Math Ch 7',
    title: 'Geometry and Trigonometry',
    subtitle: 'Angles, triangles, circles, area, volume, and trig ratios',
  },
  ch8: {
    id: 'math-ch8',
    explorer: 'math',
    chapterId: 'linear-and-exponential-growth',
    chapterLabel: 'Math Ch 8',
    title: 'Linear and Exponential Growth',
    subtitle: 'Constant vs. percentage change and growth models',
  },
  ch9: {
    id: 'math-ch9',
    explorer: 'math',
    chapterId: 'ch9',
    chapterLabel: 'Math Ch 9',
    title: 'Probability & Counting Methods',
    subtitle: 'Two-way tables, conditional probability, and counting',
  },
  ch10: {
    id: 'math-ch10',
    explorer: 'math',
    chapterId: 'sat-ch10-statistics',
    chapterLabel: 'Math Ch 10',
    title: 'Mega Chapter — Statistics',
    subtitle: 'Center, spread, sampling, margin of error, and study design',
  },
  ch11: {
    id: 'math-ch11',
    explorer: 'math',
    chapterId: 'sat-math-ch11-advanced',
    chapterLabel: 'Math Ch 11',
    title: 'Reading Data',
    subtitle: 'Scatterplots, lines of best fit, and two-variable interpretation',
  },
};

export const RW_THEORY_DOMAINS: SatTheoryDomain[] = [
  {
    id: 'rw-info-ideas',
    section: 'rw',
    name: 'Information and Ideas',
    shortName: 'Information & Ideas',
    examWeight: '~26%',
    questionCountHint: '12–14 questions',
    description:
      'Use comprehension, analysis, and reasoning skills to locate central ideas, evaluate textual and quantitative evidence, and draw logical inferences.',
    questionBankDomain: 'Information and Ideas',
    subdomains: [
      {
        id: 'rw-central-ideas',
        name: 'Central Ideas and Details',
        description: 'Identify the main claim or specific supporting details stated in a passage.',
        chapters: [READING_CHAPTERS.ch1],
      },
      {
        id: 'rw-evidence-textual',
        name: 'Command of Evidence (Textual)',
        description: 'Select quotations or findings that best support or weaken a given claim.',
        chapters: [READING_CHAPTERS.ch2],
      },
      {
        id: 'rw-evidence-quantitative',
        name: 'Command of Evidence (Quantitative)',
        description: 'Integrate data from tables and graphs with written claims.',
        chapters: [READING_CHAPTERS.ch6],
      },
      {
        id: 'rw-inferences',
        name: 'Inferences',
        description: 'Complete an argument with the most logically supported conclusion.',
        chapters: [READING_CHAPTERS.ch2],
      },
    ],
  },
  {
    id: 'rw-craft-structure',
    section: 'rw',
    name: 'Craft and Structure',
    shortName: 'Craft & Structure',
    examWeight: '~28%',
    questionCountHint: '13–15 questions',
    description:
      'Determine the meaning of high-utility words in context, analyze how texts are structured, and connect ideas across paired passages.',
    questionBankDomain: 'Craft and Structure',
    subdomains: [
      {
        id: 'rw-words-in-context',
        name: 'Words in Context',
        description: 'Choose the most precise academic word or phrase based on surrounding clues.',
        chapters: [READING_CHAPTERS.ch3],
      },
      {
        id: 'rw-text-structure',
        name: 'Text Structure and Purpose',
        description: 'Evaluate the overall function of a passage or the role of an underlined sentence.',
        chapters: [READING_CHAPTERS.ch4],
      },
      {
        id: 'rw-cross-text',
        name: 'Cross-Text Connections',
        description: 'Compare viewpoints, methods, or conclusions across two short texts.',
        chapters: [READING_CHAPTERS.ch5],
      },
    ],
  },
  {
    id: 'rw-expression-ideas',
    section: 'rw',
    name: 'Expression of Ideas',
    shortName: 'Expression of Ideas',
    examWeight: '~20%',
    questionCountHint: '8–12 questions',
    description:
      'Revise writing to improve rhetorical effectiveness by choosing exact transitions and synthesizing bulleted notes toward a specific goal.',
    questionBankDomain: 'Expression of Ideas',
    subdomains: [
      {
        id: 'rw-rhetorical-synthesis',
        name: 'Rhetorical Synthesis',
        description: 'Combine relevant information from research notes to satisfy the prompt goal.',
        chapters: [WRITING_CHAPTERS.ch6],
      },
      {
        id: 'rw-transitions',
        name: 'Transitions',
        description: 'Select the transition that accurately links two logical ideas.',
        chapters: [WRITING_CHAPTERS.ch6, WRITING_CHAPTERS.ch1],
      },
    ],
  },
  {
    id: 'rw-standard-english',
    section: 'rw',
    name: 'Standard English Conventions',
    shortName: 'Standard English Conventions',
    examWeight: '~26%',
    questionCountHint: '11–15 questions',
    description:
      'Edit sentences to conform to standard written English rules for clause boundaries, punctuation, grammar, agreement, and sentence structure.',
    questionBankDomain: 'Standard English Conventions',
    subdomains: [
      {
        id: 'rw-boundaries',
        name: 'Boundaries',
        description: 'Punctuate clauses correctly to eliminate comma splices, run-ons, and fragments.',
        chapters: [WRITING_CHAPTERS.ch1, WRITING_CHAPTERS.ch2],
      },
      {
        id: 'rw-form-structure-sense',
        name: 'Form, Structure, and Sense',
        description: 'Apply agreement, verb tense, modifier placement, parallelism, and advanced syntax rules.',
        chapters: [WRITING_CHAPTERS.ch3, WRITING_CHAPTERS.ch4, WRITING_CHAPTERS.ch5],
      },
    ],
  },
  {
    id: 'rw-capstone',
    section: 'rw',
    name: 'Full-Section Integration',
    shortName: '750+ Integration',
    examWeight: 'Capstone',
    questionCountHint: 'Mixed skills',
    description:
      'Combine every Digital SAT Writing rule under realistic pressure to prioritize errors quickly and avoid high-score trap patterns.',
    questionBankDomain: 'all',
    subdomains: [
      {
        id: 'rw-cross-domain-writing',
        name: 'Cross-Domain Writing Integration',
        description: 'End-to-end diagnostic workflow blending boundaries, conventions, and rhetoric.',
        chapters: [WRITING_CHAPTERS.ch7],
      },
    ],
  },
];

export const MATH_THEORY_DOMAINS: SatTheoryDomain[] = [
  {
    id: 'math-algebra',
    section: 'math',
    name: 'Algebra',
    shortName: 'Algebra',
    examWeight: '~35%',
    questionCountHint: '13–15 questions',
    description:
      'Analyze, fluently solve, and create linear equations, systems of linear equations, and inequalities in one or two variables.',
    questionBankDomain: 'Algebra',
    subdomains: [
      {
        id: 'math-linear-one-var',
        name: 'Linear equations in one variable',
        description: 'Solve linear equations, isolate variables, and interpret constants.',
        chapters: [MATH_CHAPTERS.ch2],
      },
      {
        id: 'math-linear-two-var',
        name: 'Linear equations in two variables',
        description: 'Connect slope, intercepts, and standard/point-slope forms with graphs.',
        chapters: [MATH_CHAPTERS.ch2],
      },
      {
        id: 'math-linear-functions',
        name: 'Linear functions',
        description: 'Model constant rates of change and evaluate linear function notation.',
        chapters: [MATH_CHAPTERS.ch4, MATH_CHAPTERS.ch8],
      },
      {
        id: 'math-systems-linear',
        name: 'Systems of two linear equations in two variables',
        description: 'Solve systems algebraically or graphically and classify solution counts.',
        chapters: [MATH_CHAPTERS.ch3],
      },
      {
        id: 'math-linear-inequalities',
        name: 'Linear inequalities in one or two variables',
        description: 'Solve compound inequalities and interpret boundary lines and shaded regions.',
        chapters: [MATH_CHAPTERS.ch6],
      },
    ],
  },
  {
    id: 'math-advanced',
    section: 'math',
    name: 'Advanced Math',
    shortName: 'Advanced Math',
    examWeight: '~35%',
    questionCountHint: '13–15 questions',
    description:
      'Manipulate equivalent algebraic expressions and solve quadratic, exponential, polynomial, rational, and radical equations and functions.',
    questionBankDomain: 'Advanced Math',
    subdomains: [
      {
        id: 'math-equivalent-expressions',
        name: 'Equivalent expressions',
        description: 'Rewrite polynomials, exponents, radicals, and rational forms cleanly.',
        chapters: [MATH_CHAPTERS.ch1, MATH_CHAPTERS.ch2],
      },
      {
        id: 'math-nonlinear-equations',
        name: 'Nonlinear equations in one variable and systems of equations in two variables',
        description: 'Solve quadratics, radical equations, and linear-nonlinear intersections.',
        chapters: [MATH_CHAPTERS.ch3, MATH_CHAPTERS.ch4],
      },
      {
        id: 'math-nonlinear-functions',
        name: 'Nonlinear functions',
        description: 'Analyze parabola features, transformations, and exponential growth/decay.',
        chapters: [MATH_CHAPTERS.ch4, MATH_CHAPTERS.ch8],
      },
    ],
  },
  {
    id: 'math-psda',
    section: 'math',
    name: 'Problem-Solving and Data Analysis',
    shortName: 'Data Analysis',
    examWeight: '~15%',
    questionCountHint: '5–7 questions',
    description:
      'Apply quantitative reasoning about ratios, rates, percentages, probability, statistical distributions, scatterplots, and experimental design.',
    questionBankDomain: 'Problem-Solving and Data Analysis',
    subdomains: [
      {
        id: 'math-ratios-rates',
        name: 'Ratios, rates, proportional relationships, and units',
        description: 'Use dimensional analysis and scaling relationships accurately.',
        chapters: [MATH_CHAPTERS.ch5],
      },
      {
        id: 'math-percentages',
        name: 'Percentages',
        description: 'Solve percent increase, decrease, discounts, and reverse-percentage problems.',
        chapters: [MATH_CHAPTERS.ch5],
      },
      {
        id: 'math-one-var-data',
        name: 'One-variable data: Distributions and measures of center and spread',
        description: 'Compare mean, median, range, standard deviation, and distribution shape.',
        chapters: [MATH_CHAPTERS.ch10],
      },
      {
        id: 'math-two-var-data',
        name: 'Two-variable data: Models and scatterplots',
        description: 'Read trend lines, residuals, and linear or exponential scatterplot fits.',
        chapters: [MATH_CHAPTERS.ch11],
      },
      {
        id: 'math-probability',
        name: 'Probability and conditional probability',
        description: 'Compute event and conditional probabilities from tables and counting setups.',
        chapters: [MATH_CHAPTERS.ch9],
      },
      {
        id: 'math-inference-stats',
        name: 'Inference from sample statistics and margin of error',
        description: 'Generalize from random samples and interpret confidence margins correctly.',
        chapters: [MATH_CHAPTERS.ch10],
      },
      {
        id: 'math-evaluating-claims',
        name: 'Evaluating statistical claims: Observational studies and experiments',
        description: 'Distinguish correlation, causation, bias, and random assignment.',
        chapters: [MATH_CHAPTERS.ch10],
      },
    ],
  },
  {
    id: 'math-geometry-trig',
    section: 'math',
    name: 'Geometry and Trigonometry',
    shortName: 'Geometry & Trig',
    examWeight: '~15%',
    questionCountHint: '5–7 questions',
    description:
      'Solve problems involving area, volume, angles, congruent and similar triangles, right-triangle trigonometry, and circle equations.',
    questionBankDomain: 'Geometry and Trigonometry',
    subdomains: [
      {
        id: 'math-area-volume',
        name: 'Area and volume',
        description: 'Apply 2D area and 3D volume formulas, surface area, and scaling rules.',
        chapters: [MATH_CHAPTERS.ch7],
      },
      {
        id: 'math-lines-angles-triangles',
        name: 'Lines, angles, and triangles',
        description: 'Use parallel lines, polygon sums, similarity, and congruence theorems.',
        chapters: [MATH_CHAPTERS.ch7],
      },
      {
        id: 'math-right-triangles-trig',
        name: 'Right triangles and trigonometry',
        description: 'Use Pythagorean triples, special right triangles, SOHCAHTOA, and radians.',
        chapters: [MATH_CHAPTERS.ch7],
      },
      {
        id: 'math-circles',
        name: 'Circles',
        description: 'Work with arc length, sector area, inscribed angles, and circle equations.',
        chapters: [MATH_CHAPTERS.ch7],
      },
    ],
  },
];

export const ALL_THEORY_DOMAINS: SatTheoryDomain[] = [
  ...RW_THEORY_DOMAINS,
  ...MATH_THEORY_DOMAINS,
];
