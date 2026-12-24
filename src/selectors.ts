import type { AppState, Chapter, DayFocus, MissionTask, PlanWeek, Session, SubjectId } from './types'
import { getSubjectContent } from './data/content'
import { getSubjectMeta } from './data/subjects'
import { addDays, clamp, daysBetween, todayISO } from './utils'

export function sessionScore(s: Pick<Session, 'correct' | 'wrong'>): number {
  return 4 * s.correct - s.wrong
}

export function sessionAccuracy(s: Pick<Session, 'correct' | 'wrong'>): number {
  const attempted = s.correct + s.wrong
  return attempted > 0 ? s.correct / attempted : 0
}

export function sortedSessions(state: AppState, subject?: SubjectId): Session[] {
  const sessions = subject ? state.sessions.filter((s) => s.subject === subject) : state.sessions
  return [...sessions].sort((a, b) => {
    if (a.date === b.date) return a.createdAt - b.createdAt
    return a.date < b.date ? -1 : 1
  })
}

export function getMocks(state: AppState, subject?: SubjectId): Session[] {
  return sortedSessions(state, subject).filter((s) => s.mode === 'mock')
}

export function getPracticeStats(state: AppState, subject: SubjectId) {
  const content = getSubjectContent(subject)
  const sessions = state.sessions.filter((s) => s.subject === subject)
  const manualAttempted = sessions.reduce((sum, s) => sum + s.attempted, 0)
  const manualCorrect = sessions.reduce((sum, s) => sum + s.correct, 0)
  const manualWrong = sessions.reduce((sum, s) => sum + s.wrong, 0)
  const minutes = sessions.reduce((sum, s) => sum + s.minutes, 0)
  const pipelineEntries = Object.entries(state.pipeline ?? {})
    .filter(([patternId]) => Boolean(content.patternMap[patternId]))
    .map(([, entry]) => entry)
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

export function getCoreFormulaStats(state: AppState, subject: SubjectId) {
  const content = getSubjectContent(subject)
  const core = content.coreFormulas
  const known = core.filter((f) => state.formulaStatus[f.id] === 'known').length
  const learning = core.filter((f) => state.formulaStatus[f.id] === 'learning').length
  return { known, learning, total: core.length, ratio: core.length ? known / core.length : 0 }
}

export function getCorePatternStats(state: AppState, subject: SubjectId) {
  const content = getSubjectContent(subject)
  const core = content.corePatterns
  const points = core.reduce((sum, p) => sum + (state.patternLevel[p.id] ?? 0), 0)
  const max = core.length * 3
  const drilled = core.filter((p) => (state.patternLevel[p.id] ?? 0) >= 2).length
  const ready = core.filter((p) => (state.patternLevel[p.id] ?? 0) === 3).length
  return { points, max, ratio: max ? points / max : 0, drilled, ready, total: core.length }
}

export function getReadiness(state: AppState, subject: SubjectId) {
  const content = getSubjectContent(subject)
  const meta = getSubjectMeta(subject)
  const formulas = getCoreFormulaStats(state, subject)
  const patternStats = getCorePatternStats(state, subject)
  const practice = getPracticeStats(state, subject)
  const mocks = getMocks(state, subject)
  const lastMock = mocks.length ? mocks[mocks.length - 1] : null
  const bestMock = mocks.length ? Math.max(...mocks.map(sessionScore)) : null

  const formulaScore = formulas.ratio
  const patternScore = patternStats.ratio
  const practiceScore = Math.min(1, practice.attempted / 75) * clamp(practice.accuracy / 0.75, 0, 1)
  const mockScore = lastMock ? clamp(sessionScore(lastMock) / meta.targetMarks, 0, 1) : 0

  const score = content.isEmpty
    ? 0
    : 0.3 * formulaScore + 0.35 * patternScore + 0.2 * practiceScore + 0.15 * mockScore

  return {
    score,
    projected: score * meta.targetMarks,
    target: meta.targetMarks,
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

export function getChapterProgress(state: AppState, subject: SubjectId, chapterId: string): ChapterProgress {
  const content = getSubjectContent(subject)
  const chapter = content.chapterMap[chapterId] ?? content.chapters[0]
  const chapterFormulas = content.formulas.filter((f) => f.chapterId === chapterId)
  const chapterPatterns = content.patterns.filter((p) => p.chapterId === chapterId)
  const chapterSessions = sortedSessions(state, subject)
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

export function getCoreProgress(state: AppState, subject: SubjectId): ChapterProgress[] {
  const content = getSubjectContent(subject)
  return content.coreChapters.map((chapter) => getChapterProgress(state, subject, chapter.id))
}

export function getCoreRouteProgress(state: AppState, subject: SubjectId): number {
  const content = getSubjectContent(subject)
  const items = content.coreChapters.map((chapter) => getChapterProgress(state, subject, chapter.id))
  const totalQ = items.reduce((sum, item) => sum + item.chapter.expectedQ, 0)
  if (!totalQ) return 0
  return items.reduce((sum, item) => sum + item.chapter.expectedQ * item.progress, 0) / totalQ
}

export function getWeekProgress(state: AppState, subject: SubjectId, weekId: number): number {
  const content = getSubjectContent(subject)
  const week = content.plan.weeks.find((w) => w.id === weekId)
  if (!week) return 0
  const ids = [...week.chapterIds, ...week.cushionIds]
  const items = ids.map((id) => getChapterProgress(state, subject, id))
  const totalQ = items.reduce((sum, item) => sum + item.chapter.expectedQ, 0)
  if (!totalQ) return 0
  return items.reduce((sum, item) => sum + item.chapter.expectedQ * item.progress, 0) / totalQ
}

const FALLBACK_WEEK: PlanWeek = {
  id: 0,
  days: '',
  title: 'Plan coming soon',
  chapterIds: [],
  cushionIds: [],
  target: '',
  detail: '',
}

export type PlanState = {
  today: string
  dayNumber: number
  planDay: number
  planDays: number
  week: PlanWeek
  focus: DayFocus
  missions: MissionTask[]
  missionsDone: string[]
  missionsProgress: number
  daysToExam: number
  isFinalLap: boolean
}

export function getPlanState(state: AppState, subject: SubjectId, today = todayISO()): PlanState {
  const content = getSubjectContent(subject)
  const dayNumber = Math.max(1, daysBetween(state.planStartDate, today) + 1)
  const planDay = Math.min(dayNumber, content.plan.days)
  const week = content.plan.getWeekForDay(planDay) ?? FALLBACK_WEEK
  const focus = content.plan.getPlanDay(dayNumber)
  const missions = content.plan.getDailyMissions(dayNumber)
  const rawDone = state.missions[today] ?? []
  const missionsDone = missions
    .filter((mission) => rawDone.includes(`${subject}:${mission.id}`))
    .map((mission) => mission.id)
  const missionsProgress = missions.length
    ? missions.filter((m) => missionsDone.includes(m.id)).length / missions.length
    : 0
  return {
    today,
    dayNumber,
    planDay,
    planDays: content.plan.days,
    week,
    focus,
    missions,
    missionsDone,
    missionsProgress,
    daysToExam: daysBetween(today, state.examDate),
    isFinalLap: dayNumber > content.plan.days,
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

export function getErrorCounts(state: AppState, subject: SubjectId) {
  const counts = new Map<string, number>()
  for (const session of state.sessions) {
    if (session.subject !== subject) continue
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

export function getMilestones(state: AppState, subject: SubjectId, today = todayISO()): Milestone[] {
  const meta = getSubjectMeta(subject)
  const practice = getPracticeStats(state, subject)
  const formulas = getCoreFormulaStats(state, subject)
  const patternStats = getCorePatternStats(state, subject)
  const mocks = getMocks(state, subject)
  const bestMock = mocks.length ? Math.max(...mocks.map(sessionScore)) : 0
  const streak = getStreak(state, today)
  const all = formulas.known
  const allFormulasKnown = Math.max(1, formulas.total)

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
      done: formulas.known >= 10 && formulas.total > 0,
      value: Math.min(10, formulas.known),
      target: 10,
    },
    {
      id: 'twentyfive-formulas',
      label: '25 core formulas recalled',
      detail: 'The core formula wall is more than half down.',
      done: formulas.known >= 25 && formulas.total > 0,
      value: Math.min(25, formulas.known),
      target: 25,
    },
    {
      id: 'all-formulas',
      label: 'Core formula deck cleared',
      detail: `${allFormulasKnown} formulas you can say without looking.`,
      done: formulas.total > 0 && all >= formulas.total,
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
      label: `50 ${meta.shortName} questions attempted`,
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
      id: 'mock-target',
      label: `Mock score ${meta.targetMarks}+`,
      detail: `The target crossed on a real ${meta.questionCount}-question set.`,
      done: bestMock >= meta.targetMarks,
      value: Math.max(0, Math.min(meta.targetMarks, bestMock)),
      target: meta.targetMarks,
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

export function getCoreBankedEstimate(state: AppState, subject: SubjectId): number {
  const content = getSubjectContent(subject)
  return content.coreExpectedQ * getCoreRouteProgress(state, subject)
}
