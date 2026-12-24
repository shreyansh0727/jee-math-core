import type { QuestionTemplate, RNG } from '../../types'
import { pick, shuffle } from '../questions'

const fmt = (value: number): string => String(Number(value.toFixed(3)))
const fmt2 = (value: number): string => String(Number(value.toFixed(2)))
const opt = (name: string, tex: string): string => `${name} ($${tex}$)`
const signed = (n: number): string => (n > 0 ? `+${n}` : `${n}`)
const money = (n: number): string => `$${n.toFixed(2)}\\,\\text{V}$`

function others(rng: RNG, pool: string[], exclude: string[], count = 3): string[] {
  const seen = new Set(exclude)
  const out: string[] = []
  for (const item of shuffle(pool, rng)) {
    if (seen.has(item)) continue
    seen.add(item)
    out.push(item)
    if (out.length === count) break
  }
  return out
}

// ------------------------------------------------------------ shared preset pools
const cannizzaroCorrect = [
  { name: 'Methanal', tex: '\\mathrm{HCHO}', key: 'methanal' },
  { name: 'Benzaldehyde', tex: '\\mathrm{C_6H_5CHO}', key: 'benzaldehyde' },
  { name: '2,2-Dimethylpropanal', tex: '\\mathrm{(CH_3)_3CCHO}', key: '2,2-dimethylpropanal' },
  { name: 'Trichloroacetaldehyde', tex: '\\mathrm{CCl_3CHO}', key: 'trichloroacetaldehyde' },
]
const cannizzaroWrong = [
  opt('Ethanal', '\\mathrm{CH_3CHO}'),
  opt('Propanone', '\\mathrm{CH_3COCH_3}'),
  opt('Propanal', '\\mathrm{CH_3CH_2CHO}'),
  opt('Butanal', '\\mathrm{CH_3CH_2CH_2CHO}'),
  opt('Butan-2-one', '\\mathrm{CH_3COCH_2CH_3}'),
]

const aldolPresets = [
  { name: 'ethanal', tex: '\\mathrm{CH_3CHO}', aldol: '3-hydroxybutanal', enal: 'but-2-enal' },
  { name: 'propanal', tex: '\\mathrm{CH_3CH_2CHO}', aldol: '3-hydroxy-2-methylpentanal', enal: '2-methylpent-2-enal' },
  { name: 'propanone', tex: '\\mathrm{CH_3COCH_3}', aldol: '4-hydroxy-4-methylpentan-2-one', enal: '4-methylpent-3-en-2-one' },
  { name: 'butanal', tex: '\\mathrm{CH_3CH_2CH_2CHO}', aldol: '3-hydroxy-2-ethylhexanal', enal: '2-ethylhex-2-enal' },
]

const iodoformCorrect = [
  opt('Ethanal', '\\mathrm{CH_3CHO}'),
  opt('Ethanol', '\\mathrm{CH_3CH_2OH}'),
  opt('Propan-2-ol', '\\mathrm{CH_3CH(OH)CH_3}'),
  opt('Propanone', '\\mathrm{CH_3COCH_3}'),
  opt('Butan-2-one', '\\mathrm{CH_3COCH_2CH_3}'),
  opt('Butan-2-ol', '\\mathrm{CH_3CH(OH)CH_2CH_3}'),
]
const iodoformWrong = [
  opt('Methanal', '\\mathrm{HCHO}'),
  opt('Methanol', '\\mathrm{CH_3OH}'),
  opt('Propan-1-ol', '\\mathrm{CH_3CH_2CH_2OH}'),
  opt('Benzaldehyde', '\\mathrm{C_6H_5CHO}'),
  opt('Ethanoic acid', '\\mathrm{CH_3COOH}'),
]

const tollensCorrect = [
  opt('Ethanal', '\\mathrm{CH_3CHO}'),
  opt('Propanal', '\\mathrm{CH_3CH_2CHO}'),
  opt('Methanal', '\\mathrm{HCHO}'),
  opt('Butanal', '\\mathrm{CH_3CH_2CH_2CHO}'),
  opt('Benzaldehyde', '\\mathrm{C_6H_5CHO}'),
]
const tollensWrong = [
  opt('Propanone', '\\mathrm{CH_3COCH_3}'),
  opt('Acetophenone', '\\mathrm{C_6H_5COCH_3}'),
  opt('Ethanol', '\\mathrm{CH_3CH_2OH}'),
  opt('Propan-2-ol', '\\mathrm{CH_3CH(OH)CH_3}'),
  opt('Benzoic acid', '\\mathrm{C_6H_5COOH}'),
]

const fehlingCorrect = [
  opt('Ethanal', '\\mathrm{CH_3CHO}'),
  opt('Propanal', '\\mathrm{CH_3CH_2CHO}'),
  opt('Methanal', '\\mathrm{HCHO}'),
  opt('Butanal', '\\mathrm{CH_3CH_2CH_2CHO}'),
]
const fehlingWrong = [
  opt('Benzaldehyde', '\\mathrm{C_6H_5CHO}'),
  opt('Propanone', '\\mathrm{CH_3COCH_3}'),
  opt('Acetophenone', '\\mathrm{C_6H_5COCH_3}'),
  opt('Ethanol', '\\mathrm{CH_3CH_2OH}'),
  opt('Benzoic acid', '\\mathrm{C_6H_5COOH}'),
]

const coordNamePresets = [
  {
    formula: '\\left[\\mathrm{Co(NH_3)_6}\\right]\\mathrm{Cl_3}',
    correct: 'Hexaamminecobalt(III) chloride',
    wrong: ['Hexaamminecobalt(II) chloride', 'Hexaamminecobaltate(III) chloride', 'Triamminecobalt(III) chloride'],
    explanation:
      'Six NH3 ligands → hexaammine; three Cl⁻ balance [Co(NH3)6]3+, so Co is +3; a cationic complex keeps the metal name cobalt(III).',
  },
  {
    formula: '\\mathrm{K_4}\\left[\\mathrm{Fe(CN)_6}\\right]',
    correct: 'Potassium hexacyanidoferrate(II)',
    wrong: ['Potassium hexacyanidoferrate(III)', 'Potassium hexacyanidoiron(II)', 'Potassium tetracyanidoferrate(II)'],
    explanation:
      'The ion is [Fe(CN)6]4−: x + 6(−1) = −4 gives Fe(II); six cyanido ligands → hexacyanido; an anionic complex → ferrate.',
  },
  {
    formula: '\\left[\\mathrm{Ni(CO)_4}\\right]',
    correct: 'Tetracarbonylnickel(0)',
    wrong: ['Tetracarbonylnickel(II)', 'Tetracarbonylnickelate(0)', 'Tetracarbonylnickel(IV)'],
    explanation:
      'CO is a neutral ligand, so Ni is in oxidation state 0; four CO → tetracarbonyl; a neutral complex keeps the name nickel(0).',
  },
  {
    formula: '\\left[\\mathrm{Pt(NH_3)_2Cl_2}\\right]',
    correct: 'Diamminedichloridoplatinum(II)',
    wrong: ['Diamminedichloridoplatinum(IV)', 'Dichloridodiammineplatinum(II)', 'Diamminedichloroplatinate(II)'],
    explanation:
      'Two NH3 and two Cl− → diammine and dichlorido (alphabetically: ammine before chlorido); x + 2(−1) = 0 gives Pt(II); neutral complex → platinum(II).',
  },
  {
    formula: '\\mathrm{K_3}\\left[\\mathrm{Fe(CN)_6}\\right]',
    correct: 'Potassium hexacyanidoferrate(III)',
    wrong: ['Potassium hexacyanidoferrate(II)', 'Potassium hexacyanidoiron(III)', 'Potassium hexacyanidoferrate(VI)'],
    explanation:
      'The ion is [Fe(CN)6]3−: x + 6(−1) = −3 gives Fe(III); an anionic complex → ferrate; six CN− → hexacyanido.',
  },
  {
    formula: '\\left[\\mathrm{Cu(NH_3)_4}\\right]\\mathrm{SO_4}',
    correct: 'Tetraamminecopper(II) sulphate',
    wrong: ['Tetraamminecopper(I) sulphate', 'Tetraamminecuprate(II) sulphate', 'Tetraamminecopper(II) sulphide'],
    explanation:
      'SO4²⁻ balances [Cu(NH3)4]2+, so Cu is +2; four NH3 → tetraammine; cationic complex → copper(II) sulphate.',
  },
  {
    formula: '\\left[\\mathrm{Cr(H_2O)_6}\\right]\\mathrm{Cl_3}',
    correct: 'Hexaaquachromium(III) chloride',
    wrong: ['Hexaaquachromium(II) chloride', 'Hexaaquachromate(III) chloride', 'Hexaaquachromium(III) chlorate'],
    explanation:
      'Three Cl⁻ balance [Cr(H2O)6]3+, so Cr is +3; six aqua ligands → hexaaqua; cationic complex → chromium(III) chloride.',
  },
  {
    formula: '\\mathrm{Na_2}\\left[\\mathrm{Ni(CN)_4}\\right]',
    correct: 'Sodium tetracyanidonickelate(II)',
    wrong: ['Sodium tetracyanidonickel(II)', 'Sodium tetracyanidonickelate(0)', 'Sodium tetracyanidonickelate(IV)'],
    explanation:
      'The ion is [Ni(CN)4]2−: x + 4(−1) = −2 gives Ni(II); four CN− → tetracyanido; an anionic complex → nickelate(II).',
  },
]

const oxstatePresets = [
  { metal: 'cobalt', formula: '\\left[\\mathrm{Co(NH_3)_6}\\right]^{3+}', charge: 3, ligandCharge: 0 },
  { metal: 'iron', formula: '\\left[\\mathrm{Fe(CN)_6}\\right]^{3-}', charge: -3, ligandCharge: -6 },
  { metal: 'iron', formula: '\\left[\\mathrm{Fe(CN)_6}\\right]^{4-}', charge: -4, ligandCharge: -6 },
  { metal: 'nickel', formula: '\\left[\\mathrm{Ni(CO)_4}\\right]', charge: 0, ligandCharge: 0 },
  { metal: 'platinum', formula: '\\left[\\mathrm{Pt(NH_3)_2Cl_2}\\right]', charge: 0, ligandCharge: -2 },
  { metal: 'chromium', formula: '\\left[\\mathrm{Cr(H_2O)_6}\\right]^{3+}', charge: 3, ligandCharge: 0 },
  { metal: 'copper', formula: '\\left[\\mathrm{Cu(CN)_4}\\right]^{3-}', charge: -3, ligandCharge: -4 },
  { metal: 'manganese', formula: '\\left[\\mathrm{Mn(CN)_6}\\right]^{4-}', charge: -4, ligandCharge: -6 },
  { metal: 'platinum', formula: '\\left[\\mathrm{PtCl_6}\\right]^{2-}', charge: -2, ligandCharge: -6 },
  { metal: 'cobalt', formula: '\\left[\\mathrm{Co(NH_3)_5Cl}\\right]^{2+}', charge: 2, ligandCharge: -1 },
]

