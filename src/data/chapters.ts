import type { Chapter, Trend } from '../types'

export const TOTAL_MATH_QUESTIONS = 1550
export const YEAR_TOTALS = { y2024: 600, y2025: 475, y2026: 475 }
export const PAPER_QUESTIONS = 25

type RawChapter = Omit<Chapter, 'total' | 'expectedQ' | 'rates' | 'trend' | 'trendLabel'>

const raw: RawChapter[] = [
  {
    id: 'coordinate',
    name: 'Coordinate Geometry',
    shortName: 'Coordinate',
    classLevel: 'XI',
    color: '#1D6B52',
    counts: { y2024: 92, y2025: 85, y2026: 73 },
    tier: 'core',
    formulaLoad: 4,
    difficulty: 3,
    why: 'The single biggest block: 250 questions in three years, about 4.0 per paper. It is model-heavy — distance, chord, tangent and conic properties return with fresh coordinates.',
    master: [
      'Point–line distance, image and reflection',
      'Line–circle chord length and tangent',
      'Circle: centre, radius, family, radical axis',
      'Parabola: focus, directrix, latus rectum',
      'Ellipse and hyperbola: e, latus rectum, standard form',
    ],
    defer: 'Rare locus proofs and multi-conic tangency algebra.',
  },
  {
    id: 'integrals',
    name: 'Integral Calculus',
    shortName: 'Integrals',
    classLevel: 'XII',
    color: '#E46B46',
    counts: { y2024: 67, y2025: 51, y2026: 53 },
    tier: 'core',
    formulaLoad: 4,
    difficulty: 3,
    why: '2.8 Q per paper. Definite-integral properties and simple bounded areas are repeat templates, not derivation contests.',
    master: [
      'King’s rule and symmetry on [−a, a]',
      'Periodic and modulus integrals',
      'Area between a curve and an axis',
      'Area between two curves: top minus bottom',
      'One standard form for indefinite integrals',
    ],
    defer: 'Long trigonometric reductions and exotic substitutions.',
  },
  {
    id: 'limits',
    name: 'Limits, Continuity & Differentiability',
    shortName: 'Limits & Continuity',
    classLevel: 'XII',
    color: '#C99A20',
    counts: { y2024: 72, y2025: 42, y2026: 35 },
    tier: 'core',
    formulaLoad: 3,
    difficulty: 3,
    why: '2.4 Q per paper. The 2026 rate cooled to 1.8, but it is still a top-three block — and differentiability feeds the rest of calculus.',
    master: [
      'Standard limits and 1 raised to infinity',
      'Continuity of piecewise functions',
      'Differentiability of |x − a| and max/min pieces',
      'Rolle’s theorem and mean value theorem statements',
    ],
    defer: 'Nested functional-equation limits and heavy L’Hôpital chains.',
  },
  {
    id: 'complex',
    name: 'Complex Numbers & Quadratic Equations',
    shortName: 'Complex & Quadratic',
    classLevel: 'XI',
    color: '#6B5AC8',
    counts: { y2024: 43, y2025: 33, y2026: 38 },
    tier: 'core',
    formulaLoad: 3,
    difficulty: 2,
    why: '1.8 Q with a small formula kit. High return once modulus, argument and roots of unity are automatic.',
    master: [
      'Modulus, conjugate and argument',
      'Cube roots of unity and roots of zⁿ = 1',
      'Rotation and locus on the Argand plane',
      'Sum/product of quadratic roots',
      'Discriminant, nature of roots, common root',
    ],
    defer: 'Multi-step geometry with four complex points.',
  },
  {
    id: 'sets',
    name: 'Sets, Relations & Functions',
    shortName: 'Sets & Functions',
    classLevel: 'XI',
    color: '#3C7896',
    counts: { y2024: 43, y2025: 37, y2026: 34 },
    tier: 'core',
    formulaLoad: 2,
    difficulty: 2,
    why: '1.8 Q, mostly one-step counting, relations and domain/range. Fast algebra marks.',
    master: [
      'n(A ∪ B), n(A ∩ B), complements',
      'Number of subsets, relations and functions',
      'Equivalence relations: reflexive, symmetric, transitive',
      'Domain and range of roots, logs and rational functions',
      'Composition, inverse, even/odd, periodicity',
    ],
    defer: 'Long functional equations with multiple substitutions.',
  },
  {
    id: 'sequence',
    name: 'Sequence & Series',
    shortName: 'Sequences',
    classLevel: 'XI',
    color: '#9A5B88',
    counts: { y2024: 39, y2025: 35, y2026: 35 },
    tier: 'core',
    formulaLoad: 2,
    difficulty: 2,
    why: '1.8 Q. AP/GP sums, AM–GM and telescoping recur with different terms; the moves are short and reusable.',
    master: [
      'nth term and sum of an AP',
      'nth term, finite and infinite sums of a GP',
      'AM ≥ GM and its equality condition',
      'Telescoping sums and simple recurrences',
      'Relation between AM, GM and HM',
    ],
    defer: 'Advanced recursive sequence limits.',
  },
  {
    id: 'matrices',
    name: 'Matrices & Determinants',
    shortName: 'Matrices',
    classLevel: 'XII',
    color: '#5B7D3A',
    counts: { y2024: 39, y2025: 34, y2026: 33 },
    tier: 'core',
    formulaLoad: 3,
    difficulty: 2,
    why: '1.7 Q. System consistency, adjoint/inverse and determinant properties are compact and predictable — ideal for a formula-first sprint.',
    master: [
      'Det(A + B)? No. Det(AB), Det(kA), transpose',
      '2×2 and 3×3 determinant shortcuts',
      'Adjoint, inverse and A·adj(A) = |A|I',
      'System of linear equations: unique, infinite, no solution',
      'Symmetric and skew-symmetric matrices',
    ],
    defer: 'Large matrix powers with eigen/characteristic polynomial tricks.',
  },
  {
    id: 'stats',
    name: 'Statistics & Probability',
    shortName: 'Stats & Probability',
    classLevel: 'XI–XII',
    color: '#BD7628',
    counts: { y2024: 39, y2025: 30, y2026: 32 },
    tier: 'core',
    formulaLoad: 2,
    difficulty: 1,
    why: '1.6 Q. Short and formula-light. Variance and binomial questions are the closest thing to guaranteed marks.',
    master: [
      'Classical probability and counting outcomes',
      'Conditional probability and Bayes’ theorem',
      'Independent events and at-least-one',
      'Mean and variance of a data set; effect of scaling/shifting',
      'Binomial distribution: P(X = r), mean, variance',
    ],
    defer: 'Long multi-stage urn problems with many cases.',
  },
  {
    id: 'vectors',
    name: 'Vector Algebra',
    shortName: 'Vectors',
    classLevel: 'XII',
    color: '#668A86',
    counts: { y2024: 38, y2025: 23, y2026: 25 },
    tier: 'bench',
    formulaLoad: 2,
    difficulty: 2,
    why: '1.4 Q. A high-frequency cushion: dot/cross products appear more often than many core topics, but vectors can wait until the Core 8 is moving.',
    master: [
      'Dot product: angle, projection, perpendicularity',
      'Cross product: area, sine, parallel vectors',
      'Scalar triple product: volume and coplanarity',
      'Section formula and unit vectors',
    ],
    defer: 'Abstract vector geometry with four or more points.',
  },
  {
    id: 'threed',
    name: 'Three-Dimensional Geometry',
    shortName: '3D Geometry',
    classLevel: 'XII',
    color: '#427C6B',
    counts: { y2024: 27, y2025: 25, y2026: 29 },
    tier: 'bench',
    formulaLoad: 3,
    difficulty: 3,
    why: '1.3 Q and rising in 2026. A good cushion topic if Coordinate Geometry is already solid.',
    master: [
      'Point on a line and symmetric line form',
      'Plane equation: point and normal',
      'Angle between line and plane; between planes',
      'Shortest distance between skew lines',
      'Image/reflection in a plane',
    ],
    defer: 'Heavy foot-of-perpendicular algebra and multi-plane intersections.',
  },
  {
    id: 'trigonometry',
    name: 'Trigonometry',
    shortName: 'Trigonometry',
    classLevel: 'XI',
    color: '#C76E58',
    counts: { y2024: 27, y2025: 21, y2026: 29 },
    tier: 'bench',
    formulaLoad: 4,
    difficulty: 3,
    why: '1.2 Q and warming in 2026. Formula-heavy for the yield; keep as a second-pass topic unless identities are already comfortable.',
    master: [
      'Basic identities and tan(A ± B)',
      'Inverse trig principal ranges',
      'Simple trigonometric equations',
      'Max/min via a sin x + b cos x',
    ],
    defer: 'Long identity chains and general-solution casework.',
  },
  {
    id: 'diffeq',
    name: 'Differential Equations',
    shortName: 'Differential Eq.',
    classLevel: 'XII',
    color: '#8B6B44',
    counts: { y2024: 34, y2025: 19, y2026: 20 },
    tier: 'bench',
    formulaLoad: 2,
    difficulty: 2,
    why: '1.2 Q. Two templates — linear and variable-separable — cover most of the exam yield.',
    master: [
      'Variable separable',
      'Linear first-order: integrating factor',
      'Homogeneous differential equation',
      'Order and degree; solution by inspection',
    ],
    defer: 'Exact differential equations and complicated substitutions.',
  },
  {
    id: 'pnc',
    name: 'Permutations & Combinations',
    shortName: 'P&C',
    classLevel: 'XI',
    color: '#8C6D9A',
    counts: { y2024: 21, y2025: 20, y2026: 21 },
    tier: 'later',
    formulaLoad: 2,
    difficulty: 4,
    why: '1.0 Q. Casework can eat time. It is not a good first investment when starting from zero formulas.',
    master: [
      'Arrangements with restrictions',
      'Identical objects and circular arrangements',
      'Selection vs arrangement',
      'At least/at most: complement route',
    ],
    defer: 'Complex inclusion–exclusion and multiset restrictions.',
  },
  {
    id: 'binomial',
    name: 'Binomial Theorem',
    shortName: 'Binomial',
    classLevel: 'XI',
    color: '#778273',
    counts: { y2024: 19, y2025: 20, y2026: 18 },
    tier: 'later',
    formulaLoad: 1,
    difficulty: 2,
    why: '0.9 Q. Small, direct general-term questions make it an easy bonus later.',
    master: [
      'General term Tᵣ₊₁',
      'Coefficient of xʳ',
      'Middle term and greatest term',
      'Simple binomial sums and remainder',
    ],
    defer: 'Multi-sum identities and combined binomial expansions.',
  },
]

