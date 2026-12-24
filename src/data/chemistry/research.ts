export const sources = [
  {
    label: 'Competishun — Most Repeated Topics in JEE Main Chemistry 2027',
    url: 'https://competishun.com/chemistry-repeated-topics-jee-main-2027/',
    note: 'PYQ classification 2019–26: 3,781 Chemistry questions, 1,242 unique patterns, 2,539 repeats (67%).',
  },
  {
    label: 'Vedantu — JEE Main Chapter Wise Weightage 2027',
    url: 'https://www.vedantu.com/jee-main/weightage',
    note: 'Expected 2027 chapter weightage for Chemistry, used to size the per-paper question counts.',
  },
  {
    label: 'Cracku — JEE Main Exam Pattern 2027',
    url: 'https://cracku.in/jee-main-exam-pattern-2027/',
    note: '25 Chemistry questions: 20 MCQ + 5 numerical; +4 correct, −1 incorrect; all compulsory.',
  },
]

export const researchStats = {
  pyqsClassified: 3781,
  uniquePatterns: 1242,
  repeats: 2539,
  repeatShare: 67,
  mappedQuestions: 1550,
} as const

export const methodNotes = [
  'NTA does not publish official chapter-wise weightage. Every chapter figure here is a trend estimate, not a guaranteed distribution.',
  'Expected questions per paper are normalised to 25 from the 2024–26 Chemistry question counts: chapter total ÷ 1,550 × 25.',
  'Repeat counts come from Competishun’s 2019–26 classification of 3,781 Chemistry PYQs into 1,242 unique patterns.',
  'Repeats are repeat models, not the exact same question. The numbers change; the solution skeleton stays familiar.',
] as const
