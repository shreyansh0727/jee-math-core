import type { QuestionTemplate } from '../../types'
import { frac, pick } from '../questions'

const fmt = (value: number): string => String(Number(value.toFixed(4)))

function sci(value: number): string {
  const exponent = Math.floor(Math.log10(Math.abs(value)))
  const mantissa = Number((value / Math.pow(10, exponent)).toFixed(3))
  return `${mantissa}\\times10^{${exponent}}`
}

const sciN = (value: number, unit: string): string => `$${sci(value)}\\,\\text{${unit}}$`

const lensPresets = [
  { u: 30, f: 20, v: 60 },
  { u: 40, f: 30, v: 120 },
  { u: 20, f: 15, v: 60 },
  { u: 24, f: 16, v: 48 },
  { u: 18, f: 12, v: 36 },
  { u: 60, f: 40, v: 120 },
  { u: 50, f: 30, v: 75 },
  { u: 36, f: 24, v: 72 },
  { u: 15, f: 10, v: 30 },
  { u: 25, f: 20, v: 100 },
  { u: 60, f: 20, v: 30 },
  { u: 45, f: 30, v: 90 },
]

const ydsePresets = [
  { lambda: 600, D: 1, d: 0.6, beta: 1 },
  { lambda: 600, D: 1, d: 0.5, beta: 1.2 },
  { lambda: 500, D: 2, d: 0.5, beta: 2 },
  { lambda: 700, D: 1.5, d: 0.5, beta: 2.1 },
  { lambda: 400, D: 1.5, d: 0.3, beta: 2 },
  { lambda: 500, D: 1, d: 0.25, beta: 2 },
  { lambda: 600, D: 2, d: 0.4, beta: 3 },
  { lambda: 480, D: 1, d: 0.4, beta: 1.2 },
  { lambda: 640, D: 1.5, d: 0.8, beta: 1.2 },
  { lambda: 540, D: 1, d: 0.3, beta: 1.8 },
  { lambda: 600, D: 1.5, d: 0.75, beta: 1.2 },
  { lambda: 700, D: 2, d: 0.7, beta: 2 },
]

