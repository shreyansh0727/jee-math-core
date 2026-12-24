import type { AppState, Chapter, PyqMistake, SubjectId } from './types'
import { getSubjectContent } from './data/content'
import { SUBJECT_IDS, getSubjectMeta } from './data/subjects'
import { pyqMap } from './data/pyqs'
import { getActivitySeries, getChapterProgress, getCoreFormulaStats, getPlanState, getStreak } from './selectors'
import { getPatternStage } from './pipeline'
import { getOpenMistakes, getPyqOverview, pyqSubjectBank, selectWarmupIds } from './pyq'
import { getActionCandidates, getProjection, type ActionCandidate } from './projection'
import { addDays, clamp, daysBetween, pct, toISODate, todayISO } from './utils'

const MISTAKE_INTERVALS = [1, 3, 7]
const READY_INTERVAL_DAYS = 14

function isoOf(ts: number): string {
  return toISODate(new Date(ts))
}

function round1(value: number): number {
  return Math.round(value * 10) / 10
}

function round2(value: number): number {
  return Math.round(value * 100) / 100
}

export type RevisionKind = 'mistake' | 'retest' | 'formula' | 'pattern'

export type RevisionItem = {
  id: string
  kind: RevisionKind
  subject: SubjectId
  title: string
  detail: string
  href: string
  minutes: number
  dueDate: string
  daysUntil: number
  due: boolean
  weight: number
}

export function getRevisionQueue(state: AppState, today = todayISO(), subject?: SubjectId): RevisionItem[] {
  const items: RevisionItem[] = []
  const subjects = subject ? [subject] : SUBJECT_IDS
  for (const sub of subjects) {
    const content = getSubjectContent(sub)
    if (content.isEmpty) continue

    for (const mistake of getOpenMistakes(state, sub)) {
      const question = pyqMap[mistake.pyqId]
      if (!question) continue
      const chapter = content.chapterMap[question.chapterId]
      const interval =
        MISTAKE_INTERVALS[Math.min(MISTAKE_INTERVALS.length - 1, Math.max(0, mistake.wrongCount - 1))]
      const dueDate = addDays(isoOf(mistake.lastWrongAt), interval)
      const daysUntil = daysBetween(today, dueDate)
      const tag = mistake.errorTags.length ? ` · ${mistake.errorTags[0]}` : ''
      items.push({
        id: `mistake:${mistake.pyqId}`,
        kind: 'mistake',
        subject: sub,
        title: `Retest missed PYQ · ${chapter?.shortName ?? question.chapterId}`,
        detail: `${question.session} · missed ${mistake.wrongCount}×${tag} · ${interval}-day interval`,
        href: '#/test?tab=mistakes',
        minutes: 2,
        dueDate,
        daysUntil,
        due: daysUntil <= 0,
        weight: 4 + Math.min(3, mistake.wrongCount) * 0.5,
      })
    }

    for (const pattern of content.corePatterns) {
      const pipeline = state.pipeline[pattern.id]
      if (!pipeline || getPatternStage(state, pattern.id) !== 'retest' || !pipeline.lastTestAt) continue
      const dueDate = addDays(isoOf(pipeline.lastTestAt), 1)
      const daysUntil = daysBetween(today, dueDate)
      items.push({
        id: `retest:${pattern.id}`,
        kind: 'retest',
        subject: sub,
        title: `Retest ${pattern.title}`,
        detail: `Last test ${pct(pipeline.lastTestAcc ?? 0)} · pass line is 75% · weak types first`,
        href: `#/path?pattern=${pattern.id}`,
        minutes: 9,
        dueDate,
        daysUntil,
        due: daysUntil <= 0,
        weight: 5.5,
      })
    }

    for (const pattern of content.corePatterns) {
      const pipeline = state.pipeline[pattern.id]
      if (!pipeline || getPatternStage(state, pattern.id) !== 'ready' || !pipeline.passedAt) continue
      const dueDate = addDays(isoOf(pipeline.passedAt), READY_INTERVAL_DAYS)
      const daysUntil = daysBetween(today, dueDate)
      if (daysUntil > 7) continue
      items.push({
        id: `pattern:${pattern.id}`,
        kind: 'pattern',
        subject: sub,
        title: `Keep ${pattern.title} warm`,
        detail: `Passed ${Math.max(0, daysBetween(isoOf(pipeline.passedAt), today))} days ago · 4-question refresher`,
        href: `#/path?pattern=${pattern.id}`,
        minutes: 6,
        dueDate,
        daysUntil,
        due: daysUntil <= 0,
        weight: 1.6,
      })
    }

    for (const chapter of content.chapters) {
      const shaky = content.formulas.filter(
        (formula) => formula.chapterId === chapter.id && state.formulaStatus[formula.id] === 'learning',
      )
      if (shaky.length === 0) continue
      items.push({
        id: `formula:${chapter.id}`,
        kind: 'formula',
        subject: sub,
        title: `Say ${shaky.length} shaky formula${shaky.length === 1 ? '' : 's'} · ${chapter.shortName}`,
        detail: 'Marked “Still learning” in the deck · say each one before revealing',
        href: `#/formulas?chapter=${chapter.id}`,
        minutes: Math.max(3, Math.ceil(shaky.length * 0.9)),
        dueDate: today,
        daysUntil: 0,
        due: true,
        weight: 2.2 + Math.min(2, shaky.length) * 0.15,
      })
    }
  }
  return items.sort((a, b) => {
    if (a.due !== b.due) return a.due ? -1 : 1
    if (a.due && b.due) {
      if (a.daysUntil !== b.daysUntil) return a.daysUntil - b.daysUntil
      return b.weight - a.weight
    }
    if (a.daysUntil !== b.daysUntil) return a.daysUntil - b.daysUntil
    return b.weight - a.weight
  })
}

