import type { AppState, Mastery, PatternPipelineState, Session, SubjectId } from './types'
import { getSubjectContent, templatesForPattern } from './data/content'
import { SUBJECT_IDS, TOTAL_MAX, TOTAL_TARGET, getSubjectMeta } from './data/subjects'
import { getChapterProgress, getCoreFormulaStats, getCorePatternStats, getPracticeStats } from './selectors'
import {
  TEST_PASS_ACCURACY,
  TEST_QUESTION_COUNT,
  emptyPipelineState,
  getNextAction,
  getPatternStage,
} from './pipeline'
import { getOpenMistakes } from './pyq'
import { clamp, pct, todayISO } from './utils'

export type NextAction = NonNullable<ReturnType<typeof getNextAction>>

export type ProjectionComponentKey = 'coverage' | 'practice' | 'pyq' | 'paper'

export type ProjectionComponent = {
  key: ProjectionComponentKey
  label: string
  estimate: number
  rawWeight: number
  weight: number
  marks: number
  active: boolean
  detail: string
  href: string
}

export type ProjectionStatus = 'cleared' | 'close' | 'behind'

export type Projection = {
  subject: SubjectId
  projected: number
  target: number
  maxMarks: number
  gap: number
  status: ProjectionStatus
  components: ProjectionComponent[]
  coverageShare: number
  evidenceRate: number
  evidenceShare: number
  evidenceLabel: string
  cleanAnswers: number
}

const COVERAGE_RAIL = 0.8
const COVERAGE_CEILING_RATIO = 0.8
const CLOSE_RATIO = 0.85
const BASE_INITIATIVE = 0.05

function round1(value: number): number {
  return Math.round(value * 10) / 10
}

export function projectionStatus(projected: number, target: number): ProjectionStatus {
  if (projected >= target) return 'cleared'
  return projected >= target * CLOSE_RATIO ? 'close' : 'behind'
}

export function cleanAnswersFor(target: number, perQuestion = 4): number {
  return Math.ceil(target / perQuestion)
}

export function targetSplit(target: number, questionCount = 25, perQuestion = 4): { correct: number; wrong: number; marks: number } {
  let correct = clamp(Math.ceil(target / perQuestion), 0, questionCount)
  while (correct < questionCount && correct * perQuestion - (questionCount - correct) < target) correct += 1
  const wrong = questionCount - correct
  return { correct, wrong, marks: correct * perQuestion - wrong }
}

