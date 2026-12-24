import type { AppState, Chapter, Pattern, PatternPipelineState, PlanWeek, SubjectId } from './types'
import { getSubjectContent, patternMapAll, templatesForPattern } from './data/content'
import { getSubjectMeta } from './data/subjects'
import { getReadiness } from './selectors'
import { daysBetween, pct, todayISO } from './utils'

export type PipelineStage = 'learn' | 'guided' | 'test' | 'retest' | 'ready'

export const TEST_PASS_ACCURACY = 0.75
export const TEST_QUESTION_COUNT = 4

export function emptyPipelineState(): PatternPipelineState {
  return {
    lessonSeen: false,
    guidedDone: [],
    guidedAttempts: 0,
    guidedCorrect: 0,
    guidedFirstTry: 0,
    guidedHints: 0,
    guidedCompletedAt: null,
    testRounds: 0,
    testAttempts: 0,
    testCorrect: 0,
    lastTestAt: null,
    lastTestAcc: null,
    bestTestAcc: 0,
    passed: false,
    passedAt: null,
    templateStats: {},
  }
}

export function getPipeline(state: AppState, patternId: string): PatternPipelineState {
  return state.pipeline[patternId] ?? emptyPipelineState()
}

export function getPatternStage(state: AppState, patternId: string): PipelineStage {
  const p = state.pipeline[patternId]
  if (!p || !p.lessonSeen) return 'learn'
  if (!p.guidedCompletedAt) return 'guided'
  if (p.passed) return 'ready'
  if (p.lastTestAcc !== null && p.lastTestAcc < TEST_PASS_ACCURACY) return 'retest'
  return 'test'
}

export function stageLabel(stage: PipelineStage): string {
  switch (stage) {
    case 'learn':
      return 'Learn'
    case 'guided':
      return 'Guided'
    case 'test':
      return 'Test'
    case 'retest':
      return 'Retest'
    default:
      return 'Ready'
  }
}

export function getGuidedCounts(patternId: string, pipeline: PatternPipelineState) {
  const templates = templatesForPattern(patternId)
  const total = templates.length
  const done = templates.filter((template) => pipeline.guidedDone.includes(template.id)).length
  return { done, total, ratio: total ? done / total : 0 }
}

export function getPatternProgress(state: AppState, patternId: string): number {
  const pipeline = getPipeline(state, patternId)
  const stage = getPatternStage(state, patternId)
  const guided = getGuidedCounts(patternId, pipeline)
  switch (stage) {
    case 'learn':
      return 0.05
    case 'guided':
      return 0.15 + 0.35 * guided.ratio
    case 'test':
      return 0.58 + (pipeline.testRounds > 0 ? 0.1 : 0)
    case 'retest':
      return 0.66
    case 'ready':
      return 1
  }
}

export function getPatternReason(state: AppState, pattern: Pattern, stage: PipelineStage, today = todayISO()): string {
  const content = getSubjectContent(pattern.subject)
  const chapter = content.chapterMap[pattern.chapterId]
  const dayNumber = Math.max(1, daysBetween(state.planStartDate, today) + 1)
  const planDay = Math.min(dayNumber, content.plan.days)
  const week = content.plan.getWeekForDay(planDay)
  if (stage === 'retest') return 'Retest unlocked · weak question types first'
  if (stage === 'guided') return 'Continue · guided question types are open'
  if (stage === 'test') return 'Guided done · pass the 4-question check'
  if (week && week.chapterIds.includes(pattern.chapterId)) {
    return `Week ${week.id} focus · ~${chapter.expectedQ.toFixed(1)} Q per paper`
  }
  if (week && week.cushionIds.includes(pattern.chapterId)) {
    return `Cushion chapter · ~${chapter.expectedQ.toFixed(1)} Q per paper`
  }
  return `Next biggest block left · ~${chapter.expectedQ.toFixed(1)} Q per paper`
}