export type WarmupPlan = {
  subject: SubjectId
  questionIds: string[]
  minutes: number
  label: string
  reason: string
  href: string
  fromMistakes: number
  doneToday: boolean
}

export type SubjectWarmup = {
  questionIds: string[]
  fromMistakes: number
}

export function getSubjectWarmup(state: AppState, subject: SubjectId, today = todayISO()): SubjectWarmup {
  const content = getSubjectContent(subject)
  const weakChapterIds = [...content.chapters]
    .map((chapter) => ({ id: chapter.id, progress: getChapterProgress(state, subject, chapter.id).progress }))
    .sort((a, b) => a.progress - b.progress)
    .slice(0, 4)
    .map((item) => item.id)
  const questionIds = selectWarmupIds({
    subject,
    mistakes: state.pyqMistakes,
    today,
    weakChapterIds,
    count: 3,
  })
  const openIds = new Set(getOpenMistakes(state, subject).map((entry) => entry.pyqId))
  const fromMistakes = questionIds.filter((id) => openIds.has(id)).length
  return { questionIds, fromMistakes }
}

export function getWarmupPlan(state: AppState, today = todayISO()): WarmupPlan {
  const dayNumber = Math.max(1, daysBetween(state.planStartDate, today) + 1)
  // One warm-up per day: once it is logged, keep showing it as done instead of pushing another subject.
  const doneTest = [...state.pyqTests]
    .filter(
      (test) =>
        test.date === today &&
        test.mode === 'warmup' &&
        !getSubjectContent(test.subject).isEmpty &&
        pyqSubjectBank(test.subject).length > 0,
    )
    .sort((a, b) => b.finishedAt - a.finishedAt)[0]
  let subject: SubjectId
  let doneToday = false
  if (doneTest) {
    subject = doneTest.subject
    doneToday = true
  } else {
    const scored: { subject: SubjectId; score: number }[] = []
    for (const option of SUBJECT_IDS) {
      const content = getSubjectContent(option)
      if (content.isEmpty || pyqSubjectBank(option).length === 0) continue
      const projection = getProjection(state, option)
      const overview = getPyqOverview(state, option)
      const openMistakes = getOpenMistakes(state, option).length
      const retests = content.corePatterns.filter((pattern) => getPatternStage(state, pattern.id) === 'retest').length
      const gapRatio = clamp(Math.max(0, projection.gap) / projection.target, 0, 1)
      const rotation = ((dayNumber - 1 + SUBJECT_IDS.indexOf(option)) % SUBJECT_IDS.length) * 0.05
      const score =
        openMistakes * 2 +
        retests * 1.2 +
        (overview.uniqueAttempted === 0 ? 1.5 : 0) +
        (overview.testsTaken === 0 ? 0.8 : 0) +
        gapRatio * 2 +
        rotation
      scored.push({ subject: option, score })
    }
    subject = [...scored].sort((a, b) => b.score - a.score)[0]?.subject ?? 'maths'
  }
  const meta = getSubjectMeta(subject)
  const { questionIds, fromMistakes } = getSubjectWarmup(state, subject, today)
  const fresh = questionIds.length - fromMistakes
  const parts: string[] = []
  if (fromMistakes > 0) parts.push(`${fromMistakes} open mistake${fromMistakes === 1 ? '' : 's'}`)
  if (fresh > 0) parts.push(`${fresh} PYQ${fresh === 1 ? '' : 's'} from your weakest chapters`)
  return {
    subject,
    questionIds,
    minutes: Math.max(2, questionIds.length * 2),
    label: `${meta.shortName} warm-up · ${questionIds.length} PYQ${questionIds.length === 1 ? '' : 's'}`,
    reason: parts.length ? parts.join(' + ') : 'No verified PYQs in the bank yet',
    href: '#/test?warmup=1',
    fromMistakes,
    doneToday,
  }
}