function getTrend(rates: [number, number, number]): Trend {
  const avg = (rates[0] + rates[1] + rates[2]) / 3
  const diff = (rates[2] - avg) / avg
  if (diff > 0.08) return 'rising'
  if (diff < -0.08) return 'cooling'
  return 'stable'
}

function trendLabel(rates: [number, number, number], trend: Trend): string {
  if (trend === 'rising') return `↑ ${rates[2].toFixed(1)} Q in 2026`
  if (trend === 'cooling') return `↓ ${rates[2].toFixed(1)} Q in 2026`
  return `→ steady at ${rates[2].toFixed(1)} Q`
}

export const chapters: Chapter[] = raw.map((c) => {
  const total = c.counts.y2024 + c.counts.y2025 + c.counts.y2026
  const rates: [number, number, number] = [
    (c.counts.y2024 / YEAR_TOTALS.y2024) * PAPER_QUESTIONS,
    (c.counts.y2025 / YEAR_TOTALS.y2025) * PAPER_QUESTIONS,
    (c.counts.y2026 / YEAR_TOTALS.y2026) * PAPER_QUESTIONS,
  ]
  const trend = getTrend(rates)
  return {
    ...c,
    total,
    expectedQ: (total / TOTAL_MATH_QUESTIONS) * PAPER_QUESTIONS,
    rates,
    trend,
    trendLabel: trendLabel(rates, trend),
  }
})

export const chapterMap = Object.fromEntries(chapters.map((c) => [c.id, c]))

export const coreChapters = chapters
  .filter((c) => c.tier === 'core')
  .sort((a, b) => b.expectedQ - a.expectedQ)

export const benchChapters = chapters.filter((c) => c.tier === 'bench')
export const laterChapters = chapters.filter((c) => c.tier === 'later')

export const CORE_CHAPTER_IDS = ['coordinate', 'integrals', 'limits', 'complex', 'sets', 'sequence', 'matrices', 'stats'] as const

export const coreExpectedQ = coreChapters.reduce((sum, c) => sum + c.expectedQ, 0)
export const cushionExpectedQ = [...benchChapters].slice(0, 2).reduce((sum, c) => sum + c.expectedQ, 0)

export const tierLabel: Record<Chapter['tier'], string> = {
  core: 'Core 8',
  bench: 'Cushion',
  later: 'After 60',
}
