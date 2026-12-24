import { chapterMap, coreExpectedQ } from './chapters'

export const PLAN_DAYS = 28
export const DEFAULT_EXAM_DATE = '2027-01-22'

export const planWeeks = [
  {
    id: 1,
    days: 'Days 1–7',
    title: 'Earn the biggest block',
    chapterIds: ['coordinate', 'matrices'],
    cushionIds: [] as string[],
    target: '5.7 Q',
    detail: 'Coordinate 4.0 + Matrices 1.7',
  },
  {
    id: 2,
    days: 'Days 8–14',
    title: 'Build the calculus engine',
    chapterIds: ['integrals', 'limits'],
    cushionIds: [] as string[],
    target: '5.2 Q',
    detail: 'Integrals 2.8 + Limits 2.4',
  },
  {
    id: 3,
    days: 'Days 15–21',
    title: 'Stack the algebra marks',
    chapterIds: ['complex', 'sets', 'sequence'],
    cushionIds: [] as string[],
    target: '5.4 Q',
    detail: 'Complex 1.8 + Sets 1.8 + Sequences 1.8',
  },
  {
    id: 4,
    days: 'Days 22–28',
    title: 'Convert, then protect',
    chapterIds: ['stats'],
    cushionIds: ['vectors', 'threed'],
    target: '1.6 Q',
    detail: '+ 2.7 Q cushion, mixed sets and mocks',
  },
]

export type DayFocus = {
  type: 'chapter' | 'mixed' | 'mock' | 'review'
  chapterId?: string
  label: string
  detail: string
}

const focusByDay: Record<number, DayFocus> = {
  1: { type: 'chapter', chapterId: 'coordinate', label: 'Coordinate Geometry', detail: 'Distance, line–circle, conic properties' },
  2: { type: 'chapter', chapterId: 'coordinate', label: 'Coordinate Geometry', detail: 'Circle chord and tangent models' },
  3: { type: 'chapter', chapterId: 'coordinate', label: 'Coordinate Geometry', detail: 'Parabola, ellipse, hyperbola' },
  4: { type: 'chapter', chapterId: 'matrices', label: 'Matrices & Determinants', detail: 'Determinant properties and inverse' },
  5: { type: 'chapter', chapterId: 'matrices', label: 'Matrices & Determinants', detail: 'Adjoint and linear systems' },
  6: { type: 'chapter', chapterId: 'matrices', label: 'Matrices & Determinants', detail: 'Mixed matrix models' },
  7: { type: 'mixed', label: 'Mixed set', detail: 'Coordinate + Matrices' },
  8: { type: 'chapter', chapterId: 'integrals', label: 'Integral Calculus', detail: 'Definite-integral properties' },
  9: { type: 'chapter', chapterId: 'integrals', label: 'Integral Calculus', detail: 'Area under and between curves' },
  10: { type: 'chapter', chapterId: 'integrals', label: 'Integral Calculus', detail: 'Standard forms and mixed practice' },
  11: { type: 'chapter', chapterId: 'limits', label: 'Limits & Continuity', detail: 'Standard limits and 1^∞' },
  12: { type: 'chapter', chapterId: 'limits', label: 'Limits & Continuity', detail: 'Piecewise continuity' },
  13: { type: 'chapter', chapterId: 'limits', label: 'Limits & Continuity', detail: 'Differentiability and mixed limits' },
  14: { type: 'mixed', label: 'Mixed set', detail: 'Integrals + Limits' },
  15: { type: 'chapter', chapterId: 'complex', label: 'Complex & Quadratic', detail: 'Modulus, argument and roots of unity' },
  16: { type: 'chapter', chapterId: 'complex', label: 'Complex & Quadratic', detail: 'Quadratic roots and common roots' },
  17: { type: 'chapter', chapterId: 'sets', label: 'Sets & Functions', detail: 'Set counts and relations' },
  18: { type: 'chapter', chapterId: 'sets', label: 'Sets & Functions', detail: 'Domain, range and functions' },
  19: { type: 'chapter', chapterId: 'sequence', label: 'Sequence & Series', detail: 'AP/GP and AM–GM' },
  20: { type: 'chapter', chapterId: 'sequence', label: 'Sequence & Series', detail: 'Telescoping and mixed sequences' },
  21: { type: 'mixed', label: 'Mixed set', detail: 'Complex + Sets + Sequences' },
  22: { type: 'chapter', chapterId: 'stats', label: 'Stats & Probability', detail: 'Variance and data transformations' },
  23: { type: 'chapter', chapterId: 'stats', label: 'Stats & Probability', detail: 'Conditional probability, Bayes, binomial' },
  24: { type: 'chapter', chapterId: 'vectors', label: 'Vector Algebra', detail: 'Cushion: dot, cross, triple product' },
  25: { type: 'chapter', chapterId: 'threed', label: '3D Geometry', detail: 'Cushion: point on line, plane, angles' },
  26: { type: 'mixed', label: 'Mixed set', detail: 'All Core 8 + cushion' },
  27: { type: 'mock', label: 'Full mock', detail: '25 questions · 60–65 minutes' },
  28: { type: 'review', label: 'Review day', detail: 'Redo misses, say formulas, protect accuracy' },
}