export type PaceStatus = 'cleared' | 'ahead' | 'on-track' | 'behind'

export type PaceInfo = {
  status: PaceStatus
  planDay: number
  planDays: number
  daysLeft: number
  timeShare: number
  coverageShare: number
  drift: number
  totalProjected: number
  totalTarget: number
  marksToGo: number
  perDay: number
  recentQuestions: number
  recentMinutes: number
  activeDays: number
  minutesPerDay: number
  budget: number
}

export function getPace(state: AppState, today = todayISO()): PaceInfo {
  const planDays = Math.max(
    1,
    ...SUBJECT_IDS.map((subject) => {
      const content = getSubjectContent(subject)
      return content.isEmpty ? 0 : content.plan.days
    }),
  )
  const dayNumber = Math.max(1, daysBetween(state.planStartDate, today) + 1)
  const daysLeft = Math.max(0, daysBetween(today, state.examDate))
  const elapsed = Math.min(dayNumber - 1, planDays)
  const windowDays = Math.max(1, Math.min(planDays, elapsed + daysLeft))
  const timeShare = clamp(elapsed / windowDays, 0, 1)

  let bankedQ = 0
  let expectedQ = 0
  let totalProjected = 0
  let totalTarget = 0
  for (const subject of SUBJECT_IDS) {
    const content = getSubjectContent(subject)
    if (content.isEmpty) continue
    for (const chapter of content.chapters) {
      bankedQ += chapter.expectedQ * getChapterProgress(state, subject, chapter.id).progress
      expectedQ += chapter.expectedQ
    }
    totalProjected += getProjection(state, subject).projected
    totalTarget += getSubjectMeta(subject).targetMarks
  }

  const coverageShare = expectedQ > 0 ? clamp(bankedQ / expectedQ, 0, 1) : 0
  const projected = round1(totalProjected)
  const marksToGo = Math.max(0, round1(totalTarget - projected))
  const drift = coverageShare - timeShare
  let status: PaceStatus = 'on-track'
  if (marksToGo <= 0) status = 'cleared'
  else if (drift >= 0.03) status = 'ahead'
  else if (drift < -0.08) status = 'behind'

  const recent = getActivitySeries(state, today, 7)
  const recentQuestions = recent.reduce((sum, day) => sum + day.questions, 0)
  const recentMinutes = recent.reduce((sum, day) => sum + day.minutes, 0)
  const activeDays = recent.filter((day) => day.total > 0).length

  return {
    status,
    planDay: dayNumber,
    planDays,
    daysLeft,
    timeShare,
    coverageShare,
    drift,
    totalProjected: projected,
    totalTarget,
    marksToGo,
    perDay: daysLeft > 0 ? round2(marksToGo / daysLeft) : marksToGo,
    recentQuestions,
    recentMinutes,
    activeDays,
    minutesPerDay: Math.round(recentMinutes / 7),
    budget: state.dailyMinutes,
  }
}

