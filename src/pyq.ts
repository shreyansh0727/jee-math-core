import type {
  AppState,
  Chapter,
  Pattern,
  PyqDraft,
  PyqMistake,
  PyqQuestion,
  PyqResultStatus,
  PyqTestAnswer,
  PyqTestMode,
  PyqTestSession,
  SubjectId,
} from './types'
import { pyqBank, pyqMap } from './data/pyqs'
import { getSubjectContent } from './data/content'
import { hashString, mulberry32, shuffle } from './data/questions'
import { todayISO } from './utils'

export const PYQ_MARKS_CORRECT = 4
export const PYQ_MARKS_WRONG = -1
export const PYQ_TOLERANCE = 0.01

export type PyqGrade = {
  status: PyqResultStatus
  marks: number
}

export function pyqSubjectBank(subject: SubjectId): PyqQuestion[] {
  return pyqBank.filter((question) => question.subject === subject)
}

export function parseNumerical(given: number | string | null): number | null {
  if (given === null || given === undefined) return null
  if (typeof given === 'number') return Number.isFinite(given) ? given : null
  const text = given.trim().replace(/,/g, '')
  if (!text) return null
  const value = Number(text)
  return Number.isFinite(value) ? value : null
}

export function gradePyqAnswer(question: PyqQuestion, given: number | string | null | undefined): PyqGrade {
  if (question.type === 'mcq') {
    const optionCount = question.options?.length ?? 0
    if (typeof given !== 'number' || !Number.isInteger(given) || given < 0 || given >= optionCount) {
      return { status: 'skipped', marks: 0 }
    }
    return given === question.answer
      ? { status: 'correct', marks: PYQ_MARKS_CORRECT }
      : { status: 'wrong', marks: PYQ_MARKS_WRONG }
  }
  const value = parseNumerical(given ?? null)
  if (value === null) return { status: 'skipped', marks: 0 }
  const answer = typeof question.answer === 'number' ? question.answer : Number(question.answer)
  const tolerance = question.tolerance ?? PYQ_TOLERANCE
  const correct = Number.isFinite(answer) && Math.abs(value - answer) <= tolerance + 1e-9
  return correct
    ? { status: 'correct', marks: PYQ_MARKS_CORRECT }
    : { status: 'wrong', marks: PYQ_MARKS_WRONG }
}

export function isPyqAnswered(question: PyqQuestion, given: number | string | null | undefined): boolean {
  if (question.type === 'mcq') return typeof given === 'number'
  return parseNumerical(given ?? null) !== null || (typeof given === 'string' && given.trim() !== '')
}

export function formatPyqGiven(question: PyqQuestion, given: number | string | null | undefined): string {
  if (question.type === 'mcq') {
    if (typeof given !== 'number' || !Number.isInteger(given) || given < 0 || given >= (question.options?.length ?? 0)) {
      return '—'
    }
    return String.fromCharCode(65 + given)
  }
  if (given === null || given === undefined) return '—'
  const text = String(given).trim()
  return text === '' ? '—' : text
}

export function formatPyqCorrect(question: PyqQuestion): string {
  if (question.type === 'mcq') {
    const index = typeof question.answer === 'number' ? question.answer : Number(question.answer)
    return String.fromCharCode(65 + index)
  }
  return String(question.answer)
}

export function formatPyqCorrectFull(question: PyqQuestion): string {
  if (question.type === 'mcq') {
    const index = typeof question.answer === 'number' ? question.answer : Number(question.answer)
    const option = question.options?.[index]
    return option ? `${String.fromCharCode(65 + index)} · ${option}` : String.fromCharCode(65 + index)
  }
  return String(question.answer)
}

export function formatClock(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds))
  const minutes = Math.floor(total / 60)
  const rest = total % 60
  return `${minutes}:${String(rest).padStart(2, '0')}`
}

export type PyqChapterOption = {
  chapter: Chapter
  count: number
}

export function getPyqChapterOptions(subject: SubjectId): PyqChapterOption[] {
  const content = getSubjectContent(subject)
  const counts = new Map<string, number>()
  for (const question of pyqSubjectBank(subject)) {
    counts.set(question.chapterId, (counts.get(question.chapterId) ?? 0) + 1)
  }
  return content.chapters
    .filter((chapter) => (counts.get(chapter.id) ?? 0) > 0)
    .map((chapter) => ({ chapter, count: counts.get(chapter.id) ?? 0 }))
}

export type PyqPatternOption = {
  pattern: Pattern
  chapter: Chapter
  count: number
}

export function getPyqPatternOptions(subject: SubjectId): PyqPatternOption[] {
  const content = getSubjectContent(subject)
  const counts = new Map<string, number>()
  for (const question of pyqSubjectBank(subject)) {
    counts.set(question.patternId, (counts.get(question.patternId) ?? 0) + 1)
  }
  return content.patterns
    .filter((pattern) => (counts.get(pattern.id) ?? 0) > 0)
    .map((pattern) => ({
      pattern,
      chapter: content.chapterMap[pattern.chapterId] ?? content.chapters[0],
      count: counts.get(pattern.id) ?? 0,
    }))
}

