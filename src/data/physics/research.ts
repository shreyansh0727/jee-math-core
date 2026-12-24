export const sources = [
  {
    label: 'Competishun — Most Repeated Topics in JEE Main Physics 2027',
    url: 'https://competishun.com/physics-repeated-topics-jee-main-2027/',
    note: 'PYQ classification 2019–26: 4,369 Physics questions, 1,527 unique patterns, 2,842 repeats (65%).',
  },
  {
    label: 'Vedantu — JEE Main Chapter Wise Weightage 2027',
    url: 'https://www.vedantu.com/jee-main/weightage',
    note: 'Expected 2027 chapter weightage for Physics, used to size the per-paper question counts.',
  },
  {
    label: 'Cracku — JEE Main Exam Pattern 2027',
    url: 'https://cracku.in/jee-main-exam-pattern-2027/',
    note: '25 Physics questions: 20 MCQ + 5 numerical; +4 correct, −1 incorrect; all compulsory.',
  },
]

export const researchStats = {
  pyqsClassified: 4369,
  uniquePatterns: 1527,
  repeats: 2842,
  repeatShare: 65,
  mappedQuestions: 1550,
} as const

export const methodNotes = [
  'NTA does not publish official chapter-wise weightage. Every chapter figure here is a trend estimate, not a guaranteed distribution.',
  'Expected questions per paper are normalised to 25 from the 2024–26 Physics question counts: chapter total ÷ 1,550 × 25.',
  'Repeat counts come from Competishun’s 2019–26 classification of 4,369 Physics PYQs into 1,527 unique patterns.',
  'Repeats are repeat models, not the exact same question. The numbers change; the solution skeleton stays familiar.',
] as const