export type HeatmapCell = {
  subject: SubjectId
  chapterId: string
  shortName: string
  name: string
  tier: Chapter['tier']
  expectedQ: number
  progress: number
  weakness: number
  accuracy: number | null
  pyqSeen: number
  marksAtRisk: number
  href: string
  reason: string
}

export type HeatmapRow = {
  subject: SubjectId
  cells: HeatmapCell[]
  weakness: number
  marksAtRisk: number
}

export type WeaknessHeatmap = {
  rows: HeatmapRow[]
  weakest: HeatmapCell[]
  weakness: number
  marksAtRisk: number
}

export function getWeaknessHeatmap(state: AppState): WeaknessHeatmap {
  const rows: HeatmapRow[] = []
  for (const subject of SUBJECT_IDS) {
    const content = getSubjectContent(subject)
    if (content.isEmpty) continue
    const overview = getPyqOverview(state, subject)
    const cells: HeatmapCell[] = content.chapters.map((chapter) => {
      const chapterProgress = getChapterProgress(state, subject, chapter.id)
      const stat = overview.byChapter[chapter.id]
      const pyqSeen = stat ? stat.correct + stat.wrong + stat.skipped : 0
      const accuracy = stat && pyqSeen > 0 ? stat.accuracy : null
      const mastery = clamp(chapterProgress.progress * (accuracy === null ? 0.75 : accuracy), 0, 1)
      const weakness = clamp(1 - mastery, 0, 1)
      const chapterPatterns = content.corePatterns.filter((pattern) => pattern.chapterId === chapter.id)
      const openPattern = chapterPatterns.find((pattern) => getPatternStage(state, pattern.id) !== 'ready')
      const href = openPattern
        ? `#/path?pattern=${openPattern.id}`
        : chapterProgress.practiceScore < 1
          ? `#/practice?mode=drill&chapter=${chapter.id}`
          : `#/test?mode=chapter&chapter=${chapter.id}`
      const reason =
        accuracy === null
          ? `${pct(chapterProgress.progress)} built · no PYQ evidence yet`
          : `${pct(chapterProgress.progress)} built · ${pct(accuracy)} on ${pyqSeen} PYQ${pyqSeen === 1 ? '' : 's'}`
      return {
        subject,
        chapterId: chapter.id,
        shortName: chapter.shortName,
        name: chapter.name,
        tier: chapter.tier,
        expectedQ: chapter.expectedQ,
        progress: chapterProgress.progress,
        weakness,
        accuracy,
        pyqSeen,
        marksAtRisk: weakness * chapter.expectedQ * 4,
        href,
        reason,
      }
    })
    const totalQ = cells.reduce((sum, cell) => sum + cell.expectedQ, 0)
    const weakness = totalQ > 0 ? cells.reduce((sum, cell) => sum + cell.weakness * cell.expectedQ, 0) / totalQ : 0
    rows.push({
      subject,
      cells,
      weakness,
      marksAtRisk: cells.reduce((sum, cell) => sum + cell.marksAtRisk, 0),
    })
  }
  const allCells = rows.flatMap((row) => row.cells)
  const totalQ = allCells.reduce((sum, cell) => sum + cell.expectedQ, 0)
  return {
    rows,
    weakest: [...allCells]
      .filter((cell) => cell.weakness > 0.15)
      .sort((a, b) => b.marksAtRisk - a.marksAtRisk)
      .slice(0, 5),
    weakness: totalQ > 0 ? allCells.reduce((sum, cell) => sum + cell.weakness * cell.expectedQ, 0) / totalQ : 0,
    marksAtRisk: allCells.reduce((sum, cell) => sum + cell.marksAtRisk, 0),
  }
}