function patternBaseWeight(pattern: Pattern, content: ReturnType<typeof getSubjectContent>): number {
  const chapter = content.chapterMap[pattern.chapterId]
  const patternsInChapter = content.corePatterns.filter((p) => p.chapterId === pattern.chapterId).length
  return chapter.expectedQ * 2 + chapter.expectedQ / Math.max(1, patternsInChapter)
}

function patternPriorityScore(state: AppState, pattern: Pattern, today = todayISO()): number {
  const stage = getPatternStage(state, pattern.id)
  if (stage === 'ready') return -1000
  const content = getSubjectContent(pattern.subject)
  const chapter = content.chapterMap[pattern.chapterId]
  const pipeline = getPipeline(state, pattern.id)
  const dayNumber = Math.max(1, daysBetween(state.planStartDate, today) + 1)
  const planDay = Math.min(dayNumber, content.plan.days)
  const week = content.plan.getWeekForDay(planDay)
  let score = patternBaseWeight(pattern, content)
  if (week?.chapterIds.includes(pattern.chapterId)) score += 3
  if (week?.cushionIds.includes(pattern.chapterId)) score += 1.2
  if (pipeline.lessonSeen) score += 4
  if (pipeline.guidedDone.length > 0) score += 2
  if (stage === 'guided' && !pipeline.guidedCompletedAt) score += 1.5
  if (stage === 'test') score += 2
  if (stage === 'retest') score += 3.5
  if (chapter.tier === 'core') score += 0.4
  return score
}

export function getWeakTemplateIds(state: AppState, patternId: string): string[] {
  const pipeline = getPipeline(state, patternId)
  const templates = templatesForPattern(patternId)
  return [...templates]
    .filter((template) => pipeline.templateStats[template.id]?.attempts)
    .sort((a, b) => {
      const sa = pipeline.templateStats[a.id]
      const sb = pipeline.templateStats[b.id]
      const ra = sa ? sa.correct / sa.attempts : 1
      const rb = sb ? sb.correct / sb.attempts : 1
      if (ra === rb) return (sb?.attempts ?? 0) - (sa?.attempts ?? 0)
      return ra - rb
    })
    .map((template) => template.id)
}

export type PipelineItem = {
  pattern: Pattern
  chapter: Chapter
  state: PatternPipelineState
  stage: PipelineStage
  guidedDone: number
  totalTemplates: number
  guidedRatio: number
  progress: number
  reason: string
  statusLine: string
  lastTestAcc: number | null
  bestTestAcc: number
  testRounds: number
  passed: boolean
  score: number
}

function buildItem(state: AppState, pattern: Pattern, today = todayISO()): PipelineItem {
  const content = getSubjectContent(pattern.subject)
  const pipeline = getPipeline(state, pattern.id)
  const stage = getPatternStage(state, pattern.id)
  const guided = getGuidedCounts(pattern.id, pipeline)
  const chapter = content.chapterMap[pattern.chapterId]
  const lessonMinutes = content.lessonMap[pattern.id]?.minutes ?? 6
  const reason = getPatternReason(state, pattern, stage, today)
  let statusLine = `Concept lesson · ~${lessonMinutes} min`
  if (stage === 'guided') statusLine = `${guided.done}/${guided.total} question types completed${pipeline.guidedHints ? ` · ${pipeline.guidedHints} hint${pipeline.guidedHints === 1 ? '' : 's'} used` : ''}`
  if (stage === 'test') statusLine = 'Guided done · 4 fresh questions · pass 75%'
  if (stage === 'retest') statusLine = `Last test ${pct(pipeline.lastTestAcc ?? 0)} · weak types first · pass 75%`
  if (stage === 'ready') statusLine = `Ready · best test ${pct(pipeline.bestTestAcc)}`
  return {
    pattern,
    chapter,
    state: pipeline,
    stage,
    guidedDone: guided.done,
    totalTemplates: guided.total,
    guidedRatio: guided.ratio,
    progress: getPatternProgress(state, pattern.id),
    reason,
    statusLine,
    lastTestAcc: pipeline.lastTestAcc,
    bestTestAcc: pipeline.bestTestAcc,
    testRounds: pipeline.testRounds,
    passed: pipeline.passed,
    score: patternPriorityScore(state, pattern, today),
  }
}