export const questionTemplates: QuestionTemplate[] = [
  // ------------------------------------------------------------ Optics: lens
  {
    id: 'phy-lens-image',
    patternId: 'phy-optics-lens',
    typeLabel: 'Image distance for a convex lens',
    build: (rng) => {
      const { u, f, v } = pick(rng, lensPresets)
      return {
        prompt: `An object is placed $${u}\\,\\text{cm}$ from a convex lens of focal length $${f}\\,\\text{cm}$. The image distance from the lens is`,
        correct: `$${v}\\,\\text{cm}$`,
        distractors: [
          `$${v + 10}\\,\\text{cm}$`,
          `$${Math.max(1, v - 10)}\\,\\text{cm}$`,
          `$${v * 2}\\,\\text{cm}$`,
          `$${u - f}\\,\\text{cm}$`,
          `$${f}\\,\\text{cm}$`,
        ],
        hint: 'Lens formula $1/v - 1/u = 1/f$: take $u$ negative and $f$ positive for a convex lens.',
        solution: [
          `Take $u = -${u}$ cm and $f = +${f}$ cm.`,
          `$\\frac{1}{v} = \\frac{1}{u} + \\frac{1}{f} = -\\frac{1}{${u}} + \\frac{1}{${f}} = \\frac{1}{${v}}$`,
          `So $v = +${v}$ cm: a real image ${v} cm on the far side of the lens.`,
        ],
      }
    },
  },
  {
    id: 'phy-lens-mag',
    patternId: 'phy-optics-lens',
    typeLabel: 'Magnification magnitude for a real image',
    build: (rng) => {
      const { u, v } = pick(rng, lensPresets)
      const m = v / u
      return {
        prompt: `An object placed $${u}\\,\\text{cm}$ from a convex lens forms a real image $${v}\\,\\text{cm}$ from the lens. The magnitude of the magnification is`,
        correct: `$${fmt(m)}$`,
        distractors: [`$${fmt(u / v)}$`, `$${fmt(m + 1)}$`, `$${fmt(m * 2)}$`, `$${fmt(m + 0.5)}$`],
        hint: 'For a real image from a convex lens, $|m| = v/u$.',
        solution: [
          `$|m| = \\frac{v}{u} = \\frac{${v}}{${u}} = ${fmt(m)}$.`,
          'The image is inverted, so the signed magnification is negative.',
        ],
      }
    },
  },

  // ------------------------------------------------------------ Optics: wave
  {
    id: 'phy-ydse-fringe',
    patternId: 'phy-optics-wave',
    typeLabel: 'Fringe width in YDSE',
    build: (rng) => {
      const { lambda, D, d, beta } = pick(rng, ydsePresets)
      return {
        prompt: `In a Young’s double-slit experiment, the slits are $${d}\\,\\text{mm}$ apart and the screen is $${D}\\,\\text{m}$ away. Light of wavelength $${lambda}\\,\\text{nm}$ is used. The fringe width is`,
        correct: `$${fmt(beta)}\\,\\text{mm}$`,
        distractors: [
          `$${fmt(beta * 2)}\\,\\text{mm}$`,
          `$${fmt(beta / 2)}\\,\\text{mm}$`,
          `$${fmt(beta + 1)}\\,\\text{mm}$`,
          `$${fmt(beta * 3)}\\,\\text{mm}$`,
        ],
        hint: 'Fringe width $\\beta = \\lambda D/d$; keep $\\lambda$ in metres, then convert the answer to mm.',
        solution: [
          `$\\beta = \\frac{\\lambda D}{d} = \\frac{${lambda}\\times10^{-9}\\times${D}}{${d}\\times10^{-3}} = ${fmt(beta)}\\times10^{-3}\\,\\text{m}$`,
          `So $\\beta = ${fmt(beta)}\\,\\text{mm}$.`,
        ],
      }
    },
  },
  {
    id: 'phy-ydse-order',
    patternId: 'phy-optics-wave',
    typeLabel: 'Distance of the nth bright fringe',
    build: (rng) => {
      const { lambda, D, d, beta } = pick(rng, ydsePresets)
      const n = pick(rng, [1, 2, 3, 4])
      const y = n * beta
      return {
        prompt: `In a YDSE, the slits are $${d}\\,\\text{mm}$ apart, the screen is $${D}\\,\\text{m}$ away and the light has wavelength $${lambda}\\,\\text{nm}$. The distance between the central bright fringe and the bright fringe of order $n = ${n}$ is`,
        correct: `$${fmt(y)}\\,\\text{mm}$`,
        distractors: [
          `$${fmt(y * 2)}\\,\\text{mm}$`,
          `$${fmt(y / 2)}\\,\\text{mm}$`,
          `$${fmt(y + beta / 2)}\\,\\text{mm}$`,
          `$${fmt((n + 1) * beta)}\\,\\text{mm}$`,
        ],
        hint: 'Bright fringes sit at $y = n\\lambda D/d = n\\beta$, where $n = 1$ is the first bright fringe beside the centre.',
        solution: [
          `$\\beta = \\frac{\\lambda D}{d} = ${fmt(beta)}\\,\\text{mm}$.`,
          `$y = n\\beta = ${n}\\times${fmt(beta)} = ${fmt(y)}\\,\\text{mm}$.`,
        ],
      }
    },
  },

  // ------------------------------------------------------------ Electrostatics
  {
    id: 'phy-es-point-charge',
    patternId: 'phy-es-field',
    typeLabel: 'Field of a point charge',
    build: (rng) => {
      const { q, r } = pick(rng, [
        { q: 1, r: 0.1 },
        { q: 2, r: 0.1 },
        { q: 3, r: 0.1 },
        { q: 4, r: 0.1 },
        { q: 9, r: 0.1 },
        { q: 1, r: 0.2 },
        { q: 2, r: 0.2 },
        { q: 4, r: 0.2 },
        { q: 6, r: 0.2 },
        { q: 8, r: 0.2 },
        { q: 5, r: 0.5 },
        { q: 2, r: 0.5 },
        { q: 4, r: 0.5 },
        { q: 9, r: 0.3 },
      ])
      const field = (9000 * q) / (r * r)
      return {
        prompt: `A point charge of $${q}\\,\\mu\\text{C}$ is placed in air. The magnitude of the electric field at a distance of $${fmt(r)}\\,\\text{m}$ from it is (take $k = 9\\times10^9\\,\\text{N m}^2/\\text{C}^2$)`,
        correct: sciN(field, 'N/C'),
        distractors: [sciN(field * 2, 'N/C'), sciN(field / 2, 'N/C'), sciN(field * 1.5, 'N/C'), sciN(field / 4, 'N/C')],
        hint: 'Point-charge field $E = kq/r^2$; keep $r$ in metres and convert $\\mu$C to coulombs.',
        solution: [
          `$E = \\frac{kq}{r^2} = \\frac{9\\times10^9\\times${q}\\times10^{-6}}{(${fmt(r)})^2}$`,
          `$E = ${sci(field)}\\,\\text{N/C}$.`,
        ],
      }
    },
  },
  {
    id: 'phy-es-dipole',
    patternId: 'phy-es-field',
    typeLabel: 'Axial field of a dipole',
    build: (rng) => {
      const { p, r } = pick(rng, [
        { p: 1, r: 0.1 },
        { p: 2, r: 0.1 },
        { p: 3, r: 0.1 },
        { p: 4, r: 0.1 },
        { p: 5, r: 0.1 },
        { p: 6, r: 0.1 },
        { p: 1, r: 0.2 },
        { p: 2, r: 0.2 },
        { p: 3, r: 0.2 },
        { p: 4, r: 0.2 },
        { p: 5, r: 0.2 },
        { p: 6, r: 0.2 },
        { p: 1, r: 0.5 },
        { p: 2, r: 0.5 },
        { p: 3, r: 0.5 },
        { p: 4, r: 0.5 },
        { p: 5, r: 0.5 },
        { p: 6, r: 0.5 },
      ])
      const field = (18000 * p) / (r * r * r)
      return {
        prompt: `An electric dipole of dipole moment $${p}\\times10^{-6}\\,\\text{C m}$ lies along the x-axis. The magnitude of the electric field on its axial line at $${fmt(r)}\\,\\text{m}$ from its centre is`,
        correct: sciN(field, 'N/C'),
        distractors: [sciN(field / 2, 'N/C'), sciN(field * 2, 'N/C'), sciN(field * 3, 'N/C'), sciN(field / 4, 'N/C')],
        hint: 'On the axial line of a dipole $E = 2kp/r^3$; the equatorial field is half of this.',
        solution: [
          `$E = \\frac{2kp}{r^3} = \\frac{2\\times9\\times10^9\\times${p}\\times10^{-6}}{(${fmt(r)})^3}$`,
          `$E = ${sci(field)}\\,\\text{N/C}$.`,
        ],
      }
    },
  },
  {
    id: 'phy-cap-series',
    patternId: 'phy-es-capacitor',
    typeLabel: 'Equivalent capacitance in series',
    build: (rng) => {
      const [c1, c2] = pick(rng, [
        [2, 6],
        [3, 6],
        [4, 12],
        [6, 12],
        [4, 4],
        [10, 10],
        [10, 15],
        [10, 40],
        [12, 6],
        [8, 8],
        [5, 20],
        [12, 4],
      ])
      const ceq = (c1 * c2) / (c1 + c2)
      return {
        prompt: `Capacitors of $${c1}\\,\\mu\\text{F}$ and $${c2}\\,\\mu\\text{F}$ are connected in series. Their equivalent capacitance is`,
        correct: `$${fmt(ceq)}\\,\\mu\\text{F}$`,
        distractors: [
          `$${fmt(c1 + c2)}\\,\\mu\\text{F}$`,
          `$${fmt(ceq * 2)}\\,\\mu\\text{F}$`,
          `$${fmt(ceq + 1)}\\,\\mu\\text{F}$`,
          `$${fmt(Math.max(c1, c2))}\\,\\mu\\text{F}$`,
        ],
        hint: 'Capacitors in series add reciprocally: $1/C_{eq} = 1/C_1 + 1/C_2$; the answer is smaller than the smallest capacitor.',
        solution: [
          `$C_{eq} = \\frac{C_1C_2}{C_1 + C_2} = \\frac{${c1}\\times${c2}}{${c1} + ${c2}} = ${fmt(ceq)}\\,\\mu\\text{F}$`,
          'The equivalent series capacitance is less than either capacitor.',
        ],
      }
    },
  },
  {
    id: 'phy-cap-charge',
    patternId: 'phy-es-capacitor',
    typeLabel: 'Charge stored on a capacitor',
    build: (rng) => {
      const c = pick(rng, [2, 4, 5, 6, 10, 12, 20, 25])
      const v = pick(rng, [10, 20, 50, 100, 120, 200])
      const q = c * v
      return {
        prompt: `A capacitor of $${c}\\,\\mu\\text{F}$ is charged to a potential difference of $${v}\\,\\text{V}$. The charge stored on it is`,
        correct: `$${q}\\,\\mu\\text{C}$`,
        distractors: [`$${q * 2}\\,\\mu\\text{C}$`, `$${fmt(q / 2)}\\,\\mu\\text{C}$`, `$${fmt(q / 10)}\\,\\mu\\text{C}$`, `$${q + v}\\,\\mu\\text{C}$`],
        hint: '$Q = CV$; with $C$ in $\\mu$F and $V$ in volts, $Q$ comes out directly in $\\mu$C.',
        solution: [
          `$Q = CV = (${c}\\times10^{-6})(${v}) = ${q}\\times10^{-6}\\,\\text{C}$`,
          `So $Q = ${q}\\,\\mu\\text{C}$.`,
        ],
      }
    },
  },

  // ------------------------------------------------------------ Properties of matter
  {
    id: 'phy-continuity',
    patternId: 'phy-properties-fluids',
    typeLabel: 'Speed in a narrowing pipe',
    build: (rng) => {
      const { a1, a2, v1, v2 } = pick(rng, [
        { a1: 8, a2: 2, v1: 1, v2: 4 },
        { a1: 8, a2: 4, v1: 2, v2: 4 },
        { a1: 12, a2: 3, v1: 1, v2: 4 },
        { a1: 10, a2: 2, v1: 1.2, v2: 6 },
        { a1: 10, a2: 5, v1: 3, v2: 6 },
        { a1: 16, a2: 4, v1: 1.5, v2: 6 },
        { a1: 6, a2: 2, v1: 2, v2: 6 },
        { a1: 20, a2: 4, v1: 0.9, v2: 4.5 },
        { a1: 12, a2: 4, v1: 2, v2: 6 },
        { a1: 15, a2: 3, v1: 1, v2: 5 },
        { a1: 16, a2: 2, v1: 0.5, v2: 4 },
      ])
      return {
        prompt: `Water flows steadily through a horizontal pipe whose cross-section narrows from $${a1}\\,\\text{cm}^2$ to $${a2}\\,\\text{cm}^2$. If the speed in the wider section is $${fmt(v1)}\\,\\text{m/s}$, the speed in the narrower section is`,
        correct: `$${fmt(v2)}\\,\\text{m/s}$`,
        distractors: [
          `$${fmt((v1 * a2) / a1)}\\,\\text{m/s}$`,
          `$${fmt(v2 * 2)}\\,\\text{m/s}$`,
          `$${fmt(v2 / 2)}\\,\\text{m/s}$`,
          `$${fmt(v1)}\\,\\text{m/s}$`,
        ],
        hint: 'Continuity for an incompressible liquid: $A_1v_1 = A_2v_2$.',
        solution: [
          `$A_1v_1 = A_2v_2 \\Rightarrow v_2 = \\frac{A_1v_1}{A_2} = \\frac{${a1}\\times${fmt(v1)}}{${a2}}$`,
          `$v_2 = ${fmt(v2)}\\,\\text{m/s}$.`,
        ],
      }
    },
  },
  {
    id: 'phy-bernoulli-drop',
    patternId: 'phy-properties-fluids',
    typeLabel: 'Pressure drop in a horizontal pipe',
    build: (rng) => {
      const { v1, v2 } = pick(rng, [
        { v1: 1, v2: 4 },
        { v1: 2, v2: 4 },
        { v1: 1, v2: 3 },
        { v1: 3, v2: 5 },
        { v1: 1, v2: 2 },
        { v1: 2, v2: 3 },
        { v1: 2, v2: 6 },
        { v1: 1, v2: 5 },
        { v1: 4, v2: 5 },
        { v1: 2, v2: 5 },
      ])
      const dp = 500 * (v2 * v2 - v1 * v1)
      return {
        prompt: `Water (density $1000\\,\\text{kg/m}^3$) flows through a horizontal pipe and speeds up from $${v1}\\,\\text{m/s}$ to $${v2}\\,\\text{m/s}$. The pressure drop between the two sections is`,
        correct: `$${dp}\\,\\text{Pa}$`,
        distractors: [
          `$${dp * 2}\\,\\text{Pa}$`,
          `$${fmt(dp / 2)}\\,\\text{Pa}$`,
          `$${500 * (v2 * v2 + v1 * v1)}\\,\\text{Pa}$`,
          `$${1000 * (v2 - v1)}\\,\\text{Pa}$`,
        ],
        hint: 'At the same height, Bernoulli gives $P_1 - P_2 = \\tfrac12\\rho(v_2^2 - v_1^2)$.',
        solution: [
          `$P_1 - P_2 = \\tfrac12\\rho(v_2^2 - v_1^2) = \\tfrac12\\times1000\\times(${v2}^2 - ${v1}^2)$`,
          `$P_1 - P_2 = ${dp}\\,\\text{Pa}$.`,
        ],
      }
    },
  },
  {
    id: 'phy-calorimetry-mix',
    patternId: 'phy-properties-thermal',
    typeLabel: 'Final temperature of a water mixture',
    build: (rng) => {
      const { m1, t1, m2, t2, tf } = pick(rng, [
        { m1: 100, t1: 20, m2: 100, t2: 80, tf: 50 },
        { m1: 200, t1: 25, m2: 100, t2: 100, tf: 50 },
        { m1: 300, t1: 20, m2: 200, t2: 70, tf: 40 },
        { m1: 100, t1: 10, m2: 300, t2: 90, tf: 70 },
        { m1: 200, t1: 20, m2: 300, t2: 70, tf: 50 },
        { m1: 400, t1: 30, m2: 100, t2: 80, tf: 40 },
        { m1: 100, t1: 0, m2: 100, t2: 60, tf: 30 },
        { m1: 150, t1: 20, m2: 50, t2: 80, tf: 35 },
        { m1: 250, t1: 10, m2: 250, t2: 50, tf: 30 },
        { m1: 200, t1: 10, m2: 100, t2: 40, tf: 20 },
      ])
      const avg = (t1 + t2) / 2
      const swapped = (m1 * t2 + m2 * t1) / (m1 + m2)
      const ok = (value: number) => value > 0 && value !== tf
      const candidates = [avg, tf + 10, tf - 10, tf + 5, tf - 5, swapped].filter(ok).map((value) => `$${fmt(value)}\\,^\\circ\\text{C}$`)
      return {
        prompt: `$${m1}\\,\\text{g}$ of water at $${t1}\\,^\\circ\\text{C}$ is mixed with $${m2}\\,\\text{g}$ of water at $${t2}\\,^\\circ\\text{C}$ in a calorimeter of negligible heat capacity. The final temperature of the mixture is`,
        correct: `$${tf}\\,^\\circ\\text{C}$`,
        distractors: candidates,
        hint: 'Same liquid on both sides: $m_1c(T_f - T_1) = m_2c(T_2 - T_f)$, so $T_f = (m_1T_1 + m_2T_2)/(m_1 + m_2)$.',
        solution: [
          `$T_f = \\frac{m_1T_1 + m_2T_2}{m_1 + m_2} = \\frac{${m1}\\times${t1} + ${m2}\\times${t2}}{${m1} + ${m2}}$`,
          `$T_f = \\frac{${m1 * t1 + m2 * t2}}{${m1 + m2}} = ${tf}\\,^\\circ\\text{C}$.`,
        ],
      }
    },
  },
  {
    id: 'phy-conduction-rate',
    patternId: 'phy-properties-thermal',
    typeLabel: 'Steady heat current through a rod',
    build: (rng) => {
      const { k, A, T, L, Q } = pick(rng, [
        { k: 400, A: 0.01, T: 100, L: 0.5, Q: 800 },
        { k: 400, A: 0.02, T: 50, L: 0.4, Q: 1000 },
        { k: 200, A: 0.01, T: 100, L: 1, Q: 200 },
        { k: 200, A: 0.04, T: 50, L: 0.2, Q: 2000 },
        { k: 50, A: 0.01, T: 200, L: 0.5, Q: 200 },
        { k: 100, A: 0.02, T: 100, L: 0.5, Q: 400 },
        { k: 400, A: 0.01, T: 50, L: 0.2, Q: 1000 },
        { k: 200, A: 0.02, T: 100, L: 0.4, Q: 1000 },
        { k: 50, A: 0.04, T: 100, L: 0.5, Q: 400 },
        { k: 100, A: 0.04, T: 200, L: 1, Q: 800 },
      ])
      return {
        prompt: `A metal rod of length $${fmt(L)}\\,\\text{m}$ and cross-sectional area $${A}\\,\\text{m}^2$ has its ends maintained at a temperature difference of $${T}\\,^\\circ\\text{C}$. If the thermal conductivity is $${k}\\,\\text{W m}^{-1}\\text{K}^{-1}$, the steady heat current through the rod is`,
        correct: `$${Q}\\,\\text{W}$`,
        distractors: [`$${Q * 2}\\,\\text{W}$`, `$${fmt(Q / 2)}\\,\\text{W}$`, `$${fmt(Q * 1.5)}\\,\\text{W}$`, `$${Q + 100}\\,\\text{W}$`],
        hint: 'Heat current $Q/t = kA\\Delta T/L$; a temperature difference in °C equals the difference in kelvin.',
        solution: [
          `$\\frac{Q}{t} = \\frac{kA\\Delta T}{L} = \\frac{${k}\\times${A}\\times${T}}{${fmt(L)}}$`,
          `$\\frac{Q}{t} = ${Q}\\,\\text{W}$.`,
        ],
      }
    },
  },

  // ------------------------------------------------------------ Modern physics
  {
    id: 'phy-photon-einstein',
    patternId: 'phy-modern-photoelectric',
    typeLabel: 'Maximum kinetic energy in photoelectric effect',
    build: (rng) => {
      const { lambda, E, phi, k } = pick(rng, [
        { lambda: 310, E: 4.0, phi: 2.0, k: 2.0 },
        { lambda: 248, E: 5.0, phi: 2.5, k: 2.5 },
        { lambda: 400, E: 3.1, phi: 2.0, k: 1.1 },
        { lambda: 500, E: 2.48, phi: 1.5, k: 0.98 },
        { lambda: 620, E: 2.0, phi: 1.1, k: 0.9 },
        { lambda: 155, E: 8.0, phi: 4.0, k: 4.0 },
        { lambda: 124, E: 10.0, phi: 5.0, k: 5.0 },
        { lambda: 400, E: 3.1, phi: 1.5, k: 1.6 },
        { lambda: 248, E: 5.0, phi: 3.0, k: 2.0 },
        { lambda: 310, E: 4.0, phi: 2.5, k: 1.5 },
      ])
      return {
        prompt: `Light of wavelength $${lambda}\\,\\text{nm}$ falls on a metal surface of work function $${fmt(phi)}\\,\\text{eV}$. The maximum kinetic energy of the emitted photoelectrons is`,
        correct: `$${fmt(k)}\\,\\text{eV}$`,
        distractors: [`$${fmt(E)}\\,\\text{eV}$`, `$${fmt(E + phi)}\\,\\text{eV}$`, `$${fmt(k * 2)}\\,\\text{eV}$`, `$${fmt(k + 1)}\\,\\text{eV}$`],
        hint: 'Use $E(\\text{eV}) \\approx 1240/\\lambda(\\text{nm})$, then $K_{max} = E - \\phi$.',
        solution: [
          `$E = \\frac{1240}{${lambda}} = ${fmt(E)}\\,\\text{eV}$`,
          `$K_{max} = E - \\phi = ${fmt(E)} - ${fmt(phi)} = ${fmt(k)}\\,\\text{eV}$.`,
        ],
      }
    },
  },
  {
    id: 'phy-debroglie',
    patternId: 'phy-modern-photoelectric',
    typeLabel: 'de Broglie wavelength of an accelerated electron',
    build: (rng) => {
      const { V, lam } = pick(rng, [
        { V: 150, lam: 1 },
        { V: 600, lam: 0.5 },
        { V: 37.5, lam: 2 },
        { V: 24, lam: 2.5 },
        { V: 6, lam: 5 },
        { V: 1.5, lam: 10 },
        { V: 384, lam: 0.625 },
      ])
      return {
        prompt: `An electron initially at rest is accelerated through a potential difference of $${fmt(V)}\\,\\text{V}$. Its de Broglie wavelength is approximately`,
        correct: `$${fmt(lam)}\\,\\text{Å}$`,
        distractors: [`$${fmt(lam * 2)}\\,\\text{Å}$`, `$${fmt(lam / 2)}\\,\\text{Å}$`, `$${fmt(lam * 4)}\\,\\text{Å}$`, `$${fmt(lam * 10)}\\,\\text{Å}$`],
        hint: 'For an electron accelerated through $V$ volts, $\\lambda \\approx \\sqrt{150/V}$ Å.',
        solution: [
          `$\\lambda \\approx \\sqrt{\\frac{150}{V}} = \\sqrt{\\frac{150}{${fmt(V)}}}\\,\\text{Å}$`,
          `$\\lambda \\approx ${fmt(lam)}\\,\\text{Å}$.`,
        ],
      }
    },
  },
  {
    id: 'phy-bohr-transition',
    patternId: 'phy-modern-atoms',
    typeLabel: 'Energy of a hydrogen transition',
    build: (rng) => {
      const { hi, lo, E } = pick(rng, [
        { hi: 3, lo: 2, E: 1.89 },
        { hi: 4, lo: 2, E: 2.55 },
        { hi: 5, lo: 2, E: 2.86 },
        { hi: 2, lo: 1, E: 10.2 },
        { hi: 3, lo: 1, E: 12.09 },
        { hi: 4, lo: 1, E: 12.75 },
        { hi: 5, lo: 3, E: 0.97 },
        { hi: 4, lo: 3, E: 0.66 },
      ])
      const eHi = Number((13.6 / (hi * hi)).toFixed(2))
      const eLo = Number((13.6 / (lo * lo)).toFixed(2))
      return {
        prompt: `In a hydrogen atom, an electron jumps from the $n = ${hi}$ level to the $n = ${lo}$ level. Taking $E_n = -13.6/n^2$ eV, the energy of the emitted photon is`,
        correct: `$${fmt(E)}\\,\\text{eV}$`,
        distractors: [`$${fmt(eHi)}\\,\\text{eV}$`, `$${fmt(eLo)}\\,\\text{eV}$`, `$${fmt(E * 2)}\\,\\text{eV}$`, `$${fmt(E + 1)}\\,\\text{eV}$`],
        hint: 'Photon energy $= E_{hi} - E_{lo} = 13.6\\left(1/n_{lo}^2 - 1/n_{hi}^2\\right)$ eV.',
        solution: [
          `$\\Delta E = 13.6\\left(\\frac{1}{${lo}^2} - \\frac{1}{${hi}^2}\\right) = 13.6\\left(\\frac{1}{${lo * lo}} - \\frac{1}{${hi * hi}}\\right)$`,
          `$\\Delta E \\approx ${fmt(E)}\\,\\text{eV}$.`,
        ],
      }
    },
  },
  {
    id: 'phy-half-life',
    patternId: 'phy-modern-atoms',
    typeLabel: 'Fraction remaining after n half-lives',
    build: (rng) => {
      const n = pick(rng, [2, 3, 4, 5])
      const power = Math.pow(2, n)
      return {
        prompt: `A radioactive sample contains $N_0$ undecayed nuclei at time $t = 0$. The fraction of nuclei that remains undecayed after $${n}$ half-lives is`,
        correct: frac(1, power),
        distractors: [frac(1, power * 2), frac(power - 1, power), frac(1, n * 2), frac(1, power + 1)],
        hint: 'After $n$ half-lives, $N = N_0(1/2)^n$, so the remaining fraction is $1/2^n$.',
        solution: [
          `$N = N_0\\left(\\frac{1}{2}\\right)^{${n}} = \\frac{N_0}{${power}}$`,
          `Remaining fraction $= \\frac{1}{${power}}$.`,
        ],
      }
    },
  },
  {
    id: 'phy-bohr-lines',
    patternId: 'phy-modern-atoms',
    typeLabel: 'Number of spectral lines from level n',
    build: (rng) => {
      const n = pick(rng, [3, 4, 5, 6, 7, 8])
      const lines = (n * (n - 1)) / 2
      return {
        prompt: `An electron in a hydrogen atom is excited to the $n = ${n}$ level. The number of different spectral lines it can emit while returning to the ground state is`,
        correct: `$${lines}$`,
        distractors: [`$${n * n}$`, `$${2 * n}$`, `$${lines + 1}$`, `$${(n * (n + 1)) / 2}$`],
        hint: 'The number of possible lines from level $n$ is $n(n - 1)/2$.',
        solution: [`$\\text{Lines} = \\frac{n(n - 1)}{2} = \\frac{${n}\\times${n - 1}}{2} = ${lines}$.`],
      }
    },
  },

  // ------------------------------------------------------------ Thermodynamics
  {
    id: 'phy-isobaric-work',
    patternId: 'phy-thermo-first',
    typeLabel: 'Work done in an isobaric expansion',
    build: (rng) => {
      const p = pick(rng, [50, 100, 150, 200, 250])
      const v1 = pick(rng, [1, 2, 3, 4, 5])
      const dv = pick(rng, [1, 2, 3, 4])
      const v2 = v1 + dv
      const W = p * dv
      return {
        prompt: `An ideal gas expands isobarically at a constant pressure of $${p}\\,\\text{kPa}$ from $${v1}\\,\\text{L}$ to $${v2}\\,\\text{L}$. The work done by the gas is`,
        correct: `$${W}\\,\\text{J}$`,
        distractors: [`$${p * v2}\\,\\text{J}$`, `$${fmt(W / 2)}\\,\\text{J}$`, `$${W * 2}\\,\\text{J}$`, `$${p * (v1 + v2)}\\,\\text{J}$`],
        hint: 'Isobaric work $W = P\\Delta V$; with $P$ in kPa and $\\Delta V$ in litres, the product is directly in joules.',
        solution: [
          `$W = P\\Delta V = (${p}\\times10^3\\,\\text{Pa})(${dv}\\times10^{-3}\\,\\text{m}^3)$`,
          `$W = ${W}\\,\\text{J}$.`,
        ],
      }
    },
  },
  {
    id: 'phy-firstlaw',
    patternId: 'phy-thermo-first',
    typeLabel: 'First law: internal energy change',
    build: (rng) => {
      const { Q, W } = pick(rng, [
        { Q: 100, W: 40 },
        { Q: 200, W: 80 },
        { Q: 300, W: 120 },
        { Q: 400, W: 150 },
        { Q: 500, W: 60 },
        { Q: 250, W: 200 },
        { Q: 350, W: 120 },
        { Q: 150, W: 60 },
        { Q: 100, W: 150 },
        { Q: 400, W: 120 },
        { Q: 300, W: 200 },
        { Q: 500, W: 200 },
      ])
      const dU = Q - W
      return {
        prompt: `A gas absorbs $${Q}\\,\\text{J}$ of heat and does $${W}\\,\\text{J}$ of work on its surroundings. The change in its internal energy is`,
        correct: `$${dU}\\,\\text{J}$`,
        distractors: [`$${Q + W}\\,\\text{J}$`, `$${W - Q}\\,\\text{J}$`, `$${Q}\\,\\text{J}$`, `$${W}\\,\\text{J}$`],
        hint: 'First law: $\\Delta U = Q - W$, where $W$ is the work done by the gas.',
        solution: [`$\\Delta U = Q - W = ${Q} - ${W} = ${dU}\\,\\text{J}$.`],
      }
    },
  },
  {
    id: 'phy-ktg-rms-temp',
    patternId: 'phy-thermo-ktg',
    typeLabel: 'Temperature scaling of rms speed',
    build: (rng) => {
      const { T0, f, T2 } = pick(rng, [
        { T0: 300, f: 2, T2: 1200 },
        { T0: 200, f: 3, T2: 1800 },
        { T0: 250, f: 2, T2: 1000 },
        { T0: 400, f: 1.5, T2: 900 },
        { T0: 250, f: 3, T2: 2250 },
        { T0: 500, f: 1.5, T2: 1125 },
        { T0: 300, f: 3, T2: 2700 },
        { T0: 200, f: 1.5, T2: 450 },
        { T0: 100, f: 2, T2: 400 },
        { T0: 400, f: 2, T2: 1600 },
      ])
      return {
        prompt: `The rms speed of the molecules of a gas at $${T0}\\,\\text{K}$ is $v$. At what temperature will the rms speed become $${fmt(f)}v$?`,
        correct: `$${T2}\\,\\text{K}$`,
        distractors: [`$${fmt(T0 * f)}\\,\\text{K}$`, `$${T2 + T0}\\,\\text{K}$`, `$${T2 - T0}\\,\\text{K}$`, `$${T2 * 4}\\,\\text{K}$`],
        hint: '$v_{rms} \\propto \\sqrt{T}$, so multiplying the speed by $f$ multiplies the Kelvin temperature by $f^2$.',
        solution: [
          `$\\frac{v_2}{v_1} = \\sqrt{\\frac{T_2}{T_1}} = ${fmt(f)} \\Rightarrow T_2 = f^2T_1$`,
          `$T_2 = (${fmt(f)})^2\\times${T0} = ${T2}\\,\\text{K}$.`,
        ],
      }
    },
  },
  {
    id: 'phy-ktg-translational-ke',
    patternId: 'phy-thermo-ktg',
    typeLabel: 'Total translational kinetic energy',
    build: (rng) => {
      const n = pick(rng, [0.5, 1, 2, 3, 4])
      const T = pick(rng, [200, 250, 300, 400, 500])
      const nrt = Number((n * 8.3 * T).toFixed(2))
      const ke = Number((1.5 * nrt).toFixed(2))
      return {
        prompt: `The total translational kinetic energy of $${fmt(n)}\\,\\text{mol}$ of an ideal gas at $${T}\\,\\text{K}$ is (take $R = 8.3\\,\\text{J mol}^{-1}\\text{K}^{-1}$)`,
        correct: `$${fmt(ke)}\\,\\text{J}$`,
        distractors: [`$${fmt(ke * 2)}\\,\\text{J}$`, `$${fmt(ke / 2)}\\,\\text{J}$`, `$${fmt(nrt)}\\,\\text{J}$`, `$${fmt(nrt * 2)}\\,\\text{J}$`],
        hint: 'Translational kinetic energy of an ideal gas: $K = \\tfrac32 nRT$ for any gas (3 translational degrees of freedom).',
        solution: [
          `$K = \\tfrac32 nRT = 1.5\\times${fmt(n)}\\times8.3\\times${T}$`,
          `$K = ${fmt(ke)}\\,\\text{J}$.`,
        ],
      }
    },
  },

  // ------------------------------------------------------------ Mechanics
  {
    id: 'phy-pulley-accel',
    patternId: 'phy-mechanics-newton',
    typeLabel: 'Acceleration of two masses over a pulley',
    build: (rng) => {
      const { m1, m2, a } = pick(rng, [
        { m1: 6, m2: 4, a: 2 },
        { m1: 7, m2: 3, a: 4 },
        { m1: 9, m2: 3, a: 5 },
        { m1: 8, m2: 2, a: 6 },
        { m1: 5, m2: 3, a: 2.5 },
        { m1: 10, m2: 6, a: 2.5 },
        { m1: 12, m2: 8, a: 2 },
        { m1: 4, m2: 1, a: 6 },
        { m1: 9, m2: 1, a: 8 },
        { m1: 7, m2: 1, a: 7.5 },
      ])
      return {
        prompt: `Masses $${m1}\\,\\text{kg}$ and $${m2}\\,\\text{kg}$ hang from the ends of a light string passing over a frictionless pulley. The acceleration of the system is (take $g = 10\\,\\text{m/s}^2$)`,
        correct: `$${fmt(a)}\\,\\text{m/s}^2$`,
        distractors: [`$${fmt(a * 2)}\\,\\text{m/s}^2$`, `$${fmt(a / 2)}\\,\\text{m/s}^2$`, `$${fmt(a + 2.5)}\\,\\text{m/s}^2$`, `$10\\,\\text{m/s}^2$`],
        hint: 'For a light pulley, $a = (m_1 - m_2)g/(m_1 + m_2)$; the heavier mass moves down.',
        solution: [`$a = \\frac{(m_1 - m_2)g}{m_1 + m_2} = \\frac{(${m1} - ${m2})\\times10}{${m1} + ${m2}} = ${fmt(a)}\\,\\text{m/s}^2$.`],
      }
    },
  },
  {
    id: 'phy-friction-stop',
    patternId: 'phy-mechanics-newton',
    typeLabel: 'Coefficient of friction from stopping distance',
    build: (rng) => {
      const { u, d, mu } = pick(rng, [
        { u: 10, d: 10, mu: 0.5 },
        { u: 10, d: 20, mu: 0.25 },
        { u: 10, d: 12.5, mu: 0.4 },
        { u: 6, d: 9, mu: 0.2 },
        { u: 8, d: 10, mu: 0.32 },
        { u: 10, d: 25, mu: 0.2 },
        { u: 12, d: 18, mu: 0.4 },
        { u: 5, d: 5, mu: 0.25 },
        { u: 12, d: 30, mu: 0.24 },
        { u: 20, d: 25, mu: 0.8 },
      ])
      return {
        prompt: `A block slides along a rough horizontal floor with an initial speed of $${u}\\,\\text{m/s}$ and comes to rest after travelling $${fmt(d)}\\,\\text{m}$. The coefficient of kinetic friction between the block and the floor is (take $g = 10\\,\\text{m/s}^2$)`,
        correct: `$${fmt(mu)}$`,
        distractors: [`$${fmt(mu * 2)}$`, `$${fmt(mu / 2)}$`, `$${fmt(mu + 0.1)}$`, `$${fmt(mu * 4)}$`],
        hint: 'Friction removes the kinetic energy: $\\mu mg\\,d = \\tfrac12 mu^2$, so $\\mu = u^2/(2gd)$.',
        solution: [`$\\mu = \\frac{u^2}{2gd} = \\frac{${u}^2}{2\\times10\\times${fmt(d)}} = ${fmt(mu)}$.`],
      }
    },
  },
  {
    id: 'phy-wep-force',
    patternId: 'phy-mechanics-energy',
    typeLabel: 'Final speed from work–energy theorem',
    build: (rng) => {
      const { m, F, d, v } = pick(rng, [
        { m: 2, F: 9, d: 4, v: 6 },
        { m: 4, F: 8, d: 4, v: 4 },
        { m: 1, F: 8, d: 4, v: 8 },
        { m: 2, F: 4, d: 1, v: 2 },
        { m: 5, F: 10, d: 4, v: 4 },
        { m: 2, F: 16, d: 1, v: 4 },
        { m: 4, F: 18, d: 4, v: 6 },
        { m: 1, F: 4.5, d: 4, v: 6 },
        { m: 2, F: 25, d: 4, v: 10 },
        { m: 4, F: 2, d: 4, v: 2 },
        { m: 8, F: 9, d: 4, v: 3 },
        { m: 3, F: 6, d: 4, v: 4 },
      ])
      return {
        prompt: `A block of mass $${m}\\,\\text{kg}$, starting from rest, is pushed by a constant horizontal force of $${fmt(F)}\\,\\text{N}$ over a frictionless distance of $${d}\\,\\text{m}$. Its final speed is`,
        correct: `$${v}\\,\\text{m/s}$`,
        distractors: [`$${fmt(v / 2)}\\,\\text{m/s}$`, `$${fmt(v * 2)}\\,\\text{m/s}$`, `$${fmt(Math.sqrt((F * d) / m))}\\,\\text{m/s}$`, `$${fmt(v * 4)}\\,\\text{m/s}$`],
        hint: 'Work–energy theorem: $Fd = \\tfrac12 mv^2 \\Rightarrow v = \\sqrt{2Fd/m}$.',
        solution: [`$v = \\sqrt{\\frac{2Fd}{m}} = \\sqrt{\\frac{2\\times${fmt(F)}\\times${d}}{${m}}} = ${fmt(v)}\\,\\text{m/s}$.`],
      }
    },
  },
  {
    id: 'phy-collision-inelastic',
    patternId: 'phy-mechanics-energy',
    typeLabel: 'Common velocity in a perfectly inelastic collision',
    build: (rng) => {
      const { m1, m2, u, v } = pick(rng, [
        { m1: 3, m2: 1, u: 8, v: 6 },
        { m1: 2, m2: 3, u: 10, v: 4 },
        { m1: 4, m2: 1, u: 10, v: 8 },
        { m1: 1, m2: 4, u: 10, v: 2 },
        { m1: 3, m2: 2, u: 10, v: 6 },
        { m1: 2, m2: 1, u: 6, v: 4 },
        { m1: 4, m2: 6, u: 10, v: 4 },
        { m1: 2, m2: 2, u: 10, v: 5 },
        { m1: 5, m2: 3, u: 8, v: 5 },
      ])
      return {
        prompt: `A body of mass $${m1}\\,\\text{kg}$ moving at $${u}\\,\\text{m/s}$ collides head-on with a stationary body of mass $${m2}\\,\\text{kg}$ and the two stick together. Their common velocity after the collision is`,
        correct: `$${fmt(v)}\\,\\text{m/s}$`,
        distractors: [
          `$${fmt(u)}\\,\\text{m/s}$`,
          `$${fmt(((m1 - m2) * u) / (m1 + m2))}\\,\\text{m/s}$`,
          `$${fmt(v * 2)}\\,\\text{m/s}$`,
          `$${fmt(u * 0.75)}\\,\\text{m/s}$`,
        ],
        hint: 'Perfectly inelastic collision: momentum is conserved, so $v = m_1u/(m_1 + m_2)$.',
        solution: [`$v = \\frac{m_1u}{m_1 + m_2} = \\frac{${m1}\\times${u}}{${m1} + ${m2}} = ${fmt(v)}\\,\\text{m/s}$.`],
      }
    },
  },

  // ------------------------------------------------------------ Magnetism
  {
    id: 'phy-charge-radius',
    patternId: 'phy-magnetism-force',
    typeLabel: 'Radius of a charged particle in a magnetic field',
    build: (rng) => {
      const { m, q, v, B, r } = pick(rng, [
        { m: 2, q: 1, v: 10, B: 0.5, r: 40 },
        { m: 1, q: 2, v: 10, B: 0.5, r: 10 },
        { m: 3, q: 1, v: 20, B: 0.5, r: 120 },
        { m: 4, q: 2, v: 10, B: 0.4, r: 50 },
        { m: 5, q: 2, v: 40, B: 0.5, r: 200 },
        { m: 1, q: 1, v: 20, B: 0.4, r: 50 },
        { m: 2, q: 4, v: 50, B: 0.5, r: 50 },
        { m: 3, q: 2, v: 100, B: 0.5, r: 300 },
        { m: 4, q: 1, v: 10, B: 0.5, r: 80 },
        { m: 5, q: 4, v: 40, B: 0.5, r: 100 },
        { m: 2, q: 5, v: 50, B: 1, r: 20 },
        { m: 1, q: 4, v: 40, B: 0.5, r: 20 },
        { m: 3, q: 4, v: 20, B: 0.5, r: 30 },
        { m: 2, q: 3, v: 30, B: 0.5, r: 40 },
      ])
      return {
        prompt: `A particle of mass $${m}\\times10^{-6}\\,\\text{kg}$ and charge $${q}\\times10^{-6}\\,\\text{C}$ enters a uniform magnetic field of $${fmt(B)}\\,\\text{T}$ with speed $${v}\\,\\text{m/s}$ perpendicular to the field. The radius of its circular path is`,
        correct: `$${r}\\,\\text{m}$`,
        distractors: [`$${fmt(r / 2)}\\,\\text{m}$`, `$${fmt(r * 2)}\\,\\text{m}$`, `$${fmt(r * 4)}\\,\\text{m}$`, `$${fmt(r / 10)}\\,\\text{m}$`],
        hint: 'The magnetic force supplies the centripetal force: $qvB = mv^2/r$, so $r = mv/(qB)$.',
        solution: [
          `$r = \\frac{mv}{qB} = \\frac{(${m}\\times10^{-6})(${v})}{(${q}\\times10^{-6})(${fmt(B)})}$`,
          `$r = ${r}\\,\\text{m}$.`,
        ],
      }
    },
  },
  {
    id: 'phy-wire-force',
    patternId: 'phy-magnetism-force',
    typeLabel: 'Force per unit length between parallel wires',
    build: (rng) => {
      const { i1, i2, d, f } = pick(rng, [
        { i1: 10, i2: 10, d: 0.1, f: 200 },
        { i1: 10, i2: 10, d: 0.2, f: 100 },
        { i1: 10, i2: 10, d: 0.05, f: 400 },
        { i1: 20, i2: 10, d: 0.1, f: 400 },
        { i1: 20, i2: 10, d: 0.2, f: 200 },
        { i1: 5, i2: 10, d: 0.05, f: 200 },
        { i1: 10, i2: 20, d: 0.1, f: 400 },
        { i1: 15, i2: 10, d: 0.15, f: 200 },
        { i1: 20, i2: 20, d: 0.2, f: 400 },
        { i1: 5, i2: 5, d: 0.1, f: 50 },
        { i1: 10, i2: 15, d: 0.15, f: 200 },
        { i1: 20, i2: 20, d: 0.1, f: 800 },
        { i1: 10, i2: 10, d: 0.25, f: 80 },
        { i1: 10, i2: 10, d: 0.5, f: 40 },
      ])
      return {
        prompt: `Two long parallel wires carry currents of $${i1}\\,\\text{A}$ and $${i2}\\,\\text{A}$ in the same direction, separated by a distance of $${fmt(d)}\\,\\text{m}$. The force per unit length between them is`,
        correct: `$${f}\\,\\mu\\text{N/m}$`,
        distractors: [`$${f * 2}\\,\\mu\\text{N/m}$`, `$${fmt(f / 2)}\\,\\mu\\text{N/m}$`, `$${f * 4}\\,\\mu\\text{N/m}$`, `$${fmt(f / 10)}\\,\\mu\\text{N/m}$`],
        hint: 'Force per unit length $F/L = \\mu_0I_1I_2/(2\\pi d) = 2\\times10^{-7}I_1I_2/d$ N/m; same-direction currents attract.',
        solution: [
          `$\\frac{F}{L} = \\frac{\\mu_0I_1I_2}{2\\pi d} = \\frac{2\\times10^{-7}\\times${i1}\\times${i2}}{${fmt(d)}}$`,
          `$\\frac{F}{L} = ${f}\\times10^{-6}\\,\\text{N/m} = ${f}\\,\\mu\\text{N/m}$.`,
        ],
      }
    },
  },
  {
    id: 'phy-wire-field',
    patternId: 'phy-magnetism-field',
    typeLabel: 'Field at a distance from a long straight wire',
    build: (rng) => {
      const i = pick(rng, [5, 10, 15, 20])
      const rcm = pick(rng, [2, 5, 10, 20, 25, 50])
      const B = (20 * i) / rcm
      return {
        prompt: `A long straight wire carries a current of $${i}\\,\\text{A}$. The magnitude of the magnetic field at a distance of $${fmt(rcm)}\\,\\text{cm}$ from the wire is (take $\\mu_0 = 4\\pi\\times10^{-7}\\,\\text{T m A}^{-1}$)`,
        correct: `$${fmt(B)}\\,\\mu\\text{T}$`,
        distractors: [`$${fmt(B * 2)}\\,\\mu\\text{T}$`, `$${fmt(B / 2)}\\,\\mu\\text{T}$`, `$${fmt(B * 4)}\\,\\mu\\text{T}$`, `$${fmt(B + 10)}\\,\\mu\\text{T}$`],
        hint: 'For a long straight wire, $B = \\mu_0I/(2\\pi r) = 2\\times10^{-7}I/r$ tesla; convert $r$ to metres.',
        solution: [
          `$B = \\frac{\\mu_0I}{2\\pi r} = \\frac{2\\times10^{-7}\\times${i}}{${fmt(rcm)}\\times10^{-2}} = ${fmt(B)}\\times10^{-6}\\,\\text{T}$`,
          `$B = ${fmt(B)}\\,\\mu\\text{T}$.`,
        ],
      }
    },
  },
  {
    id: 'phy-solenoid-field',
    patternId: 'phy-magnetism-field',
    typeLabel: 'Field inside a long solenoid',
    build: (rng) => {
      const n = pick(rng, [250, 500, 750, 1000, 1250, 1500])
      const I = pick(rng, [1, 2, 3, 4, 5])
      const k = (4 * n * I) / 1000
      return {
        prompt: `A long solenoid has $${n}$ turns per metre and carries a current of $${I}\\,\\text{A}$. The magnetic field inside the solenoid is (take $\\mu_0 = 4\\pi\\times10^{-7}\\,\\text{T m A}^{-1}$)`,
        correct: `$${fmt(k)}\\pi\\times10^{-4}\\,\\text{T}$`,
        distractors: [
          `$${fmt(k * 2)}\\pi\\times10^{-4}\\,\\text{T}$`,
          `$${fmt(k / 2)}\\pi\\times10^{-4}\\,\\text{T}$`,
          `$${fmt(k * 3)}\\pi\\times10^{-4}\\,\\text{T}$`,
          `$${fmt(k + 1)}\\pi\\times10^{-4}\\,\\text{T}$`,
        ],
        hint: 'Inside a long solenoid $B = \\mu_0nI$, where $n$ is the number of turns per metre.',
        solution: [`$B = \\mu_0nI = 4\\pi\\times10^{-7}\\times${n}\\times${I} = ${fmt(k)}\\pi\\times10^{-4}\\,\\text{T}$.`],
      }
    },
  },

  // ------------------------------------------------------------ Current electricity
  {
    id: 'phy-resistors-parallel',
    patternId: 'phy-rce-combination',
    typeLabel: 'Equivalent resistance in parallel',
    build: (rng) => {
      const [r1, r2, req] = pick(rng, [
        [6, 3, 2],
        [4, 4, 2],
        [12, 6, 4],
        [10, 15, 6],
        [12, 4, 3],
        [20, 5, 4],
        [6, 6, 3],
        [8, 8, 4],
        [10, 10, 5],
        [12, 12, 6],
        [5, 20, 4],
        [20, 30, 12],
        [10, 40, 8],
        [15, 30, 10],
      ])
      return {
        prompt: `Resistors of $${r1}\\,\\Omega$ and $${r2}\\,\\Omega$ are connected in parallel. Their equivalent resistance is`,
        correct: `$${fmt(req)}\\,\\Omega$`,
        distractors: [
          `$${fmt(r1 + r2)}\\,\\Omega$`,
          `$${fmt(req * 2)}\\,\\Omega$`,
          `$${fmt(req + 1)}\\,\\Omega$`,
          `$${fmt((r1 + r2) / 2)}\\,\\Omega$`,
          `$${fmt(req + 4)}\\,\\Omega$`,
        ],
        hint: 'Parallel resistors: $1/R = 1/R_1 + 1/R_2$, so $R = R_1R_2/(R_1 + R_2)$.',
        solution: [`$R_{eq} = \\frac{R_1R_2}{R_1 + R_2} = \\frac{${r1}\\times${r2}}{${r1} + ${r2}} = ${fmt(req)}\\,\\Omega$.`],
      }
    },
  },
  {
    id: 'phy-emf-internal',
    patternId: 'phy-rce-combination',
    typeLabel: 'Terminal potential difference of a cell',
    build: (rng) => {
      const { e, r, R } = pick(rng, [
        { e: 12, r: 1, R: 5 },
        { e: 9, r: 1, R: 2 },
        { e: 6, r: 0.5, R: 2.5 },
        { e: 10, r: 1, R: 4 },
        { e: 24, r: 2, R: 10 },
        { e: 12, r: 0.5, R: 2.5 },
        { e: 6, r: 1, R: 2 },
        { e: 9, r: 0.5, R: 4 },
        { e: 10, r: 0.5, R: 4.5 },
        { e: 12, r: 2, R: 4 },
        { e: 24, r: 1, R: 5 },
        { e: 15, r: 1, R: 4 },
        { e: 8, r: 1, R: 3 },
        { e: 9, r: 0.5, R: 1 },
      ])
      const I = e / (R + r)
      const V = I * R
      return {
        prompt: `A cell of emf $${e}\\,\\text{V}$ and internal resistance $${fmt(r)}\\,\\Omega$ is connected to an external resistance of $${fmt(R)}\\,\\Omega$. The terminal potential difference across the cell is`,
        correct: `$${fmt(V)}\\,\\text{V}$`,
        distractors: [`$${fmt(e)}\\,\\text{V}$`, `$${fmt(V * 2)}\\,\\text{V}$`, `$${fmt(e - V)}\\,\\text{V}$`, `$${fmt(V / 2)}\\,\\text{V}$`],
        hint: 'Current $I = \\varepsilon/(R + r)$; terminal voltage $V = \\varepsilon - Ir = IR$.',
        solution: [
          `$I = \\frac{\\varepsilon}{R + r} = \\frac{${e}}{${fmt(R)} + ${fmt(r)}} = ${fmt(I)}\\,\\text{A}$`,
          `$V = IR = ${fmt(I)}\\times${fmt(R)} = ${fmt(V)}\\,\\text{V}$.`,
        ],
      }
    },
  },
  {
    id: 'phy-bulb-resistance',
    patternId: 'phy-rce-power',
    typeLabel: 'Resistance of a rated bulb',
    build: (rng) => {
      const { v, p, r } = pick(rng, [
        { v: 220, p: 100, r: 484 },
        { v: 220, p: 40, r: 1210 },
        { v: 110, p: 100, r: 121 },
        { v: 110, p: 25, r: 484 },
        { v: 220, p: 25, r: 1936 },
        { v: 200, p: 100, r: 400 },
        { v: 200, p: 50, r: 800 },
        { v: 100, p: 25, r: 400 },
        { v: 240, p: 60, r: 960 },
        { v: 120, p: 60, r: 240 },
        { v: 120, p: 40, r: 360 },
        { v: 220, p: 200, r: 242 },
        { v: 220, p: 50, r: 968 },
      ])
      return {
        prompt: `An electric bulb is rated $${v}\\,\\text{V}$, $${p}\\,\\text{W}$. The resistance of its filament at operating temperature is`,
        correct: `$${fmt(r)}\\,\\Omega$`,
        distractors: [`$${fmt(r / 2)}\\,\\Omega$`, `$${fmt(r * 2)}\\,\\Omega$`, `$${fmt(v / p)}\\,\\Omega$`, `$${fmt(r * 4)}\\,\\Omega$`],
        hint: 'At the rated voltage $P = V^2/R$, so $R = V^2/P$.',
        solution: [`$R = \\frac{V^2}{P} = \\frac{${v}^2}{${p}} = ${fmt(r)}\\,\\Omega$.`],
      }
    },
  },
  {
    id: 'phy-power-resistor',
    patternId: 'phy-rce-power',
    typeLabel: 'Power dissipated in a resistor',
    build: (rng) => {
      const I = pick(rng, [0.5, 1, 2, 3, 4, 5])
      const R = pick(rng, [5, 10, 20, 25, 50, 100])
      const P = I * I * R
      return {
        prompt: `A current of $${fmt(I)}\\,\\text{A}$ flows through a $${R}\\,\\Omega$ resistor. The power dissipated in the resistor is`,
        correct: `$${fmt(P)}\\,\\text{W}$`,
        distractors: [`$${fmt(I * R)}\\,\\text{W}$`, `$${fmt(P / 2)}\\,\\text{W}$`, `$${fmt(P * 2)}\\,\\text{W}$`, `$${fmt(I * R * R)}\\,\\text{W}$`],
        hint: 'Power in a resistor: $P = I^2R = VI = V^2/R$.',
        solution: [`$P = I^2R = (${fmt(I)})^2\\times${R} = ${fmt(P)}\\,\\text{W}$.`],
      }
    },
  },

  // ------------------------------------------------------------ EMI & AC
  {
    id: 'phy-induced-emf',
    patternId: 'phy-emi-induction',
    typeLabel: 'Induced EMF from changing flux',
    build: (rng) => {
      const { N, p1, p2, dt, e } = pick(rng, [
        { N: 100, p1: 0.02, p2: 0.08, dt: 0.1, e: 60 },
        { N: 50, p1: 0.01, p2: 0.05, dt: 0.2, e: 10 },
        { N: 200, p1: 0.1, p2: 0.3, dt: 0.5, e: 80 },
        { N: 10, p1: 0.02, p2: 0.12, dt: 0.2, e: 5 },
        { N: 100, p1: 0.05, p2: 0.15, dt: 0.2, e: 50 },
        { N: 25, p1: 0.01, p2: 0.05, dt: 0.2, e: 5 },
        { N: 50, p1: 0.02, p2: 0.06, dt: 0.1, e: 20 },
        { N: 200, p1: 0.05, p2: 0.15, dt: 0.4, e: 50 },
        { N: 100, p1: 0.01, p2: 0.04, dt: 0.1, e: 30 },
        { N: 20, p1: 0.02, p2: 0.1, dt: 0.4, e: 4 },
        { N: 50, p1: 0.1, p2: 0.4, dt: 0.5, e: 30 },
        { N: 200, p1: 0.02, p2: 0.07, dt: 0.5, e: 20 },
        { N: 80, p1: 0.02, p2: 0.12, dt: 0.5, e: 16 },
        { N: 150, p1: 0.02, p2: 0.12, dt: 0.5, e: 30 },
        { N: 40, p1: 0.03, p2: 0.13, dt: 0.4, e: 10 },
      ])
      return {
        prompt: `The magnetic flux through each turn of a coil of $${N}$ turns changes uniformly from $${fmt(p1)}\\,\\text{Wb}$ to $${fmt(p2)}\\,\\text{Wb}$ in $${fmt(dt)}\\,\\text{s}$. The magnitude of the induced emf in the coil is`,
        correct: `$${e}\\,\\text{V}$`,
        distractors: [`$${fmt(e * 2)}\\,\\text{V}$`, `$${fmt(e / 2)}\\,\\text{V}$`, `$${fmt(N * (p2 - p1))}\\,\\text{V}$`, `$${fmt(e * 4)}\\,\\text{V}$`],
        hint: 'Faraday–Lenz law: $|\\varepsilon| = N\\,\\Delta\\Phi/\\Delta t$; the flux change is per turn.',
        solution: [
          `$|\\varepsilon| = N\\frac{\\Delta\\Phi}{\\Delta t} = ${N}\\times\\frac{${fmt(p2)} - ${fmt(p1)}}{${fmt(dt)}}$`,
          `$|\\varepsilon| = ${e}\\,\\text{V}$.`,
        ],
      }
    },
  },
  {
    id: 'phy-motional-emf',
    patternId: 'phy-emi-induction',
    typeLabel: 'Motional EMF across a moving rod',
    build: (rng) => {
      const B = pick(rng, [0.2, 0.4, 0.5, 0.8, 1, 1.2, 1.5, 2])
      const v = pick(rng, [2, 4, 5, 8, 10, 15, 20])
      const l = pick(rng, [0.1, 0.2, 0.4, 0.5, 1, 1.5, 2])
      const emf = Number((B * v * l).toFixed(4))
      return {
        prompt: `A conducting rod of length $${fmt(l)}\\,\\text{m}$ moves with a speed of $${fmt(v)}\\,\\text{m/s}$ perpendicular to a uniform magnetic field of $${fmt(B)}\\,\\text{T}$. The emf induced across the rod is`,
        correct: `$${fmt(emf)}\\,\\text{V}$`,
        distractors: [
          `$${fmt(emf * 2)}\\,\\text{V}$`,
          `$${fmt(emf / 2)}\\,\\text{V}$`,
          `$${fmt(B * v)}\\,\\text{V}$`,
          `$${fmt(emf * 10)}\\,\\text{V}$`,
        ],
        hint: 'Motional emf: $\\varepsilon = Bvl$ when the rod, the field and the velocity are mutually perpendicular.',
        solution: [`$\\varepsilon = Bvl = ${fmt(B)}\\times${fmt(v)}\\times${fmt(l)} = ${fmt(emf)}\\,\\text{V}$.`],
      }
    },
  },
  {
    id: 'phy-lcr-impedance',
    patternId: 'phy-emi-ac',
    typeLabel: 'Impedance of a series LCR circuit',
    build: (rng) => {
      const { r, xl, xc, z } = pick(rng, [
        { r: 30, xl: 50, xc: 10, z: 50 },
        { r: 6, xl: 12, xc: 4, z: 10 },
        { r: 5, xl: 16, xc: 4, z: 13 },
        { r: 8, xl: 25, xc: 10, z: 17 },
        { r: 9, xl: 18, xc: 6, z: 15 },
        { r: 7, xl: 30, xc: 6, z: 25 },
        { r: 12, xl: 24, xc: 8, z: 20 },
        { r: 24, xl: 44, xc: 12, z: 40 },
        { r: 16, xl: 35, xc: 5, z: 34 },
        { r: 15, xl: 30, xc: 10, z: 25 },
      ])
      const delta = xl - xc
      return {
        prompt: `A series LCR circuit has resistance $${r}\\,\\Omega$, inductive reactance $${xl}\\,\\Omega$ and capacitive reactance $${xc}\\,\\Omega$. The impedance of the circuit is`,
        correct: `$${z}\\,\\Omega$`,
        distractors: [
          `$${fmt(delta)}\\,\\Omega$`,
          `$${fmt(r + delta)}\\,\\Omega$`,
          `$${fmt(z / 2)}\\,\\Omega$`,
          `$${fmt(z * 2)}\\,\\Omega$`,
        ],
        hint: 'Series LCR: $Z = \\sqrt{R^2 + (X_L - X_C)^2}$.',
        solution: [
          `$X_L - X_C = ${xl} - ${xc} = ${delta}\\,\\Omega$`,
          `$Z = \\sqrt{${r}^2 + ${delta}^2} = ${z}\\,\\Omega$.`,
        ],
      }
    },
  },
  {
    id: 'phy-resonance-freq',
    patternId: 'phy-emi-ac',
    typeLabel: 'Resonant angular frequency of an LCR circuit',
    build: (rng) => {
      const { L, C, w } = pick(rng, [
        { L: 1, C: 100, w: 100 },
        { L: 0.5, C: 200, w: 100 },
        { L: 2, C: 50, w: 100 },
        { L: 1, C: 25, w: 200 },
        { L: 4, C: 25, w: 100 },
        { L: 0.1, C: 10, w: 1000 },
        { L: 2, C: 2, w: 500 },
        { L: 0.5, C: 2, w: 1000 },
        { L: 0.8, C: 0.2, w: 2500 },
        { L: 2, C: 8, w: 250 },
        { L: 5, C: 20, w: 100 },
        { L: 0.2, C: 5, w: 1000 },
        { L: 1.25, C: 20, w: 200 },
        { L: 0.5, C: 0.5, w: 2000 },
        { L: 2, C: 0.5, w: 1000 },
        { L: 0.02, C: 0.5, w: 10000 },
      ])
      return {
        prompt: `A series LCR circuit is in resonance with inductance $${fmt(L)}\\,\\text{H}$ and capacitance $${fmt(C)}\\,\\mu\\text{F}$. The resonant angular frequency of the circuit is`,
        correct: `$${w}\\,\\text{rad/s}$`,
        distractors: [`$${fmt(w * 2)}\\,\\text{rad/s}$`, `$${fmt(w / 2)}\\,\\text{rad/s}$`, `$${fmt(w * 10)}\\,\\text{rad/s}$`, `$${fmt(w / 10)}\\,\\text{rad/s}$`],
        hint: 'Resonance: $X_L = X_C \\Rightarrow \\omega_0 = 1/\\sqrt{LC}$; convert $\\mu$F to farads (10⁻⁶ F).',
        solution: [`$\\omega_0 = \\frac{1}{\\sqrt{LC}} = \\frac{1}{\\sqrt{${fmt(L)}\\times${fmt(C)}\\times10^{-6}}} = ${w}\\,\\text{rad/s}$.`],
      }
    },
  },
]