export type AlertSeverity = 'critical' | 'warn' | 'info'

export type DailyAlert = {
  id: string
  severity: AlertSeverity
  subject?: SubjectId
  title: string
  detail: string
  cta: string
  href: string
}

const SEVERITY_ORDER: Record<AlertSeverity, number> = { critical: 0, warn: 1, info: 2 }

function buildAlerts(state: AppState, today: string, pace: PaceInfo, warmup: WarmupPlan): DailyAlert[] {
  const alerts: DailyAlert[] = []

  if (pace.status === 'behind') {
    alerts.push({
      id: 'pace',
      severity: 'warn',
      title: `Behind plan pace by ${pct(Math.max(0, -pace.drift))}`,
      detail: `Coverage is ${pct(pace.coverageShare)} on day ${pace.planDay}, against a ${pct(pace.timeShare)} pace. ${round1(pace.marksToGo)} marks to go with ${pace.daysLeft} day${pace.daysLeft === 1 ? '' : 's'} left — about ${pace.perDay.toFixed(1)} marks a day.`,
      cta: 'Open the goal page',
      href: '#/goal',
    })
  }

  const todayActivity = state.activity[today]
  const activeToday = Boolean(
    todayActivity && todayActivity.reviews + todayActivity.questions + todayActivity.tasks + todayActivity.minutes > 0,
  )
  const streak = getStreak(state, today)
  if (!activeToday && streak > 0) {
    alerts.push({
      id: 'streak',
      severity: 'warn',
      subject: warmup.subject,
      title: `${streak}-day streak at risk`,
      detail: 'Nothing is logged today yet. A 3-PYQ warm-up or five formula cards keeps the run alive.',
      cta: 'Start the warm-up',
      href: warmup.href,
    })
  }

  const overdue: { mistake: PyqMistake; age: number }[] = []
  for (const subject of SUBJECT_IDS) {
    for (const mistake of getOpenMistakes(state, subject)) {
      const age = daysBetween(isoOf(mistake.lastWrongAt), today)
      if (age >= 3) overdue.push({ mistake, age })
    }
  }
  if (overdue.length > 0) {
    const oldest = [...overdue].sort((a, b) => b.age - a.age)[0]
    const meta = getSubjectMeta(oldest.mistake.subject)
    alerts.push({
      id: 'mistakes',
      severity: overdue.length >= 5 ? 'critical' : 'warn',
      subject: oldest.mistake.subject,
      title: `${overdue.length} PYQ mistake${overdue.length === 1 ? '' : 's'} open for 3+ days`,
      detail: `Oldest: ${meta.shortName}, ${oldest.age} days. Unresolved misses are the cheapest marks on the table — clear them in the mistakes notebook.`,
      cta: 'Open mistakes',
      href: '#/test?tab=mistakes',
    })
  }

  const retests: { subject: SubjectId; patternId: string }[] = []
  for (const subject of SUBJECT_IDS) {
    const content = getSubjectContent(subject)
    if (content.isEmpty) continue
    for (const pattern of content.corePatterns) {
      if (getPatternStage(state, pattern.id) === 'retest') retests.push({ subject, patternId: pattern.id })
    }
  }
  if (retests.length > 0) {
    alerts.push({
      id: 'retest',
      severity: 'warn',
      subject: retests[0].subject,
      title: `${retests.length} pattern${retests.length === 1 ? '' : 's'} failed the 75% check`,
      detail: 'A retest opens the weak question types first. Clear them before they pile up behind new chapters.',
      cta: 'Open guided path',
      href: '#/path',
    })
  }

  const paperDue: { subject: SubjectId; age: number | null }[] = []
  for (const subject of SUBJECT_IDS) {
    if (getSubjectContent(subject).isEmpty) continue
    const mockStamps = state.sessions
      .filter((session) => session.subject === subject && session.mode === 'mock')
      .map((session) => session.createdAt)
    const testStamps = state.pyqTests
      .filter((test) => test.subject === subject && (test.mode === 'full' || test.mode === 'mixed'))
      .map((test) => test.finishedAt)
    const stamps = [...mockStamps, ...testStamps].filter((stamp) => Number.isFinite(stamp))
    if (stamps.length === 0) {
      if (pace.planDay > 7) paperDue.push({ subject, age: null })
      continue
    }
    const age = daysBetween(isoOf(Math.max(...stamps)), today)
    if (age >= 7) paperDue.push({ subject, age })
  }
  if (paperDue.length > 0) {
    const names = paperDue.map((item) => getSubjectMeta(item.subject).shortName).join(', ')
    const worstAge = Math.max(0, ...paperDue.map((item) => item.age ?? 0))
    alerts.push({
      id: 'mock-due',
      severity: 'info',
      subject: paperDue[0].subject,
      title: paperDue.length > 1 ? `Timed paper due: ${names}` : `Time for a ${names} timed paper`,
      detail:
        worstAge > 0
          ? `No full mock or mixed set in ${worstAge} day${worstAge === 1 ? '' : 's'}. The latest paper carries 1.6× trust in the projection, so one sitting moves more than a drill.`
          : 'No full mock or mixed set logged yet. A full mixed PYQ set under a clock — or a manually logged 25-question mock — is the clearest read on the real score.',
      cta: 'Open PYQ tests',
      href: '#/test',
    })
  }

  const lagging: { subject: SubjectId; text: string }[] = []
  for (const subject of SUBJECT_IDS) {
    const content = getSubjectContent(subject)
    if (content.isEmpty) continue
    const formulas = getCoreFormulaStats(state, subject)
    if (formulas.total > 0 && pace.planDay >= 3 && formulas.ratio < pace.timeShare - 0.1) {
      lagging.push({ subject, text: `${getSubjectMeta(subject).shortName} ${formulas.known}/${formulas.total}` })
    }
  }
  if (lagging.length > 0) {
    alerts.push({
      id: 'formulas',
      severity: 'info',
      subject: lagging[0].subject,
      title: 'Formula recall lags the plan pace',
      detail: `Core formulas known: ${lagging.map((item) => item.text).join(' · ')} against a ${pct(pace.timeShare)} time share. Formula recall is part of every chapter's coverage.`,
      cta: 'Open the formula deck',
      href: '#/formulas',
    })
  }

  return alerts.sort((a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity])
}

