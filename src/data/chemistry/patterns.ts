import type { Pattern } from '../../types'

type RawPattern = Omit<Pattern, 'subject'>

const rawPatterns: RawPattern[] = [
  // ------------------------------------------------------------ Organic: oxygen compounds
  {
    id: 'chem-carbonyl-addition',
    chapterId: 'chem-organic-oxygen',
    title: 'Aldol & Cannizzaro: carbonyl condensation',
    priority: 'core',
    tell: 'A carbonyl is heated with dilute or concentrated NaOH and a product or name is asked — check for α-H first.',
    moves: [
      'Look for an α-H: with α-H → aldol; without α-H (or HCHO, PhCHO) → Cannizzaro.',
      'Aldol: α-carbon of one molecule attacks the carbonyl carbon of the other → β-hydroxy carbonyl; heat → α,β-unsaturated carbonyl.',
      'Cannizzaro (conc. NaOH): aldehyde without α-H disproportionates to an alcohol and a carboxylate.',
      'Cross-aldol with HCHO + another aldehyde: HCHO is the electrophile; if HCHO is in excess, it can give a diol.',
    ],
    formula: '2\\,\\mathrm{CH_3CHO} \\xrightarrow{\\text{dil. NaOH}} \\mathrm{CH_3CH(OH)CH_2CHO} \\xrightarrow{\\Delta} \\mathrm{CH_3CH{=}CHCHO}',
    note: 'Cannizzaro needs an aldehyde with no α-H: HCHO, PhCHO, (CH3)3CCHO, CCl3CHO.',
  },
  {
    id: 'chem-carbonyl-tests',
    chapterId: 'chem-organic-oxygen',
    title: 'Tollens, Fehling & iodoform tests',
    priority: 'core',
    tell: 'A reagent or observation (silver mirror, red ppt, yellow ppt) is given — match the test to the functional group.',
    moves: [
      'Tollens (ammoniacal AgNO3): aldehydes give a silver mirror; ketones do not.',
      'Fehling: aliphatic aldehydes only — aromatic aldehydes like benzaldehyde are negative.',
      'Iodoform (I2/NaOH): CH3CO– or CH3CH(OH)– gives a yellow precipitate of CHI3.',
      '2,4-DNP: all aldehydes and ketones give an orange-red precipitate.',
    ],
    formula: '\\mathrm{RCHO} + 2[\\mathrm{Ag(NH_3)_2}]^+ + 3\\mathrm{OH^-} \\rightarrow \\mathrm{RCOO^-} + 2\\mathrm{Ag}\\downarrow + 4\\mathrm{NH_3} + 2\\mathrm{H_2O}',
    note: 'Benzaldehyde gives Tollens (silver mirror) but is negative to Fehling’s solution.',
  },

  // ------------------------------------------------------------ Coordination compounds
  {
    id: 'chem-coord-naming',
    chapterId: 'chem-coordination',
    title: 'IUPAC naming, formulas & oxidation state',
    priority: 'core',
    tell: 'A complex formula is given and a name or the metal’s oxidation state is asked.',
    moves: [
      'Ligands are named alphabetically before the metal; anionic ligands end in -o (chlorido, cyanido, hydroxido).',
      'Neutral ligands keep their names (ammine, aqua, carbonyl); en is ethane-1,2-diamine.',
      'Oxidation state: x + (sum of ligand charges) = charge on the complex ion.',
      'Anionic complexes end in -ate: ferrate, cuprate, nickelate, platinate.',
    ],
    formula: 'x + \\sum(\\text{ligand charges}) = \\text{charge on the complex}',
    note: 'In K4[Fe(CN)6] the complex ion is [Fe(CN)6]^4−: x + 6(−1) = −4 gives x = +2.',
  },
  {
    id: 'chem-coord-isomer',
    chapterId: 'chem-coordination',
    title: 'Geometrical and optical isomer counts',
    priority: 'core',
    tell: 'A complex is given and the number of stereoisomers or whether it is optically active is asked.',
    moves: [
      'Square planar [MA2B2] → 2 geometrical isomers (cis and trans), never optical.',
      'Octahedral [MA4B2] and [MA3B3] → 2 geometrical isomers (cis/trans, fac/mer); both optically inactive.',
      'Bidentate ligands such as en: [M(en)3] and cis-[M(en)2Cl2] are optically active (d and l).',
      'Tetrahedral complexes are not optically active when two ligands are identical ([MA2B2]).',
    ],
    formula: '\\mathrm{[MA_4B_2]:\\ 2\\ (cis,trans)},\\quad \\mathrm{[MA_3B_3]:\\ 2\\ (fac,mer)},\\quad \\mathrm{[M(en)_3]^{3+}:\\ 2\\ (d,l)}',
    note: 'For [Co(en)2Cl2]+ the cis form is chiral; the trans form is achiral.',
  },
  {
    id: 'chem-coord-magnetism',
    chapterId: 'chem-coordination',
    title: 'Spin-only magnetic moment and EAN',
    priority: 'core',
    tell: 'A complex is given and its magnetic moment, spin state or effective atomic number is asked.',
    moves: [
      'Find the d-electron count from the metal’s oxidation state.',
      'Strong-field ligands (CN−, CO, NH3) pair electrons → low spin; weak-field (F−, H2O, Cl−) → high spin.',
      'Count unpaired electrons n, then μ = √(n(n + 2)) BM.',
      'EAN = Z − oxidation state + 2 × (number of ligands).',
    ],
    formula: '\\mu = \\sqrt{n(n+2)}\\,\\text{BM},\\qquad \\mathrm{EAN} = Z - \\text{ox} + 2\\,\\mathrm{CN}',
    note: 'n = 1 → 1.73, n = 2 → 2.83, n = 3 → 3.87, n = 4 → 4.90, n = 5 → 5.92 BM; n = 0 is diamagnetic.',
  },

  // ------------------------------------------------------------ Electrochemistry
  {
    id: 'chem-nernst-emf',
    chapterId: 'chem-electrochem',
    title: 'Cell potential and the Nernst shift',
    priority: 'core',
    tell: 'Two half-cells or an E° value with a reaction quotient Q — find E°cell or E at 298 K.',
    moves: [
      'E°cell = E°(cathode, reduction) − E°(anode, oxidation).',
      'The electrode with the larger reduction potential is the cathode.',
      'At 298 K: E = E° − (0.059/n) log Q, with n = electrons transferred.',
      'Q > 1 lowers E; Q < 1 raises E. At equilibrium E = 0 and E° = (0.059/n) log Kc.',
    ],
    formula: 'E^\\circ_{\\text{cell}} = E^\\circ_{\\text{cathode}} - E^\\circ_{\\text{anode}},\\qquad E = E^\\circ - \\frac{0.059}{n}\\log Q',
    note: 'A positive E°cell means the cell reaction is spontaneous as written.',
  },
  {
    id: 'chem-faraday-electrolysis',
    chapterId: 'chem-electrochem',
    title: 'Faraday’s laws and n-factors',
    priority: 'core',
    tell: 'Current and time (or moles of electrons) are given for electrolysis — use F = 96,500 C/mol.',
    moves: [
      'Charge Q = I × t; moles of electrons = Q / 96,500.',
      'Mass deposited m = (M × I × t) / (n × 96,500), where n = charge on the metal ion.',
      'For a redox species, faradays per mole = n-factor from the balanced half-reaction.',
      'MnO4−: n = 5 (acidic), 3 (neutral), 1 (strongly alkaline); Cr2O7²⁻: n = 6 (acidic).',
    ],
    formula: 'm = \\frac{M\\,I\\,t}{n\\,F},\\qquad F = 96{,}500\\ \\text{C mol}^{-1}',
    note: 'One faraday deposits one mole of Ag from Ag+ but only half a mole of Cu from Cu2+.',
  },

  // ------------------------------------------------------------ Hydrocarbons
  {
    id: 'chem-hydro-addition',
    chapterId: 'chem-hydrocarbons',
    title: 'Markovnikov addition & ozonolysis',
    priority: 'core',
    tell: 'An alkene with HX, H2O/H+, or O3/Zn — find the major product.',
    moves: [
      'Markovnikov: H adds to the carbon with more hydrogens; the halide goes to the more substituted carbon.',
      'Peroxide + HBr gives the anti-Markovnikov product (radical mechanism).',
      'Ozonolysis (O3 then Zn/H2O): cleave the C=C and put =O on each carbon.',
      '=CH2 gives methanal (HCHO); =CHR gives an aldehyde; =CR2 gives a ketone.',
    ],
    formula: '\\mathrm{CH_3CH{=}CH_2 + HBr} \\longrightarrow \\mathrm{CH_3CHBrCH_3}',
    note: 'With HBr/peroxide, propene gives 1-bromopropane (anti-Markovnikov).',
  },
  {
    id: 'chem-hydro-aromatic',
    chapterId: 'chem-hydrocarbons',
    title: 'Benzene EAS directing groups & isomer counts',
    priority: 'core',
    tell: 'A substituent on benzene is given (o/p or meta director) or the number of isomers is asked.',
    moves: [
      'Groups with lone pairs or alkyl groups (OH, NH2, OCH3, CH3) direct ortho/para.',
      'Electron-withdrawing groups (NO2, COOH, CHO, CN, SO3H) direct meta.',
      'Halogens direct ortho/para but deactivate the ring.',
      'Aromaticity test: cyclic, planar, fully conjugated and 4n + 2 π electrons.',
    ],
    formula: '\\mathrm{C_6H_5NO_2 + Cl_2 \\xrightarrow{FeCl_3} 3\\text{-chloronitrobenzene (meta)}}',
    note: 'Count isomers systematically: skeleton first, then position of the functional group.',
  },

  // ------------------------------------------------------------ p-block
  {
    id: 'chem-pblock-oxide',
    chapterId: 'chem-pblock',
    title: 'Oxide nature, inert pair & oxoacid strength',
    priority: 'core',
    tell: 'An oxide, oxoacid or group-13/14/15/16/17 fact is asked — locate the group first.',
    moves: [
      'Metal oxides near the metal side are basic; non-metal oxides are acidic; Al2O3, ZnO, BeO, SnO2 are amphoteric.',
      'Inert-pair effect: stability of +2 (group 14) and +1 (group 13) rises down the group (Pb2+ > Sn2+ > Ge2+).',
      'Oxoacid strength rises with more O atoms and with higher oxidation state of the central atom.',
      'Xe compounds: XeF2 linear (sp3d), XeF4 square planar (sp3d2), XeF6 distorted octahedral (sp3d3).',
    ],
    formula: '\\mathrm{HClO} < \\mathrm{HClO_2} < \\mathrm{HClO_3} < \\mathrm{HClO_4}',
    note: 'Al2O3 is amphoteric: it reacts with both HCl and NaOH.',
  },

  // ------------------------------------------------------------ GOC
  {
    id: 'chem-goc-stability',
    chapterId: 'chem-goc',
    title: 'Carbocation stability & aromaticity',
    priority: 'core',
    tell: 'A list of carbocations or cyclic species is given — rank stability or pick the aromatic one.',
    moves: [
      'Carbocation stability: 3° > 2° > 1° > CH3+ (more α-H → more hyperconjugation).',
      'Resonance stabilises: benzyl and allyl cations are far more stable than simple alkyl cations.',
      'Vinyl and phenyl cations are the least stable (sp2 carbon holds the positive charge).',
      'Aromatic: cyclic, planar, conjugated and 4n + 2 π electrons; 4n π = antiaromatic.',
    ],
    formula: '3^\\circ > 2^\\circ > 1^\\circ > \\mathrm{CH_3^+},\\qquad \\text{aromatic: } (4n+2)\\,\\pi\\,e^-',
    note: 'Cyclopentadienyl anion (6π) is aromatic; cyclopentadienyl cation (4π) is antiaromatic.',
  },

  // ------------------------------------------------------------ Chemical bonding
  {
    id: 'chem-bond-vsepr',
    chapterId: 'chem-bonding',
    title: 'VSEPR shape, hybridisation & MOT bond order',
    priority: 'core',
    tell: 'A molecule is given — find hybridisation, shape and lone pairs; or a diatomic species for bond order.',
    moves: [
      'Steric number = bond pairs + lone pairs: 2 → sp, 3 → sp2, 4 → sp3, 5 → sp3d, 6 → sp3d2, 7 → sp3d3.',
      'Lone pairs occupy equatorial positions first and compress bond angles (lp–lp > lp–bp > bp–bp).',
      'Lone pairs: NH3 has 1, H2O has 2, SF4 has 1, ClF3 has 2, XeF4 has 2.',
      'Bond order = (bonding electrons − antibonding electrons) / 2; unpaired electrons → paramagnetic.',
    ],
    formula: '\\text{BO} = \\frac{N_b - N_a}{2}',
    note: 'O2 has bond order 2 and two unpaired electrons; N2 has bond order 3 and is diamagnetic.',
  },

  // ------------------------------------------------------------ Solutions
  {
    id: 'chem-colligative',
    chapterId: 'chem-solutions',
    title: 'Colligative properties & van’t Hoff factor',
    priority: 'core',
    tell: 'A solute mass, molality or concentration is given with Kf, Kb or a membrane — pick the colligative formula.',
    moves: [
      'Molality m = moles of solute / kg of solvent; convert mass w to moles using M.',
      'ΔTf = i·Kf·m; ΔTb = i·Kb·m; π = i·C·R·T (C in mol/L, T in kelvin).',
      'van’t Hoff factor i = actual number of particles per formula unit: NaCl → 2, CaCl2 → 3, Al2(SO4)3 → 5.',
      'Association (benzoic acid in benzene) gives i < 1 (dimer: i = 0.5).',
    ],
    formula: '\\Delta T_f = i\\,K_f\\,m,\\qquad \\Delta T_b = i\\,K_b\\,m,\\qquad \\Pi = i\\,C\\,R\\,T',
    note: 'Electrolytes give a larger depression/elevation than the same molality of a non-electrolyte.',
  },

  // ------------------------------------------------------------ d-block
  {
    id: 'chem-dblock-props',
    chapterId: 'chem-dblock',
    title: 'd-Block: n-factors, equivalent mass & ion colours',
    priority: 'core',
    tell: 'KMnO4/K2Cr2O7 in a medium or an aqueous transition-metal ion colour is asked.',
    moves: [
      'KMnO4 n-factor: 5 in acidic (→ Mn2+), 3 in neutral/faintly alkaline (→ MnO2), 1 in strongly alkaline (→ MnO4²⁻).',
      'K2Cr2O7 in acidic medium: Cr2O7²⁻ + 14H+ + 6e− → 2Cr3+ + 7H2O, so n = 6.',
      'Equivalent mass = molar mass / n-factor.',
      'Ion colours: Cu2+ blue, Fe3+ yellow, Fe2+ green, Mn2+ pink, Co2+ pink, Ni2+ green, Cr3+ green, Zn2+ colourless.',
    ],
    formula: 'E = \\frac{M}{n},\\qquad \\mathrm{Cr_2O_7^{2-}} + 14\\mathrm{H^+} + 6e^- \\rightarrow 2\\mathrm{Cr^{3+}} + 7\\mathrm{H_2O}',
    note: 'n-factor counts electrons gained per formula unit of the oxidising agent.',
  },

  // ------------------------------------------------------------ Atomic structure
  {
    id: 'chem-atomic-quantum',
    chapterId: 'chem-atomic',
    title: 'Quantum numbers, nodes & configurations',
    priority: 'core',
    tell: 'An orbital or element is given — find a node count, quantum number or number of unpaired electrons.',
    moves: [
      'n sets size and energy; l sets shape (0 = s, 1 = p, 2 = d, 3 = f); m sets orientation; s sets spin.',
      'Angular nodes = l; radial nodes = n − l − 1; total nodes = n − 1.',
      'Fill orbitals by Aufbau, then Hund’s rule; Cr (3d5 4s1) and Cu (3d10 4s1) are the standard exceptions.',
      'Unpaired electrons = number of singly occupied orbitals in the ground-state configuration.',
    ],
    formula: '\\text{radial} = n - l - 1,\\qquad \\text{angular} = l,\\qquad \\text{total} = n - 1',
    note: '3p has 1 radial node and 1 angular node; 4d has 1 radial and 2 angular nodes.',
  },

  // ------------------------------------------------------------ Bench: thermodynamics
  {
    id: 'chem-thermo-hess',
    chapterId: 'chem-thermo',
    title: 'Hess’s law and enthalpy of formation',
    priority: 'bench',
    tell: 'A reaction enthalpy is asked from a table of ΔHf values or via a cyclic route.',
    moves: [
      'ΔH°rxn = ΣΔHf°(products) − ΣΔHf°(reactants), with coefficients as written.',
      'ΔHf° of an element in its standard state is zero.',
      'Reverse a step → reverse the sign; multiply a step → multiply ΔH.',
      'Bond breaking is endothermic; bond formation is exothermic.',
    ],
    formula: '\\Delta H^\\circ = \\sum \\Delta H_f^\\circ(\\text{products}) - \\sum \\Delta H_f^\\circ(\\text{reactants})',
    note: 'Hess’s law works because enthalpy is a state function.',
  },
  {
    id: 'chem-thermo-gibbs',
    chapterId: 'chem-thermo',
    title: 'Gibbs energy and spontaneity',
    priority: 'bench',
    tell: 'ΔH, ΔS and T are given — decide spontaneity or find the crossover temperature.',
    moves: [
      'ΔG = ΔH − TΔS (T in kelvin, ΔS in kJ or J — match units).',
      'Spontaneous when ΔG < 0; at equilibrium ΔG = 0.',
      'ΔH < 0 and ΔS > 0 → spontaneous at all T; ΔH > 0 and ΔS < 0 → never.',
      'Crossover temperature T = ΔH / ΔS for the sign-flip case.',
    ],
    formula: '\\Delta G = \\Delta H - T\\Delta S',
    note: 'At the boiling point ΔG = 0, so Tb = ΔHvap / ΔSvap.',
  },

  // ------------------------------------------------------------ Bench: equilibrium
  {
    id: 'chem-equil-ionic',
    chapterId: 'chem-equilibrium',
    title: 'Kc/Kp, pH and solubility product',
    priority: 'bench',
    tell: 'An equilibrium constant, pH or solubility is asked — write the equilibrium expression first.',
    moves: [
      'Kp = Kc(RT)^Δn, with Δn = gaseous products − gaseous reactants.',
      'pH = −log[H+]; pH + pOH = 14 at 25 °C; for a weak acid [H+] = √(Ka·C).',
      'Buffer: pH = pKa + log([salt]/[acid]).',
      'For sparingly soluble MmXn: Ksp = (m^m · n^n)·s^(m+n), so AB2 gives Ksp = 4s³.',
    ],
    formula: 'K_p = K_c (RT)^{\\Delta n},\\qquad \\mathrm{pH} = -\\log[\\mathrm{H^+}]',
    note: 'A catalyst changes neither Kc nor the equilibrium position.',
  },

  // ------------------------------------------------------------ Bench: kinetics
  {
    id: 'chem-kinetics-order',
    chapterId: 'chem-kinetics',
    title: 'Rate law, half-life & Arrhenius',
    priority: 'bench',
    tell: 'Rate data or rate constants at two temperatures are given — find order, k or Ea.',
    moves: [
      'Order comes from the experimental rate law, not the balanced equation.',
      'First order: k = (2.303/t) log([A]0/[A]) and t½ = 0.693/k (independent of concentration).',
      'Zero order: [A] = [A]0 − kt and t½ = [A]0/(2k).',
      'Arrhenius: log(k2/k1) = (Ea/2.303R)(1/T1 − 1/T2).',
    ],
    formula: 'k = \\frac{2.303}{t}\\log\\frac{[A]_0}{[A]},\\qquad t_{1/2} = \\frac{0.693}{k}',
    note: 'Units of k: zero order mol L⁻¹ s⁻¹, first order s⁻¹, second order L mol⁻¹ s⁻¹.',
  },

  // ------------------------------------------------------------ Bench: organic nitrogen
  {
    id: 'chem-amine-basic',
    chapterId: 'chem-organic-n',
    title: 'Amine basicity and distinguishing tests',
    priority: 'bench',
    tell: 'An amine basicity order, preparation or test (Hinsberg, carbylamine) is asked.',
    moves: [
      'Aqueous phase (methyl series): 2° > 1° > 3° > NH3; gas phase: 3° > 2° > 1° > NH3 (inductive effect only).',
      'Aryl amines are weaker than alkyl amines (lone pair delocalised into the ring).',
      'Hinsberg test: 1° gives an alkali-soluble sulphonamide, 2° gives an insoluble one, 3° does not react.',
      'Carbylamine test: only 1° amines give isocyanides on heating with CHCl3/KOH.',
    ],
    formula: '\\mathrm{ArNH_2} < \\mathrm{NH_3} < \\mathrm{RNH_2},\\qquad \\text{aqueous methyl series: } \\mathrm{Me_2NH > MeNH_2 > Me_3N > NH_3}',
    note: 'In water, solvation and steric hindrance reverse the gas-phase 3° > 2° > 1° order.',
  },
  {
    id: 'chem-diazonium',
    chapterId: 'chem-organic-n',
    title: 'Diazonium salt conversions',
    priority: 'bench',
    tell: 'An aniline is treated with NaNO2/HCl at 0–5 °C — pick the substituent from the diazonium salt.',
    moves: [
      'Aniline + NaNO2 + HCl (273–278 K) → benzenediazonium chloride.',
      'CuCl/HCl → chlorobenzene; CuBr/HBr → bromobenzene; CuCN/KCN → benzonitrile.',
      'KI → iodobenzene; HBF4 + heat → fluorobenzene; H2O/H+ (warm) → phenol.',
      'Azo coupling: diazonium + phenol (mild alkaline) → p-hydroxyazobenzene (orange dye).',
    ],
    formula: '\\mathrm{C_6H_5NH_2} \\xrightarrow{\\mathrm{NaNO_2/HCl,\\ 273{-}278\\ K}} \\mathrm{C_6H_5N_2^+Cl^-} \\xrightarrow{\\mathrm{CuCl/HCl}} \\mathrm{C_6H_5Cl}',
    note: 'Diazonium salts are unstable above ~283 K and decompose to phenol and nitrogen.',
  },

  // ------------------------------------------------------------ Bench: biomolecules
  {
    id: 'chem-biomol-test',
    chapterId: 'chem-biomolecules',
    title: 'Biomolecule tests, linkages & monomers',
    priority: 'bench',
    tell: 'A carbohydrate, protein or polymer fact is asked — recall the test, linkage or monomer.',
    moves: [
      'Reducing sugars (glucose, fructose, maltose, lactose) reduce Tollens/Fehling; sucrose is non-reducing.',
      'Sucrose on hydrolysis gives glucose + fructose and inverts the sign of rotation.',
      'Peptide linkage is –CO–NH–; glycosidic linkage joins sugar units.',
      'Cellulose → β-D-glucose; starch → α-D-glucose; nylon-6,6 from adipic acid + hexamethylenediamine.',
    ],
    formula: '\\mathrm{C_{12}H_{22}O_{11} + H_2O} \\xrightarrow{\\mathrm{H^+}} \\mathrm{C_6H_{12}O_6\\,(glucose) + C_6H_{12}O_6\\,(fructose)}',
    note: 'Starch gives a blue-black colour with iodine; cellulose does not.',
  },
]

export const patterns: Pattern[] = rawPatterns.map((pattern) => ({
  ...pattern,
  subject: 'chemistry',
}))
