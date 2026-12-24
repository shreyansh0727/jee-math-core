import type { Chapter, Pattern, Question, QuestionTemplate, SubjectContent, SubjectId, SubjectInput } from '../types'
import { SUBJECT_IDS } from './subjects'
import { buildQuestion, hashString, mulberry32, shuffle } from './questions'
import { mathsInput } from './maths'
import { physicsInput } from './physics'
import { chemistryInput } from './chemistry'

export const errorTags = [
  'Forgot formula',
  'Concept gap',
  'Calculation slip',
  'Ran out of time',
  'Misread the question',
] as const

export const tierLabels: Record<SubjectId, Record<Chapter['tier'], string>> = {
  maths: { core: 'Core 8', bench: 'Cushion', later: 'After 60' },
  physics: { core: 'Core 9', bench: 'Cushion', later: 'Depth' },
  chemistry: { core: 'Core 10', bench: 'Cushion', later: 'Depth' },
}

export const tierLabel: Record<Chapter['tier'], string> = tierLabels.maths

export function tierLabelFor(subject: SubjectId, tier: Chapter['tier']): string {
  return (tierLabels[subject] ?? tierLabels.maths)[tier] ?? tierLabel[tier]
}

export function buildSubjectContent(id: SubjectId, input: SubjectInput): SubjectContent {
  const chapterMap = Object.fromEntries(input.chapters.map((chapter) => [chapter.id, chapter]))
  const coreChapters = input.chapters
    .filter((chapter) => chapter.tier === 'core')
    .sort((a, b) => b.expectedQ - a.expectedQ)
  const benchChapters = input.chapters.filter((chapter) => chapter.tier === 'bench')
  const laterChapters = input.chapters.filter((chapter) => chapter.tier === 'later')

  const patternMap = Object.fromEntries(input.patterns.map((pattern) => [pattern.id, pattern]))
  const corePatterns = input.patterns.filter((pattern) => pattern.priority === 'core')
  const benchPatterns = input.patterns.filter((pattern) => pattern.priority === 'bench')

  const formulaMap = Object.fromEntries(input.formulas.map((formula) => [formula.id, formula]))
  const coreFormulas = input.formulas.filter((formula) => formula.priority === 'core')
  const benchFormulas = input.formulas.filter((formula) => formula.priority === 'bench')

  const lessonMap = Object.fromEntries(input.lessons.map((lesson) => [lesson.patternId, lesson]))

  return {
    ...input,
    id,
    chapterMap,
    coreChapters,
    benchChapters,
    laterChapters,
    coreChapterIds: coreChapters.map((chapter) => chapter.id),
    coreExpectedQ: coreChapters.reduce((sum, chapter) => sum + chapter.expectedQ, 0),
    cushionExpectedQ: [...benchChapters].slice(0, 2).reduce((sum, chapter) => sum + chapter.expectedQ, 0),
    patternMap,
    corePatterns,
    benchPatterns,
    formulaMap,
    coreFormulas,
    benchFormulas,
    lessonMap,
    isEmpty: input.chapters.length === 0 || input.patterns.length === 0,
  }
}

export const subjectContent: Record<SubjectId, SubjectContent> = {
  maths: buildSubjectContent('maths', mathsInput),
  physics: buildSubjectContent('physics', physicsInput),
  chemistry: buildSubjectContent('chemistry', chemistryInput),
}

export function getSubjectContent(id: SubjectId): SubjectContent {
  return subjectContent[id] ?? subjectContent.maths
}

export const allPatterns: Pattern[] = SUBJECT_IDS.flatMap((id) => subjectContent[id].patterns)
export const patternMapAll: Record<string, Pattern> = Object.fromEntries(
  allPatterns.map((pattern) => [pattern.id, pattern]),
)

export const allTemplates: QuestionTemplate[] = SUBJECT_IDS.flatMap(
  (id) => subjectContent[id].questionTemplates,
)
export const templateMap: Record<string, QuestionTemplate> = Object.fromEntries(
  allTemplates.map((template) => [template.id, template]),
)

export function templatesForPattern(patternId: string): QuestionTemplate[] {
  return allTemplates.filter((template) => template.patternId === patternId)
}

export function makeQuestion(templateId: string, seed: number): Question {
  const template = templateMap[templateId]
  if (!template) throw new Error(`Unknown question template: ${templateId}`)
  return buildQuestion(template, seed)
}

export function makeGuidedQuestion(templateId: string, patternId: string): Question {
  return makeQuestion(templateId, hashString(`guided:${patternId}:${templateId}`))
}

export function composeTestRound(
  patternId: string,
  round: number,
  nonce: number,
  prioritizeTemplateIds: string[] = [],
): Question[] {
  const templates = templatesForPattern(patternId)
  if (templates.length === 0) return []
  const seedBase = hashString(`test:${patternId}:${round}:${nonce}`)
  const rng = mulberry32(seedBase)
  const byId = new Map(templates.map((template) => [template.id, template]))
  const chosen: QuestionTemplate[] = []
  for (const id of prioritizeTemplateIds) {
    const template = byId.get(id)
    if (template && !chosen.includes(template) && chosen.length < 4) chosen.push(template)
  }
  const rest = shuffle(templates, rng).filter((template) => !chosen.includes(template))
  for (const template of rest) {
    if (chosen.length < 4) chosen.push(template)
  }
  while (chosen.length < 4) {
    const template = templates[Math.floor(rng() * templates.length)]
    chosen.push(template)
  }
  return chosen.slice(0, 4).map((template, index) =>
    makeQuestion(template.id, hashString(`test:${patternId}:${round}:${nonce}:${index}:${template.id}`)),
  )
}
