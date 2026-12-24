export const sources = [
  {
    label: 'Shiksha — JEE Main Chapterwise Weightage 2027',
    url: 'https://www.shiksha.com/engineering/articles/jee-main-chapter-wise-weightage-blogId-44841',
    note: 'Chapter-wise Maths question counts for 2024, 2025 and 2026 (1,550 questions across all shifts).',
  },
  {
    label: 'Careers360 — JEE Main Maths Most Repeated Questions 2027',
    url: 'https://engineering.careers360.com/articles/jee-main-maths-most-repeated-questions-2027-important-pyq-patterns-chapter-wise-analysis',
    note: 'Three-year analysis (2024–26) of recurring chapter topics and reported pattern frequencies.',
  },
  {
    label: 'Competishun — Most Repeated Topics in JEE Main Maths 2027',
    url: 'https://competishun.com/maths-repeated-topics-jee-main-2027/',
    note: 'PYQ classification 2019–26: 3,868 Maths questions, 1,579 unique patterns, 2,289 repeats (59%).',
  },
  {
    label: 'Vedantu — JEE Main Chapter Wise Weightage 2027',
    url: 'https://www.vedantu.com/jee-main/weightage',
    note: 'Expected 2027 weightage based on past trends. Used as a cross-check.',
  },
  {
    label: 'Cracku — JEE Main Exam Pattern 2027',
    url: 'https://cracku.in/jee-main-exam-pattern-2027/',
    note: '25 Maths questions: 20 MCQ + 5 numerical; +4 correct, −1 incorrect; all compulsory.',
  },
]

export const researchStats = {
  mathQuestions: 3868,
  uniquePatterns: 1579,
  repeats: 2289,
  repeatShare: 59,
  mappedQuestions: 1550,
  patternFiles: 21,
} as const

export const methodNotes = [
  'NTA does not publish official chapter-wise weightage. Every chapter figure here is a trend estimate, not a guaranteed distribution.',
  'Expected questions per paper are normalised to 25 from the 2024–26 Maths counts in Shiksha’s analysis: chapter total ÷ 1,550 × 25.',
  'Pattern frequencies (58, 44, 74 …) are as reported in Careers360’s 2024–26 analysis. They count appearances across shifts, not per-paper repeats.',
  'Repeats are repeat models, not the exact same question. The numbers change; the solution skeleton stays familiar.',
] as const

export const errorTags = [
  'Forgot formula',
  'Concept gap',
  'Calculation slip',
  'Ran out of time',
  'Misread the question',
] as const