export function getProjection(state: AppState, subject: SubjectId): Projection {
  const content = getSubjectContent(subject)
  const meta = getSubjectMeta(subject)
  const target = meta.targetMarks
  const maxMarks = meta.maxMarks
  const qCount = meta.questionCount
  const perQ = maxMarks / qCount

  if (content.isEmpty) {
    return {
      subject,
      projected: 0,
      target,
      maxMarks,
      gap: target,
      status: 'behind',
      components: [],
      coverageShare: 0,
      evidenceRate: 0,
      evidenceShare: 0,
      evidenceLabel: 'No content yet',
      cleanAnswers: cleanAnswersFor(target, perQ),
    }
  }

  // Prep coverage: share of the expected paper banked across every chapter.
  let bankedQ = 0
  let expectedQ = 0
  for (const chapter of content.chapters) {
    bankedQ += chapter.expectedQ * getChapterProgress(state, subject, chapter.id).progress
    expectedQ += chapter.expectedQ
  }
  const coverageShare = expectedQ > 0 ? clamp(bankedQ / expectedQ, 0, 1) : 0

  // Practice accuracy: drill accuracy mapped onto a full paper.
  const practice = getPracticeStats(state, subject)
  const practiceTrust = clamp(practice.attempted / 50, 0, 1)
  const practiceEstimate = clamp((practice.accuracy * (perQ + 1) - 1) * qCount, 0, maxMarks)

  // PYQ accuracy: marks per question across every PYQ test, scaled to a full paper.
  const pyqTests = state.pyqTests
    .filter((test) => test.subject === subject)
    .sort((a, b) => a.finishedAt - b.finishedAt)
  const pyqCorrect = pyqTests.reduce((sum, test) => sum + test.correct, 0)
  const pyqWrong = pyqTests.reduce((sum, test) => sum + test.wrong, 0)
  const pyqSkipped = pyqTests.reduce((sum, test) => sum + test.skipped, 0)
  const pyqTotal = pyqCorrect + pyqWrong + pyqSkipped
  const pyqTrust = clamp(pyqTotal / qCount, 0, 1)
  const pyqEstimate = pyqTotal > 0 ? clamp(((pyqCorrect * perQ - pyqWrong) / (pyqTotal * perQ)) * maxMarks, 0, maxMarks) : 0

  // Latest paper: latest full mock + latest full/mixed PYQ set, weighted by coverage.
  const mocks = state.sessions
    .filter((session) => session.subject === subject && session.mode === 'mock')
    .sort((a, b) => (a.date === b.date ? a.createdAt - b.createdAt : a.date < b.date ? -1 : 1))
  const lastMock = mocks.length ? mocks[mocks.length - 1] : null
  const mockWeight = lastMock ? clamp(lastMock.attempted / qCount, 0, 1) : 0
  const mockMarks = lastMock ? clamp(lastMock.correct * perQ - lastMock.wrong, 0, maxMarks) : 0

  const paperTests = pyqTests.filter((test) => test.mode === 'full' || test.mode === 'mixed')
  const lastPaperTest = paperTests.length ? paperTests[paperTests.length - 1] : null
  const paperTestN = lastPaperTest ? lastPaperTest.answers.length : 0
  const paperTestWeight = lastPaperTest ? clamp(paperTestN / qCount, 0, 1) * (lastPaperTest.mode === 'full' ? 1 : 0.9) : 0
  const paperTestEstimate =
    lastPaperTest && lastPaperTest.maxScore > 0
      ? clamp((lastPaperTest.score / lastPaperTest.maxScore) * maxMarks, 0, maxMarks)
      : 0

  const paperParts: { estimate: number; weight: number }[] = []
  if (lastMock && mockWeight > 0) paperParts.push({ estimate: mockMarks, weight: mockWeight })
  if (lastPaperTest && paperTestWeight > 0) paperParts.push({ estimate: paperTestEstimate, weight: paperTestWeight })
  const paperWeightSum = paperParts.reduce((sum, part) => sum + part.weight, 0)
  const paperEstimate = paperWeightSum > 0 ? paperParts.reduce((sum, part) => sum + part.estimate * part.weight, 0) / paperWeightSum : 0

  const practiceRaw = 0.8 * practiceTrust
  const pyqRaw = 1.0 * pyqTrust
  const paperTrust = clamp(paperWeightSum, 0, 1)
  const paperRaw = 1.6 * paperTrust
  const evidenceRaw = practiceRaw + pyqRaw + paperRaw
  const evidenceRate =
    evidenceRaw > 0
      ? (practiceEstimate * practiceRaw + pyqEstimate * pyqRaw + paperEstimate * paperRaw) / evidenceRaw
      : 0
  // Each source's rate only counts as far as its sample backs it, so a 3-question warm-up
  // cannot project a full paper while a complete mock can.
  const rateConfidence =
    evidenceRaw > 0
      ? (practiceTrust * practiceRaw + pyqTrust * pyqRaw + paperTrust * paperRaw) / evidenceRaw
      : 0
  const measuredRate = evidenceRate * rateConfidence

  // Covered share executes at an 80% ceiling; the uncovered share runs at your measured rate.
  const ceiling = Math.max(maxMarks * COVERAGE_CEILING_RATIO, measuredRate)
  const coverageEstimate = clamp(coverageShare * ceiling + (1 - coverageShare) * measuredRate, 0, maxMarks)

  const coverageRaw = COVERAGE_RAIL
  const totalRaw = coverageRaw + evidenceRaw
  const projected = clamp(
    (coverageEstimate * coverageRaw +
      practiceEstimate * practiceRaw +
      pyqEstimate * pyqRaw +
      paperEstimate * paperRaw) /
      totalRaw,
    0,
    maxMarks,
  )

  const paperDetails: string[] = []
  if (lastMock) paperDetails.push(`Latest mock ${Math.round(mockMarks)}/${maxMarks}`)
  if (lastPaperTest) {
    paperDetails.push(
      `${lastPaperTest.mode === 'full' ? 'Full' : 'Mixed'} set ${lastPaperTest.score}/${lastPaperTest.maxScore}`,
    )
  }
  let paperHref = '#/test'
  if (lastMock && lastPaperTest) {
    paperHref = lastMock.createdAt >= lastPaperTest.finishedAt ? '#/practice?mode=mock' : '#/test'
  } else if (lastMock) {
    paperHref = '#/practice?mode=mock'
  }

  const rawComponents: Omit<ProjectionComponent, 'weight' | 'marks'>[] = [
    {
      key: 'coverage',
      label: 'Prep coverage',
      estimate: coverageEstimate,
      rawWeight: coverageRaw,
      active: true,
      detail:
        measuredRate > 0
          ? `${pct(coverageShare)} of the expected paper banked · ${Math.round(measuredRate)} measured rate on the rest`
          : `${pct(coverageShare)} of the expected paper banked`,
      href: '#/path',
    },
    {
      key: 'practice',
      label: 'Practice accuracy',
      estimate: practiceEstimate,
      rawWeight: practiceRaw,
      active: practiceRaw > 0,
      detail:
        practice.attempted > 0
          ? `${practice.attempted} questions at ${pct(practice.accuracy)} accuracy`
          : 'No practice logged yet',
      href: '#/practice',
    },
    {
      key: 'pyq',
      label: 'PYQ accuracy',
      estimate: pyqEstimate,
      rawWeight: pyqRaw,
      active: pyqRaw > 0,
      detail:
        pyqTotal > 0
          ? `${pyqTotal} answer${pyqTotal === 1 ? '' : 's'} · ${pyqCorrect} correct, ${pyqWrong} wrong, ${pyqSkipped} skipped`
          : 'No PYQ test yet',
      href: '#/test',
    },
    {
      key: 'paper',
      label: 'Latest paper',
      estimate: paperEstimate,
      rawWeight: paperRaw,
      active: paperRaw > 0,
      detail: paperDetails.length ? paperDetails.join(' · ') : 'No mock or mixed set yet',
      href: paperHref,
    },
  ]

  const components: ProjectionComponent[] = rawComponents.map((component) => {
    const weight = component.rawWeight / totalRaw
    return {
      ...component,
      weight,
      marks: component.estimate * weight,
    }
  })

  const evidenceParts: string[] = []
  if (practice.attempted > 0) evidenceParts.push(`${practice.attempted} practice Q`)
  if (pyqTotal > 0) evidenceParts.push(`${pyqTotal} PYQ answer${pyqTotal === 1 ? '' : 's'}`)
  if (mocks.length > 0) evidenceParts.push(`${mocks.length} mock${mocks.length === 1 ? '' : 's'}`)

  const projectedRounded = round1(projected)
  return {
    subject,
    projected: projectedRounded,
    target,
    maxMarks,
    gap: round1(target - projectedRounded),
    status: projectionStatus(projected, target),
    components,
    coverageShare,
    evidenceRate: round1(evidenceRate),
    evidenceShare: evidenceRaw / totalRaw,
    evidenceLabel: evidenceParts.length ? evidenceParts.join(' · ') : 'No logged evidence yet',
    cleanAnswers: cleanAnswersFor(target, perQ),
  }
}

