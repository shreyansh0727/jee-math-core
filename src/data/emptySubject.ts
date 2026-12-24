import type { SubjectInput } from '../types'

export const emptyPlan = {
  days: 28,
  weeks: [],
  getPlanDay: () => ({
    type: 'review' as const,
    label: 'Content coming soon',
    detail: 'This subject is being built. Switch to Maths to keep going.',
  }),
  getWeekForDay: () => null,
  getDailyMissions: () => [],
}

export const emptyResearch = {
  sources: [],
  methodNotes: [] as string[],
  stats: {
    pyqsClassified: 0,
    mappedQuestions: 0,
    uniquePatterns: 0,
    repeats: 0,
    repeatShare: null,
  },
}

export function emptySubjectInput(): SubjectInput {
  return {
    chapters: [],
    patterns: [],
    formulas: [],
    lessons: [],
    questionTemplates: [],
    plan: emptyPlan,
    research: emptyResearch,
  }
}