const isomerCountPresets = [
  { complex: '\\left[\\mathrm{Co(NH_3)_4Cl_2}\\right]^{+}', count: 2, note: 'MA4B2 octahedral gives cis and trans isomers' },
  { complex: '\\left[\\mathrm{Co(NH_3)_3Cl_3}\\right]', count: 2, note: 'MA3B3 octahedral gives facial (fac) and meridional (mer) isomers' },
  { complex: '\\left[\\mathrm{Pt(NH_3)_2Cl_2}\\right]', count: 2, note: 'square planar MA2B2 gives cis and trans isomers' },
  { complex: '\\left[\\mathrm{Co(en)_3}\\right]^{3+}', count: 1, note: 'three bidentate en ligands give only one geometrical arrangement (the d,l pair is optical isomerism)' },
  { complex: '\\left[\\mathrm{Ni(CO)_4}\\right]', count: 1, note: 'tetrahedral geometry with four identical ligands has no geometrical isomers' },
  { complex: '\\left[\\mathrm{Co(en)_2Cl_2}\\right]^{+}', count: 2, note: 'octahedral bis-chelate gives cis and trans isomers' },
  { complex: '\\left[\\mathrm{Pt(NH_3)_2Cl_4}\\right]', count: 2, note: 'octahedral MA2B4 gives cis and trans isomers' },
  { complex: '\\left[\\mathrm{Cr(NH_3)_6}\\right]^{3+}', count: 1, note: 'six identical ligands give a single arrangement' },
]

const opticalCorrect = [
  { tex: '\\left[\\mathrm{Co(en)_3}\\right]^{3+}', reason: 'tris-chelate [M(en)3] has no plane of symmetry and exists as d and l forms' },
  { tex: '\\text{cis-}\\left[\\mathrm{Co(en)_2Cl_2}\\right]^{+}', reason: 'the cis form of [M(en)2Cl2] is chiral, while the trans form has a plane of symmetry' },
  { tex: '\\text{cis-}\\left[\\mathrm{Co(en)_2(NH_3)_2}\\right]^{3+}', reason: 'the cis form of [M(en)2(NH3)2] is chiral; the trans form is not' },
  { tex: '\\text{cis-}\\left[\\mathrm{Cr(en)_2Cl_2}\\right]^{+}', reason: 'cis-[Cr(en)2Cl2]+ is chiral, like its Co(III) analogue' },
]
const opticalWrong = [
  '\\text{trans-}\\left[\\mathrm{Co(en)_2Cl_2}\\right]^{+}',
  '\\left[\\mathrm{Co(NH_3)_4Cl_2}\\right]^{+}',
  '\\left[\\mathrm{Pt(NH_3)_2Cl_2}\\right]',
  '\\left[\\mathrm{Ni(CO)_4}\\right]',
  '\\left[\\mathrm{Co(NH_3)_6}\\right]^{3+}',
  '\\left[\\mathrm{Co(NH_3)_3Cl_3}\\right]',
]

const muPresets = [
  { complex: '\\left[\\mathrm{Fe(CN)_6}\\right]^{3-}', d: '3d^5', spin: 'low spin (strong field CN⁻)', n: 1 },
  { complex: '\\left[\\mathrm{Fe(CN)_6}\\right]^{4-}', d: '3d^6', spin: 'low spin (strong field CN⁻)', n: 0 },
  { complex: '\\left[\\mathrm{Fe(H_2O)_6}\\right]^{2+}', d: '3d^6', spin: 'high spin (weak field H₂O)', n: 4 },
  { complex: '\\left[\\mathrm{Fe(H_2O)_6}\\right]^{3+}', d: '3d^5', spin: 'high spin (weak field H₂O)', n: 5 },
  { complex: '\\left[\\mathrm{CoF_6}\\right]^{3-}', d: '3d^6', spin: 'high spin (weak field F⁻)', n: 4 },
  { complex: '\\left[\\mathrm{Co(NH_3)_6}\\right]^{3+}', d: '3d^6', spin: 'low spin (NH₃ on Co(III))', n: 0 },
  { complex: '\\left[\\mathrm{Cr(H_2O)_6}\\right]^{3+}', d: '3d^3', spin: 'three unpaired regardless of field', n: 3 },
  { complex: '\\left[\\mathrm{Ni(H_2O)_6}\\right]^{2+}', d: '3d^8', spin: 'high spin (weak field H₂O)', n: 2 },
  { complex: '\\left[\\mathrm{Mn(H_2O)_6}\\right]^{2+}', d: '3d^5', spin: 'high spin (weak field H₂O)', n: 5 },
  { complex: '\\left[\\mathrm{Cu(H_2O)_6}\\right]^{2+}', d: '3d^9', spin: 'one unpaired electron (d⁹)', n: 1 },
  { complex: '\\left[\\mathrm{Ni(CN)_4}\\right]^{2-}', d: '3d^8', spin: 'square planar, all paired (strong field CN⁻)', n: 0 },
]

const muLabel = (n: number): string => {
  if (n === 0) return '$0\\,\\text{BM}$'
  return `$${Math.sqrt(n * (n + 2)).toFixed(2)}\\,\\text{BM}$`
}

const eanPresets = [
  { complex: '\\left[\\mathrm{Co(NH_3)_6}\\right]^{3+}', metal: 'cobalt', Z: 27, ox: 3, cn: 6 },
  { complex: '\\left[\\mathrm{Fe(CN)_6}\\right]^{4-}', metal: 'iron', Z: 26, ox: 2, cn: 6 },
  { complex: '\\left[\\mathrm{Fe(CN)_6}\\right]^{3-}', metal: 'iron', Z: 26, ox: 3, cn: 6 },
  { complex: '\\left[\\mathrm{Ni(CO)_4}\\right]', metal: 'nickel', Z: 28, ox: 0, cn: 4 },
  { complex: '\\left[\\mathrm{Cr(CO)_6}\\right]', metal: 'chromium', Z: 24, ox: 0, cn: 6 },
  { complex: '\\left[\\mathrm{Co(NH_3)_6}\\right]^{2+}', metal: 'cobalt', Z: 27, ox: 2, cn: 6 },
  { complex: '\\left[\\mathrm{Fe(H_2O)_6}\\right]^{2+}', metal: 'iron', Z: 26, ox: 2, cn: 6 },
  { complex: '\\left[\\mathrm{Ni(NH_3)_6}\\right]^{2+}', metal: 'nickel', Z: 28, ox: 2, cn: 6 },
]

const emfPairs = [
  { a: '\\mathrm{Zn^{2+}/Zn}', aE: -0.76, b: '\\mathrm{Cu^{2+}/Cu}', bE: 0.34 },
  { a: '\\mathrm{Ag^+/Ag}', aE: 0.8, b: '\\mathrm{Zn^{2+}/Zn}', bE: -0.76 },
  { a: '\\mathrm{Fe^{3+}/Fe^{2+}}', aE: 0.77, b: '\\mathrm{I_2/I^-}', bE: 0.54 },
  { a: '\\mathrm{Cu^{2+}/Cu}', aE: 0.34, b: '\\mathrm{Sn^{2+}/Sn}', bE: -0.14 },
  { a: '\\mathrm{Ag^+/Ag}', aE: 0.8, b: '\\mathrm{Ni^{2+}/Ni}', bE: -0.25 },
  { a: '\\mathrm{Mg^{2+}/Mg}', aE: -2.36, b: '\\mathrm{Cu^{2+}/Cu}', bE: 0.34 },
  { a: '\\mathrm{Fe^{2+}/Fe}', aE: -0.44, b: '\\mathrm{Cu^{2+}/Cu}', bE: 0.34 },
  { a: '\\mathrm{Zn^{2+}/Zn}', aE: -0.76, b: '\\mathrm{Fe^{3+}/Fe^{2+}}', bE: 0.77 },
  { a: '\\mathrm{Br_2/Br^-}', aE: 1.07, b: '\\mathrm{Cu^{2+}/Cu}', bE: 0.34 },
  { a: '\\mathrm{Ag^+/Ag}', aE: 0.8, b: '\\mathrm{Fe^{3+}/Fe^{2+}}', bE: 0.77 },
]

const nernstPresets = [
  { E0: 1.1, n: 2, logQ: 2, q: '100' },
  { E0: 0.34, n: 2, logQ: 2, q: '100' },
  { E0: 0.8, n: 1, logQ: 3, q: '1000' },
  { E0: 0.77, n: 1, logQ: 1, q: '10' },
  { E0: 1.1, n: 2, logQ: -2, q: '0.01' },
  { E0: 1.1, n: 2, logQ: -1, q: '0.1' },
  { E0: 0.34, n: 2, logQ: -2, q: '0.01' },
  { E0: 0.8, n: 1, logQ: -2, q: '0.01' },
  { E0: 0.77, n: 1, logQ: -3, q: '0.001' },
  { E0: 1.1, n: 2, logQ: 4, q: '10000' },
]

const faradayMassPresets = [
  { metal: 'silver', salt: '\\mathrm{AgNO_3}', M: 108, n: 1, I: 1, t: 9650 },
  { metal: 'copper', salt: '\\mathrm{CuSO_4}', M: 63.5, n: 2, I: 10, t: 1930 },
  { metal: 'aluminium', salt: '\\mathrm{AlCl_3}', M: 27, n: 3, I: 3, t: 9650 },
  { metal: 'sodium', salt: '\\mathrm{NaCl}', M: 23, n: 1, I: 2, t: 4825 },
  { metal: 'iron', salt: '\\mathrm{FeCl_3}', M: 56, n: 3, I: 3, t: 9650 },
  { metal: 'nickel', salt: '\\mathrm{NiSO_4}', M: 58.7, n: 2, I: 4, t: 4825 },
  { metal: 'silver', salt: '\\mathrm{AgNO_3}', M: 108, n: 1, I: 5, t: 3860 },
  { metal: 'copper', salt: '\\mathrm{CuSO_4}', M: 63.5, n: 2, I: 5, t: 1930 },
]

