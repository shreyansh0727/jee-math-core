import type { AppState, Chapter, Mastery, Session } from './types'
import { chapters, chapterMap, coreChapters, coreExpectedQ } from './data/chapters'
import { coreFormulas, formulas } from './data/formulas'
import { corePatterns, patterns } from './data/patterns'
import { getDailyMissions, getPlanDay, getWeekForDay, PLAN_DAYS, planWeeks, type MissionTask } from './data/plan'
import { addDays, clamp, daysBetween, todayISO } from './utils'

export function sessionScore(s: Pick<Session, 'correct' | 'wrong'>): number {
  return 4 * s.correct - s.wrong
}

export function sessionAccuracy(s: Pick<Session, 'correct' | 'wrong'>): number {
  const attempted = s.correct + s.wrong
  return attempted > 0 ? s.correct / attempted : 0
}

export function sortedSessions(state: AppState): Session[] {
  return [...state.sessions].sort((a, b) => {
    if (a.date === b.date) return a.createdAt - b.createdAt
    return a.date < b.date ? -1 : 1
  })
}

export function getMocks(state: AppState): Session[] {
  return sortedSessions(state).filter((s) => s.mode === 'mock')
}

export function getPracticeStats(state: AppState) {
  const sessions = state.sessions
  const manualAttempted = sessions.reduce((sum, s) => sum + s.attempted, 0)
  const manualCorrect = sessions.reduce((sum, s) => sum + s.correct, 0)
  const manualWrong = sessions.reduce((sum, s) => sum + s.wrong, 0)
  const minutes = sessions.reduce((sum, s) => sum + s.minutes, 0)
  const pipelineEntries = Object.values(state.pipeline ?? {})
  const pipelineAttempted = pipelineEntries.reduce((sum, p) => sum + p.guidedAttempts + p.testAttempts, 0)
  const pipelineCorrect = pipelineEntries.reduce((sum, p) => sum + p.guidedCorrect + p.testCorrect, 0)
  const pipelineEvents = pipelineEntries.reduce(
    (sum, p) => sum + (p.guidedCompletedAt ? 1 : 0) + p.testRounds,
    0,
  )
  const attempted = manualAttempted + pipelineAttempted
  const correct = manualCorrect + pipelineCorrect
  const wrong = manualWrong + Math.max(0, pipelineAttempted - pipelineCorrect)
  const accuracy = correct + wrong > 0 ? correct / (correct + wrong) : 0
  return {
    sessions: sessions.length + pipelineEvents,
    attempted,
    correct,
    wrong,
    minutes,
    accuracy,
    manualAttempted,
    manualCorrect,
    pipelineAttempted,
    pipelineCorrect,
    pipelineEvents,
  }
}

export function getCoreFormulaStats(state: AppState) {
  const known = coreFormulas.filter((f) => state.formulaStatus[f.id] === 'known').length
  const learning = coreFormulas.filter((f) => state.formulaStatus[f.id] === 'learning').length
  return { known, learning, total: coreFormulas.length, ratio: known / coreFormulas.length }
}

export function getCorePatternStats(state: AppState) {
  const points = corePatterns.reduce((sum, p) => sum + (state.patternLevel[p.id] ?? 0), 0)
  const max = corePatterns.length * 3
  const drilled = corePatterns.filter((p) => (state.patternLevel[p.id] ?? 0) >= 2).length
  const ready = corePatterns.filter((p) => (state.patternLevel[p.id] ?? 0) === 3).length
  return { points, max, ratio: points / max, drilled, ready, total: corePatterns.length }
}

export function getReadiness(state: AppState) {
  const formulas = getCoreFormulaStats(state)
  const patternStats = getCorePatternStats(state)
  const practice = getPracticeStats(state)
  const mocks = getMocks(state)
  const lastMock = mocks.length ? mocks[mocks.length - 1] : null
  const bestMock = mocks.length ? Math.max(...mocks.map(sessionScore)) : null

  const formulaScore = formulas.ratio
  const patternScore = patternStats.ratio
  const practiceScore = Math.min(1, practice.attempted / 75) * clamp(practice.accuracy / 0.75, 0, 1)
  const mockScore = lastMock ? clamp(sessionScore(lastMock) / 60, 0, 1) : 0

  const score = 0.3 * formulaScore + 0.35 * patternScore + 0.2 * practiceScore + 0.15 * mockScore

  return {
    score,
    formulaScore,
    patternScore,
    practiceScore,
    mockScore,
    formulas,
    patternStats,
    practice,
    lastMock,
    bestMock,
    lastMockScore: lastMock ? sessionScore(lastMock) : null,
    mockCount: mocks.length,
  }
}