export function getPathQueue(state: AppState, subject: SubjectId, today = todayISO(), limit = 6): PipelineItem[] {
  const content = getSubjectContent(subject)
  return content.corePatterns
    .map((pattern) => buildItem(state, pattern, today))
    .filter((item) => item.stage !== 'ready')
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
}

export function getPipelineOverview(state: AppState, subject: SubjectId, today = todayISO()) {
  const content = getSubjectContent(subject)
  const items = content.corePatterns.map((pattern) => buildItem(state, pattern, today))
  const ready = items.filter((item) => item.stage === 'ready')
  const active = items.filter((item) => item.stage !== 'ready')
  const guided = items.filter((item) => item.stage === 'guided')
  const testStage = items.filter((item) => item.stage === 'test' || item.stage === 'retest')
  const weights = new Map<string, number>()
  for (const item of items) {
    const count = content.corePatterns.filter((p) => p.chapterId === item.chapter.id).length
    weights.set(item.pattern.id, item.chapter.expectedQ / Math.max(1, count))
  }
  const totalWeight = [...weights.values()].reduce((sum, value) => sum + value, 0)
  const overallProgress = items.reduce((sum, item) => sum + item.progress * (weights.get(item.pattern.id) ?? 0), 0) / (totalWeight || 1)
  const queue = active.sort((a, b) => b.score - a.score)
  const next = queue[0] ?? null
  return {
    items,
    ready,
    active,
    guided,
    testStage,
    queue,
    next,
    total: items.length,
    readyCount: ready.length,
    overallProgress,
    guideCounts: guided.reduce((sum, item) => sum + item.guidedDone, 0),
    guideTotal: items.reduce((sum, item) => sum + item.totalTemplates, 0),
  }
}

