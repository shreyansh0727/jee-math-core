export type RNG = () => number

export type RawQuestion = {
  prompt: string
  correct: string
  distractors: string[]
  hint: string
  solution: string[]
}

export type QuestionTemplate = {
  id: string
  patternId: string
  typeLabel: string
  build: (rng: RNG) => RawQuestion
}

export type Question = {
  id: string
  templateId: string
  patternId: string
  typeLabel: string
  prompt: string
  options: string[]
  answer: number
  hint: string
  solution: string[]
}

function mulberry32(seed: number): RNG {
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

function int(rng: RNG, min: number, max: number): number {
  return min + Math.floor(rng() * (max - min + 1))
}

function pick<T>(rng: RNG, items: T[]): T {
  return items[Math.floor(rng() * items.length)]
}

function shuffle<T>(items: T[], rng: RNG): T[] {
  const copy = [...items]
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

function gcd(a: number, b: number): number {
  let x = Math.abs(a)
  let y = Math.abs(b)
  while (y) {
    ;[x, y] = [y, x % y]
  }
  return x || 1
}

function frac(n: number, d: number): string {
  if (d < 0) return frac(-n, -d)
  const g = gcd(n, d)
  const nn = n / g
  const dd = d / g
  if (dd === 1) return `$${nn}$`
  if (nn < 0) return `$-\\frac{${-nn}}{${dd}}$`
  return `$\\frac{${nn}}{${dd}}$`
}

function num(n: number): string {
  return `$${n}$`
}

function comb(n: number, r: number): number {
  if (r < 0 || r > n) return 0
  let result = 1
  for (let i = 1; i <= r; i += 1) {
    result = (result * (n - r + i)) / i
  }
  return Math.round(result)
}

function term(coef: number, variable: string, first = false): string {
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

function pythagTriple(rng: RNG): { a: number; b: number; c: number } {
  const [a, b] = pick(rng, PYTHAG)
  return { a, b, c: Math.round(Math.sqrt(a * a + b * b)) }
}

function uniqueWrong(correct: string, candidates: string[]): string[] {
  const seen = new Set([correct])
  const out: string[] = []
  for (const candidate of candidates) {
    if (seen.has(candidate)) continue
    seen.add(candidate)
    out.push(candidate)
  }
  return out.slice(0, 4)
}

export const questionTemplates: QuestionTemplate[] = [
  // ------------------------------------------------------------ Coordinate: circle
  {
    id: 'cc-radius',
    patternId: 'coordinate-circle',
    typeLabel: 'Radius from general form',
    build: (rng) => {
      const h = int(rng, -4, 4)
      const k = int(rng, -4, 4)
      const r = pick(rng, [5, 10, 13])
      const c = h * h + k * k - r * r
      const eq = `x^2+y^2${term(-2 * h, 'x')}${term(-2 * k, 'y')}${term(c, '')}=0`
      return {
        prompt: `The radius of the circle $${eq}$ is`,
        correct: num(r),
        distractors: [num(r + 1), num(r - 2), num(Math.abs(h) + Math.abs(k)), num(r * 2)],
        hint: 'Complete the square. Compare with $x^2+y^2+2gx+2fy+c=0$: the centre is $(-g,-f)$ and $r^2=g^2+f^2-c$.',
        solution: [
          `Write the centre as $(h,k)=(${h},${k})$ by comparing coefficients.`,
          `Then $r^2=h^2+k^2-c=${h * h}+${k * k}-(${c})=${r * r}$.`,
          `So the radius is $r=${r}$.`,
        ],
      }
    },
  },
  {
    id: 'cc-chord',
    patternId: 'coordinate-circle',
    typeLabel: 'Chord length from a line',
    build: (rng) => {
      const options = [
        { r: 5, d: 3, l: 8 },
        { r: 5, d: 4, l: 6 },
        { r: 10, d: 6, l: 16 },
        { r: 10, d: 8, l: 12 },
        { r: 13, d: 5, l: 24 },
        { r: 13, d: 12, l: 10 },
        { r: 15, d: 9, l: 24 },
        { r: 17, d: 8, l: 30 },
      ]
      const { r, d, l } = pick(rng, options)
      return {
        prompt: `The length of the chord cut from the circle $x^2+y^2=${r * r}$ by the line $x=${d}$ is`,
        correct: num(l),
        distractors: [num(2 * d), num(r - d), num(l + 2), num(l / 2)],
        hint: 'The perpendicular from the centre to the chord bisects it. Find the distance $d$ from the centre to the line, then use $2\\sqrt{r^2-d^2}$.',
        solution: [
          `The circle has centre $(0,0)$ and radius $r=${r}$.`,
          `The line $x=${d}$ is at distance $d=${d}$ from the centre.`,
          `Half-chord $=\\sqrt{r^2-d^2}=\\sqrt{${r * r}-${d * d}}=\\sqrt{${r * r - d * d}}=${l / 2}$.`,
          `Full chord $=2\\times${l / 2}=${l}$.`,
        ],
      }
    },
  },
  {
    id: 'cc-tangent',
    patternId: 'coordinate-circle',
    typeLabel: 'Tangency condition',
    build: (rng) => {
      const { a, b, c } = pythagTriple(rng)
      const r = pick(rng, [5, 10, 13])
      const k = r * c
      return {
        prompt: `If the line $${a}x+${b}y=k$ is tangent to the circle $x^2+y^2=${r * r}$, then the positive value of $k$ is`,
        correct: num(k),
        distractors: [num(r * (a + b)), num(k + r), num(k - r), num(r * a)],
        hint: 'A line is tangent when its distance from the centre equals the radius. The distance from $(0,0)$ to $ax+by=k$ is $|k|/\\sqrt{a^2+b^2}$.',
        solution: [
          `Distance from the centre $(0,0)$ to $${a}x+${b}y=k$ is $\\frac{|k|}{\\sqrt{${a}^2+${b}^2}}=\\frac{|k|}{${c}}$.`,
          `Tangency requires this distance to equal the radius $r=${r}$.`,
          `So $|k|=${r}\\times${c}=${k}$; with $k>0$, $k=${k}$.`,
        ],
      }
    },
  },

  // ------------------------------------------------------------ Coordinate: hyperbola
  {
    id: 'conic-e',
    patternId: 'coordinate-conic',
    typeLabel: 'Eccentricity of a hyperbola',
    build: (rng) => {
      const triples = [
        { a: 3, b: 4, c: 5 },
        { a: 6, b: 8, c: 10 },
        { a: 5, b: 12, c: 13 },
        { a: 9, b: 12, c: 15 },
        { a: 8, b: 15, c: 17 },
        { a: 7, b: 24, c: 25 },
      ]
      const { a, b, c } = pick(rng, triples)
      return {
        prompt: `For the hyperbola $\\frac{x^2}{${a * a}}-\\frac{y^2}{${b * b}}=1$, the eccentricity is`,
        correct: frac(c, a),
        distractors: [frac(b, a), frac(c, b), frac(a, c), frac(b, c)],
        hint: 'For a hyperbola, $c^2=a^2+b^2$ and $e=c/a$.',
        solution: [
          `Identify $a^2=${a * a}$ and $b^2=${b * b}$, so $a=${a}$ and $b=${b}$.`,
          `For a hyperbola, $c^2=a^2+b^2=${a * a}+${b * b}=${c * c}$, so $c=${c}$.`,
          `Eccentricity $e=\\frac ca=${frac(c, a).replace(/^\$|\$$/g, '')}$.`,
        ],
      }
    },
  },
  {
    id: 'conic-focus',
    patternId: 'coordinate-conic',
    typeLabel: 'Focus of a hyperbola',
    build: (rng) => {
      const { a, b, c } = pythagTriple(rng)
      return {
        prompt: `One focus of the hyperbola $\\frac{x^2}{${a * a}}-\\frac{y^2}{${b * b}}=1$ is`,
        correct: `$(${c},0)$`,
        distractors: [`$(${a},0)$`, `$(${b},0)$`, `$(0,${c})$`, `$(${c},${c})$`],
        hint: 'The foci of $\\frac{x^2}{a^2}-\\frac{y^2}{b^2}=1$ are $(\\pm c,0)$ with $c^2=a^2+b^2$.',
        solution: [
          `Here $a=${a}$ and $b=${b}$.`,
          `For a hyperbola, $c^2=a^2+b^2=${a * a}+${b * b}=${c * c}$, so $c=${c}$.`,
          `The foci lie on the x-axis at $(\\pm ${c},0)$; one focus is $(${c},0)$.`,
        ],
      }
    },
  },
  {
    id: 'conic-lr',
    patternId: 'coordinate-conic',
    typeLabel: 'Latus rectum of a hyperbola',
    build: (rng) => {
      const { a, b } = pythagTriple(rng)
      return {
        prompt: `The length of the latus rectum of the hyperbola $\\frac{x^2}{${a * a}}-\\frac{y^2}{${b * b}}=1$ is`,
        correct: frac(2 * b * b, a),
        distractors: [frac(b * b, a), frac(2 * a * a, b), frac(b * b, 2 * a), frac(4 * b * b, a)],
        hint: 'The latus rectum of $\\frac{x^2}{a^2}-\\frac{y^2}{b^2}=1$ has length $2b^2/a$.',
        solution: [
          `Here $a=${a}$ and $b=${b}$.`,
          `Latus rectum $=\\frac{2b^2}{a}=\\frac{2\\cdot${b * b}}{${a}}$.`,
          `Reducing gives $${frac(2 * b * b, a).replace(/^\$|\$$/g, '')}$.`,
        ],
      }
    },
  },

  // ------------------------------------------------------------ Matrices: system
  {
    id: 'ms-nosol',
    patternId: 'matrix-system',
    typeLabel: 'No solution parameter',
    build: (rng) => {
      const m = int(rng, 2, 5)
      const k0 = int(rng, 2, 6)
      const p = int(rng, 1, 4)
      const n = m * k0
      const q = m * p + 1
      return {
        prompt: `The system $x+ky=${p}$, $${m}x+${n}y=${q}$ has no solution when $k$ is`,
        correct: num(k0),
        distractors: [num(k0 + 1), num(k0 - 1), num(m), num(n)],
        hint: 'First set the determinant of the coefficient matrix to zero. Then check that the equations are inconsistent at that value.',
        solution: [
          `Coefficient matrix $\\begin{pmatrix}1&k\\\\${m}&${n}\\end{pmatrix}$, determinant $=${n}-${m}k$.`,
          `Setting the determinant to zero gives $k=\\frac{${n}}{${m}}=${k0}$.`,
          `At $k=${k0}$, the first equation is $x+${k0}y=${p}$; multiplying by ${m} gives $${m}x+${n}y=${m * p}$, which contradicts $${m}x+${n}y=${q}$.`,
          `So the system has no solution exactly when $k=${k0}$.`,
        ],
      }
    },
  },
  {
    id: 'ms-unique',
    patternId: 'matrix-system',
    typeLabel: 'Unique solution condition',
    build: (rng) => {
      const a = int(rng, 2, 6)
      const b = int(rng, 2, 6)
      const p = int(rng, 1, 6)
      const q = int(rng, 1, 6)
      const excluded = a * b
      return {
        prompt: `The system $x+${a}y=${p}$, $${b}x+ky=${q}$ fails to have a unique solution when $k$ is`,
        correct: num(excluded),
        distractors: uniqueWrong(num(excluded), [
          num(a + b),
          num(a),
          num(b),
          num(excluded + 1),
          num(excluded + a),
          num(excluded + b),
          num(excluded - 1),
          num(a + b + 1),
        ]),
        hint: 'A 2×2 system has a unique solution exactly when the determinant is nonzero. Find the value that makes the determinant zero.',
        solution: [
          `Coefficient matrix $\\begin{pmatrix}1&${a}\\\\${b}&k\\end{pmatrix}$.`,
          `Determinant $=k-${excluded}$.`,
          `The solution is unique when $k\\ne${excluded}$; it fails to be unique when $k=${excluded}$.`,
        ],
      }
    },
  },
  {
    id: 'ms-infinite',
    patternId: 'matrix-system',
    typeLabel: 'Infinite solutions parameter',
    build: (rng) => {
      const m = int(rng, 2, 5)
      const a = int(rng, 2, 5)
      const p = int(rng, 1, 6)
      const k0 = m * a
      return {
        prompt: `The system $x+${a}y=${p}$, $${m}x+ky=${m * p}$ has infinitely many solutions when $k$ is`,
        correct: num(k0),
        distractors: uniqueWrong(num(k0), [
          num(m + a),
          num(k0 + 1),
          num(k0 - 1),
          num(k0 + m),
          num(k0 + a),
          num(m * p),
          num(a * p),
          num(k0 + m + a),
          num(k0 + m + a + 1),
        ]),
        hint: 'For infinitely many solutions, the second equation must be a multiple of the first. Compare the coefficients of $x$ and $y$.',
        solution: [
          `Multiply the first equation by ${m}: $${m}x+${m * a}y=${m * p}$.`,
          `This matches the second equation $${m}x+ky=${m * p}$ exactly when $k=${k0}$.`,
          `Then the two equations represent the same line, so there are infinitely many solutions.`,
        ],
      }
    },
  },

  // ------------------------------------------------------------ Matrices: adjoint
  {
    id: 'ma-det-adj',
    patternId: 'matrix-adjoint',
    typeLabel: 'Determinant of adjoint (2×2)',
    build: (rng) => {
      const a = int(rng, -4, 5)
      const b = int(rng, -4, 5)
      const c = int(rng, -4, 5)
      let d = int(rng, -4, 5)
      let det = a * d - b * c
      if (Math.abs(det) < 2) {
        d += 3
        det = a * d - b * c
      }
      return {
        prompt: `If $A=\\begin{pmatrix}${a}&${b}\\\\${c}&${d}\\end{pmatrix}$, then $|\\operatorname{adj}A|$ equals`,
        correct: num(det),
        distractors: uniqueWrong(num(det), [
          num(det * det),
          num(-det),
          num(det + 1),
          num(det - 1),
          num(det + 2),
          num(det - 2),
          num(det * 2),
          num(a + d),
        ]),
        hint: 'For a 2×2 matrix, $|\\operatorname{adj}A|=|A|^{2-1}=|A|$. Compute $ad-bc$.',
        solution: [
          `First, $|A|=\\begin{vmatrix}${a}&${b}\\\\${c}&${d}\\end{vmatrix}=(${a})(${d})-(${b})(${c})=${det}$.`,
          `For an $n\\times n$ matrix, $|\\operatorname{adj}A|=|A|^{n-1}$. Here $n=2$.`,
          `So $|\\operatorname{adj}A|=|A|=${det}$.`,
        ],
      }
    },
  },
  {
    id: 'ma-det-adj3',
    patternId: 'matrix-adjoint',
    typeLabel: 'Determinant of adjoint (3×3)',
    build: (rng) => {
      const k = pick(rng, [-4, -3, -2, 2, 3, 4, 5])
      return {
        prompt: `If $A$ is a $3\\times3$ matrix with $|A|=${k}$, then $|\\operatorname{adj}A|$ is`,
        correct: num(k * k),
        distractors: [num(k), num(k * k * k), num(-k * k), num(3 * k)],
        hint: 'Use $|\\operatorname{adj}A|=|A|^{n-1}$ with $n=3$.',
        solution: [
          `From $A\\operatorname{adj}A=|A|I$, taking determinants gives $|A|\\,|\\operatorname{adj}A|=|A|^n$.`,
          `So $|\\operatorname{adj}A|=|A|^{n-1}=|A|^2$.`,
          `With $|A|=${k}$: $|\\operatorname{adj}A|=(${k})^2=${k * k}$.`,
        ],
      }
    },
  },
  {
    id: 'ma-adjadj',
    patternId: 'matrix-adjoint',
    typeLabel: 'Adjoint of the adjoint',
    build: (rng) => {
      const k = int(rng, 2, 6)
      return {
        prompt: `If $A$ is a $3\\times3$ matrix with $|A|=${k}$, then $\\operatorname{adj}(\\operatorname{adj}A)$ equals`,
        correct: `$${k}A$`,
        distractors: [`$${k}A^{2}$`, `$${k}I$`, `$${k * k}A$`, `$${k * k}I$`],
        hint: 'Use $\\operatorname{adj}(\\operatorname{adj}A)=|A|^{n-2}A$ with $n=3$.',
        solution: [
          `The identity is $\\operatorname{adj}(\\operatorname{adj}A)=|A|^{n-2}A$.`,
          `For $n=3$, the exponent is $3-2=1$, so $\\operatorname{adj}(\\operatorname{adj}A)=|A|A$.`,
          `With $|A|=${k}$: $\\operatorname{adj}(\\operatorname{adj}A)=${k}A$.`,
        ],
      }
    },
  },

  // ------------------------------------------------------------ Integrals: area
  {
    id: 'ia-parabola-line',
    patternId: 'integral-area',
    typeLabel: 'Area between parabola and line',
    build: (rng) => {
      const m = int(rng, 2, 6)
      const area = (m * m * m) / 6
      return {
        prompt: `The area of the region bounded by $y=x^2$ and $y=${m}x$ is`,
        correct: frac(m * m * m, 6),
        distractors: [frac(m * m * m, 3), frac(m * m, 2), frac(m * m * m, 2), frac(m * m, 3)],
        hint: 'Find intersections first. Then integrate (upper − lower) between them.',
        solution: [
          `Intersections: $x^2=${m}x\\Rightarrow x=0$ or $x=${m}$.`,
          `Between $0$ and $${m}$, the line $${m}x$ lies above $x^2$.`,
          `Area $=\\int_0^{${m}}(${m}x-x^2)\\,dx=\\left[\\frac{${m}x^2}{2}-\\frac{x^3}{3}\\right]_0^{${m}}$.`,
          `This equals $\\frac{${m ** 3}}{2}-\\frac{${m ** 3}}{3}=\\frac{${m ** 3}}{6}$; as a number, ${area.toFixed(2)}.`,
        ],
      }
    },
  },
  {
    id: 'ia-under-curve',
    patternId: 'integral-area',
    typeLabel: 'Area under a curve',
    build: (rng) => {
      const a = int(rng, 2, 5)
      const value = a * a * a
      return {
        prompt: `The area bounded by $y=3x^2$, the x-axis, $x=0$ and $x=${a}$ is`,
        correct: num(value),
        distractors: uniqueWrong(num(value), [
          num(a * a),
          frac(value, 2),
          num(3 * a * a),
          num(value + a),
          num(value - a),
          frac(3 * value, 2),
        ]),
        hint: 'Integrate $3x^2$ from $0$ to $a$. No intersections needed.',
        solution: [
          `Area $=\\int_0^{${a}}3x^2\\,dx=\\left[x^3\\right]_0^{${a}}$.`,
          `So the area is $${a}^3=${a * a * a}$.`,
        ],
      }
    },
  },
  {
    id: 'ia-parabola-const',
    patternId: 'integral-area',
    typeLabel: 'Area between parabola and horizontal line',
    build: (rng) => {
      const c = pick(rng, [4, 9, 16])
      const root = Math.round(Math.sqrt(c))
      return {
        prompt: `The area of the region bounded by $y=x^2$ and $y=${c}$ is`,
        correct: frac(4 * c * root, 3),
        distractors: [frac(2 * c * root, 3), frac(4 * c * root, 1), frac(2 * c * root, 1), frac(c * root, 3)],
        hint: 'Intersections are at $x=\\pm\\sqrt{c}$. On that interval the constant line is above the parabola.',
        solution: [
          `Intersections: $x^2=${c}\\Rightarrow x=\\pm${root}$.`,
          `Area $=\\int_{-${root}}^{${root}}(${c}-x^2)\\,dx=2\\int_0^{${root}}(${c}-x^2)\\,dx$.`,
          `This gives $2\\left(${c}\\sqrt{${c}}-\\frac{${root}^3}{3}\\right)=\\frac{4}{3}\\cdot${c}\\cdot${root}=\\frac{${4 * c * root}}{3}$.`,
        ],
      }
    },
  },

  // ------------------------------------------------------------ Integrals: properties
  {
    id: 'ip-king',
    patternId: 'integral-properties',
    typeLabel: 'King’s rule',
    build: (rng) => {
      const a = pick(rng, [4, 6, 8, 10])
      return {
        prompt: `The value of $\\int_0^{${a}}\\frac{e^x}{e^x+e^{${a}-x}}\\,dx$ is`,
        correct: frac(a, 2),
        distractors: [num(a), frac(a, 4), num(a + 1), num(a / 2 + 1)],
        hint: 'Apply King’s rule $x\\mapsto a-x$ to get the same integral with numerator and denominator swapped. Add the two forms.',
        solution: [
          `Let $I=\\int_0^{${a}}\\frac{e^x}{e^x+e^{${a}-x}}\\,dx$.`,
          `By King’s rule, $I=\\int_0^{${a}}\\frac{e^{${a}-x}}{e^x+e^{${a}-x}}\\,dx$.`,
          `Add the two expressions: $2I=\\int_0^{${a}}1\\,dx=${a}$.`,
          `So $I=\\frac{${a}}{2}$.`,
        ],
      }
    },
  },
  {
    id: 'ip-even',
    patternId: 'integral-properties',
    typeLabel: 'Symmetric limits',
    build: (rng) => {
      const a = pick(rng, [3, 6])
      const c = int(rng, 1, 4)
      const value = 2 * ((a * a * a) / 3 + c * a)
      const evenPart = 2 * ((a * a * a) / 3)
      const constPart = 2 * c * a
      return {
        prompt: `The value of $\\int_{-${a}}^{${a}}(x^2+${c})\\,dx$ is`,
        correct: num(value),
        distractors: [num(evenPart), num(constPart), num(evenPart + c * a), num(0)],
        hint: 'The integrand is even ($f(-x)=f(x)$). Use $\\int_{-a}^a f=2\\int_0^a f$.',
        solution: [
          `Both $x^2$ and the constant ${c}$ are even, so the integral equals $2\\int_0^{${a}}(x^2+${c})\\,dx$.`,
          `Compute $2\\left[\\frac{x^3}{3}+${c}x\\right]_0^{${a}}=2\\left(\\frac{${a ** 3}}{3}+${c * a}\\right)$.`,
          `That equals $${value}$.`,
        ],
      }
    },
  },
  {
    id: 'ip-periodic',
    patternId: 'integral-properties',
    typeLabel: 'Periodic integral',
    build: (rng) => {
      const n = int(rng, 2, 5)
      return {
        prompt: `The value of $\\int_0^{${n}\\pi}|\\sin x|\\,dx$ is`,
        correct: num(2 * n),
        distractors: [num(0), num(n), num(2 * n - 1), num(n * n)],
        hint: '$|\\sin x|$ has period $\\pi$, and $\\int_0^\\pi|\\sin x|\\,dx=2$.',
        solution: [
          `On each interval of length $\\pi$, the graph of $|\\sin x|$ encloses area $2$.`,
          `There are ${n} such periods in $[0,${n}\\pi]$.`,
          `Total area $=${n}\\times2=${2 * n}$.`,
        ],
      }
    },
  },

  // ------------------------------------------------------------ Limits: standard
  {
    id: 'ls-sin',
    patternId: 'limits-standard',
    typeLabel: 'Sine standard limit',
    build: (rng) => {
      let a = int(rng, 2, 7)
      let b = int(rng, 2, 7)
      if (a === b) b = a === 7 ? 5 : a + 1
      return {
        prompt: `$\\lim_{x\\to0}\\frac{\\sin ${a}x}{${b}x}$ equals`,
        correct: frac(a, b),
        distractors: [frac(b, a), num(a * b), frac(a, 2 * b), num(1)],
        hint: 'Use $\\lim_{x\\to0}\\frac{\\sin(ax)}{bx}=\\frac ab$.',
        solution: [
          `Write $\\frac{\\sin ${a}x}{${b}x}=\\frac{\\sin ${a}x}{${a}x}\\cdot\\frac{${a}}{${b}}$.`,
          `As $x\\to0$, $\\frac{\\sin ${a}x}{${a}x}\\to1$.`,
          `So the limit is $\\frac{${a}}{${b}}$.`,
        ],
      }
    },
  },
  {
    id: 'ls-1inf',
    patternId: 'limits-standard',
    typeLabel: '1 raised to infinity',
    build: (rng) => {
      const a = int(rng, 2, 4)
      const b = int(rng, 1, 3)
      return {
        prompt: `$\\lim_{x\\to0}(1+${a}x)^{${b}/x}$ equals`,
        correct: `$e^{${a * b}}$`,
        distractors: [`$e^{${a + b}}$`, `$e^{${a / b}}$`, `$e$`, `$1$`],
        hint: 'It is a $1^\\infty$ form. Use $\\lim f^g=e^{\\lim g(f-1)}$.',
        solution: [
          `The form is $1^\\infty$ because $1+${a}x\\to1$ and $${b}/x\\to\\infty$.`,
          `The exponent is $\\lim_{x\\to0}\\frac{${b}}{x}\\cdot${a}x=${a * b}$.`,
          `So the limit is $e^{${a * b}}$.`,
        ],
      }
    },
  },
  {
    id: 'ls-exp',
    patternId: 'limits-standard',
    typeLabel: 'Exponential standard limit',
    build: (rng) => {
      const a = pick(rng, [2, 3, 4, 5, 6, 7, 8, 9, 10])
      return {
        prompt: `$\\lim_{x\\to0}\\frac{${a}^x-1}{x}$ equals`,
        correct: `$\\ln ${a}$`,
        distractors: [`$\\ln ${a + 1}$`, num(a), num(1), `$\\frac{1}{\\ln ${a}}$`],
        hint: 'Use $\\lim_{x\\to0}\\frac{a^x-1}{x}=\\ln a$.',
        solution: [
          `This is the standard exponential limit with base $a=${a}$.`,
          `Therefore the limit is $\\ln ${a}$.`,
        ],
      }
    },
  },

  // ------------------------------------------------------------ Limits: continuity
  {
    id: 'lc-hole',
    patternId: 'limits-continuity',
    typeLabel: 'Fill the removable hole',
    build: (rng) => {
      const a = int(rng, 2, 6)
      return {
        prompt: `The function $f(x)=\\frac{x^2-${a * a}}{x-${a}}$ for $x\\ne${a}$, and $f(${a})=k$, is continuous at $x=${a}$ when $k$ is`,
        correct: num(2 * a),
        distractors: [num(a * a), num(a), num(2 * a + 1), num(a - 1)],
        hint: 'Factor the numerator, cancel the hole, then evaluate the limit as $x\\to a$.',
        solution: [
          `Factor: $x^2-${a * a}=(x-${a})(x+${a})$.`,
          `For $x\\ne${a}$, $f(x)=x+${a}$.`,
          `As $x\\to${a}$, $f(x)\\to${2 * a}$. Continuity requires $k=${2 * a}$.`,
        ],
      }
    },
  },
  {
    id: 'lc-diff',
    patternId: 'limits-continuity',
    typeLabel: 'Differentiability at a join',
    build: (rng) => {
      const c = int(rng, 1, 4)
      const sum = 2 * c - c * c
      return {
        prompt: `If $f(x)=x^2$ for $x\\le${c}$ and $f(x)=ax+b$ for $x>${c}$ is differentiable at $x=${c}$, then $a+b$ is`,
        correct: num(sum),
        distractors: uniqueWrong(num(sum), [
          num(c * c),
          num(2 * c),
          num(-c * c),
          num(sum + 1),
          num(sum - 1),
          num(c * c + 2 * c),
        ]),
        hint: 'Differentiability needs matching values and matching slopes at $x=c$. Use $f(c^-)=f(c^+)$ and $f^{\\prime}(c^-)=f^{\\prime}(c^+)$.',
        solution: [
          `Continuity at $x=${c}$: $c^2=a${c}+b$.`,
          `Differentiability: left derivative $2x$ at $x=${c}$ gives $2${c}$; right derivative is $a$. So $a=${2 * c}$.`,
          `Then $b=c^2-ac=${c * c}-${2 * c * c}=${-c * c}$.`,
          `Thus $a+b=${2 * c}+(${-c * c})=${sum}$.`,
        ],
      }
    },
  },
  {
    id: 'lc-cos',
    patternId: 'limits-continuity',
    typeLabel: 'Continuity with a standard limit',
    build: (rng) => {
      const a = pick(rng, [2, 4, 6])
      const k = (a * a) / 2
      return {
        prompt: `If $f(x)=\\frac{1-\\cos ${a}x}{x^2}$ for $x\\ne0$ and $f(0)=k$, then $f$ is continuous at $x=0$ when $k$ is`,
        correct: num(k),
        distractors: uniqueWrong(num(k), [
          num(a * a),
          num(a / 2),
          num((a * a) / 4),
          num(a),
          num(2 * a * a),
          num(k + 1),
        ]),
        hint: 'Use $1-\\cos\\theta\\sim\\theta^2/2$ as $\\theta\\to0$.',
        solution: [
          `As $x\\to0$, $1-\\cos ${a}x\\sim\\frac{(${a}x)^2}{2}=\\frac{${a * a}}{2}x^2$.`,
          `Divide by $x^2$: the limit is $\\frac{${a * a}}{2}=${k}$.`,
          `Continuity requires $k=${k}$.`,
        ],
      }
    },
  },

  // ------------------------------------------------------------ Complex: modulus
  {
    id: 'cm-modulus',
    patternId: 'complex-modulus',
    typeLabel: 'Modulus of a complex number',
    build: (rng) => {
      const { a, b, c } = pythagTriple(rng)
      return {
        prompt: `The modulus of $z=${a}+${b}i$ is`,
        correct: num(c),
        distractors: [num(a + b), num(Math.abs(a - b)), num(a * a + b * b), num(c + 1)],
        hint: 'For $z=x+iy$, $|z|=\\sqrt{x^2+y^2}$.',
        solution: [
          `Here $x=${a}$ and $y=${b}$.`,
          `$|z|=\\sqrt{${a}^2+${b}^2}=\\sqrt{${a * a}+${b * b}}=\\sqrt{${c * c}}$.`,
          `So $|z|=${c}$.`,
        ],
      }
    },
  },
  {
    id: 'cm-ratio',
    patternId: 'complex-modulus',
    typeLabel: 'Modulus of a quotient',
    build: (rng) => {
      const first = pythagTriple(rng)
      let second = pythagTriple(rng)
      let guard = 0
      while (second.c === first.c && guard < 6) {
        second = pythagTriple(rng)
        guard += 1
      }
      if (second.c === first.c) second = { a: 5, b: 12, c: 13 }
      return {
        prompt: `The modulus of $z=\\frac{${first.a}+${first.b}i}{${second.a}+${second.b}i}$ is`,
        correct: frac(first.c, second.c),
        distractors: [frac(second.c, first.c), frac(first.c + 1, second.c), num(first.c * second.c), frac(first.c, second.c + 1)],
        hint: 'Modulus is multiplicative over division: $|z_1/z_2|=|z_1|/|z_2|$.',
        solution: [
          `Numerator: $|${first.a}+${first.b}i|=\\sqrt{${first.a * first.a}+${first.b * first.b}}=${first.c}$.`,
          `Denominator: $|${second.a}+${second.b}i|=\\sqrt{${second.a * second.a}+${second.b * second.b}}=${second.c}$.`,
          `So $|z|=\\frac{${first.c}}{${second.c}}$.`,
        ],
      }
    },
  },
  {
    id: 'cm-roots',
    patternId: 'complex-modulus',
    typeLabel: 'Cube roots of unity',
    build: (rng) => {
      const n = int(rng, 1, 4)
      const p1 = 3 * n + 1
      const p2 = 3 * n + 2
      return {
        prompt: `If $\\omega$ is a non-real cube root of unity, then $\\omega^{${p1}}+\\omega^{${p2}}$ equals`,
        correct: num(-1),
        distractors: [num(1), num(0), `$2\\omega$`, `$-\\omega^{2}$`],
        hint: 'Reduce the powers modulo 3, then use $\\omega+\\omega^2=-1$.',
        solution: [
          `Since $\\omega^3=1$, $\\omega^{${p1}}=\\omega^{${p1} % 3}=\\omega$.`,
          `Similarly $\\omega^{${p2}}=\\omega^{${p2} % 3}=\\omega^2$.`,
          `Therefore the sum is $\\omega+\\omega^2=-1$.`,
        ],
      }
    },
  },

  // ------------------------------------------------------------ Complex: quadratic
  {
    id: 'cq-sumsq',
    patternId: 'complex-quadratic',
    typeLabel: 'Symmetric expression of roots',
    build: (rng) => {
      const p = int(rng, 5, 9)
      const qc = int(rng, 2, 6)
      const value = p * p - 2 * qc
      return {
        prompt: `If $\\alpha$ and $\\beta$ are the roots of $x^2-${p}x+${qc}=0$, then $\\alpha^2+\\beta^2$ is`,
        correct: num(value),
        distractors: [num(p * p + qc), num(p * p - qc), num(p * p), num(p - 2 * qc)],
        hint: 'Use $\\alpha+\\beta$ and $\\alpha\\beta$, then $\\alpha^2+\\beta^2=(\\alpha+\\beta)^2-2\\alpha\\beta$.',
        solution: [
          `From the coefficients: $\\alpha+\\beta=${p}$ and $\\alpha\\beta=${qc}$.`,
          `$\\alpha^2+\\beta^2=(\\alpha+\\beta)^2-2\\alpha\\beta=${p}^2-2(${qc})$.`,
          `That is $${p * p}-${2 * qc}=${value}$.`,
        ],
      }
    },
  },
  {
    id: 'cq-conj',
    patternId: 'complex-quadratic',
    typeLabel: 'Conjugate roots of a real quadratic',
    build: (rng) => {
      const m = int(rng, 1, 4)
      const n = int(rng, 1, 4)
      const b = -2 * m
      const c = m * m + n * n
      const value = b + c
      return {
        prompt: `If $${m}+${n}i$ is a root of $x^2+bx+c=0$ with real coefficients, then $b+c$ is`,
        correct: num(value),
        distractors: [num(c), num(b), num(c + 2 * m), num(m * m - n * n)],
        hint: 'The other root is the conjugate. Form the quadratic $(x-(m+ni))(x-(m-ni))=0$.',
        solution: [
          `The roots are $${m}+${n}i$ and $${m}-${n}i$.`,
          `Sum of roots $=2m=${2 * m}$, so $b=${b}$; product $=m^2+n^2=${c}$, so $c=${c}$.`,
          `Therefore $b+c=${b}+${c}=${value}$.`,
        ],
      }
    },
  },
  {
    id: 'cq-equal',
    patternId: 'complex-quadratic',
    typeLabel: 'Equal roots condition',
    build: (rng) => {
      const half = int(rng, 2, 5)
      const a = 2 * half
      const k = half * half
      return {
        prompt: `The quadratic $x^2-${a}x+k=0$ has equal roots when $k$ is`,
        correct: num(k),
        distractors: [num(a / 2), num(2 * k), num(a * a), num(a)],
        hint: 'Equal roots means the discriminant is zero: $b^2-4ac=0$.',
        solution: [
          `Here $b=-${a}$, $a_{\\text{coeff}}=1$, $c=k$.`,
          `Set the discriminant to zero: $(-${a})^2-4k=0$.`,
          `So $k=\\frac{${a * a}}{4}=${k}$.`,
        ],
      }
    },
  },

  // ------------------------------------------------------------ Sets & relations
  {
    id: 'sr-union',
    patternId: 'sets-relations',
    typeLabel: 'Inclusion–exclusion',
    build: (rng) => {
      const a = int(rng, 12, 28)
      const b = int(rng, 12, 28)
      const inter = int(rng, 2, Math.min(a, b) - 2)
      const union = a + b - inter
      return {
        prompt: `If $n(A)=${a}$, $n(B)=${b}$ and $n(A\\cup B)=${union}$, then $n(A\\cap B)$ is`,
        correct: num(inter),
        distractors: [num(inter + 1), num(Math.abs(a - b)), num(inter - 1), num(a + b + union)],
        hint: 'Use $n(A\\cup B)=n(A)+n(B)-n(A\\cap B)$ and solve for the intersection.',
        solution: [
          `Rearrange: $n(A\\cap B)=n(A)+n(B)-n(A\\cup B)$.`,
          `Substitute: $${a}+${b}-${union}=${inter}$.`,
          `So $n(A\\cap B)=${inter}$.`,
        ],
      }
    },
  },
  {
    id: 'sr-functions',
    patternId: 'sets-relations',
    typeLabel: 'Counting functions',
    build: (rng) => {
      const pairs = [
        [3, 2],
        [2, 3],
        [3, 4],
        [4, 3],
        [3, 5],
        [2, 5],
      ]
      const [m, n] = pick(rng, pairs)
      const value = Math.pow(n, m)
      return {
        prompt: `If $|A|=${m}$ and $|B|=${n}$, the number of functions from $A$ to $B$ is`,
        correct: num(value),
        distractors: [num(Math.pow(m, n)), num(Math.pow(2, m * n)), num(m * n), num(n * n)],
        hint: 'Each element of $A$ chooses one output in $B$: number of functions is $n^m$ when $|A|=m$, $|B|=n$.',
        solution: [
          `Each of the ${m} elements of $A$ has ${n} choices in $B$.`,
          `Choices multiply: $${n}^{${m}}=${value}$.`,
          `So there are $${value}$ functions.`,
        ],
      }
    },
  },
  {
    id: 'sr-domain',
    patternId: 'sets-relations',
    typeLabel: 'Domain of a radical function',
    build: (rng) => {
      const a = int(rng, 1, 5)
      const b = a + int(rng, 2, 6)
      const length = b - a
      return {
        prompt: `The length of the domain of $f(x)=\\sqrt{x-${a}}+\\sqrt{${b}-x}$ is`,
        correct: num(length),
        distractors: [num(length + 1), num(b + a), num(length - 1), num(b - 2 * a)],
        hint: 'Both radicands must be nonnegative: $x\\ge a$ and $x\\le b$. Intersect the two conditions.',
        solution: [
          `First root requires $x-${a}\\ge0\\Rightarrow x\\ge${a}$.`,
          `Second root requires $${b}-x\\ge0\\Rightarrow x\\le${b}$.`,
          `Domain is $[${a},${b}]$, whose length is $${b}-${a}=${length}$.`,
        ],
      }
    },
  },

  // ------------------------------------------------------------ Sequence: AP/GP
  {
    id: 'sq-nth',
    patternId: 'sequence-apgp',
    typeLabel: 'nth term of an AP',
    build: (rng) => {
      const a = int(rng, 2, 8)
      const d = int(rng, 2, 6)
      const n = int(rng, 5, 12)
      const value = a + (n - 1) * d
      return {
        prompt: `In an AP, the first term is $${a}$ and the common difference is $${d}$. The $${n}$th term is`,
        correct: num(value),
        distractors: [num(a + n * d), num(value + d), num(value - d), num(value + 1)],
        hint: 'Use $a_n=a+(n-1)d$.',
        solution: [
          `$a_n=a+(n-1)d$.`,
          `Here $a=${a}$, $d=${d}$, $n=${n}$: $a_{${n}}=${a}+(${n}-1)(${d})=${value}$.`,
        ],
      }
    },
  },
  {
    id: 'sq-sum',
    patternId: 'sequence-apgp',
    typeLabel: 'Sum of an AP',
    build: (rng) => {
      const a = int(rng, 2, 7)
      const d = int(rng, 1, 5)
      const n = pick(rng, [6, 8, 10])
      const value = (n / 2) * (2 * a + (n - 1) * d)
      return {
        prompt: `The sum of the first $${n}$ terms of the AP with first term $${a}$ and common difference $${d}$ is`,
        correct: num(value),
        distractors: [num(value + n), num(value - a), num((n / 2) * (2 * a + n * d)), num(value + d)],
        hint: 'Use $S_n=\\frac n2[2a+(n-1)d]$.',
        solution: [
          `$S_n=\\frac n2[2a+(n-1)d]$.`,
          `Substitute: $S_{${n}}=\\frac{${n}}{2}[2(${a})+(${n}-1)(${d})]$.`,
          `That is $\\frac{${n}}{2}\\cdot${2 * a + (n - 1) * d}=${value}$.`,
        ],
      }
    },
  },
  {
    id: 'sq-gpinf',
    patternId: 'sequence-apgp',
    typeLabel: 'Infinite GP sum',
    build: (rng) => {
      const p = int(rng, 2, 5)
      const k = int(rng, 2, 5)
      const a = k * (p - 1)
      const value = k * p
      return {
        prompt: `An infinite GP has first term $${a}$ and common ratio $\\frac{1}{${p}}$. Its sum is`,
        correct: num(value),
        distractors: uniqueWrong(num(value), [
          num(a),
          num(value + 1),
          num(value + k),
          num(value * 2),
          num(value - k),
          num(a * p),
        ]),
        hint: 'Use $S_\\infty=\\frac{a}{1-r}$ with $|r|<1$.',
        solution: [
          `Here $a=${a}$ and $r=\\frac{1}{${p}}$, so $|r|<1$.`,
          `$S_\\infty=\\frac{a}{1-r}=\\frac{${a}}{1-\\frac{1}{${p}}}=\\frac{${a}${p}}{${p - 1}}$.`,
          `That equals $${value}$.`,
        ],
      }
    },
  },
  {
    id: 'sq-amgm',
    patternId: 'sequence-apgp',
    typeLabel: 'AM–GM minimum',
    build: (rng) => {
      const a = int(rng, 3, 9)
      return {
        prompt: `For $x>0$, the minimum value of $x+\\frac{${a * a}}{x}$ is`,
        correct: num(2 * a),
        distractors: [num(a), num(a * a), num(2 * a + 1), num(4 * a)],
        hint: 'Apply AM–GM to $x$ and $\\frac{a^2}{x}$; equality occurs when $x=\\frac{a^2}{x}$.',
        solution: [
          `By AM–GM, $x+\\frac{${a * a}}{x}\\ge2\\sqrt{x\\cdot\\frac{${a * a}}{x}}=2\\sqrt{${a * a}}=${2 * a}$.`,
          `Equality when $x=\\frac{${a * a}}{x}$, i.e. $x=${a}$.`,
          `So the minimum is $${2 * a}$.`,
        ],
      }
    },
  },

  // ------------------------------------------------------------ Stats: classical
  {
    id: 'sc-dice',
    patternId: 'stats-classical',
    typeLabel: 'Dice sum probability',
    build: (rng) => {
      const s = int(rng, 3, 11)
      const ways = 6 - Math.abs(7 - s)
      return {
        prompt: `Two fair dice are thrown. The probability that the sum is $${s}$ is`,
        correct: frac(ways, 36),
        distractors: [frac(ways + 1, 36), frac(ways, 35), frac(ways, 12), frac(ways, 18)],
        hint: 'There are 36 equally likely outcomes. Count the pairs with sum s, or use $6-|7-s|$.',
        solution: [
          `There are $6\\times6=36$ outcomes.`,
          `Pairs summing to ${s}: ${ways} outcomes (since the count is $6-|7-${s}|=${ways}$).`,
          `Probability $=\\frac{${ways}}{36}$.`,
        ],
      }
    },
  },
  {
    id: 'sc-balls',
    patternId: 'stats-classical',
    typeLabel: 'Drawing without replacement',
    build: (rng) => {
      const r = int(rng, 3, 6)
      const b = int(rng, 3, 6)
      const total = r + b
      return {
        prompt: `An urn contains $${r}$ red and $${b}$ blue balls. Two balls are drawn without replacement. The probability that both are red is`,
        correct: frac(r * (r - 1), total * (total - 1)),
        distractors: [frac(r * r, total * total), frac(r, total), frac(r * (r - 1), total * total), frac(b * (b - 1), total * (total - 1))],
        hint: 'Multiply the probability of red on the first draw by the probability of red on the second draw, with one fewer red and one fewer total ball.',
        solution: [
          `First draw red: $\\frac{${r}}{${total}}$.`,
          `Second draw red: $\\frac{${r - 1}}{${total - 1}}$.`,
          `Product: $\\frac{${r}\\cdot${r - 1}}{${total}\\cdot${total - 1}}$.`,
        ],
      }
    },
  },
  {
    id: 'sc-coins',
    patternId: 'stats-classical',
    typeLabel: 'At least one head',
    build: (rng) => {
      const n = int(rng, 2, 5)
      const total = Math.pow(2, n)
      return {
        prompt: `A fair coin is tossed $${n}$ times. The probability of getting at least one head is`,
        correct: frac(total - 1, total),
        distractors: uniqueWrong(frac(total - 1, total), [
          frac(1, total),
          frac(total - 2, total),
          frac(n, total),
          frac(1, n),
          frac(total, total + 1),
          frac(total - 1, total + 1),
        ]),
        hint: 'Use the complement: “at least one head” is 1 minus “all tails”.',
        solution: [
          `Probability of all tails $=\\left(\\frac12\\right)^{${n}}=\\frac{1}{${total}}$.`,
          `So $P(\\text{at least one head})=1-\\frac{1}{${total}}=\\frac{${total - 1}}{${total}}$.`,
        ],
      }
    },
  },

  // ------------------------------------------------------------ Stats: conditional
  {
    id: 'scond-cond',
    patternId: 'stats-conditional',
    typeLabel: 'Conditional probability from given values',
    build: (rng) => {
      const b = int(rng, 10, 16)
      const c = int(rng, 2, b - 2)
      const a = Math.min(19, c + int(rng, 2, 10))
      return {
        prompt: `If $P(A)=\\frac{${a}}{20}$, $P(B)=\\frac{${b}}{20}$ and $P(A\\cap B)=\\frac{${c}}{20}$, then $P(A\\mid B)$ is`,
        correct: frac(c, b),
        distractors: [frac(c, a), frac(a, b), frac(c, b + c), frac(b, c)],
        hint: 'Use $P(A\\mid B)=\\frac{P(A\\cap B)}{P(B)}$.',
        solution: [
          `$P(A\\mid B)=\\frac{P(A\\cap B)}{P(B)}=\\frac{${c}/20}{${b}/20}$.`,
          `The 20s cancel: $\\frac{${c}}{${b}}$.`,
        ],
      }
    },
  },
  {
    id: 'scond-bayes',
    patternId: 'stats-conditional',
    typeLabel: 'Bayes with two bags',
    build: (rng) => {
      const r1 = int(rng, 3, 6)
      let r2 = int(rng, 2, 5)
      if (r2 === r1) r2 = r1 === 5 ? 3 : r1 + 1
      const total = 10
      return {
        prompt: `Bag I has $${r1}$ red and $${total - r1}$ blue balls; Bag II has $${r2}$ red and $${total - r2}$ blue balls. A bag is chosen at random and a ball drawn is red. The probability it came from Bag I is`,
        correct: frac(r1, r1 + r2),
        distractors: [frac(r2, r1 + r2), frac(r1, 20), frac(1, 2), frac(r1, r2)],
        hint: 'With equally likely bags and equal totals, compare the red probabilities: $\\frac{r_1}{10}$ and $\\frac{r_2}{10}$. The conditional probability is $\\frac{r_1}{r_1+r_2}$.',
        solution: [
          `$P(\\text{red}\\mid I)=\\frac{${r1}}{10}$, $P(\\text{red}\\mid II)=\\frac{${r2}}{10}$.`,
          `$P(I\\mid\\text{red})=\\frac{\\frac12\\cdot\\frac{${r1}}{10}}{\\frac12\\cdot\\frac{${r1}}{10}+\\frac12\\cdot\\frac{${r2}}{10}}$.`,
          `Cancel $\\frac12$ and the 10s: $\\frac{${r1}}{${r1}+${r2}}$.`,
        ],
      }
    },
  },
  {
    id: 'scond-atleast',
    patternId: 'stats-conditional',
    typeLabel: 'At least one of two independent events',
    build: (rng) => {
      const p = int(rng, 2, 5)
      let q = int(rng, 2, 5)
      if (q === p) q = p === 5 ? 4 : p + 1
      const value = p + q - 1
      return {
        prompt: `If $A$ and $B$ are independent with $P(A)=\\frac{1}{${p}}$ and $P(B)=\\frac{1}{${q}}$, then $P(A\\cup B)$ is`,
        correct: frac(value, p * q),
        distractors: [frac(1, p * q), frac(p + q, p * q), frac(p * q - 1, p * q), frac(p + q - 2, p * q)],
        hint: 'For independent events, use $P(A\\cup B)=1-P(A^c)P(B^c)$.',
        solution: [
          `$P(A^c)=1-\\frac1${p}=\\frac{${p - 1}}{${p}}$ and $P(B^c)=\\frac{${q - 1}}{${q}}$.`,
          `$P(A\\cup B)=1-\\frac{${p - 1}}{${p}}\\cdot\\frac{${q - 1}}{${q}}$.`,
          `That equals $1-\\frac{${(p - 1) * (q - 1)}}{${p * q}}=\\frac{${p * q - (p - 1) * (q - 1)}}{${p * q}}=\\frac{${value}}{${p * q}}$.`,
        ],
      }
    },
  },

  // ------------------------------------------------------------ Stats: variance & binomial
  {
    id: 'sv-transform',
    patternId: 'stats-variance-binomial',
    typeLabel: 'Variance under scaling and shifting',
    build: (rng) => {
      const v = int(rng, 4, 12)
      const a = int(rng, 2, 4)
      const b = int(rng, 1, 9)
      const value = a * a * v
      return {
        prompt: `If the variance of a data set is $${v}$, the variance of the data set obtained by transforming each value as $${a}x+${b}$ is`,
        correct: num(value),
        distractors: [num(a * v), num(value + b), num(v), num(a * a * v * 2)],
        hint: 'Use $\\operatorname{Var}(aX+b)=a^2\\operatorname{Var}(X)$. The shift does not matter.',
        solution: [
          `$\\operatorname{Var}(${a}X+${b})=${a}^2\\operatorname{Var}(X)$.`,
          `So the new variance is $${a * a}\\cdot${v}=${value}$.`,
        ],
      }
    },
  },
  {
    id: 'sv-binomprob',
    patternId: 'stats-variance-binomial',
    typeLabel: 'Binomial probability',
    build: (rng) => {
      const n = int(rng, 3, 5)
      const r = int(rng, 0, n)
      const c = comb(n, r)
      const denom = Math.pow(2, n)
      const alt = comb(n, r === 0 ? 1 : r - 1)
      return {
        prompt: `If $X\\sim B(${n},\\frac12)$, then $P(X=${r})$ is`,
        correct: frac(c, denom),
        distractors: [frac(c, denom / 2), frac(1, denom), frac(alt, denom), frac(c, denom * 2)],
        hint: 'For a binomial, $P(X=r)=\\binom nr p^r q^{n-r}$. Here $p=q=\\frac12$, so the denominator is $2^n$.',
        solution: [
          `$P(X=${r})=\\binom{${n}}{${r}}\\left(\\frac12\\right)^{${r}}\\left(\\frac12\\right)^{${n - r}}$.`,
          `The powers combine to $\\left(\\frac12\\right)^{${n}}=\\frac{1}{${denom}}$.`,
          `So the probability is $\\frac{\\binom{${n}}{${r}}}{${denom}}=\\frac{${c}}{${denom}}$.`,
        ],
      }
    },
  },
  {
    id: 'sv-binomvar',
    patternId: 'stats-variance-binomial',
    typeLabel: 'Binomial variance',
    build: (rng) => {
      const n = pick(rng, [12, 16, 20, 24])
      const pn = pick(rng, [1, 1, 3])
      const pd = pick(rng, [4, 3])
      if (pn >= pd) return {
        prompt: `If $X\\sim B(${n},\\frac{1}{4})$, then $\\operatorname{Var}(X)$ is`,
        correct: frac((n * 1 * 3), 16),
        distractors: [frac(n, 4), frac(n, 16), frac(9 * n, 16), frac(3 * n, 8)],
        hint: 'For a binomial, $\\operatorname{Var}(X)=npq$ with $q=1-p$.',
        solution: [
          `$\\operatorname{Var}(X)=npq$.`,
          `Here $n=${n}$, $p=\\frac14$, $q=\\frac34$.`,
          `$\\operatorname{Var}(X)=${n}\\cdot\\frac14\\cdot\\frac34=\\frac{${3 * n}}{16}$.`,
        ],
      }
      const qn = pd - pn
      const value = n * pn * qn
      const den = pd * pd
      return {
        prompt: `If $X\\sim B(${n},\\frac{${pn}}{${pd}})$, then $\\operatorname{Var}(X)$ is`,
        correct: frac(value, den),
        distractors: [frac(n * pn, pd), frac(n * pn * pn, den), frac(n * qn * qn, den), frac(2 * value, den)],
        hint: 'For a binomial, $\\operatorname{Var}(X)=npq$ with $q=1-p$.',
        solution: [
          `Here $n=${n}$, $p=\\frac{${pn}}{${pd}}$, $q=\\frac{${qn}}{${pd}}$.`,
          `$\\operatorname{Var}(X)=npq=${n}\\cdot\\frac{${pn}}{${pd}}\\cdot\\frac{${qn}}{${pd}}=\\frac{${value}}{${den}}$.`,
        ],
      }
    },
  },
  {
    id: 'sv-meansq',
    patternId: 'stats-variance-binomial',
    typeLabel: 'Mean of squares from mean and variance',
    build: (rng) => {
      const m = int(rng, 4, 10)
      const v = int(rng, 2, 9)
      const value = v + m * m
      return {
        prompt: `The mean of $n$ observations is $${m}$ and their variance is $${v}$. The mean of the squares of the observations is`,
        correct: num(value),
        distractors: [num(m * m - v), num(v - m * m), num(m + v), num(m * m)],
        hint: 'Use $\\sigma^2=\\overline{x^2}-\\bar x^2$, so $\\overline{x^2}=\\sigma^2+\\bar x^2$.',
        solution: [
          `Variance is the mean of squares minus the square of the mean.`,
          `$\\overline{x^2}=\\sigma^2+\\bar x^2=${v}+${m}^2=${value}$.`,
        ],
      }
    },
  },
]

export const templateMap: Record<string, QuestionTemplate> = Object.fromEntries(
  questionTemplates.map((template) => [template.id, template]),
)

export function templatesForPattern(patternId: string): QuestionTemplate[] {
  return questionTemplates.filter((template) => template.patternId === patternId)
}

export function makeQuestion(templateId: string, seed: number): Question {
  const template = templateMap[templateId]
  const rng = mulberry32(seed)
  const raw = template.build(rng)
  const pool = shuffle([raw.correct, ...raw.distractors], rng)
  const options: string[] = []
  for (const option of pool) {
    if (!options.includes(option)) options.push(option)
  }
  if (!options.includes(raw.correct)) options.unshift(raw.correct)
  const answer = options.indexOf(raw.correct)
  return {
    id: `${templateId}:${seed.toString(36)}`,
    templateId,
    patternId: template.patternId,
    typeLabel: template.typeLabel,
    prompt: raw.prompt,
    options,
    answer,
    hint: raw.hint,
    solution: raw.solution,
  }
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
