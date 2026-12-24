export type SubjectId = 'maths' | 'physics' | 'chemistry'

export type Tier = 'core' | 'bench' | 'later'
export type Trend = 'rising' | 'stable' | 'cooling'
export type Mastery = 0 | 1 | 2 | 3
export type FormulaStatus = 'new' | 'learning' | 'known'
export type SessionMode = 'drill' | 'mixed' | 'mock'

export type Chapter = {
  subject: SubjectId
  id: string
  name: string
  shortName: string
  classLevel: 'XI' | 'XII' | 'XI–XII'
  color: string
  counts: { y2024: number; y2025: number; y2026: number }
  total: number
  expectedQ: number
  rates: [number, number, number]
  trend: Trend
  trendLabel: string
  tier: Tier
  formulaLoad: number
  difficulty: number
  why: string
  master: string[]
  defer: string
}

export type Pattern = {
  subject: SubjectId
  id: string
  chapterId: string
  title: string
  frequency?: number
  priority: 'core' | 'bench'
  tell: string
  moves: string[]
  formula: string
  note: string
}

export type FormulaCard = {
  subject: SubjectId
  id: string
  chapterId: string
  priority: 'core' | 'bench'
  front: string
  tex: string
  note?: string
}

export type Lesson = {
  patternId: string
  hook: string
  bigIdea: string
  concept: string[]
  moves: string[]
  worked: {
    prompt: string
    steps: string[]
    answer: string
  }
  formulaIds: string[]
  minutes: number
}

export type RNG = () => number

export type RawQuestion = {
  prompt: string
  correct: string
  distractors: string[]
  hint: string
  solution: string[]
}

export type QuestionTemplate = {
  id: string
  patternId: string
  typeLabel: string
  build: (rng: RNG) => RawQuestion
}

export type Question = {
  id: string
  templateId: string
  patternId: string
  typeLabel: string
  prompt: string
  options: string[]
  answer: number
  hint: string
  solution: string[]
}

export type DayFocus = {
  type: 'chapter' | 'mixed' | 'mock' | 'review'
  chapterId?: string
  label: string
  detail: string
}

export type PlanWeek = {
  id: number
  days: string
  title: string
  chapterIds: string[]
  cushionIds: string[]
  target: string
  detail: string
}

export type MissionTask = {
  id: string
  title: string
  detail: string
  meta: string
  href: string
}

export type SubjectPlan = {
  days: number
  weeks: PlanWeek[]
  getPlanDay: (dayIndex: number) => DayFocus
  getWeekForDay: (dayIndex: number) => PlanWeek | null
  getDailyMissions: (dayIndex: number) => MissionTask[]
}

export type SourceLink = {
  label: string
  url: string
  note?: string
}

export type SubjectResearchStats = {
  pyqsClassified: number
  mappedQuestions: number
  uniquePatterns: number
  repeats: number
  repeatShare: number | null
}

export type SubjectResearch = {
  sources: SourceLink[]
  methodNotes: readonly string[]
  stats: SubjectResearchStats
}

export type SubjectInput = {
  chapters: Chapter[]
  patterns: Pattern[]
  formulas: FormulaCard[]
  lessons: Lesson[]
  questionTemplates: QuestionTemplate[]
  plan: SubjectPlan
  research: SubjectResearch
}

export type SubjectContent = SubjectInput & {
  id: SubjectId
  chapterMap: Record<string, Chapter>
  coreChapters: Chapter[]
  benchChapters: Chapter[]
  laterChapters: Chapter[]
  coreChapterIds: string[]
  coreExpectedQ: number
  cushionExpectedQ: number
  patternMap: Record<string, Pattern>
  corePatterns: Pattern[]
  benchPatterns: Pattern[]
  formulaMap: Record<string, FormulaCard>
  coreFormulas: FormulaCard[]
  benchFormulas: FormulaCard[]
  lessonMap: Record<string, Lesson>
  isEmpty: boolean
}

export type Session = {
  id: string
  subject: SubjectId
  date: string
  mode: SessionMode
  chapterId?: string
  attempted: number
  correct: number
  wrong: number
  left: number
  minutes: number
  errorTags: string[]
  note: string
  createdAt: number
}

export type ActivityDay = {
  reviews: number
  questions: number
  tasks: number
  minutes: number
}

export type TemplateStat = {
  attempts: number
  correct: number
}

export type PatternPipelineState = {
  lessonSeen: boolean
  guidedDone: string[]
  guidedAttempts: number
  guidedCorrect: number
  guidedFirstTry: number
  guidedHints: number
  guidedCompletedAt: number | null
  testRounds: number
  testAttempts: number
  testCorrect: number
  lastTestAt: number | null
  lastTestAcc: number | null
  bestTestAcc: number
  passed: boolean
  passedAt: number | null
  templateStats: Record<string, TemplateStat>
}

export type PyqTestMode = 'chapter' | 'pattern' | 'mixed' | 'full' | 'mistakes' | 'warmup'

export type PyqResultStatus = 'correct' | 'wrong' | 'skipped'

export type PyqTestAnswer = {
  pyqId: string
  given: number | string | null
  status: PyqResultStatus
  marks: number
}

export type PyqTestSession = {
  id: string
  subject: SubjectId
  date: string
  mode: PyqTestMode
  chapterId?: string
  patternId?: string
  questionIds: string[]
  answers: PyqTestAnswer[]
  correct: number
  wrong: number
  skipped: number
  score: number
  maxScore: number
  minutes: number
  seconds: number
  startedAt: number
  finishedAt: number
}

export type PyqMistake = {
  pyqId: string
  subject: SubjectId
  firstWrongAt: number
  lastWrongAt: number
  wrongCount: number
  retestCorrect: number
  resolvedAt: number | null
  errorTags: string[]
}

export type PyqDraft = {
  id: string
  subject: SubjectId
  mode: PyqTestMode
  chapterId?: string
  patternId?: string
  questionIds: string[]
  answers: Record<string, number | string | null>
  index: number
  startedAt: number
  limitSeconds: number | null
}

export type AppState = {
  version: 3
  activeSubject: SubjectId
  examDate: string
  planStartDate: string
  dailyMinutes: number
  formulaStatus: Record<string, FormulaStatus>
  patternLevel: Record<string, Mastery>
  pipeline: Record<string, PatternPipelineState>
  sessions: Session[]
  missions: Record<string, string[]>
  activity: Record<string, ActivityDay>
  selectedPatternOfDay: string | null
  pyqTests: PyqTestSession[]
  pyqMistakes: Record<string, PyqMistake>
  pyqDraft: PyqDraft | null
}

export type PyqQuestionType = 'mcq' | 'numerical'

export type PyqQuestion = {
  id: string
  subject: SubjectId
  chapterId: string
  patternId: string
  year: number
  session: string
  sourceLabel: string
  sourceUrl: string
  type: PyqQuestionType
  prompt: string
  options?: string[]
  answer: number | string
  tolerance?: number
  hint: string
  solution: string[]
}

export type PageKey = 'dashboard' | 'goal' | 'path' | 'test' | 'atlas' | 'formulas' | 'practice' | 'progress'