const faradayNfactorPresets = [
  { species: '\\mathrm{MnO_4^-}', product: '\\mathrm{Mn^{2+}}', n: 5, eq: '\\mathrm{MnO_4^-} + 8\\mathrm{H^+} + 5e^- \\rightarrow \\mathrm{Mn^{2+}} + 4\\mathrm{H_2O}' },
  { species: '\\mathrm{MnO_4^-}', product: '\\mathrm{MnO_2}', n: 3, eq: '\\mathrm{MnO_4^-} + 4\\mathrm{H^+} + 3e^- \\rightarrow \\mathrm{MnO_2} + 2\\mathrm{H_2O}' },
  { species: '\\mathrm{MnO_4^-}', product: '\\mathrm{MnO_4^{2-}}', n: 1, eq: '\\mathrm{MnO_4^-} + e^- \\rightarrow \\mathrm{MnO_4^{2-}}' },
  { species: '\\mathrm{Cr_2O_7^{2-}}', product: '\\mathrm{Cr^{3+}}', n: 6, eq: '\\mathrm{Cr_2O_7^{2-}} + 14\\mathrm{H^+} + 6e^- \\rightarrow 2\\mathrm{Cr^{3+}} + 7\\mathrm{H_2O}' },
  { species: '\\mathrm{Cu^{2+}}', product: '\\mathrm{Cu}', n: 2, eq: '\\mathrm{Cu^{2+}} + 2e^- \\rightarrow \\mathrm{Cu}' },
  { species: '\\mathrm{Al^{3+}}', product: '\\mathrm{Al}', n: 3, eq: '\\mathrm{Al^{3+}} + 3e^- \\rightarrow \\mathrm{Al}' },
  { species: '\\mathrm{Fe^{3+}}', product: '\\mathrm{Fe^{2+}}', n: 1, eq: '\\mathrm{Fe^{3+}} + e^- \\rightarrow \\mathrm{Fe^{2+}}' },
  { species: '\\mathrm{O_2}', product: '\\mathrm{H_2O}', n: 4, eq: '\\mathrm{O_2} + 4\\mathrm{H^+} + 4e^- \\rightarrow 2\\mathrm{H_2O}' },
  { species: '\\mathrm{Ag^+}', product: '\\mathrm{Ag}', n: 1, eq: '\\mathrm{Ag^+} + e^- \\rightarrow \\mathrm{Ag}' },
  { species: '\\mathrm{H_2O}', product: '\\mathrm{H_2}', n: 1, eq: '2\\mathrm{H_2O} + 2e^- \\rightarrow \\mathrm{H_2} + 2\\mathrm{OH^-}' },
]

const hxPresets = [
  {
    alkene: 'propene',
    formula: '\\mathrm{CH_3CH{=}CH_2}',
    reagent: 'HBr',
    major: '2-bromopropane',
    wrong: ['1-bromopropane', '1,2-dibromopropane', 'propane'],
    rule: 'Markovnikov: H adds to the terminal carbon (more H), Br to the middle carbon.',
  },
  {
    alkene: 'propene',
    formula: '\\mathrm{CH_3CH{=}CH_2}',
    reagent: 'HCl',
    major: '2-chloropropane',
    wrong: ['1-chloropropane', '1,2-dichloropropane', 'propane'],
    rule: 'Markovnikov: H adds to the terminal carbon (more H), Cl to the middle carbon.',
  },
  {
    alkene: '2-methylpropene',
    formula: '\\mathrm{(CH_3)_2C{=}CH_2}',
    reagent: 'HBr',
    major: '2-bromo-2-methylpropane',
    wrong: ['1-bromo-2-methylpropane', '2-bromobutane', '1,2-dibromo-2-methylpropane'],
    rule: 'Markovnikov: H adds to the terminal CH2, Br to the tertiary carbon.',
  },
  {
    alkene: '2-methylpropene',
    formula: '\\mathrm{(CH_3)_2C{=}CH_2}',
    reagent: 'HCl',
    major: '2-chloro-2-methylpropane',
    wrong: ['1-chloro-2-methylpropane', '2-chlorobutane', '1,2-dichloro-2-methylpropane'],
    rule: 'Markovnikov: H adds to the terminal CH2, Cl to the tertiary carbon.',
  },
  {
    alkene: 'but-1-ene',
    formula: '\\mathrm{CH_3CH_2CH{=}CH_2}',
    reagent: 'HBr',
    major: '2-bromobutane',
    wrong: ['1-bromobutane', '1,2-dibromobutane', 'butan-2-ol'],
    rule: 'Markovnikov: H adds to the terminal CH2, Br to the secondary carbon.',
  },
  {
    alkene: 'but-2-ene',
    formula: '\\mathrm{CH_3CH{=}CHCH_3}',
    reagent: 'HBr',
    major: '2-bromobutane',
    wrong: ['1-bromobutane', '2,3-dibromobutane', 'butan-1-ol'],
    rule: 'Both alkene carbons are equivalent, so Markovnikov gives 2-bromobutane.',
  },
  {
    alkene: '3-methylbut-1-ene',
    formula: '\\mathrm{CH_2{=}CHCH(CH_3)CH_3}',
    reagent: 'HBr',
    major: '2-bromo-3-methylbutane',
    wrong: ['1-bromo-3-methylbutane', '2-bromo-2-methylbutane', '1-bromo-2-methylbutane'],
    rule: 'Markovnikov: H adds to the terminal CH2, Br to the secondary carbon next to the branch.',
  },
  {
    alkene: '2-methylbut-2-ene',
    formula: '\\mathrm{(CH_3)_2C{=}CHCH_3}',
    reagent: 'HBr',
    major: '2-bromo-2-methylbutane',
    wrong: ['2-bromo-3-methylbutane', '1-bromo-2-methylbutane', '2-methylbutan-2-ol'],
    rule: 'Markovnikov: H adds to the CH carbon (it already has more H), Br to the tertiary carbon.',
  },
  {
    alkene: 'pent-1-ene',
    formula: '\\mathrm{CH_3CH_2CH_2CH{=}CH_2}',
    reagent: 'HCl',
    major: '2-chloropentane',
    wrong: ['1-chloropentane', '3-chloropentane', 'pentan-2-ol'],
    rule: 'Markovnikov: H adds to the terminal CH2, Cl to the secondary carbon.',
  },
  {
    alkene: '2-methylpropene',
    formula: '\\mathrm{(CH_3)_2C{=}CH_2}',
    reagent: 'HBr in the presence of peroxide',
    major: '1-bromo-2-methylpropane',
    wrong: ['2-bromo-2-methylpropane', '1-bromobutane', '1,2-dibromo-2-methylpropane'],
    rule: 'Peroxide effect (radical mechanism): Br adds to the less substituted terminal carbon — anti-Markovnikov.',
  },
]

const ozonolysisPresets = [
  {
    alkene: 'propene',
    formula: '\\mathrm{CH_3CH{=}CH_2}',
    products: 'ethanal and methanal',
    wrong: ['propanal and methanal', 'two molecules of ethanal', 'propanoic acid and methanoic acid'],
  },
  {
    alkene: 'but-1-ene',
    formula: '\\mathrm{CH_3CH_2CH{=}CH_2}',
    products: 'propanal and methanal',
    wrong: ['two molecules of ethanal', 'butanal and methanal', 'propan-2-one and methanal'],
  },
  {
    alkene: 'but-2-ene',
    formula: '\\mathrm{CH_3CH{=}CHCH_3}',
    products: 'two molecules of ethanal',
    wrong: ['two molecules of propanal', 'ethanal and propanal', 'butanal only'],
  },
  {
    alkene: '2-methylpropene',
    formula: '\\mathrm{(CH_3)_2C{=}CH_2}',
    products: 'propanone and methanal',
    wrong: ['ethanal and methanal', 'propanal and methanal', '2-methylpropanal only'],
  },
  {
    alkene: '2-methylbut-2-ene',
    formula: '\\mathrm{(CH_3)_2C{=}CHCH_3}',
    products: 'propanone and ethanal',
    wrong: ['propanone and methanal', 'two molecules of ethanal', '2-methylbutanal only'],
  },
  {
    alkene: 'pent-2-ene',
    formula: '\\mathrm{CH_3CH{=}CHCH_2CH_3}',
    products: 'ethanal and propanal',
    wrong: ['methanal and butanal', 'two molecules of propanal', 'pentan-2-one and methanal'],
  },
  {
    alkene: '2,3-dimethylbut-2-ene',
    formula: '\\mathrm{(CH_3)_2C{=}C(CH_3)_2}',
    products: 'two molecules of propanone',
    wrong: ['two molecules of ethanal', 'propanone and ethanal', '2,3-dimethylbutane-2,3-diol'],
  },
  {
    alkene: 'ethene',
    formula: '\\mathrm{CH_2{=}CH_2}',
    products: 'two molecules of methanal',
    wrong: ['two molecules of ethanal', 'methanal and ethanal', 'ethanol only'],
  },
]

const metaDirectors = ['\\mathrm{NO_2}', '\\mathrm{COOH}', '\\mathrm{CHO}', '\\mathrm{CN}', '\\mathrm{SO_3H}', '\\mathrm{CF_3}']
const orthoParaDirectors = ['\\mathrm{OH}', '\\mathrm{NH_2}', '\\mathrm{CH_3}', '\\mathrm{OCH_3}', '\\mathrm{Cl}', '\\mathrm{C_2H_5}']

const isomerCountItems = [
  { subject: 'the number of structural isomers of $\\mathrm{C_4H_{10}}$', n: 2, note: 'n-butane and 2-methylpropane → 2' },
  { subject: 'the number of structural isomers of $\\mathrm{C_5H_{12}}$', n: 3, note: 'n-pentane, 2-methylbutane and 2,2-dimethylpropane → 3' },
  { subject: 'the number of structural isomers of $\\mathrm{C_6H_{14}}$', n: 5, note: 'n-hexane, 2-methylpentane, 3-methylpentane, 2,2-dimethylbutane and 2,3-dimethylbutane → 5' },
  { subject: 'the number of acyclic alkene isomers of $\\mathrm{C_4H_8}$', n: 3, note: 'but-1-ene, but-2-ene and 2-methylpropene → 3' },
  { subject: 'the number of acyclic alkene isomers of $\\mathrm{C_5H_{10}}$', n: 5, note: 'pent-1-ene, pent-2-ene, 2-methylbut-1-ene, 3-methylbut-1-ene and 2-methylbut-2-ene → 5' },
  { subject: 'the number of acyclic alkene isomers of $\\mathrm{C_3H_6}$', n: 1, note: 'only propene → 1' },
  { subject: 'the number of monochloro derivatives of propane', n: 2, note: '1-chloropropane and 2-chloropropane → 2' },
  { subject: 'the number of monochloro derivatives of butane', n: 2, note: '1-chlorobutane and 2-chlorobutane → 2' },
  { subject: 'the number of monochloro derivatives of 2-methylpropane', n: 2, note: '1-chloro-2-methylpropane and 2-chloro-2-methylpropane → 2' },
  { subject: 'the number of monochloro derivatives of 2-methylbutane', n: 4, note: '1-chloro-2-methylbutane, 2-chloro-2-methylbutane, 2-chloro-3-methylbutane and 1-chloro-3-methylbutane → 4' },
  { subject: 'the number of monochloro derivatives of pentane', n: 3, note: '1-, 2- and 3-chloropentane → 3' },
  { subject: 'the number of monochloro derivatives of 2,2-dimethylpropane', n: 1, note: 'only 1-chloro-2,2-dimethylpropane → 1' },
]

const amphotericOxides = ['\\mathrm{Al_2O_3}', '\\mathrm{ZnO}', '\\mathrm{BeO}', '\\mathrm{SnO_2}']
const nonAmphotericOxides = ['\\mathrm{Na_2O}', '\\mathrm{MgO}', '\\mathrm{CaO}', '\\mathrm{CO_2}', '\\mathrm{SO_2}', '\\mathrm{CO}']