export function selectWarmupIds(input: {
  subject: SubjectId
  mistakes?: Record<string, PyqMistake>
  today?: string
  weakChapterIds?: string[]
  count?: number
}): string[] {
  const count = Math.max(1, input.count ?? 3)
  const bank = pyqSubjectBank(input.subject)
  if (bank.length === 0) return []
  const mistakes = input.mistakes ?? {}
  const open = Object.values(mistakes)
    .filter(
      (entry) =>
        entry.subject === input.subject && entry.resolvedAt === null && Boolean(pyqMap[entry.pyqId]),
    )
    .sort((a, b) => b.wrongCount - a.wrongCount || a.lastWrongAt - b.lastWrongAt)

  const picked: PyqQuestion[] = []
  const mistakeSlots = Math.min(open.length, Math.max(1, count - 1))
  for (const entry of open) {
    if (picked.length >= mistakeSlots) break
    const question = pyqMap[entry.pyqId]
    if (question && !picked.some((item) => item.id === question.id)) picked.push(question)
  }

  const rng = mulberry32(hashString(`pyq-warmup:${input.subject}:${input.today ?? ''}`))
  const weak = new Set(input.weakChapterIds ?? [])
  const rest = shuffle(
    bank.filter((question) => !picked.some((item) => item.id === question.id)),
    rng,
  )
  const pool = [
    ...rest.filter((question) => weak.has(question.chapterId)),
    ...rest.filter((question) => !weak.has(question.chapterId)),
  ]
  const usedChapters = new Set(picked.map((question) => question.chapterId))
  const fill: PyqQuestion[] = []
  while (picked.length + fill.length < count && pool.length > 0) {
    let idx = pool.findIndex((question) => !usedChapters.has(question.chapterId))
    if (idx < 0) idx = 0
    const [question] = pool.splice(idx, 1)
    fill.push(question)
    usedChapters.add(question.chapterId)
  }
  return [...picked, ...fill].slice(0, count).map((question) => question.id)
}

export function selectPyqIds(input: {
  subject: SubjectId
  mode: PyqTestMode
  chapterId?: string
  patternId?: string
  mistakes?: Record<string, PyqMistake>
  nonce?: number
}): string[] {
  const bank = pyqSubjectBank(input.subject)
  switch (input.mode) {
    case 'chapter':
      return bank.filter((question) => question.chapterId === input.chapterId).map((question) => question.id)
    case 'pattern':
      return bank.filter((question) => question.patternId === input.patternId).map((question) => question.id)
    case 'warmup':
      return selectWarmupIds({ subject: input.subject, mistakes: input.mistakes })
    case 'mixed': {
      const rng = mulberry32(hashString(`pyq-mixed:${input.subject}:${input.nonce ?? 0}`))
      return shuffle(
        bank.map((question) => question.id),
        rng,
      )
    }
    case 'full':
      return bank.map((question) => question.id)
    case 'mistakes':
      return Object.values(input.mistakes ?? {})
        .filter(
          (entry) =>
            entry.subject === input.subject &&
            entry.resolvedAt === null &&
            Boolean(pyqMap[entry.pyqId]),
        )
        .sort((a, b) => b.wrongCount - a.wrongCount || b.lastWrongAt - a.lastWrongAt)
        .map((entry) => entry.pyqId)
  }
}

export function gradePyqDraft(draft: PyqDraft, now = Date.now()): PyqTestSession {
  const answers: PyqTestAnswer[] = []
  for (const pyqId of draft.questionIds) {
    const question = pyqMap[pyqId]
    if (!question) continue
    const given = draft.answers[pyqId] ?? null
    const graded = gradePyqAnswer(question, given)
    answers.push({ pyqId, given, status: graded.status, marks: graded.marks })
  }
  const correct = answers.filter((answer) => answer.status === 'correct').length
  const wrong = answers.filter((answer) => answer.status === 'wrong').length
  const skipped = answers.filter((answer) => answer.status === 'skipped').length
  const score = answers.reduce((sum, answer) => sum + answer.marks, 0)
  const seconds = Math.max(1, Math.round((now - draft.startedAt) / 1000))
  return {
    id: draft.id,
    subject: draft.subject,
    date: todayISO(),
    mode: draft.mode,
    chapterId: draft.chapterId,
    patternId: draft.patternId,
    questionIds: answers.map((answer) => answer.pyqId),
    answers,
    correct,
    wrong,
    skipped,
    score,
    maxScore: answers.length * PYQ_MARKS_CORRECT,
    minutes: Math.max(1, Math.round(seconds / 60)),
    seconds,
    startedAt: draft.startedAt,
    finishedAt: now,
  }
}

export type PyqQuestionHistory = {
  attempts: number
  correct: number
  wrong: number
  skipped: number
  lastStatus: PyqResultStatus
  lastAt: number
}

