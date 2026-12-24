export type Tier = 'core' | 'bench' | 'later'
export type Trend = 'rising' | 'stable' | 'cooling'
export type Mastery = 0 | 1 | 2 | 3
export type FormulaStatus = 'new' | 'learning' | 'known'
export type SessionMode = 'drill' | 'mixed' | 'mock'

export type Chapter = {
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
  id: string
  chapterId: string
  priority: 'core' | 'bench'
  front: string
  tex: string
  note?: string
}

export type Session = {
  id: string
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

export type AppState = {
  version: 1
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
}

export type PageKey = 'dashboard' | 'path' | 'atlas' | 'formulas' | 'practice' | 'progress'