export type ChapterProgress = {
  chapter: Chapter
  progress: number
  formulaRecall: number
  patternScore: number
  practiceScore: number
  formulaKnown: number
  formulaTotal: number
  patternLevelSum: number
  patternCount: number
  attempts: number
  accuracy: number
}

export function getChapterProgress(state: AppState, chapterId: string): ChapterProgress {
  const chapter = chapterMap[chapterId]
  const chapterFormulas = formulas.filter((f) => f.chapterId === chapterId)
  const chapterPatterns = patterns.filter((p) => p.chapterId === chapterId)
  const chapterSessions = sortedSessions(state)
    .filter((s) => s.chapterId === chapterId && s.mode !== 'mock')
    .slice(-4)

  const formulaKnown = chapterFormulas.filter((f) => state.formulaStatus[f.id] === 'known').length
  const formulaRecall = chapterFormulas.length ? formulaKnown / chapterFormulas.length : 0

  const patternLevelSum = chapterPatterns.reduce((sum, p) => sum + (state.patternLevel[p.id] ?? 0), 0)
  const patternScore = chapterPatterns.length ? patternLevelSum / (chapterPatterns.length * 3) : 0

  const chapterPipeline = chapterPatterns.map((pattern) => state.pipeline?.[pattern.id]).filter(Boolean)
  const pipelineAttempts = chapterPipeline.reduce((sum, p) => sum + (p?.guidedAttempts ?? 0) + (p?.testAttempts ?? 0), 0)
  const pipelineCorrect = chapterPipeline.reduce((sum, p) => sum + (p?.guidedCorrect ?? 0) + (p?.testCorrect ?? 0), 0)
  const attempts = chapterSessions.reduce((sum, s) => sum + s.attempted, 0) + pipelineAttempts
  const correct = chapterSessions.reduce((sum, s) => sum + s.correct, 0) + pipelineCorrect
  const wrong =
    chapterSessions.reduce((sum, s) => sum + s.wrong, 0) + Math.max(0, pipelineAttempts - pipelineCorrect)
  const accuracy = correct + wrong > 0 ? correct / (correct + wrong) : 0
  const practiceScore = Math.min(1, attempts / 24) * clamp(accuracy / 0.7, 0, 1)

  const progress = chapterFormulas.length || chapterPatterns.length
    ? 0.38 * formulaRecall + 0.42 * patternScore + 0.2 * practiceScore
    : practiceScore

  return {
    chapter,
    progress,
    formulaRecall,
    patternScore,
    practiceScore,
    formulaKnown,
    formulaTotal: chapterFormulas.length,
    patternLevelSum,
    patternCount: chapterPatterns.length,
    attempts,
    accuracy,
  }
}

export function getCoreProgress(state: AppState): ChapterProgress[] {
  return coreChapters.map((chapter) => getChapterProgress(state, chapter.id))
}

export function getCoreRouteProgress(state: AppState): number {
  const items = coreChapters.map((chapter) => getChapterProgress(state, chapter.id))
  const totalQ = items.reduce((sum, item) => sum + item.chapter.expectedQ, 0)
  return items.reduce((sum, item) => sum + item.chapter.expectedQ * item.progress, 0) / totalQ
}

export function getWeekProgress(state: AppState, weekId: number): number {
  const week = planWeeks.find((w) => w.id === weekId)
  if (!week) return 0
  const ids = [...week.chapterIds, ...week.cushionIds]
  const items = ids.map((id) => getChapterProgress(state, id))
  const totalQ = items.reduce((sum, item) => sum + item.chapter.expectedQ, 0)
  if (!totalQ) return 0
  return items.reduce((sum, item) => sum + item.chapter.expectedQ * item.progress, 0) / totalQ
}

export type PlanState = {
  today: string
  dayNumber: number
  planDay: number
  week: (typeof planWeeks)[number]
  focus: ReturnType<typeof getPlanDay>
  missions: MissionTask[]
  missionsDone: string[]
  missionsProgress: number
  daysToExam: number
  isFinalLap: boolean
}

export function getPlanState(state: AppState, today = todayISO()): PlanState {
  const dayNumber = Math.max(1, daysBetween(state.planStartDate, today) + 1)
  const planDay = Math.min(dayNumber, PLAN_DAYS)
  const week = getWeekForDay(planDay)
  const focus = getPlanDay(dayNumber)
  const missions = getDailyMissions(dayNumber)
  const missionsDone = state.missions[today] ?? []
  const missionsProgress = missions.filter((m) => missionsDone.includes(m.id)).length / missions.length
  return {
    today,
    dayNumber,
    planDay,
    week,
    focus,
    missions,
    missionsDone,
    missionsProgress,
    daysToExam: daysBetween(today, state.examDate),
    isFinalLap: dayNumber > PLAN_DAYS,
  }
}

