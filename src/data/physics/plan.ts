import type { DayFocus, MissionTask, PlanWeek, SubjectPlan } from '../../types'
import { chapterMap } from './chapters'

export const PLAN_DAYS = 28

export const planWeeks: PlanWeek[] = [
  {
    id: 1,
    days: 'Days 1–7',
    title: 'Claim the light-and-charge marks',
    chapterIds: ['phy-optics', 'phy-electrostatics'],
    cushionIds: [] as string[],
    target: '5.4 Q',
    detail: 'Optics 2.6 + Electrostatics 2.2 + capacitors',
  },
  {
    id: 2,
    days: 'Days 8–14',
    title: 'Lock the modern and thermal block',
    chapterIds: ['phy-modern', 'phy-properties', 'phy-thermo'],
    cushionIds: [] as string[],
    target: '6.4 Q',
    detail: 'Modern 2.3 + Properties 2.2 + Thermo 1.9',
  },
  {
    id: 3,
    days: 'Days 15–21',
    title: 'Build the mechanics–magnetism spine',
    chapterIds: ['phy-mechanics', 'phy-magnetism', 'phy-current'],
    cushionIds: [] as string[],
    target: '5.1 Q',
    detail: 'Mechanics 1.9 + Magnetism 1.7 + Current 1.6',
  },
  {
    id: 4,
    days: 'Days 22–28',
    title: 'Close the circuit, then protect',
    chapterIds: ['phy-emi'],
    cushionIds: ['phy-rotational', 'phy-kinematics', 'phy-electronics'],
    target: '1.5 Q',
    detail: '+ 3.6 Q cushion, mixed sets and mocks',
  },
]

const focusByDay: Record<number, DayFocus> = {
  1: { type: 'chapter', chapterId: 'phy-optics', label: 'Optics (Ray & Wave)', detail: 'Lens and mirror formula, magnification' },
  2: { type: 'chapter', chapterId: 'phy-optics', label: 'Optics (Ray & Wave)', detail: 'YDSE fringe width and fringe position' },
  3: { type: 'chapter', chapterId: 'phy-electrostatics', label: 'Electrostatics & Capacitance', detail: 'Point-charge field and dipole field' },
  4: { type: 'chapter', chapterId: 'phy-electrostatics', label: 'Electrostatics & Capacitance', detail: 'Series and parallel capacitors, energy' },
  5: { type: 'chapter', chapterId: 'phy-optics', label: 'Optics (Ray & Wave)', detail: 'Mixed lens and wave optics set' },
  6: { type: 'chapter', chapterId: 'phy-electrostatics', label: 'Electrostatics & Capacitance', detail: 'Mixed electrostatic models' },
  7: { type: 'mixed', label: 'Mixed set', detail: 'Optics + Electrostatics' },
  8: { type: 'chapter', chapterId: 'phy-modern', label: 'Dual Nature, Atoms & Nuclei', detail: 'Photoelectric effect and de Broglie' },
  9: { type: 'chapter', chapterId: 'phy-modern', label: 'Dual Nature, Atoms & Nuclei', detail: 'Bohr model, transitions, half-life' },
  10: { type: 'chapter', chapterId: 'phy-properties', label: 'Properties of Solids & Liquids', detail: 'Fluid continuity and Bernoulli' },
  11: { type: 'chapter', chapterId: 'phy-properties', label: 'Properties of Solids & Liquids', detail: 'Calorimetry and conduction' },
  12: { type: 'chapter', chapterId: 'phy-thermo', label: 'Thermodynamics & Kinetic Theory', detail: 'First law, isothermal and adiabatic work' },
  13: { type: 'chapter', chapterId: 'phy-thermo', label: 'Thermodynamics & Kinetic Theory', detail: 'KTG speeds and equipartition' },
  14: { type: 'mixed', label: 'Mixed set', detail: 'Modern + Properties + Thermo' },
  15: { type: 'chapter', chapterId: 'phy-mechanics', label: 'Laws of Motion & Work–Energy', detail: 'Pulleys, friction and Newton’s laws' },
  16: { type: 'chapter', chapterId: 'phy-mechanics', label: 'Laws of Motion & Work–Energy', detail: 'Work–energy theorem and collisions' },
  17: { type: 'chapter', chapterId: 'phy-magnetism', label: 'Magnetism & Moving Charges', detail: 'Lorentz force, radius, wire force' },
  18: { type: 'chapter', chapterId: 'phy-magnetism', label: 'Magnetism & Moving Charges', detail: 'Straight wire and solenoid fields' },
  19: { type: 'chapter', chapterId: 'phy-current', label: 'Current Electricity', detail: 'Series–parallel networks and EMF' },
  20: { type: 'chapter', chapterId: 'phy-current', label: 'Current Electricity', detail: 'Power, bulb brightness and heating' },
  21: { type: 'mixed', label: 'Mixed set', detail: 'Mechanics + Magnetism + Current' },
  22: { type: 'chapter', chapterId: 'phy-emi', label: 'EMI & Alternating Current', detail: 'Faraday law and motional EMF' },
  23: { type: 'chapter', chapterId: 'phy-emi', label: 'EMI & Alternating Current', detail: 'LCR impedance and resonance' },
  24: { type: 'chapter', chapterId: 'phy-rotational', label: 'Rotational Motion', detail: 'Cushion: torque, moment of inertia, rolling' },
  25: { type: 'chapter', chapterId: 'phy-kinematics', label: 'Kinematics & Projectile Motion', detail: 'Cushion: projectile and relative motion' },
  26: { type: 'mixed', label: 'Mixed set', detail: 'All Core 9 + cushion' },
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
        title: 'Sit a timed 25-question Physics set',
        detail: 'Target 60–65 minutes for Physics inside a full mock.',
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
      detail: 'Use the deck filter “Core 9” and reject anything shaky.',
      meta: '25 min',
      href: '#/formulas',
    },
    {
      id: 'review-patterns',
      title: 'Skim Core 9 pattern files',
      detail: 'Read only the tell and the first move. Say it in your own words.',
      meta: '20 min',
      href: '#/atlas',
    },
  ]
}

export const physicsPlan: SubjectPlan = {
  days: PLAN_DAYS,
  weeks: planWeeks,
  getPlanDay,
  getWeekForDay,
  getDailyMissions,
}