export function getNextAction(state: AppState, subject: SubjectId, today = todayISO()) {
  const content = getSubjectContent(subject)
  const meta = getSubjectMeta(subject)
  const overview = getPipelineOverview(state, subject, today)
  const next = overview.next
  if (!next) {
    const readiness = getReadiness(state, subject)
    const formulas = readiness.formulas
    if (formulas.known < formulas.total) {
      const remaining = formulas.total - formulas.known
      const ratio = pct(formulas.ratio)
      return {
        kind: 'formula' as const,
        item: null,
        title: remaining === 1 ? 'Recall the last core formula' : `Recall the ${remaining} core formulas still open`,
        cta: 'Open the formula deck',
        detail: `Formula recall is ${ratio} of the core deck.`,
        explain: `All ${overview.total} core patterns are ready, but formula recall is at ${ratio} (${formulas.known}/${formulas.total}) and carries 30% of exam readiness. Closing that gap is the largest remaining block toward ${meta.targetMarks}.`,
        statusLine: `${formulas.known}/${formulas.total} core formulas known · ${formulas.learning} still learning`,
        minutes: Math.max(4, Math.ceil(remaining * 0.9)),
        href: '#/formulas',
        chipLabel: 'Formula deck',
        chipColor: '#6b5ac8',
        badge: 'Recall',
        stageKey: 'formula',
        metric: `${formulas.known}/${formulas.total} core known`,
      }
    }
    const lastMockScore = readiness.lastMockScore
    if (lastMockScore === null || lastMockScore < meta.targetMarks) {
      const bestMockScore = readiness.bestMock
      const lastText = lastMockScore === null ? 'No mock logged yet' : `Latest mock ${lastMockScore}/${meta.maxMarks}`
      return {
        kind: 'mock' as const,
        item: null,
        title: lastMockScore === null ? 'Log your first full mock' : `Push the latest mock past ${meta.targetMarks}`,
        cta: 'Open a timed mock',
        detail: `A timed ${meta.questionCount}-question paper fills the mock slice.`,
        explain:
          lastMockScore === null
            ? `All ${overview.total} core patterns are ready and formula recall is complete. A timed ${meta.questionCount}-question mock fills the last 15% of the projection and checks whether ${meta.targetMarks} holds under pressure.`
            : `${lastText}. Mock performance is the last 15% of the projection; a ${meta.targetMarks}+ paper closes the gap.`,
        statusLine: `${lastText}${bestMockScore !== null ? ` · best ${bestMockScore}/${meta.maxMarks}` : ''} · ${meta.targetMarks} is the line`,
        minutes: 75,
        href: '#/practice?mode=mock',
        chipLabel: 'Practice log',
        chipColor: '#c99a20',
        badge: 'Mock',
        stageKey: 'mock',
        metric: `${meta.questionCount} Q · +4 / −1`,
      }
    }
    return null
  }
  const lesson = content.lessonMap[next.pattern.id]
  const stage = next.stage
  let cta = 'Open guided path'
  let detail = next.reason
  let minutes = lesson?.minutes ?? 7
  if (stage === 'guided') {
    cta = `Continue guided (${next.guidedDone}/${next.totalTemplates})`
    minutes = Math.max(4, (next.totalTemplates - next.guidedDone) * 4)
  } else if (stage === 'test' || stage === 'retest') {
    cta = stage === 'retest' ? 'Retest weak types' : 'Start the 4-question test'
    minutes = 9
  } else if (stage === 'learn') {
    cta = 'Teach me the concept'
  }
  return {
    kind: 'pattern' as const,
    item: next,
    title: stage === 'learn' ? `Learn ${next.pattern.title}` : stage === 'guided' ? `Finish guided: ${next.pattern.title}` : stage === 'test' ? `Test ${next.pattern.title}` : `Retest ${next.pattern.title}`,
    cta,
    detail,
    explain: `${detail}. The algorithm chose this over ${Math.max(0, overview.active.length - 1)} other open patterns using your plan week, expected marks, and where you left off.`,
    statusLine: next.statusLine,
    minutes,
    href: `#/path?pattern=${next.pattern.id}`,
    chipLabel: next.chapter.shortName,
    chipColor: next.chapter.color,
    badge: stageLabel(stage),
    stageKey: stage,
    metric: `~${next.chapter.expectedQ.toFixed(1)} Q per paper`,
  }
}

export type StepState = 'done' | 'current' | 'upcoming'

export function getPatternSteps(state: AppState, patternId: string): { key: 'learn' | 'guided' | 'test'; label: string; state: StepState }[] {
  const pipeline = getPipeline(state, patternId)
  const stage = getPatternStage(state, patternId)
  const learnState: StepState = stage === 'learn' ? 'current' : 'done'
  const guidedState: StepState = stage === 'learn' ? 'upcoming' : stage === 'guided' ? 'current' : 'done'
  const testState: StepState = stage === 'ready' ? 'done' : stage === 'test' || stage === 'retest' ? 'current' : 'upcoming'
  return [
    { key: 'learn', label: 'Learn', state: learnState },
    { key: 'guided', label: 'Guided types', state: guidedState },
    { key: 'test', label: stage === 'retest' ? 'Retest' : 'Test', state: testState },
  ]
}

export function getPatternById(id: string) {
  return patternMapAll[id] ?? null
}

export function getPlanWeekForState(state: AppState, subject: SubjectId, today = todayISO()): PlanWeek | null {
  const content = getSubjectContent(subject)
  const dayNumber = Math.max(1, daysBetween(state.planStartDate, today) + 1)
  const planDay = Math.min(dayNumber, content.plan.days)
  return content.plan.getWeekForDay(planDay) ?? content.plan.weeks[0] ?? null
}