export function getPlanDay(dayIndex: number): DayFocus {
  const bounded = Math.max(1, Math.floor(dayIndex))
  if (bounded <= PLAN_DAYS) return focusByDay[bounded]
  if ((bounded - PLAN_DAYS) % 3 === 0) {
    return { type: 'mock', label: 'Final mock', detail: 'Full paper under exam conditions' }
  }
  return { type: 'review', label: 'Final review', detail: 'Only familiar models. No new chapters.' }
}

export function getWeekForDay(dayIndex: number): (typeof planWeeks)[number] {
  const idx = Math.min(planWeeks.length - 1, Math.max(0, Math.floor((dayIndex - 1) / 7)))
  return planWeeks[idx]
}

export type MissionTask = {
  id: string
  title: string
  detail: string
  meta: string
  href: string
}

export function getDailyMissions(dayIndex: number): MissionTask[] {
  const focus = getPlanDay(dayIndex)

  if (focus.type === 'chapter' && focus.chapterId) {
    const chapter = chapterMap[focus.chapterId]
    return [
      {
        id: 'formula',
        title: `Say 5 ${chapter.shortName} formulas`,
        detail: 'Open the deck. Reveal only after saying the formula out loud.',
        meta: '20 min',
        href: `#/formulas?chapter=${chapter.id}`,
      },
      {
        id: 'drill',
        title: `Solve 8 PYQs · ${chapter.shortName}`,
        detail: 'Do the most repeated model first. Stop at 2 minutes per question.',
        meta: '50 min',
        href: `#/practice?mode=drill&chapter=${chapter.id}`,
      },
      {
        id: 'autopsy',
        title: 'Write one error autopsy',
        detail: 'Name the cause: formula, concept, slip, time or misread.',
        meta: '10 min',
        href: '#/practice',
      },
    ]
  }

  if (focus.type === 'mixed') {
    return [
      {
        id: 'mixed-formula',
        title: 'Recall 5 mixed formulas',
        detail: 'Pick the weakest chapter first. Say each one before revealing.',
        meta: '15 min',
        href: '#/formulas',
      },
      {
        id: 'mixed-drill',
        title: 'Do a 12-question mixed set',
        detail: 'Two minutes per question. Skip anything that needs a long derivation.',
        meta: '50 min',
        href: '#/practice?mode=mixed',
      },
      {
        id: 'mixed-mastery',
        title: 'Promote one pattern to Drilled',
        detail: 'If you can explain the move, mark it in the Pattern Atlas.',
        meta: '10 min',
        href: '#/atlas',
      },
    ]
  }

  if (focus.type === 'mock') {
    return [
      {
        id: 'mock-sit',
        title: 'Sit a timed 25-question Maths set',
        detail: 'Target 60–65 minutes for Maths inside a full mock.',
        meta: '60 min',
        href: '#/practice?mode=mock',
      },
      {
        id: 'mock-log',
        title: 'Log the mock honestly',
        detail: 'Correct, wrong and left — then check the net against 60.',
        meta: '10 min',
        href: '#/practice?mode=mock',
      },
      {
        id: 'mock-autopsy',
        title: 'Autopsy 3 misses',
        detail: 'Write the exact step that broke. One sentence each.',
        meta: '20 min',
        href: '#/practice',
      },
    ]
  }

  return [
    {
      id: 'review-redo',
      title: 'Redo your 3 worst misses',
      detail: 'Cover the solution. Say the first move before writing.',
      meta: '35 min',
      href: '#/practice',
    },
    {
      id: 'review-formulas',
      title: 'Say 10 formulas without looking',
      detail: 'Use the deck filter “Core 8” and reject anything shaky.',
      meta: '25 min',
      href: '#/formulas',
    },
    {
      id: 'review-patterns',
      title: 'Skim Core 8 pattern files',
      detail: 'Read only the tell and the first move. Say it in your own words.',
      meta: '20 min',
      href: '#/atlas',
    },
  ]
}

export const corePlanExpectedLabel = `${coreExpectedQ.toFixed(1)} Q`