const oxoacidSets = [
  {
    acids: ['\\mathrm{HClO_4}', '\\mathrm{HClO_3}', '\\mathrm{HClO_2}', '\\mathrm{HClO}'],
    correct: '\\mathrm{HClO_4}',
    reason: 'more oxygen atoms on the central Cl stabilise the conjugate base → HClO4 (perchloric acid) is the strongest.',
  },
  {
    acids: ['\\mathrm{HF}', '\\mathrm{HCl}', '\\mathrm{HBr}', '\\mathrm{HI}'],
    correct: '\\mathrm{HI}',
    reason: 'the H–I bond is the weakest (largest halogen atom), so HI is the strongest hydrohalic acid.',
  },
  {
    acids: ['\\mathrm{HClO_4}', '\\mathrm{H_2SO_4}', '\\mathrm{HNO_3}', '\\mathrm{H_3PO_4}'],
    correct: '\\mathrm{HClO_4}',
    reason: 'HClO4 has the most oxygen atoms on the central atom and Cl is in its highest oxidation state (+7).',
  },
  {
    acids: ['\\mathrm{HNO_3}', '\\mathrm{H_3PO_4}', '\\mathrm{H_3AsO_4}', '\\mathrm{H_3SbO_4}'],
    correct: '\\mathrm{HNO_3}',
    reason: 'acid strength falls down the group as the central atom becomes larger: HNO3 > H3PO4 > H3AsO4 > H3SbO4.',
  },
  {
    acids: ['\\mathrm{HBrO}', '\\mathrm{HBrO_2}', '\\mathrm{HBrO_3}', '\\mathrm{HBrO_4}'],
    correct: '\\mathrm{HBrO_4}',
    reason: 'more terminal oxygen atoms increase acidity: HBrO < HBrO2 < HBrO3 < HBrO4.',
  },
]

const carbocationPresets = [
  { ask: 'most', correct: '(\\mathrm{CH_3})_3\\mathrm{C^+}', options: ['(\\mathrm{CH_3})_3\\mathrm{C^+}', '(\\mathrm{CH_3})_2\\mathrm{CH^+}', '\\mathrm{CH_3CH_2^+}', '\\mathrm{CH_3^+}'] },
  { ask: 'most', correct: '\\mathrm{C_6H_5CH_2^+}', options: ['\\mathrm{C_6H_5CH_2^+}', '\\mathrm{CH_3CH_2^+}', '\\mathrm{CH_2{=}CH^+}', '\\mathrm{CH_3^+}'] },
  { ask: 'most', correct: '\\mathrm{CH_2{=}CH{-}CH_2^+}', options: ['\\mathrm{CH_2{=}CH{-}CH_2^+}', '\\mathrm{CH_3CH_2^+}', '\\mathrm{CH_2{=}CH^+}', '\\mathrm{CH_3^+}'] },
  { ask: 'least', correct: '\\mathrm{CH_3^+}', options: ['(\\mathrm{CH_3})_3\\mathrm{C^+}', '(\\mathrm{CH_3})_2\\mathrm{CH^+}', '\\mathrm{CH_3CH_2^+}', '\\mathrm{CH_3^+}'] },
  { ask: 'least', correct: '\\mathrm{CH_2{=}CH^+}', options: ['\\mathrm{CH_2{=}CH{-}CH_2^+}', '\\mathrm{CH_3CH_2^+}', '\\mathrm{CH_2{=}CH^+}', '\\mathrm{CH_3^+}'] },
  { ask: 'most', correct: '(\\mathrm{CH_3})_2\\mathrm{CH^+}', options: ['(\\mathrm{CH_3})_2\\mathrm{CH^+}', '\\mathrm{CH_3CH_2^+}', '\\mathrm{CH_3^+}', '\\mathrm{CH_2{=}CH^+}'] },
  { ask: 'most', correct: '(\\mathrm{CH_3})_3\\mathrm{C^+}', options: ['(\\mathrm{CH_3})_3\\mathrm{C^+}', '(\\mathrm{CH_3})_2\\mathrm{CH^+}', '\\mathrm{CH_3CH_2^+}', '\\mathrm{CH_2{=}CH^+}'] },
]
const carbocationOrder = '(CH₃)₃C⁺ > (CH₃)₂CH⁺ > CH₃CH₂⁺ > CH₃⁺; benzyl and allyl cations are resonance-stabilised; vinyl cations (CH₂=CH⁺) are least stable.'

const aromaticCorrect = [
  { name: 'cyclopentadienyl anion', tex: '\\mathrm{C_5H_5^-}', pi: 6 },
  { name: 'tropylium cation (cycloheptatrienyl cation)', tex: '\\mathrm{C_7H_7^+}', pi: 6 },
  { name: 'cyclopropenyl cation', tex: '\\mathrm{C_3H_3^+}', pi: 2 },
  { name: 'furan', tex: '\\mathrm{C_4H_4O}', pi: 6 },
  { name: 'pyrrole', tex: '\\mathrm{C_4H_5N}', pi: 6 },
  { name: 'thiophene', tex: '\\mathrm{C_4H_4S}', pi: 6 },
]
const aromaticWrong = [
  { name: 'cyclobutadiene', tex: '\\mathrm{C_4H_4}' },
  { name: 'cyclopentadienyl cation', tex: '\\mathrm{C_5H_5^+}' },
  { name: 'cyclooctatetraene', tex: '\\mathrm{C_8H_8}' },
  { name: 'cyclopropenyl anion', tex: '\\mathrm{C_3H_3^-}' },
]

const vseprPresets = [
  { molecule: '\\mathrm{H_2O}', hybrid: 'sp^3', shape: 'bent', lp: 2 },
  { molecule: '\\mathrm{NH_3}', hybrid: 'sp^3', shape: 'trigonal pyramidal', lp: 1 },
  { molecule: '\\mathrm{CH_4}', hybrid: 'sp^3', shape: 'tetrahedral', lp: 0 },
  { molecule: '\\mathrm{BF_3}', hybrid: 'sp^2', shape: 'trigonal planar', lp: 0 },
  { molecule: '\\mathrm{SF_4}', hybrid: 'sp^3d', shape: 'see-saw', lp: 1 },
  { molecule: '\\mathrm{ClF_3}', hybrid: 'sp^3d', shape: 'T-shaped', lp: 2 },
  { molecule: '\\mathrm{PCl_5}', hybrid: 'sp^3d', shape: 'trigonal bipyramidal', lp: 0 },
  { molecule: '\\mathrm{BrF_5}', hybrid: 'sp^3d^2', shape: 'square pyramidal', lp: 1 },
  { molecule: '\\mathrm{SF_6}', hybrid: 'sp^3d^2', shape: 'octahedral', lp: 0 },
  { molecule: '\\mathrm{IF_7}', hybrid: 'sp^3d^3', shape: 'pentagonal bipyramidal', lp: 0 },
  { molecule: '\\mathrm{SO_2}', hybrid: 'sp^2', shape: 'bent', lp: 1 },
  { molecule: '\\mathrm{CO_2}', hybrid: 'sp', shape: 'linear', lp: 0 },
  { molecule: '\\mathrm{H_3O^+}', hybrid: 'sp^3', shape: 'trigonal pyramidal', lp: 1 },
]
const shapePair = (hybrid: string, shape: string): string => `$${hybrid}$ and ${shape}`
const vseprPairPool = [
  shapePair('sp^3', 'tetrahedral'),
  shapePair('sp^3', 'bent'),
  shapePair('sp^3', 'trigonal pyramidal'),
  shapePair('sp^3d', 'T-shaped'),
  shapePair('sp^3d', 'see-saw'),
  shapePair('sp^3d', 'trigonal bipyramidal'),
  shapePair('sp^3d^2', 'octahedral'),
  shapePair('sp^3d^2', 'square pyramidal'),
  shapePair('sp^2', 'trigonal planar'),
  shapePair('sp^3d^3', 'pentagonal bipyramidal'),
  shapePair('sp', 'linear'),
]

const moPresets = [
  { species: '\\mathrm{O_2}', nb: 8, na: 4 },
  { species: '\\mathrm{N_2}', nb: 10, na: 4 },
  { species: '\\mathrm{F_2}', nb: 8, na: 6 },
  { species: '\\mathrm{O_2^-}', nb: 8, na: 5 },
  { species: '\\mathrm{O_2^+}', nb: 8, na: 3 },
  { species: '\\mathrm{O_2^{2-}}', nb: 8, na: 6 },
  { species: '\\mathrm{NO}', nb: 8, na: 3 },
  { species: '\\mathrm{CO}', nb: 10, na: 4 },
  { species: '\\mathrm{CN^-}', nb: 10, na: 4 },
  { species: '\\mathrm{B_2}', nb: 4, na: 2 },
  { species: '\\mathrm{C_2}', nb: 6, na: 2 },
  { species: '\\mathrm{Li_2}', nb: 2, na: 0 },
  { species: '\\mathrm{N_2^+}', nb: 9, na: 4 },
  { species: '\\mathrm{He_2^+}', nb: 2, na: 1 },
  { species: '\\mathrm{Ne_2}', nb: 8, na: 8 },
  { species: '\\mathrm{Be_2}', nb: 2, na: 2 },
]
const boPool = [0, 0.5, 1, 1.5, 2, 2.5, 3].map((v) => `$${fmt(v)}$`)

const unpairedPresets = [
  { species: '\\mathrm{O_2}', n: 2, note: 'O2: the two π*2p electrons occupy separate orbitals → 2 unpaired.' },
  { species: '\\mathrm{O_2^-}', n: 1, note: 'O2⁻ has 13 valence electrons: one electron in π*2p remains unpaired.' },
  { species: '\\mathrm{O_2^+}', n: 1, note: 'O2⁺ has 11 valence electrons: one unpaired electron in π*2p.' },
  { species: '\\mathrm{N_2}', n: 0, note: 'N2 has a fully paired configuration (bond order 3) → diamagnetic.' },
  { species: '\\mathrm{F_2}', n: 0, note: 'F2 has all π*2p orbitals filled → no unpaired electrons.' },
  { species: '\\mathrm{B_2}', n: 2, note: 'B2 has two electrons in degenerate π2p orbitals, one each → 2 unpaired.' },
  { species: '\\mathrm{C_2}', n: 0, note: 'C2 has four π2p electrons (two π bonds), all paired → diamagnetic.' },
  { species: '\\mathrm{NO}', n: 1, note: 'NO has 11 valence electrons: one unpaired electron in π*2p.' },
  { species: '\\mathrm{O_2^{2-}}', n: 0, note: 'Peroxide O2²⁻ has a filled π*2p set → diamagnetic.' },
  { species: '\\mathrm{N_2^+}', n: 1, note: 'N2⁺ is formed by removing one σ2p electron: one unpaired electron remains.' },
  { species: '\\mathrm{CO}', n: 0, note: 'CO is isoelectronic with N2: all electrons paired → diamagnetic.' },
  { species: '\\mathrm{He_2^+}', n: 1, note: 'He2⁺ has one electron in the bonding σ1s orbital and none in σ*1s → 1 unpaired.' },
]

