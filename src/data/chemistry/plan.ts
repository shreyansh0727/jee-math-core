import type { DayFocus, MissionTask, PlanWeek, SubjectPlan } from '../../types'
import { chapterMap } from './chapters'

export const PLAN_DAYS = 28

export const planWeeks: PlanWeek[] = [
  {
    id: 1,
    days: 'Days 1–7',
    title: 'Bank the organic and coordination marks',
    chapterIds: ['chem-organic-oxygen', 'chem-coordination'],
    cushionIds: [] as string[],
    target: '4.0 Q',
    detail: 'Carbonyls 2.0 + Coordination 2.0',
  },
  {
    id: 2,
    days: 'Days 8–14',
    title: 'Lock electrochemistry, hydrocarbons and p-block',
    chapterIds: ['chem-electrochem', 'chem-hydrocarbons', 'chem-pblock'],
    cushionIds: [] as string[],
    target: '4.7 Q',
    detail: 'Electrochem 1.6 + Hydrocarbons 1.5 + p-Block 1.5',
  },
  {
    id: 3,
    days: 'Days 15–21',
    title: 'Sharpen GOC, bonding and solutions',
    chapterIds: ['chem-goc', 'chem-bonding', 'chem-solutions'],
    cushionIds: [] as string[],
    target: '4.3 Q',
    detail: 'GOC 1.4 + Bonding 1.4 + Solutions 1.4',
  },
  {
    id: 4,
    days: 'Days 22–28',
    title: 'Close d-block and atomic, then protect',
    chapterIds: ['chem-dblock', 'chem-atomic'],
    cushionIds: ['chem-thermo', 'chem-equilibrium', 'chem-kinetics', 'chem-organic-n', 'chem-biomolecules'],
    target: '2.6 Q',
    detail: '+ 5.6 Q cushion, mixed sets and mocks',
  },
]

const focusByDay: Record<number, DayFocus> = {
  1: { type: 'chapter', chapterId: 'chem-organic-oxygen', label: 'Carbonyls & Acids', detail: 'Nucleophilic addition, aldol and Cannizzaro' },
  2: { type: 'chapter', chapterId: 'chem-organic-oxygen', label: 'Carbonyls & Acids', detail: 'Tollens, Fehling and iodoform tests' },
  3: { type: 'chapter', chapterId: 'chem-coordination', label: 'Coordination Compounds', detail: 'IUPAC naming, oxidation state and EAN' },
  4: { type: 'chapter', chapterId: 'chem-coordination', label: 'Coordination Compounds', detail: 'Isomer counting and spin-only magnetic moment' },
  5: { type: 'chapter', chapterId: 'chem-organic-oxygen', label: 'Carbonyls & Acids', detail: 'Mixed carbonyl and acid set' },
  6: { type: 'chapter', chapterId: 'chem-coordination', label: 'Coordination Compounds', detail: 'Mixed coordination set' },
  7: { type: 'mixed', label: 'Mixed set', detail: 'Carbonyls + Coordination' },
  8: { type: 'chapter', chapterId: 'chem-electrochem', label: 'Electrochemistry', detail: 'Standard EMF and the Nernst equation' },
  9: { type: 'chapter', chapterId: 'chem-electrochem', label: 'Electrochemistry', detail: 'Faraday’s laws and electrolysis' },
  10: { type: 'chapter', chapterId: 'chem-hydrocarbons', label: 'Hydrocarbons', detail: 'Markovnikov vs peroxide addition and ozonolysis' },
  11: { type: 'chapter', chapterId: 'chem-hydrocarbons', label: 'Hydrocarbons', detail: 'Benzene, Hückel rule and EAS directing groups' },
  12: { type: 'chapter', chapterId: 'chem-pblock', label: 'p-Block', detail: 'Amphoteric oxides and oxoacid strength' },
  13: { type: 'chapter', chapterId: 'chem-pblock', label: 'p-Block', detail: 'Inert-pair effect and Xe fluorides' },
  14: { type: 'mixed', label: 'Mixed set', detail: 'Electrochem + Hydrocarbons + p-Block' },
  15: { type: 'chapter', chapterId: 'chem-goc', label: 'GOC', detail: 'Carbocation stability and inductive/resonance effects' },
  16: { type: 'chapter', chapterId: 'chem-goc', label: 'GOC', detail: 'Aromaticity and acidic hydrogen ranking' },
  17: { type: 'chapter', chapterId: 'chem-bonding', label: 'Chemical Bonding', detail: 'VSEPR shapes, lone pairs and hybridisation' },
  18: { type: 'chapter', chapterId: 'chem-bonding', label: 'Chemical Bonding', detail: 'MOT bond order, magnetism and bond length' },
  19: { type: 'chapter', chapterId: 'chem-solutions', label: 'Solutions', detail: 'Molality, ΔTf and ΔTb' },
  20: { type: 'chapter', chapterId: 'chem-solutions', label: 'Solutions', detail: 'van’t Hoff factor and Raoult’s law' },
  21: { type: 'mixed', label: 'Mixed set', detail: 'GOC + Bonding + Solutions' },
  22: { type: 'chapter', chapterId: 'chem-dblock', label: 'd- & f-Block', detail: 'KMnO4 / K2Cr2O7 n-factors and coloured ions' },
  23: { type: 'chapter', chapterId: 'chem-atomic', label: 'Atomic Structure', detail: 'Quantum numbers, nodes and de Broglie' },
  24: { type: 'chapter', chapterId: 'chem-atomic', label: 'Atomic Structure', detail: 'Electronic configuration and Bohr model' },
  25: { type: 'chapter', chapterId: 'chem-thermo', label: 'Thermodynamics', detail: 'Cushion: Hess law, enthalpy and Gibbs energy' },
  26: { type: 'mixed', label: 'Mixed set', detail: 'All Core 10 + cushion' },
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

export function getWeekForDay(dayIndex: number): PlanWeek {
  const idx = Math.min(planWeeks.length - 1, Math.max(0, Math.floor((dayIndex - 1) / 7)))
  return planWeeks[idx]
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
        detail: 'Name the cause: formula, concept, slip, unit or misread.',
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
        title: 'Sit a timed 25-question Chemistry set',
        detail: 'Target 60–65 minutes for Chemistry inside a full mock.',
        meta: '60 min',
        href: '#/practice?mode=mock',
      },
      {
        id: 'mock-log',
        title: 'Log the mock honestly',
        detail: 'Correct, wrong and left — then check the net against 70.',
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
      detail: 'Use the deck filter “Core 10” and reject anything shaky.',
      meta: '25 min',
      href: '#/formulas',
    },
    {
      id: 'review-patterns',
      title: 'Skim Core 10 pattern files',
      detail: 'Read only the tell and the first move. Say it in your own words.',
      meta: '20 min',
      href: '#/atlas',
    },
  ]
}

export const chemistryPlan: SubjectPlan = {
  days: PLAN_DAYS,
  weeks: planWeeks,
  getPlanDay,
  getWeekForDay,
  getDailyMissions,
}