export function buildPyqHistory(tests: PyqTestSession[]): Record<string, PyqQuestionHistory> {
  const history: Record<string, PyqQuestionHistory> = {}
  for (const test of tests) {
    for (const answer of test.answers) {
      if (!pyqMap[answer.pyqId]) continue
      const current = history[answer.pyqId] ?? {
        attempts: 0,
        correct: 0,
        wrong: 0,
        skipped: 0,
        lastStatus: answer.status,
        lastAt: test.finishedAt,
      }
      history[answer.pyqId] = {
        attempts: current.attempts + 1,
        correct: current.correct + (answer.status === 'correct' ? 1 : 0),
        wrong: current.wrong + (answer.status === 'wrong' ? 1 : 0),
        skipped: current.skipped + (answer.status === 'skipped' ? 1 : 0),
        lastStatus: answer.status,
        lastAt: Math.max(current.lastAt, test.finishedAt),
      }
    }
  }
  return history
}

export type PyqChapterStat = {
  chapterId: string
  total: number
  correct: number
  wrong: number
  skipped: number
  accuracy: number
}

export const PYQ_PASS_ACCURACY = 0.75

export function isPyqTestPassed(test: PyqTestSession): boolean {
  return test.answers.length > 0 && test.correct / test.answers.length >= PYQ_PASS_ACCURACY
}

export type PyqOverview = {
  total: number
  testsTaken: number
  attempted: number
  correct: number
  wrong: number
  skipped: number
  accuracy: number
  uniqueAttempted: number
  uniqueCorrect: number
  openMistakes: number
  resolvedMistakes: number
  lastTest: PyqTestSession | null
  bestPct: number | null
  byChapter: Record<string, PyqChapterStat>
  byQuestion: Record<string, PyqQuestionHistory>
}

export function getPyqOverview(state: AppState, subject: SubjectId): PyqOverview {
  const tests = state.pyqTests.filter((test) => test.subject === subject)
  const byQuestion = buildPyqHistory(tests)
  const bank = pyqSubjectBank(subject)
  const byChapter: Record<string, PyqChapterStat> = {}
  for (const question of bank) {
    if (!byChapter[question.chapterId]) {
      byChapter[question.chapterId] = { chapterId: question.chapterId, total: 0, correct: 0, wrong: 0, skipped: 0, accuracy: 0 }
    }
    byChapter[question.chapterId].total += 1
  }
  let attempted = 0
  let correct = 0
  let wrong = 0
  let skipped = 0
  for (const question of bank) {
    byQuestion[question.id] ??= {
      attempts: 0,
      correct: 0,
      wrong: 0,
      skipped: 0,
      lastStatus: 'skipped',
      lastAt: 0,
    }
  }
  for (const entry of Object.values(byQuestion)) {
    attempted += entry.correct + entry.wrong
    correct += entry.correct
    wrong += entry.wrong
    skipped += entry.skipped
  }
  for (const test of tests) {
    for (const answer of test.answers) {
      const question = pyqMap[answer.pyqId]
      if (!question) continue
      const stat = byChapter[question.chapterId]
      if (!stat) continue
      if (answer.status === 'correct') stat.correct += 1
      if (answer.status === 'wrong') stat.wrong += 1
      if (answer.status === 'skipped') stat.skipped += 1
    }
  }
  for (const stat of Object.values(byChapter)) {
    const seen = stat.correct + stat.wrong + stat.skipped
    stat.accuracy = seen > 0 ? stat.correct / seen : 0
  }
  const mistakes = Object.values(state.pyqMistakes).filter(
    (entry) => entry.subject === subject && Boolean(pyqMap[entry.pyqId]),
  )
  const bestPct = tests.length
    ? Math.max(...tests.map((test) => (test.maxScore > 0 ? test.score / test.maxScore : 0)))
    : null
  return {
    total: bank.length,
    testsTaken: tests.length,
    attempted,
    correct,
    wrong,
    skipped,
    accuracy: correct + wrong + skipped > 0 ? correct / (correct + wrong + skipped) : 0,
    uniqueAttempted: Object.values(byQuestion).filter((entry) => entry.attempts > 0).length,
    uniqueCorrect: Object.values(byQuestion).filter((entry) => entry.lastStatus === 'correct').length,
    openMistakes: mistakes.filter((entry) => entry.resolvedAt === null).length,
    resolvedMistakes: mistakes.filter((entry) => entry.resolvedAt !== null).length,
    lastTest: tests.length ? tests[tests.length - 1] : null,
    bestPct,
    byChapter,
    byQuestion,
  }
}

export function getOpenMistakes(state: AppState, subject: SubjectId): PyqMistake[] {
  return Object.values(state.pyqMistakes)
    .filter(
      (entry) => entry.subject === subject && entry.resolvedAt === null && Boolean(pyqMap[entry.pyqId]),
    )
    .sort((a, b) => b.wrongCount - a.wrongCount || b.lastWrongAt - a.lastWrongAt)
}

export function getResolvedMistakes(state: AppState, subject: SubjectId): PyqMistake[] {
  return Object.values(state.pyqMistakes)
    .filter(
      (entry) => entry.subject === subject && entry.resolvedAt !== null && Boolean(pyqMap[entry.pyqId]),
    )
    .sort((a, b) => (b.resolvedAt ?? 0) - (a.resolvedAt ?? 0))
}