const colligativePresets = [
  { name: 'glucose', w: 18, M: 180, kg: 1, i: 1 },
  { name: 'glucose', w: 45, M: 180, kg: 1, i: 1 },
  { name: 'glucose', w: 90, M: 180, kg: 0.5, i: 1 },
  { name: 'glucose', w: 27, M: 180, kg: 0.25, i: 1 },
  { name: 'urea', w: 30, M: 60, kg: 1, i: 1 },
  { name: 'urea', w: 6, M: 60, kg: 0.5, i: 1 },
  { name: 'urea', w: 12, M: 60, kg: 0.5, i: 1 },
  { name: 'urea', w: 9, M: 60, kg: 1, i: 1 },
  { name: '$\\mathrm{NaCl}$', w: 5.85, M: 58.5, kg: 0.25, i: 2 },
  { name: '$\\mathrm{CaCl_2}$', w: 11.1, M: 111, kg: 1, i: 3 },
]

const vanthoffPresets = [
  { desc: 'glucose in water', i: 1 },
  { desc: 'urea in water', i: 1 },
  { desc: 'sucrose in water', i: 1 },
  { desc: 'NaCl in water (complete dissociation)', i: 2 },
  { desc: 'KCl in water (complete dissociation)', i: 2 },
  { desc: 'HCl in water (complete dissociation)', i: 2 },
  { desc: 'CaCl₂ in water (complete dissociation)', i: 3 },
  { desc: 'K₂SO₄ in water (complete dissociation)', i: 3 },
  { desc: 'MgCl₂ in water (complete dissociation)', i: 3 },
  { desc: 'FeCl₃ in water (complete dissociation)', i: 4 },
  { desc: 'Al₂(SO₄)₃ in water (complete dissociation)', i: 5 },
  { desc: 'K₄[Fe(CN)₆] in water (complete dissociation)', i: 5 },
  { desc: 'acetic acid in benzene (complete dimerisation)', i: 0.5 },
  { desc: 'benzoic acid in benzene (complete dimerisation)', i: 0.5 },
]

const dblockNfactorPresets = [
  { reagent: '\\mathrm{KMnO_4}', M: 158, n: 5, medium: 'acidic medium', reaction: '\\mathrm{MnO_4^- \\rightarrow Mn^{2+}}' },
  { reagent: '\\mathrm{KMnO_4}', M: 158, n: 3, medium: 'neutral or weakly alkaline medium', reaction: '\\mathrm{MnO_4^- \\rightarrow MnO_2}' },
  { reagent: '\\mathrm{KMnO_4}', M: 158, n: 1, medium: 'strongly alkaline medium', reaction: '\\mathrm{MnO_4^- \\rightarrow MnO_4^{2-}}' },
  { reagent: '\\mathrm{K_2Cr_2O_7}', M: 294, n: 6, medium: 'acidic medium', reaction: '\\mathrm{Cr_2O_7^{2-} \\rightarrow Cr^{3+}}' },
]

const colourPresets = [
  { ion: '\\mathrm{Cu^{2+}}', colour: 'blue', wrong: ['green', 'yellow', 'pink'], reason: 'Cu2+ is 3d9 with one unpaired electron; hydrated Cu2+ absorbs red-orange light and looks blue.' },
  { ion: '\\mathrm{Fe^{3+}}', colour: 'yellow', wrong: ['blue', 'green', 'colourless'], reason: 'Fe3+ is 3d5; hydrated Fe3+ ions give a yellow solution.' },
  { ion: '\\mathrm{Fe^{2+}}', colour: 'pale green', wrong: ['blue', 'yellow', 'purple'], reason: 'Fe2+ is high-spin 3d6 (4 unpaired); hydrated Fe2+ is pale green.' },
  { ion: '\\mathrm{Mn^{2+}}', colour: 'pink', wrong: ['blue', 'green', 'yellow'], reason: 'Mn2+ is 3d5 (5 unpaired); its d–d absorptions are weak, giving a pale pink colour.' },
  { ion: '\\mathrm{Cr^{3+}}', colour: 'green', wrong: ['blue', 'pink', 'colourless'], reason: 'Cr3+ is 3d3 (3 unpaired); hydrated Cr3+ is green.' },
  { ion: '\\mathrm{Ni^{2+}}', colour: 'green', wrong: ['yellow', 'pink', 'purple'], reason: 'Ni2+ is 3d8 (2 unpaired); hydrated Ni2+ is green.' },
  { ion: '\\mathrm{Co^{2+}}', colour: 'pink', wrong: ['green', 'blue', 'orange'], reason: 'Co2+ is high-spin 3d7 (3 unpaired); hydrated Co2+ is pink.' },
  { ion: '\\mathrm{Zn^{2+}}', colour: 'colourless', wrong: ['blue', 'green', 'pink'], reason: 'Zn2+ is 3d10: no d–d transition → colourless.' },
  { ion: '\\mathrm{Cr_2O_7^{2-}}', colour: 'orange', wrong: ['green', 'purple', 'blue'], reason: 'Dichromate shows ligand-to-metal charge transfer in the visible region → orange.' },
  { ion: '\\mathrm{MnO_4^-}', colour: 'purple', wrong: ['orange', 'green', 'blue'], reason: 'Permanganate shows an intense charge-transfer absorption → purple.' },
]

const nodePresets = [
  { n: 1, l: 0, label: '1s' },
  { n: 2, l: 0, label: '2s' },
  { n: 2, l: 1, label: '2p' },
  { n: 3, l: 0, label: '3s' },
  { n: 3, l: 1, label: '3p' },
  { n: 3, l: 2, label: '3d' },
  { n: 4, l: 0, label: '4s' },
  { n: 4, l: 1, label: '4p' },
  { n: 4, l: 2, label: '4d' },
  { n: 4, l: 3, label: '4f' },
  { n: 5, l: 0, label: '5s' },
  { n: 5, l: 1, label: '5p' },
  { n: 5, l: 2, label: '5d' },
  { n: 6, l: 0, label: '6s' },
]

const configPresets = [
  { element: 'hydrogen', Z: 1, u: 1, config: '1s^1' },
  { element: 'helium', Z: 2, u: 0, config: '1s^2' },
  { element: 'carbon', Z: 6, u: 2, config: '[\\mathrm{He}]\\,2s^2\\,2p^2' },
  { element: 'nitrogen', Z: 7, u: 3, config: '[\\mathrm{He}]\\,2s^2\\,2p^3' },
  { element: 'oxygen', Z: 8, u: 2, config: '[\\mathrm{He}]\\,2s^2\\,2p^4' },
  { element: 'fluorine', Z: 9, u: 1, config: '[\\mathrm{He}]\\,2s^2\\,2p^5' },
  { element: 'neon', Z: 10, u: 0, config: '[\\mathrm{He}]\\,2s^2\\,2p^6' },
  { element: 'sodium', Z: 11, u: 1, config: '[\\mathrm{Ne}]\\,3s^1' },
  { element: 'aluminium', Z: 13, u: 1, config: '[\\mathrm{Ne}]\\,3s^2\\,3p^1' },
  { element: 'phosphorus', Z: 15, u: 3, config: '[\\mathrm{Ne}]\\,3s^2\\,3p^3' },
  { element: 'sulfur', Z: 16, u: 2, config: '[\\mathrm{Ne}]\\,3s^2\\,3p^4' },
  { element: 'argon', Z: 18, u: 0, config: '[\\mathrm{Ne}]\\,3s^2\\,3p^6' },
  { element: 'scandium', Z: 21, u: 1, config: '[\\mathrm{Ar}]\\,3d^1\\,4s^2' },
  { element: 'titanium', Z: 22, u: 2, config: '[\\mathrm{Ar}]\\,3d^2\\,4s^2' },
  { element: 'vanadium', Z: 23, u: 3, config: '[\\mathrm{Ar}]\\,3d^3\\,4s^2' },
  { element: 'chromium', Z: 24, u: 6, config: '[\\mathrm{Ar}]\\,3d^5\\,4s^1' },
  { element: 'manganese', Z: 25, u: 5, config: '[\\mathrm{Ar}]\\,3d^5\\,4s^2' },
  { element: 'iron', Z: 26, u: 4, config: '[\\mathrm{Ar}]\\,3d^6\\,4s^2' },
  { element: 'cobalt', Z: 27, u: 3, config: '[\\mathrm{Ar}]\\,3d^7\\,4s^2' },
  { element: 'nickel', Z: 28, u: 2, config: '[\\mathrm{Ar}]\\,3d^8\\,4s^2' },
  { element: 'copper', Z: 29, u: 1, config: '[\\mathrm{Ar}]\\,3d^{10}\\,4s^1' },
  { element: 'zinc', Z: 30, u: 0, config: '[\\mathrm{Ar}]\\,3d^{10}\\,4s^2' },
]