export function getStreak(state: AppState, today = todayISO()): number {
  let cursor = today
  const hasActivity = (date: string) => {
    const d = state.activity[date]
    return Boolean(d && d.reviews + d.questions + d.tasks + d.minutes > 0)
  }
  if (!hasActivity(cursor)) cursor = addDays(cursor, -1)
  let streak = 0
  while (streak < 365 && hasActivity(cursor)) {
    streak += 1
    cursor = addDays(cursor, -1)
  }
  return streak
}

export function getActivitySeries(state: AppState, today = todayISO(), days = 14) {
  const start = addDays(today, -(days - 1))
  return Array.from({ length: days }, (_, index) => {
    const date = addDays(start, index)
    const day = state.activity[date]
    return {
      date,
      reviews: day?.reviews ?? 0,
      questions: day?.questions ?? 0,
      tasks: day?.tasks ?? 0,
      minutes: day?.minutes ?? 0,
      total: (day?.reviews ?? 0) + (day?.questions ?? 0) + (day?.tasks ?? 0),
    }
  })
}

export function getErrorCounts(state: AppState) {
  const counts = new Map<string, number>()
  for (const session of state.sessions) {
    for (const tag of session.errorTags) {
      counts.set(tag, (counts.get(tag) ?? 0) + 1)
    }
  }
  return [...counts.entries()]
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count)
}

export type Milestone = {
  id: string
  label: string
  detail: string
  done: boolean
  value: number
  target: number
}

export function getMilestones(state: AppState, today = todayISO()): Milestone[] {
  const practice = getPracticeStats(state)
  const formulas = getCoreFormulaStats(state)
  const patternStats = getCorePatternStats(state)
  const mocks = getMocks(state)
  const bestMock = mocks.length ? Math.max(...mocks.map(sessionScore)) : 0
  const streak = getStreak(state, today)
  const all = formulas.known
  const allFormulasKnown = formulas.total

  return [
    {
      id: 'first-session',
      label: 'First drill logged',
      detail: 'One honest session starts the map.',
      done: practice.sessions >= 1,
      value: Math.min(1, practice.sessions),
      target: 1,
    },
    {
      id: 'ten-formulas',
      label: '10 core formulas recalled',
      detail: 'Say them before you reveal them.',
      done: formulas.known >= 10,
      value: Math.min(10, formulas.known),
      target: 10,
    },
    {
      id: 'twentyfive-formulas',
      label: '25 core formulas recalled',
      detail: 'The Core 8 formula wall is more than half down.',
      done: formulas.known >= 25,
      value: Math.min(25, formulas.known),
      target: 25,
    },
    {
      id: 'all-formulas',
      label: 'Core 8 formula deck cleared',
      detail: `${allFormulasKnown} formulas you can say without looking.`,
      done: all >= allFormulasKnown,
      value: all,
      target: allFormulasKnown,
    },
    {
      id: 'pattern-drilled',
      label: 'First pattern Drilled',
      detail: 'You can explain the move, not just recognise the question.',
      done: patternStats.drilled >= 1,
      value: Math.min(1, patternStats.drilled),
      target: 1,
    },
    {
      id: 'fifty-questions',
      label: '50 Maths questions attempted',
      detail: 'Volume turns a formula into a reflex.',
      done: practice.attempted >= 50,
      value: Math.min(50, practice.attempted),
      target: 50,
    },
    {
      id: 'first-mock',
      label: 'First full mock logged',
      detail: 'A baseline is a fact, not a judgement.',
      done: mocks.length >= 1,
      value: Math.min(1, mocks.length),
      target: 1,
    },
    {
      id: 'mock-60',
      label: 'Mock score 60+',
      detail: 'The target crossed on a real 25-question set.',
      done: bestMock >= 60,
      value: Math.max(0, Math.min(60, bestMock)),
      target: 60,
    },
    {
      id: 'streak-five',
      label: '5-day study streak',
      detail: 'Small, daily reps beat weekend rescues.',
      done: streak >= 5,
      value: Math.min(5, streak),
      target: 5,
    },
  ]
}

export function getCoreBankedEstimate(state: AppState): number {
  return coreExpectedQ * getCoreRouteProgress(state)
}

export const allChapters = chapters