export function getAlerts(state: AppState, today = todayISO()): DailyAlert[] {
  return buildAlerts(state, today, getPace(state, today), getWarmupPlan(state, today))
}

export type DailyBlockKind = 'warmup' | 'next' | 'revision' | 'mock'

export type DailyBlock = {
  id: string
  kind: DailyBlockKind
  subject: SubjectId
  title: string
  detail: string
  meta: string
  minutes: number
  href: string
  badge: string
  gain: number | null
  inBudget: boolean
  done: boolean
}

export type DailyPlan = {
  today: string
  dayNumber: number
  budget: number
  plannedMinutes: number
  totalMinutes: number
  blocks: DailyBlock[]
  warmup: WarmupPlan
  pace: PaceInfo
  alerts: DailyAlert[]
  doneToday: {
    questions: number
    minutes: number
    tasks: number
    missions: number
    missionsTotal: number
  }
}

export function getDailyPlan(state: AppState, today = todayISO()): DailyPlan {
  const pace = getPace(state, today)
  const warmup = getWarmupPlan(state, today)
  const alerts = buildAlerts(state, today, pace, warmup)
  const candidates: ActionCandidate[] = getActionCandidates(state, today)
  const raw: Omit<DailyBlock, 'inBudget'>[] = []

  raw.push({
    id: 'warmup',
    kind: 'warmup',
    subject: warmup.subject,
    title: warmup.label,
    detail: warmup.reason,
    meta: `${warmup.questionIds.length} PYQs · 2 min each`,
    minutes: warmup.minutes,
    href: warmup.href,
    badge: 'Warm-up',
    gain: null,
    done: warmup.doneToday,
  })

  for (const candidate of candidates) {
    const meta = getSubjectMeta(candidate.subject)
    const gainText =
      candidate.gain >= 0.1
        ? `+${candidate.gain.toFixed(1)}`
        : candidate.gain > 0
          ? `+${candidate.gain.toFixed(2)}`
          : null
    raw.push({
      id: `next:${candidate.subject}`,
      kind: 'next',
      subject: candidate.subject,
      title: `${meta.shortName}: ${candidate.action.title}`,
      detail: candidate.action.statusLine,
      meta: gainText ? `${gainText} projected · ~${candidate.minutes} min` : `~${candidate.minutes} min`,
      minutes: candidate.minutes,
      href: candidate.action.href,
      badge: candidate.action.badge,
      gain: candidate.gain,
      done: false,
    })
  }

  const dueRevision = getRevisionQueue(state, today).filter((item) => item.due)
  for (const item of dueRevision) {
    if (raw.filter((block) => block.kind === 'revision').length >= 4) break
    if (raw.some((block) => block.href === item.href)) continue
    const overdueDays = -item.daysUntil
    raw.push({
      id: `rev:${item.id}`,
      kind: 'revision',
      subject: item.subject,
      title: item.title,
      detail: item.detail,
      meta: `${overdueDays > 0 ? `${overdueDays}d overdue` : 'Due today'} · ~${item.minutes} min`,
      minutes: item.minutes,
      href: item.href,
      badge: 'Revise',
      gain: null,
      done: false,
    })
  }

  const mockAlert = alerts.find((alert) => alert.id === 'mock-due')
  if (mockAlert) {
    const subject = mockAlert.subject ?? warmup.subject
    const meta = getSubjectMeta(subject)
    const bankSize = pyqSubjectBank(subject).length
    raw.push({
      id: 'mock',
      kind: 'mock',
      subject,
      title: `${meta.shortName}: full mixed PYQ set under a clock`,
      detail:
        bankSize > 0
          ? `All ${bankSize} verified PYQs in a fresh shuffle, timed at 2 minutes a question. The latest paper carries 1.6× trust in the projection.`
          : 'No verified PYQs in the bank yet — log a manual mock instead.',
      meta: 'Latest paper · 1.6× trust',
      minutes: Math.max(20, Math.min(65, bankSize * 2)),
      href: '#/test?mode=mixed',
      badge: 'Mock',
      gain: null,
      done: false,
    })
  }

  const blocks: DailyBlock[] = []
  let used = 0
  for (const block of raw) {
    const inBudget = used + block.minutes <= pace.budget
    if (inBudget) used += block.minutes
    blocks.push({ ...block, inBudget })
  }

  const activity = state.activity[today]
  let missions = 0
  let missionsTotal = 0
  for (const subject of SUBJECT_IDS) {
    if (getSubjectContent(subject).isEmpty) continue
    const plan = getPlanState(state, subject, today)
    missions += plan.missionsDone.length
    missionsTotal += plan.missions.length
  }

  return {
    today,
    dayNumber: pace.planDay,
    budget: pace.budget,
    plannedMinutes: blocks.filter((block) => block.inBudget).reduce((sum, block) => sum + block.minutes, 0),
    totalMinutes: blocks.reduce((sum, block) => sum + block.minutes, 0),
    blocks,
    warmup,
    pace,
    alerts,
    doneToday: {
      questions: activity?.questions ?? 0,
      minutes: activity?.minutes ?? 0,
      tasks: activity?.tasks ?? 0,
      missions,
      missionsTotal,
    },
  }
}