export const questionTemplates: QuestionTemplate[] = [
  // ------------------------------------------------------------ carbonyl addition
  {
    id: 'chem-cannizzaro-pick',
    patternId: 'chem-carbonyl-addition',
    typeLabel: 'Cannizzaro reaction: choosing the aldehyde',
    build: (rng) => {
      const item = pick(rng, cannizzaroCorrect)
      const correct = opt(item.name, item.tex)
      const distractors = others(rng, cannizzaroWrong, [correct], 3)
      return {
        prompt: 'Which of the following compounds undergoes the Cannizzaro reaction on heating with concentrated NaOH?',
        correct,
        distractors,
        hint: 'Cannizzaro needs an aldehyde with no α-hydrogen atom.',
        solution: [
          `${item.name} has no α-hydrogen atom.`,
          'With concentrated NaOH an aldehyde lacking α-H undergoes Cannizzaro disproportionation: one molecule is oxidised to a carboxylate, the other reduced to an alcohol.',
          'Ethanal, propanal and butanal have α-H (they give aldol instead), and ketones such as propanone and butan-2-one do not undergo Cannizzaro.',
        ],
      }
    },
  },
  {
    id: 'chem-aldol-product',
    patternId: 'chem-carbonyl-addition',
    typeLabel: 'Aldol condensation product',
    build: (rng) => {
      const preset = pick(rng, aldolPresets)
      const correct = preset.aldol
      const candidates: string[] = [preset.enal]
      for (const other of aldolPresets) {
        if (other.name === preset.name) continue
        candidates.push(other.aldol, other.enal)
      }
      return {
        prompt: `Two molecules of ${preset.name} ($${preset.tex}$) undergo aldol condensation in dilute NaOH. The β-hydroxy carbonyl formed is`,
        correct,
        distractors: candidates,
        hint: 'The α-carbon of one molecule attacks the carbonyl carbon of the other; count the carbons after joining.',
        solution: [
          `Remove an α-H from one ${preset.name} molecule and let its α-carbon attack the carbonyl carbon of the second molecule.`,
          `Adding H⁺ to the oxygen gives the β-hydroxy carbonyl: ${preset.aldol}.`,
          `On heating, dehydration would give the α,β-unsaturated carbonyl ${preset.enal}.`,
        ],
      }
    },
  },

  // ------------------------------------------------------------ carbonyl tests
  {
    id: 'chem-iodoform-pick',
    patternId: 'chem-carbonyl-tests',
    typeLabel: 'Iodoform test: positive compound',
    build: (rng) => {
      const correct = pick(rng, iodoformCorrect)
      return {
        prompt: 'Which of the following gives a positive iodoform test with $\\mathrm{I_2/NaOH}$?',
        correct,
        distractors: others(rng, iodoformWrong, [correct], 3),
        hint: 'Look for a CH₃ group attached to C=O or to CH(OH).',
        solution: [
          `${correct} produces a CH₃CO– unit (directly or after oxidation by I₂/NaOH), which is iodinated to CHI₃ — a yellow precipitate.`,
          'Iodoform-positive compounds: ethanal, propanone, butan-2-one (CH₃CO–) and ethanol, propan-2-ol, butan-2-ol (CH₃CH(OH)–).',
          'Methanal, methanol, propan-1-ol, benzaldehyde and ethanoic acid have no such unit and are negative.',
        ],
      }
    },
  },
  {
    id: 'chem-tollens-pick',
    patternId: 'chem-carbonyl-tests',
    typeLabel: 'Tollens’ test: silver mirror',
    build: (rng) => {
      const correct = pick(rng, tollensCorrect)
      return {
        prompt: 'Which of the following gives a silver mirror with Tollens’ reagent (ammoniacal $\\mathrm{AgNO_3}$)?',
        correct,
        distractors: others(rng, tollensWrong, [correct], 3),
        hint: 'Tollens’ reagent oxidises the –CHO group to a carboxylate.',
        solution: [
          `${correct} contains the –CHO group, which is oxidised to a carboxylate while Ag⁺ is reduced to metallic silver — the mirror.`,
          'Ketones (propanone, acetophenone), alcohols (ethanol, propan-2-ol) and carboxylic acids (benzoic acid) do not reduce Tollens’ reagent.',
        ],
      }
    },
  },
  {
    id: 'chem-fehlng-pick',
    patternId: 'chem-carbonyl-tests',
    typeLabel: 'Fehling’s test: aliphatic aldehyde',
    build: (rng) => {
      const correct = pick(rng, fehlingCorrect)
      return {
        prompt: 'Which of the following reduces Fehling’s solution to give a red precipitate of $\\mathrm{Cu_2O}$?',
        correct,
        distractors: others(rng, fehlingWrong, [correct], 3),
        hint: 'Fehling’s solution is reduced by aliphatic aldehydes, not by aromatic aldehydes or ketones.',
        solution: [
          `${correct} is an aliphatic aldehyde and reduces Cu(II) of Fehling’s solution to Cu(I) oxide (red precipitate).`,
          'Benzaldehyde is an aromatic aldehyde: it gives Tollens’ test but not Fehling’s test.',
          'Ketones, alcohols and carboxylic acids do not reduce Fehling’s solution.',
        ],
      }
    },
  },

  // ------------------------------------------------------------ coordination: naming
  {
    id: 'chem-coord-name',
    patternId: 'chem-coord-naming',
    typeLabel: 'IUPAC name of a coordination compound',
    build: (rng) => {
      const preset = pick(rng, coordNamePresets)
      return {
        prompt: `The IUPAC name of $${preset.formula}$ is`,
        correct: preset.correct,
        distractors: preset.wrong,
        hint: 'Name the ligands alphabetically before the metal, then add the metal oxidation state in Roman numerals.',
        solution: [
          preset.explanation,
          'Ligand names: NH3 → ammine, H2O → aqua, CO → carbonyl, CN⁻ → cyanido, Cl⁻ → chlorido; anionic complexes end in -ate.',
        ],
      }
    },
  },
  {
    id: 'chem-coord-oxstate',
    patternId: 'chem-coord-naming',
    typeLabel: 'Oxidation state of the metal in a complex',
    build: (rng) => {
      const preset = pick(rng, oxstatePresets)
      const ox = preset.charge - preset.ligandCharge
      const wrongValues = [ox + 1, ox - 1, ox + 2, ox - 2, ox + 3].filter((v) => v !== ox)
      const distractors = wrongValues.slice(0, 3).map((v) => `$${signed(v)}$`)
      const ligandTerm = preset.ligandCharge === 0 ? '' : preset.ligandCharge < 0 ? `- ${-preset.ligandCharge}` : `+ ${preset.ligandCharge}`
      return {
        prompt: `The oxidation state of ${preset.metal} in $${preset.formula}$ is`,
        correct: `$${signed(ox)}$`,
        distractors,
        hint: 'Oxidation state + sum of ligand charges = charge on the complex ion.',
        solution: [
          preset.ligandCharge === 0
            ? 'All ligands (NH₃, H₂O or CO) are neutral, so the ligand charge sum is 0.'
            : `Ligands: CN⁻ and Cl⁻ are −1 each, so the total ligand charge is $${preset.ligandCharge}$.`,
          `Let the oxidation state of ${preset.metal} be $x$: $x ${ligandTerm} = ${signed(preset.charge)} \\Rightarrow x = ${signed(ox)}$.`,
        ],
      }
    },
  },

  // ------------------------------------------------------------ coordination: isomerism
  {
    id: 'chem-coord-isomer-count',
    patternId: 'chem-coord-isomer',
    typeLabel: 'Geometrical isomer count',
    build: (rng) => {
      const preset = pick(rng, isomerCountPresets)
      const candidates = [1, 2, 3, 4].filter((v) => v !== preset.count)
      const distractors = candidates.slice(0, 3).map((v) => `$${v}$`)
      return {
        prompt: `The number of geometrical isomers of $${preset.complex}$ is`,
        correct: `$${preset.count}$`,
        distractors,
        hint: 'Fix the geometry first (square planar, tetrahedral or octahedral), then place the different ligands.',
        solution: [
          `${preset.note}.`,
          'Geometrical isomers differ in spatial arrangement; optical isomers (d and l) are counted separately.',
        ],
      }
    },
  },
  {
    id: 'chem-coord-optical',
    patternId: 'chem-coord-isomer',
    typeLabel: 'Optically active complex',
    build: (rng) => {
      const preset = pick(rng, opticalCorrect)
      const correct = `$${preset.tex}$`
      const wrongPool = opticalWrong.map((tex) => `$${tex}$`)
      return {
        prompt: 'Which of the following complexes is optically active (exists as a pair of enantiomers)?',
        correct,
        distractors: others(rng, wrongPool, [correct], 3),
        hint: 'A complex is optically active only if it lacks a plane and a centre of symmetry.',
        solution: [
          `$${preset.tex}$ is chiral: ${preset.reason}.`,
          'trans-[M(en)2Cl2]+ has a plane of symmetry; MA4B2, fac/mer MA3B3, square planar [Pt(NH3)2Cl2] and tetrahedral Ni(CO)4 are all achiral.',
        ],
      }
    },
  },

  // ------------------------------------------------------------ coordination: magnetism
  {
    id: 'chem-coord-mu',
    patternId: 'chem-coord-magnetism',
    typeLabel: 'Spin-only magnetic moment',
    build: (rng) => {
      const preset = pick(rng, muPresets)
      const correct = muLabel(preset.n)
      const allLabels = [0, 1, 2, 3, 4, 5].map(muLabel)
      const muText = preset.n === 0 ? '0' : Math.sqrt(preset.n * (preset.n + 2)).toFixed(2)
      return {
        prompt: `The spin-only magnetic moment of $${preset.complex}$ is`,
        correct,
        distractors: others(rng, allLabels, [correct], 3),
        hint: 'Find the d-electron count, decide high or low spin from the ligand, then count unpaired electrons n.',
        solution: [
          `${preset.complex}: the metal ion is $${preset.d}$, ${preset.spin}.`,
          `Number of unpaired electrons: $n = ${preset.n}$.`,
          `$\\mu = \\sqrt{n(n+2)} = \\sqrt{${preset.n} \\times ${preset.n + 2}} = ${muText}\\,\\text{BM}$.`,
        ],
      }
    },
  },
  {
    id: 'chem-coord-ean',
    patternId: 'chem-coord-magnetism',
    typeLabel: 'Effective atomic number',
    build: (rng) => {
      const preset = pick(rng, eanPresets)
      const ean = preset.Z - preset.ox + 2 * preset.cn
      const candidates = [ean + 2, ean - 2, ean + 1, ean - 1].filter((v) => v > 0 && v !== ean)
      const distractors = candidates.slice(0, 3).map((v) => `$${v}$`)
      return {
        prompt: `The effective atomic number (EAN) of ${preset.metal} in $${preset.complex}$ is`,
        correct: `$${ean}$`,
        distractors,
        hint: 'EAN = Z − oxidation state + 2 × (number of ligands).',
        solution: [
          `For ${preset.metal}: $Z = ${preset.Z}$, oxidation state $= +${preset.ox}$ (0 for carbonyls), number of ligands $= ${preset.cn}$.`,
          `$\\text{EAN} = ${preset.Z} - ${preset.ox} + 2 \\times ${preset.cn} = ${ean}$.`,
        ],
      }
    },
  },

  // ------------------------------------------------------------ electrochemistry: EMF & Nernst
  {
    id: 'chem-emf-standard',
    patternId: 'chem-nernst-emf',
    typeLabel: 'Standard cell potential',
    build: (rng) => {
      const pair = pick(rng, emfPairs)
      const hi = pair.aE >= pair.bE ? { label: pair.a, E: pair.aE } : { label: pair.b, E: pair.bE }
      const lo = pair.aE >= pair.bE ? { label: pair.b, E: pair.bE } : { label: pair.a, E: pair.aE }
      const e = hi.E - lo.E
      const correct = `$${e.toFixed(2)}\\,\\text{V}$`
      const candidates = [hi.E + lo.E, Math.abs(hi.E + lo.E), e + 0.1, e - 0.1, lo.E]
        .map((v) => `$${v.toFixed(2)}\\,\\text{V}$`)
        .filter((v) => v !== correct)
      return {
        prompt: `Given $E^\\circ(${pair.a}) = ${money(pair.aE)}$ and $E^\\circ(${pair.b}) = ${money(pair.bE)}$, the standard cell potential $E^\\circ_{\\text{cell}}$ is`,
        correct,
        distractors: others(rng, candidates, [correct], 3),
        hint: 'E°cell = E°(cathode) − E°(anode); the electrode with the higher reduction potential is the cathode.',
        solution: [
          `Higher reduction potential → cathode: $${hi.label}$ ($${money(hi.E)}$); anode: $${lo.label}$ ($${money(lo.E)}$).`,
          `$E^\\circ_{\\text{cell}} = E^\\circ_{\\text{cathode}} - E^\\circ_{\\text{anode}} = ${hi.E.toFixed(2)} - (${lo.E.toFixed(2)}) = ${e.toFixed(2)}\\,\\text{V}$.`,
        ],
      }
    },
  },
  {
    id: 'chem-nernst-shift',
    patternId: 'chem-nernst-emf',
    typeLabel: 'Nernst equation at 298 K',
    build: (rng) => {
      const preset = pick(rng, nernstPresets)
      const shift = (0.059 / preset.n) * preset.logQ
      const e = preset.E0 - shift
      const correct = `$${e.toFixed(2)}\\,\\text{V}$`
      const candidates = [preset.E0 + shift, preset.E0, e + 0.1, e - 0.1]
        .map((v) => `$${v.toFixed(2)}\\,\\text{V}$`)
        .filter((v) => v !== correct)
      const logQText = preset.logQ < 0 ? `(${preset.logQ})` : `${preset.logQ}`
      return {
        prompt: `For a cell reaction with $E^\\circ = ${preset.E0.toFixed(2)}\\,\\text{V}$ and $n = ${preset.n}$, the cell potential at 298 K when the reaction quotient is $Q = ${preset.q}$ is`,
        correct,
        distractors: others(rng, candidates, [correct], 3),
        hint: 'At 298 K: E = E° − (0.059/n) log Q.',
        solution: [
          'At 298 K the Nernst equation is $E = E^\\circ - \\frac{0.059}{n}\\log Q$.',
          `Here $\\log Q = ${preset.logQ}$ and $n = ${preset.n}$, so the shift is $\\frac{0.059}{${preset.n}} \\times ${logQText} = ${shift.toFixed(3)}\\,\\text{V}$.`,
          `$E = ${preset.E0.toFixed(2)} - (${shift.toFixed(3)}) = ${e.toFixed(3)} \\approx ${e.toFixed(2)}\\,\\text{V}$.`,
        ],
      }
    },
  },

  // ------------------------------------------------------------ electrochemistry: Faraday
  {
    id: 'chem-faraday-mass',
    patternId: 'chem-faraday-electrolysis',
    typeLabel: 'Mass deposited by electrolysis',
    build: (rng) => {
      const preset = pick(rng, faradayMassPresets)
      const charge = preset.I * preset.t
      const eMol = charge / 96500
      const mol = eMol / preset.n
      const mass = mol * preset.M
      const massLabel = (v: number): string => `$${fmt(v)}\\,\\text{g}$`
      const correct = massLabel(mass)
      const candidates = [mass * preset.n, mass * 2, mass / 2, mass + 1, mass + 2]
        .map(massLabel)
        .filter((v) => v !== correct)
      return {
        prompt: `A current of $${preset.I}\\,\\text{A}$ is passed for $${preset.t}\\,\\text{s}$ through an aqueous $${preset.salt}$ solution. The mass of ${preset.metal} deposited at the cathode is (atomic mass of ${preset.metal} $= ${preset.M}$)`,
        correct,
        distractors: others(rng, candidates, [correct], 3),
        hint: 'Q = It, faradays = Q/96,500, then divide by the charge on the metal ion to get moles of metal.',
        solution: [
          `Charge $Q = It = ${preset.I} \\times ${preset.t} = ${charge}\\,\\text{C}$.`,
          `Moles of electrons $= ${charge} / 96500 = ${fmt(eMol)}\\,\\text{mol}$.`,
          `The ${preset.metal} ion carries charge $n = ${preset.n}$, so moles of ${preset.metal} $= ${fmt(eMol)} / ${preset.n} = ${fmt(mol)}\\,\\text{mol}$.`,
          `Mass $= ${fmt(mol)} \\times ${preset.M} = ${fmt(mass)}\\,\\text{g}$.`,
        ],
      }
    },
  },
  {
    id: 'chem-faraday-nfactor',
    patternId: 'chem-faraday-electrolysis',
    typeLabel: 'Faradays required for a redox half-reaction',
    build: (rng) => {
      const preset = pick(rng, faradayNfactorPresets)
      const label = (v: number): string => `$${v}\\,\\text{F}$`
      const correct = label(preset.n)
      const candidates = [preset.n + 1, preset.n + 2, preset.n + 3, preset.n - 1, 2 * preset.n]
        .filter((v) => v > 0 && v !== preset.n)
        .map(label)
      return {
        prompt: `The number of faradays required to reduce $1$ mol of $${preset.species}$ to $${preset.product}$ is`,
        correct,
        distractors: others(rng, candidates, [correct], 3),
        hint: 'Write the balanced half-reaction; the electrons gained per mole of the species is the n-factor.',
        solution: [
          `Half-reaction: $${preset.eq}$.`,
          `One mole of $${preset.species}$ requires ${preset.n} mol of electrons $= ${preset.n}\\,\\text{F}$ (1 F = 96,500 C).`,
        ],
      }
    },
  },

  // ------------------------------------------------------------ hydrocarbons: addition
  {
    id: 'chem-hydro-hx',
    patternId: 'chem-hydro-addition',
    typeLabel: 'Markovnikov / peroxide addition product',
    build: (rng) => {
      const preset = pick(rng, hxPresets)
      return {
        prompt: `The major product of the addition of ${preset.reagent} to ${preset.alkene} ($${preset.formula}$) is`,
        correct: preset.major,
        distractors: preset.wrong,
        hint: preset.reagent.includes('peroxide')
          ? 'HBr with peroxide adds by a radical route — anti-Markovnikov.'
          : 'Markovnikov: H goes to the carbon that already has more hydrogens.',
        solution: [
          `${preset.alkene} + ${preset.reagent}: ${preset.rule}`,
          `Major product: ${preset.major}.`,
          'The other options are the other regioisomer, a di-addition product or an alcohol.',
        ],
      }
    },
  },
  {
    id: 'chem-hydro-ozonolysis',
    patternId: 'chem-hydro-addition',
    typeLabel: 'Reductive ozonolysis products',
    build: (rng) => {
      const preset = pick(rng, ozonolysisPresets)
      return {
        prompt: `What are the products of reductive ozonolysis ($\\mathrm{O_3}$ followed by $\\mathrm{Zn/H_2O}$) of ${preset.alkene} ($${preset.formula}$)?`,
        correct: preset.products,
        distractors: preset.wrong,
        hint: 'Cut the C=C bond and put an oxygen on each double-bond carbon.',
        solution: [
          'Reductive ozonolysis cleaves C=C: each alkene carbon becomes a C=O.',
          `${preset.alkene} gives ${preset.products}.`,
          'A terminal =CH2 gives methanal; =CHR gives an aldehyde; =CR2 gives a ketone.',
        ],
      }
    },
  },

  // ------------------------------------------------------------ hydrocarbons: aromatic
  {
    id: 'chem-eas-director',
    patternId: 'chem-hydro-aromatic',
    typeLabel: 'Meta-directing substituent',
    build: (rng) => {
      const good = pick(rng, metaDirectors)
      const correct = `$-${good}$`
      const wrongPool = orthoParaDirectors.map((g) => `$-${g}$`)
      return {
        prompt: 'Which of the following substituents is a meta-directing group on a benzene ring?',
        correct,
        distractors: others(rng, wrongPool, [correct], 3),
        hint: 'Electron-withdrawing groups deactivate ortho/para positions and direct meta.',
        solution: [
          `$-\mathrm{${good}}$ is electron-withdrawing by resonance and/or induction, deactivating the ortho and para positions and directing the electrophile to the meta position.`,
          '−OH, −NH2, −CH3, −OCH3 and −C2H5 are ortho/para directors; halogens (−Cl) deactivate but still direct ortho/para by lone-pair resonance.',
        ],
      }
    },
  },
  {
    id: 'chem-hydro-isomer-count',
    patternId: 'chem-hydro-aromatic',
    typeLabel: 'Structural isomer count',
    build: (rng) => {
      const item = pick(rng, isomerCountItems)
      const n = item.n
      const candidates = [n + 1, n - 1, n + 2, 2 * n, n + 3].filter((v) => v >= 1 && v !== n)
      const distractors = Array.from(new Set(candidates)).slice(0, 3).map((v) => `$${v}$`)
      return {
        prompt: `${item.subject.charAt(0).toUpperCase()}${item.subject.slice(1)} is`,
        correct: `$${n}$`,
        distractors,
        hint: 'Write every allowed skeleton or position once; do not double-count equivalent structures.',
        solution: [
          item.note,
          'Count distinct structures only — cis/trans and enantiomers are stereoisomers, not structural isomers.',
        ],
      }
    },
  },

  // ------------------------------------------------------------ p-block
  {
    id: 'chem-pblock-oxide-pick',
    patternId: 'chem-pblock-oxide',
    typeLabel: 'Amphoteric oxide',
    build: (rng) => {
      const oxide = pick(rng, amphotericOxides)
      const correct = `$${oxide}$`
      const wrongPool = nonAmphotericOxides.map((o) => `$${o}$`)
      return {
        prompt: 'Which of the following oxides is amphoteric?',
        correct,
        distractors: others(rng, wrongPool, [correct], 3),
        hint: 'Amphoteric oxides react with both acids and bases (Al, Zn, Be, Sn).',
        solution: [
          `$${oxide}$ reacts with both acids and bases to form salts, so it is amphoteric.`,
          'Na2O, MgO and CaO are basic; CO2 and SO2 are acidic; CO is a neutral oxide.',
        ],
      }
    },
  },
  {
    id: 'chem-pblock-oxoacid',
    patternId: 'chem-pblock-oxide',
    typeLabel: 'Strongest oxoacid',
    build: (rng) => {
      const set = pick(rng, oxoacidSets)
      const correct = `$${set.correct}$`
      const distractors = set.acids.filter((a) => a !== set.correct).map((a) => `$${a}$`)
      return {
        prompt: 'Which of the following is the strongest acid?',
        correct,
        distractors,
        hint: 'More terminal oxygen atoms and a more electronegative central atom in a high oxidation state make the acid stronger.',
        solution: [
          `In this set the strongest acid is $${set.correct}$ because ${set.reason}`,
          'General trends: acidity rises with the number of oxygen atoms, the electronegativity of the central atom and its oxidation state; for hydrohalic acids it rises down the group (HF < HCl < HBr < HI).',
        ],
      }
    },
  },

  // ------------------------------------------------------------ GOC
  {
    id: 'chem-goc-carbocation',
    patternId: 'chem-goc-stability',
    typeLabel: 'Carbocation stability order',
    build: (rng) => {
      const preset = pick(rng, carbocationPresets)
      const options = shuffle(preset.options, rng).map((tex) => `$${tex}$`)
      const correct = `$${preset.correct}$`
      return {
        prompt: `Which of the following carbocations is the ${preset.ask} stable?`,
        correct,
        distractors: options.filter((option) => option !== correct),
        hint: 'Count α-hydrogens for hyperconjugation, then look for resonance stabilisation.',
        solution: [
          'More α-hydrogens → more hyperconjugation: 3° > 2° > 1° > CH₃⁺.',
          'Benzyl and allyl cations are resonance-stabilised; vinyl cations (positive charge on an sp² carbon) are the least stable.',
          `In this set the ${preset.ask} stable cation is $${preset.correct}$.`,
          `Reference order: ${carbocationOrder}`,
        ],
      }
    },
  },
  {
    id: 'chem-goc-aromatic',
    patternId: 'chem-goc-stability',
    typeLabel: 'Aromatic species',
    build: (rng) => {
      const good = pick(rng, aromaticCorrect)
      const correct = opt(good.name, good.tex)
      const wrongPool = aromaticWrong.map((w) => opt(w.name, w.tex))
      return {
        prompt: 'Which of the following species is aromatic?',
        correct,
        distractors: others(rng, wrongPool, [correct], 3),
        hint: 'Check cyclic, planar, fully conjugated and 4n + 2 π electrons.',
        solution: [
          `${good.name} is planar and conjugated with ${good.pi} π electrons = 4n + 2 → aromatic.`,
          'Cyclobutadiene (4π) and the cyclopentadienyl cation (4π) and cyclopropenyl anion (4π) are antiaromatic; cyclooctatetraene is non-planar (tub-shaped) and non-aromatic.',
        ],
      }
    },
  },

  // ------------------------------------------------------------ bonding
  {
    id: 'chem-vsepr-shape',
    patternId: 'chem-bond-vsepr',
    typeLabel: 'VSEPR hybridisation and shape',
    build: (rng) => {
      const preset = pick(rng, vseprPresets)
      const correct = shapePair(preset.hybrid, preset.shape)
      return {
        prompt: `According to VSEPR theory, the hybridisation and shape of $${preset.molecule}$ are respectively`,
        correct,
        distractors: others(rng, vseprPairPool, [correct], 3),
        hint: 'Count bond pairs and lone pairs on the central atom; steric number fixes hybridisation.',
        solution: [
          `For $${preset.molecule}$: count bond pairs and lone pairs on the central atom.`,
          `Lone pairs on the central atom = ${preset.lp}; the steric number gives $${preset.hybrid}$ hybridisation.`,
          `With ${preset.lp} lone pair${preset.lp === 1 ? '' : 's'}, the shape is ${preset.shape}.`,
        ],
      }
    },
  },
  {
    id: 'chem-bond-mo',
    patternId: 'chem-bond-vsepr',
    typeLabel: 'Bond order from MOT',
    build: (rng) => {
      const preset = pick(rng, moPresets)
      const bo = (preset.nb - preset.na) / 2
      const correct = `$${fmt(bo)}$`
      return {
        prompt: `According to molecular orbital theory, the bond order of $${preset.species}$ is`,
        correct,
        distractors: others(rng, boPool, [correct], 3),
        hint: 'Bond order = (bonding electrons − antibonding electrons)/2.',
        solution: [
          `Fill the MO diagram of $${preset.species}$ and count valence electrons in bonding and antibonding orbitals.`,
          `Bonding electrons $N_b = ${preset.nb}$; antibonding electrons $N_a = ${preset.na}$.`,
          `$\\text{BO} = \\frac{${preset.nb} - ${preset.na}}{2} = ${fmt(bo)}$.`,
        ],
      }
    },
  },
  {
    id: 'chem-bond-unpaired',
    patternId: 'chem-bond-vsepr',
    typeLabel: 'Unpaired electrons from MOT',
    build: (rng) => {
      const preset = pick(rng, unpairedPresets)
      const n = preset.n
      const candidates = [n - 1, n - 2, n === 0 ? 1 : 0, 2, 3, n + 1].filter((v) => v >= 0 && v !== n)
      const distractors = Array.from(new Set(candidates)).slice(0, 3).map((v) => `$${v}$`)
      return {
        prompt: `The number of unpaired electrons in $${preset.species}$ according to molecular orbital theory is`,
        correct: `$${n}$`,
        distractors,
        hint: 'Fill the MO diagram, then apply Hund’s rule to degenerate orbitals such as π*2p.',
        solution: [
          preset.note,
          `Number of unpaired electrons = ${n}.`,
        ],
      }
    },
  },

  // ------------------------------------------------------------ solutions
  {
    id: 'chem-colligative-dtf',
    patternId: 'chem-colligative',
    typeLabel: 'Freezing-point depression',
    build: (rng) => {
      const preset = pick(rng, colligativePresets)
      const mol = preset.w / preset.M
      const m = mol / preset.kg
      const dtf = preset.i * 1.86 * m
      const label = (v: number): string => `$${fmt(v)}\\,\\text{K}$`
      const correct = label(dtf)
      const candidates = [dtf / preset.i, dtf * preset.i, dtf * 2, dtf * 3, dtf + 0.1, dtf + 0.2]
        .filter((v) => v > 0)
        .map(label)
        .filter((v) => v !== correct)
      return {
        prompt: `$${preset.w}\\,\\text{g}$ of ${preset.name} (molar mass $${preset.M}\\,\\text{g mol}^{-1}$) is dissolved in $${preset.kg * 1000}\\,\\text{g}$ of water. The depression in freezing point is ($K_f = 1.86\\,\\text{K kg mol}^{-1}$${preset.i > 1 ? ', assume complete dissociation' : ''})`,
        correct,
        distractors: others(rng, candidates, [correct], 3),
        hint: 'ΔTf = i·Kf·m, with m = moles of solute / kg of solvent.',
        solution: [
          `Moles of solute $= ${preset.w} / ${preset.M} = ${fmt(mol)}\\,\\text{mol}$.`,
          `Molality $m = ${fmt(mol)} / ${preset.kg} = ${fmt(m)} \\text{ mol kg}^{-1}$.`,
          preset.i === 1
            ? `Non-electrolyte: $i = 1$. $\\Delta T_f = 1 \\times 1.86 \\times ${fmt(m)} = ${fmt(dtf)}\\,\\text{K}$.`
            : `i = ${preset.i}. $\\Delta T_f = ${preset.i} \\times 1.86 \\times ${fmt(m)} = ${fmt(dtf)}\\,\\text{K}$.`,
        ],
      }
    },
  },
  {
    id: 'chem-vant-hoff',
    patternId: 'chem-colligative',
    typeLabel: 'van’t Hoff factor',
    build: (rng) => {
      const preset = pick(rng, vanthoffPresets)
      const label = (v: number): string => `$${fmt(v)}$`
      const correct = label(preset.i)
      const candidates = [preset.i + 1, preset.i * 2, preset.i / 2, preset.i + 0.5, preset.i - 0.5]
        .filter((v) => v > 0)
        .map(label)
        .filter((v) => v !== correct)
      const explanation =
        preset.i === 0.5
          ? `${preset.desc}: two molecules associate (dimerise) into one particle → i = 0.5.`
          : preset.i === 1
            ? `${preset.desc}: the solute neither dissociates nor associates → i = 1.`
            : `${preset.desc}: each formula unit gives ${preset.i} ions in solution → i = ${preset.i}.`
      return {
        prompt: `The van’t Hoff factor $i$ for ${preset.desc} is`,
        correct,
        distractors: others(rng, candidates, [correct], 3),
        hint: 'Count the particles each formula unit gives in solution; dimerisation halves the count.',
        solution: [explanation, 'i > 1 means dissociation, i < 1 means association, i = 1 means no change in particle count.'],
      }
    },
  },

  // ------------------------------------------------------------ d-block
  {
    id: 'chem-dblock-nfactor',
    patternId: 'chem-dblock-props',
    typeLabel: 'Equivalent mass of KMnO4 / K2Cr2O7',
    build: (rng) => {
      const preset = pick(rng, dblockNfactorPresets)
      const eq = preset.M / preset.n
      const label = (v: number): string => `$${fmt2(v)}\\,\\text{g eq}^{-1}$`
      const correct = label(eq)
      const pool = [1, 2, 3, 4, 5, 6].filter((n) => n !== preset.n).map((n) => label(preset.M / n))
      return {
        prompt: `The equivalent mass of $${preset.reagent}$ (molar mass $${preset.M}\\,\\text{g mol}^{-1}$) when it acts as an oxidising agent in ${preset.medium} ($${preset.reaction}$) is`,
        correct,
        distractors: others(rng, pool, [correct], 3),
        hint: 'n-factor = electrons gained per formula unit; equivalent mass = molar mass / n-factor.',
        solution: [
          `In ${preset.medium}: $${preset.reaction}$ — ${preset.n} electrons gained per formula unit, so n-factor = ${preset.n}.`,
          `Equivalent mass $= \\frac{M}{n} = \\frac{${preset.M}}{${preset.n}} = ${fmt2(eq)}\\,\\text{g eq}^{-1}$.`,
        ],
      }
    },
  },
  {
    id: 'chem-dblock-colour',
    patternId: 'chem-dblock-props',
    typeLabel: 'Colour of an aqueous transition-metal ion',
    build: (rng) => {
      const preset = pick(rng, colourPresets)
      return {
        prompt: `The colour of an aqueous solution containing $${preset.ion}$ ions is`,
        correct: preset.colour,
        distractors: preset.wrong,
        hint: 'Recall the d-electron count: ions with unpaired d-electrons absorb visible light via d–d or charge-transfer transitions.',
        solution: [
          preset.reason,
          'Ions with d⁰ or d¹⁰ configurations (Zn²⁺, Sc³⁺, Ti⁴⁺) are colourless.',
        ],
      }
    },
  },

  // ------------------------------------------------------------ atomic structure
  {
    id: 'chem-atomic-nodes',
    patternId: 'chem-atomic-quantum',
    typeLabel: 'Radial nodes in an orbital',
    build: (rng) => {
      const preset = pick(rng, nodePresets)
      const ans = preset.n - preset.l - 1
      const candidates = [preset.n - preset.l, preset.n - 1, preset.l, preset.n + preset.l, ans + 1, ans + 2, ans + 3].filter(
        (v) => v >= 0 && v !== ans,
      )
      const distractors = Array.from(new Set(candidates)).slice(0, 3).map((v) => `$${v}$`)
      return {
        prompt: `The number of radial nodes in a $${preset.label}$ orbital is`,
        correct: `$${ans}$`,
        distractors,
        hint: 'Radial nodes = n − l − 1 (angular nodes = l).',
        solution: [
          `For $${preset.label}$: $n = ${preset.n}$ and $l = ${preset.l}$.`,
          `Radial nodes $= n - l - 1 = ${preset.n} - ${preset.l} - 1 = ${ans}$.`,
          `Angular nodes $= l = ${preset.l}$; total nodes $= n - 1 = ${preset.n - 1}$.`,
        ],
      }
    },
  },
  {
    id: 'chem-atomic-config',
    patternId: 'chem-atomic-quantum',
    typeLabel: 'Unpaired electrons from configuration',
    build: (rng) => {
      const preset = pick(rng, configPresets)
      const u = preset.u
      const candidates = [u - 1, u - 2, u === 0 ? 1 : 0, 2, 3, u + 1].filter((v) => v >= 0 && v !== u)
      const distractors = Array.from(new Set(candidates)).slice(0, 3).map((v) => `$${v}$`)
      return {
        prompt: `The number of unpaired electrons in the ground state of ${preset.element} ($Z = ${preset.Z}$) is`,
        correct: `$${u}$`,
        distractors,
        hint: 'Write the ground-state configuration, then apply Hund’s rule in degenerate orbitals.',
        solution: [
          `Ground-state configuration: $${preset.config}$.`,
          `Count the singly occupied orbitals: ${u} unpaired electron${u === 1 ? '' : 's'}.`,
        ],
      }
    },
  },
]