function simulatePatternReady(state: AppState, patternId: string): AppState {
  const pipeline = state.pipeline[patternId] ?? emptyPipelineState()
  const level = state.patternLevel[patternId] ?? 0
  if (pipeline.passed && level >= 3) return state
  const templates = templatesForPattern(patternId)
  const n = TEST_QUESTION_COUNT
  const correct = Math.ceil(n * TEST_PASS_ACCURACY)
  const remaining = templates.filter((template) => !pipeline.guidedDone.includes(template.id)).length
  const guidedCorrect = Math.round(remaining * TEST_PASS_ACCURACY)
  const next: PatternPipelineState = pipeline.passed
    ? {
        ...pipeline,
        lessonSeen: true,
        guidedDone: templates.map((template) => template.id),
        guidedCompletedAt: pipeline.guidedCompletedAt ?? Date.now(),
      }
    : {
        ...pipeline,
        lessonSeen: true,
        guidedDone: templates.map((template) => template.id),
        guidedAttempts: pipeline.guidedAttempts + remaining,
        guidedCorrect: pipeline.guidedCorrect + guidedCorrect,
        guidedFirstTry: pipeline.guidedFirstTry + guidedCorrect,
        guidedCompletedAt: pipeline.guidedCompletedAt ?? Date.now(),
        testRounds: pipeline.testRounds + 1,
        testAttempts: pipeline.testAttempts + n,
        testCorrect: pipeline.testCorrect + correct,
        lastTestAt: Date.now(),
        lastTestAcc: correct / n,
        bestTestAcc: Math.max(pipeline.bestTestAcc, correct / n),
        passed: true,
        passedAt: pipeline.passedAt ?? Date.now(),
      }
  return {
    ...state,
    pipeline: { ...state.pipeline, [patternId]: next },
    patternLevel: { ...state.patternLevel, [patternId]: Math.max(level, 3) as Mastery },
  }
}

