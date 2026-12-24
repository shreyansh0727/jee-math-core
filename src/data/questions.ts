import type { Question, QuestionTemplate, RNG } from '../types'

export function mulberry32(seed: number): RNG {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6D2B79F5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function hashString(input: string): number {
  let hash = 2166136261
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

export function int(rng: RNG, min: number, max: number): number {
  return min + Math.floor(rng() * (max - min + 1))
}

export function pick<T>(rng: RNG, items: T[]): T {
  return items[Math.floor(rng() * items.length)]
}

export function shuffle<T>(items: T[], rng: RNG): T[] {
  const copy = [...items]
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

export function gcd(a: number, b: number): number {
  let x = Math.abs(a)
  let y = Math.abs(b)
  while (y) {
    ;[x, y] = [y, x % y]
  }
  return x || 1
}

export function frac(n: number, d: number): string {
  if (d < 0) return frac(-n, -d)
  const g = gcd(n, d)
  const nn = n / g
  const dd = d / g
  if (dd === 1) return `$${nn}$`
  if (nn < 0) return `$-\\frac{${-nn}}{${dd}}$`
  return `$\\frac{${nn}}{${dd}}$`
}

export function num(n: number): string {
  return `$${n}$`
}

export function comb(n: number, r: number): number {
  if (r < 0 || r > n) return 0
  let result = 1
  for (let i = 1; i <= r; i += 1) {
    result = (result * (n - r + i)) / i
  }
  return Math.round(result)
}

export function term(coef: number, variable: string, first = false): string {
  if (coef === 0) return ''
  const sign = coef < 0 ? '-' : first ? '' : '+'
  const abs = Math.abs(coef)
  if (variable) return `${sign}${abs === 1 ? '' : abs}${variable}`
  return `${sign}${abs}`
}

const PYTHAG = [
  [3, 4],
  [4, 3],
  [5, 12],
  [12, 5],
  [8, 15],
  [15, 8],
  [7, 24],
  [24, 7],
  [20, 21],
  [21, 20],
]

export function pythagTriple(rng: RNG): { a: number; b: number; c: number } {
  const [a, b] = pick(rng, PYTHAG)
  return { a, b, c: Math.round(Math.sqrt(a * a + b * b)) }
}

export function uniqueWrong(correct: string, candidates: string[]): string[] {
  const seen = new Set([correct])
  const out: string[] = []
  for (const candidate of candidates) {
    if (seen.has(candidate)) continue
    seen.add(candidate)
    out.push(candidate)
  }
  return out.slice(0, 4)
}

export function buildQuestion(template: QuestionTemplate, seed: number): Question {
  const rng = mulberry32(seed)
  const raw = template.build(rng)
  const pool = shuffle([raw.correct, ...raw.distractors], rng)
  const options: string[] = []
  for (const option of pool) {
    if (options.length >= 4) break
    if (!options.includes(option)) options.push(option)
  }
  if (!options.includes(raw.correct)) {
    options.pop()
    options.push(raw.correct)
  }
  const answer = options.indexOf(raw.correct)
  return {
    id: `${template.id}:${seed.toString(36)}`,
    templateId: template.id,
    patternId: template.patternId,
    typeLabel: template.typeLabel,
    prompt: raw.prompt,
    options,
    answer,
    hint: raw.hint,
    solution: raw.solution,
  }
}