function simulateFormulaDeck(state: AppState, subject: SubjectId): AppState {
  const content = getSubjectContent(subject)
  const formulaStatus = { ...state.formulaStatus }
  for (const formula of content.coreFormulas) formulaStatus[formula.id] = 'known'
  return { ...state, formulaStatus }
}

function simulateTargetMock(state: AppState, subject: SubjectId, today: string): AppState {
  const meta = getSubjectMeta(subject)
  const split = targetSplit(meta.targetMarks, meta.questionCount, meta.maxMarks / meta.questionCount)
  const session: Session = {
    id: 'sim-mock',
    subject,
    date: today,
    mode: 'mock',
    attempted: meta.questionCount,
    correct: split.correct,
    wrong: split.wrong,
    left: 0,
    minutes: 75,
    errorTags: [],
    note: '',
    createdAt: Date.now(),
  }
  return { ...state, sessions: [...state.sessions, session] }
}

export function applyNextAction(state: AppState, subject: SubjectId, action: NextAction, today = todayISO()): AppState {
  if (action.kind === 'formula') return simulateFormulaDeck(state, subject)
  if (action.kind === 'mock') return simulateTargetMock(state, subject, today)
  const patternId = action.item?.pattern.id
  if (!patternId) return state
  const stage = getPatternStage(state, patternId)
  if (stage === 'test' || stage === 'retest') return simulatePatternReady(state, patternId)
  const current = state.pipeline[patternId] ?? emptyPipelineState()
  const level = state.patternLevel[patternId] ?? 0
  if (stage === 'learn') {
    return {
      ...state,
      pipeline: { ...state.pipeline, [patternId]: { ...current, lessonSeen: true } },
      patternLevel: { ...state.patternLevel, [patternId]: Math.max(level, 1) as Mastery },
    }
  }
  const templates = templatesForPattern(patternId)
  const remaining = templates.filter((template) => !current.guidedDone.includes(template.id)).length
  const guidedCorrect = Math.round(remaining * TEST_PASS_ACCURACY)
  return {
    ...state,
    pipeline: {
      ...state.pipeline,
      [patternId]: {
        ...current,
        lessonSeen: true,
        guidedDone: templates.map((template) => template.id),
        guidedAttempts: current.guidedAttempts + remaining,
        guidedCorrect: current.guidedCorrect + guidedCorrect,
        guidedFirstTry: current.guidedFirstTry + guidedCorrect,
        guidedCompletedAt: current.guidedCompletedAt ?? Date.now(),
      },
    },
    patternLevel: { ...state.patternLevel, [patternId]: Math.max(level, 2) as Mastery },
  }
}

export function simulateCoreComplete(state: AppState, subject: SubjectId): AppState {
  const content = getSubjectContent(subject)
  let next = simulateFormulaDeck(state, subject)
  for (const pattern of content.corePatterns) {
    next = simulatePatternReady(next, pattern.id)
  }
  return next
}

export type ActionCandidate = {
  subject: SubjectId
  action: NextAction
  gain: number
  minutes: number
  need: number
  priority: number
  rank: number
}

export function getActionCandidates(state: AppState, today = todayISO()): ActionCandidate[] {
  const raw: Omit<ActionCandidate, 'rank'>[] = []
  for (const subject of SUBJECT_IDS) {
    if (getSubjectContent(subject).isEmpty) continue
    const action = getNextAction(state, subject, today)
    if (!action) continue
    const base = getProjection(state, subject).projected
    const sim = applyNextAction(state, subject, action, today)
    const delta = Math.max(0, getProjection(sim, subject).projected - base)
    const gain = Math.round(delta * 100) / 100
    const target = getSubjectMeta(subject).targetMarks
    const need = base >= target ? 0.6 : 1 + (target - base) / target
    const priority = ((delta + BASE_INITIATIVE) / Math.max(1, action.minutes)) * need
    raw.push({ subject, action, gain, minutes: action.minutes, need, priority })
  }
  return raw.sort((a, b) => b.priority - a.priority).map((candidate, index) => ({ ...candidate, rank: index + 1 }))
}

export type SubjectGoal = {
  subject: SubjectId
  projection: Projection
  nextAction: NextAction | null
  gain: number
  minutes: number
  priority: number | null
  rank: number | null
  coreProjected: number
  coreGain: number
  readyPatterns: number
  totalPatterns: number
  formulasKnown: number
  formulasTotal: number
  openMistakes: number
}

export type GoalOverview = {
  subjects: SubjectGoal[]
  combined: {
    projected: number
    target: number
    maxMarks: number
    gap: number
    status: ProjectionStatus
    gapCleanAnswers: number
  }
  candidates: ActionCandidate[]
  nextBest: ActionCandidate | null
}

export function getGoalOverview(state: AppState, today = todayISO()): GoalOverview {
  const candidates = getActionCandidates(state, today)
  const bySubject = new Map(candidates.map((candidate) => [candidate.subject, candidate]))
  const subjects: SubjectGoal[] = SUBJECT_IDS.map((subject) => {
    const projection = getProjection(state, subject)
    const candidate = bySubject.get(subject) ?? null
    const content = getSubjectContent(subject)
    const patterns = getCorePatternStats(state, subject)
    const formulas = getCoreFormulaStats(state, subject)
    const coreProjected = content.isEmpty
      ? 0
      : round1(getProjection(simulateCoreComplete(state, subject), subject).projected)
    return {
      subject,
      projection,
      nextAction: candidate?.action ?? getNextAction(state, subject, today),
      gain: candidate?.gain ?? 0,
      minutes: candidate?.minutes ?? 0,
      priority: candidate?.priority ?? null,
      rank: candidate?.rank ?? null,
      coreProjected,
      coreGain: Math.max(0, round1(coreProjected - projection.projected)),
      readyPatterns: patterns.ready,
      totalPatterns: patterns.total,
      formulasKnown: formulas.known,
      formulasTotal: formulas.total,
      openMistakes: getOpenMistakes(state, subject).length,
    }
  })
  const projected = round1(subjects.reduce((sum, item) => sum + item.projection.projected, 0))
  const gap = round1(TOTAL_TARGET - projected)
  return {
    subjects,
    combined: {
      projected,
      target: TOTAL_TARGET,
      maxMarks: TOTAL_MAX,
      gap,
      status: projectionStatus(projected, TOTAL_TARGET),
      gapCleanAnswers: Math.ceil(Math.max(0, gap) / 4),
    },
    candidates,
    nextBest: candidates[0] ?? null,
  }
}
