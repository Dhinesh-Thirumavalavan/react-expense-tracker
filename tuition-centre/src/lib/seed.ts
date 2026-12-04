import type { DB, Chapter, Marks, Mcq, PatternPart, Question, Student, Subject } from './types'
import { addDays, iso, parse, rng, today } from './utils'

export const SEED_VERSION = 3

const P70: PatternPart[] = [
  { part: 'Part I', marks: 1, asked: 15, answer: 15 },
  { part: 'Part II', marks: 2, asked: 9, answer: 6 },
  { part: 'Part III', marks: 3, asked: 9, answer: 6 },
  { part: 'Part IV', marks: 5, asked: 5, answer: 5 },
]
const P90: PatternPart[] = [
  { part: 'Part I', marks: 1, asked: 20, answer: 20 },
  { part: 'Part II', marks: 2, asked: 10, answer: 7 },
  { part: 'Part III', marks: 3, asked: 10, answer: 7 },
  { part: 'Part IV', marks: 5, asked: 7, answer: 7 },
]

const subjects: Subject[] = [
  { id: 'phy', name: 'Physics', short: 'PHY', color: '#6366f1', theoryMarks: 70, pattern: P70 },
  { id: 'che', name: 'Chemistry', short: 'CHE', color: '#10b981', theoryMarks: 70, pattern: P70 },
  { id: 'mat', name: 'Mathematics', short: 'MAT', color: '#f59e0b', theoryMarks: 90, pattern: P90 },
  { id: 'bio', name: 'Biology', short: 'BIO', color: '#ec4899', theoryMarks: 70, pattern: P70 },
  { id: 'cs', name: 'Computer Science', short: 'CS', color: '#0ea5e9', theoryMarks: 70, pattern: P70 },
]

const chapterNames: Record<string, string[]> = {
  phy: [
    'Electrostatics',
    'Current Electricity',
    'Magnetism and Magnetic Effects of Electric Current',
    'Electromagnetic Induction and Alternating Current',
    'Electromagnetic Waves',
    'Ray Optics',
    'Wave Optics',
    'Dual Nature of Radiation and Matter',
    'Atomic and Nuclear Physics',
    'Semiconductor Electronics',
    'Communication Systems',
  ],
  che: [
    'Metallurgy',
    'p-Block Elements – I',
    'p-Block Elements – II',
    'Transition and Inner Transition Elements',
    'Coordination Chemistry',
    'Solid State',
    'Chemical Kinetics',
    'Ionic Equilibrium',
    'Electro Chemistry',
    'Surface Chemistry',
    'Hydroxy Compounds and Ethers',
    'Carbonyl Compounds and Carboxylic Acids',
    'Organic Nitrogen Compounds',
    'Biomolecules',
    'Chemistry in Everyday Life',
  ],
  mat: [
    'Applications of Matrices and Determinants',
    'Complex Numbers',
    'Theory of Equations',
    'Inverse Trigonometric Functions',
    'Two Dimensional Analytical Geometry – II',
    'Applications of Vector Algebra',
    'Applications of Differential Calculus',
    'Differentials and Partial Derivatives',
    'Applications of Integration',
    'Ordinary Differential Equations',
    'Probability Distributions',
    'Discrete Mathematics',
  ],
  bio: [
    'Bot: Asexual and Sexual Reproduction in Plants',
    'Bot: Classical Genetics',
    'Bot: Principles and Processes of Biotechnology',
    'Bot: Principles of Ecology',
    'Zoo: Human Reproduction',
    'Zoo: Principles of Inheritance and Variation',
    'Zoo: Molecular Genetics',
    'Zoo: Evolution',
    'Zoo: Immunology',
    'Zoo: Biodiversity and its Conservation',
  ],
  cs: [
    'Function',
    'Data Abstraction',
    'Scoping',
    'Algorithmic Strategies',
    'Python – Variables and Operators',
    'Control Structures',
    'Python Functions',
    'Strings and String Manipulation',
    'Lists, Tuples, Sets and Dictionary',
    'Python Classes and Objects',
    'Database Concepts',
    'Structured Query Language (SQL)',
    'Python and CSV Files',
    'Importing C++ Programs in Python',
    'Data Visualization Using PyPlot',
  ],
}

const chapters: Chapter[] = Object.entries(chapterNames).flatMap(([sid, names]) =>
  names.map((name, i) => ({ id: `${sid}-${i + 1}`, subjectId: sid, no: i + 1, name })),
)

// q(subject, chapterNo, marks, text, important, repeatedYears)
type QSeed = [string, number, Marks, string, boolean, string[]]
const M24 = 'Mar 2024'
const M25 = 'Mar 2025'
const M26 = 'Mar 2026'
const J25 = 'Jun 2025'

const qSeeds: QSeed[] = [
  // Physics — Electrostatics
  ['phy', 1, 2, "State Coulomb's law in vector form.", true, [M24, M26]],
  ['phy', 1, 2, 'What is an equipotential surface? Give two of its properties.', true, [M25]],
  ['phy', 1, 2, 'Define electric flux and give its SI unit.', false, [M24]],
  ['phy', 1, 2, 'What is corona discharge (action of points)?', false, []],
  ['phy', 1, 2, 'Define capacitance. Give its SI unit.', true, []],
  ['phy', 1, 3, 'Distinguish between polar and non-polar molecules with examples.', false, [J25]],
  ['phy', 1, 3, 'Explain the principle of a lightning arrester.', true, [M25]],
  ['phy', 1, 3, 'Obtain the expression for the energy stored in a parallel plate capacitor.', true, [M24, M26]],
  ['phy', 1, 3, 'Explain why charges reside only on the surface of a conductor.', false, []],
  ['phy', 1, 5, 'Calculate the electric field due to a dipole at a point on its axial line.', true, [M24, M25, M26]],
  ['phy', 1, 5, 'Explain in detail the construction and working of a Van de Graaff generator.', true, [M25]],
  ['phy', 1, 5, "Obtain the expression for the electric field due to an infinitely long charged wire using Gauss's law.", true, [M24, J25]],
  ['phy', 1, 5, 'Derive an expression for the capacitance of a parallel plate capacitor when a dielectric slab is inserted.', false, [M26]],
  // Physics — Current Electricity
  ['phy', 2, 2, 'Define drift velocity and mobility of electrons.', true, [M25]],
  ['phy', 2, 2, "State Kirchhoff's current rule and voltage rule.", true, [M24, M26]],
  ['phy', 2, 2, 'Define temperature coefficient of resistance.', false, []],
  ['phy', 2, 3, 'Obtain the equivalent resistance of resistors connected in parallel.', false, [M24]],
  ['phy', 2, 3, 'State and explain Joule’s law of heating.', true, []],
  ['phy', 2, 5, "Obtain the condition for bridge balance in Wheatstone's bridge.", true, [M24, M25, M26]],
  ['phy', 2, 5, 'Describe the microscopic model of current and obtain the microscopic form of Ohm’s law.', true, [M25]],
  ['phy', 2, 5, 'Explain the determination of the internal resistance of a cell using a potentiometer.', false, [J25]],
  // Physics — Magnetism / EMI / Optics
  ['phy', 3, 2, "State Ampère's circuital law.", true, [M26]],
  ['phy', 3, 5, 'Explain the principle, construction and working of a moving coil galvanometer.', true, [M24, M25]],
  ['phy', 3, 5, 'Using the Biot–Savart law, find the magnetic field along the axis of a circular coil carrying current.', true, [M26]],
  ['phy', 4, 5, 'Explain the construction and working of a transformer.', true, [M24, M25, M26]],
  ['phy', 4, 3, 'What are eddy currents? Give their applications.', false, [M25]],
  ['phy', 6, 5, "Derive the lens maker's formula.", true, [M24, M26]],
  ['phy', 6, 3, 'Obtain the equation for the radius of the illumination (circle of light) of an object in water.', false, []],
  // Chemistry
  ['che', 1, 2, 'What is meant by flux in metallurgy? Give an example.', true, [M25]],
  ['che', 1, 2, 'Define gangue.', false, []],
  ['che', 1, 3, 'Explain the zone refining process with a suitable example.', true, [M24, M26]],
  ['che', 1, 5, 'Explain the applications of the Ellingham diagram.', true, [M24, M25]],
  ['che', 5, 2, 'Define coordination number with an example.', false, [M26]],
  ['che', 5, 5, 'On the basis of VB theory, explain the geometry and magnetic property of [Ni(CN)₄]²⁻.', true, [M24, M26]],
  ['che', 7, 2, 'Define the order of a reaction.', true, [M25]],
  ['che', 7, 3, 'Derive the expression for the half-life period of a first order reaction.', true, [M24, M25, M26]],
  ['che', 7, 5, 'Explain the effect of temperature on reaction rate using the Arrhenius equation.', true, [J25]],
  ['che', 9, 5, "State Kohlrausch's law and give its applications.", true, [M24, M26]],
  ['che', 9, 3, 'Explain the working of a Leclanché cell.', false, []],
  ['che', 11, 3, 'How will you distinguish 1°, 2° and 3° alcohols using the Lucas test?', true, [M25]],
  // Mathematics
  ['mat', 1, 2, 'Find the adjoint of the matrix [[2, 3], [1, 4]].', false, []],
  ['mat', 1, 3, "Solve by Cramer's rule: 5x − 2y + 16 = 0, x + 3y − 7 = 0.", true, [M24]],
  ['mat', 1, 5, 'Solve by the matrix inversion method: 2x + 5y = −2, x + 2y = −3.', true, [M25, M26]],
  ['mat', 1, 5, 'Test the consistency of the system x − y + z = −9, 2x − 2y + 2z = −18, 3x − 3y + 3z + 27 = 0 using the rank method.', false, [J25]],
  ['mat', 2, 2, 'Find the modulus of (1 + i)/(1 − i).', false, []],
  ['mat', 2, 3, 'Find the square root of 6 − 8i.', true, [M24, M26]],
  ['mat', 2, 5, 'Find all cube roots of 8i and show that they form an equilateral triangle on the Argand plane.', true, [M25]],
  ['mat', 4, 2, 'Find the principal value of sin⁻¹(−1/2).', false, [M24]],
  ['mat', 7, 5, 'Find the intervals of monotonicity and the local extrema of f(x) = x³ − 3x + 1.', true, [M24, M25, M26]],
  ['mat', 9, 5, 'Find the area of the region bounded by the parabola y = x² and the line y = x.', true, [M25, M26]],
  ['mat', 11, 5, 'A fair die is rolled 10 times. Find the probability of getting exactly 4 sixes.', false, []],
  ['mat', 12, 3, 'Construct the truth table for (p ∧ q) → ¬p.', true, [M24]],
  // Biology
  ['bio', 2, 5, "Explain Mendel's dihybrid cross with a checkerboard.", true, [M24, M25, M26]],
  ['bio', 2, 2, 'What is a test cross? Why is it called so?', true, [M25]],
  ['bio', 3, 5, 'Describe the steps involved in recombinant DNA technology.', true, [M24, M26]],
  ['bio', 5, 5, 'Explain the process of spermatogenesis with a diagram.', true, [M24, M25]],
  ['bio', 5, 2, 'Name the hormones secreted by the placenta.', false, [J25]],
  ['bio', 7, 3, 'Why is DNA replication called semi-conservative?', true, [M26]],
  ['bio', 9, 3, 'Differentiate between active and passive immunity.', true, [M24]],
  // Computer Science
  ['cs', 1, 2, 'What is a subroutine?', false, [M24]],
  ['cs', 1, 3, 'Differentiate between pure and impure functions with examples.', true, [M25, M26]],
  ['cs', 3, 5, 'Explain the types of variable scope (LEGB rule) with examples.', true, [M24, M25]],
  ['cs', 4, 5, 'Explain the bubble sort algorithm with an example.', true, [M26]],
  ['cs', 7, 2, 'What is a lambda function in Python?', true, [M25]],
  ['cs', 7, 5, 'Explain the different types of function arguments in Python with examples.', true, [M24, M26]],
  ['cs', 9, 5, 'Explain the different list methods in Python with examples.', false, [J25]],
  ['cs', 12, 2, 'What is a constraint in SQL? Name any two.', true, [M24]],
  ['cs', 12, 5, 'Explain the DDL commands in SQL with examples.', true, [M25, M26]],
]

type MSeed = [string, number, string, string[], number]
const mSeeds: MSeed[] = [
  ['phy', 1, 'The SI unit of electric flux is', ['N C⁻¹', 'N m² C⁻¹', 'N m C⁻¹', 'C m⁻²'], 1],
  ['phy', 1, 'The electric field inside a charged hollow conducting sphere is', ['Maximum', 'Equal to that on the surface', 'Zero', 'Infinite'], 2],
  ['phy', 1, 'The capacitance of a parallel plate capacitor (vacuum) is', ['ε₀A/d', 'ε₀d/A', 'A/(ε₀d)', 'ε₀Ad'], 0],
  ['phy', 1, 'Work done in moving a charge on an equipotential surface is', ['Positive', 'Negative', 'Zero', 'Infinite'], 2],
  ['phy', 1, 'Electric field due to an infinite plane sheet of charge (density σ) is', ['σ/ε₀', 'σ/2ε₀', '2σ/ε₀', 'σε₀'], 1],
  ['phy', 1, 'Two capacitors of 2 µF and 4 µF are connected in series. The effective capacitance is', ['6 µF', '2 µF', '4/3 µF', '3/4 µF'], 2],
  ['phy', 1, 'The SI unit of electric dipole moment is', ['C m', 'C m⁻¹', 'N C⁻¹', 'C² m'], 0],
  ['phy', 1, 'The dielectric constant of a metal is', ['0', '1', 'Between 1 and 10', 'Infinity'], 3],
  ['phy', 2, 'The SI unit of resistivity is', ['Ω', 'Ω m', 'Ω m⁻¹', 'S m'], 1],
  ['phy', 2, "Kirchhoff's current rule is based on the conservation of", ['Energy', 'Momentum', 'Charge', 'Mass'], 2],
  ['phy', 2, 'Current in terms of drift velocity is', ['I = neAv_d', 'I = ne/Av_d', 'I = nAv_d/e', 'I = eAv_d/n'], 0],
  ['phy', 2, 'A carbon resistor has bands brown, black, red. Its resistance is', ['10 Ω', '100 Ω', '1 kΩ', '10 kΩ'], 2],
  ['che', 1, 'Aluminium is extracted by the', ['Mond process', 'Hall–Héroult process', 'Van Arkel method', 'Bessemer process'], 1],
  ['che', 1, 'Froth flotation is used to concentrate', ['Oxide ores', 'Carbonate ores', 'Sulphide ores', 'Halide ores'], 2],
  ['che', 7, 'The unit of the rate constant of a first order reaction is', ['mol L⁻¹ s⁻¹', 's⁻¹', 'L mol⁻¹ s⁻¹', 'mol s⁻¹'], 1],
  ['che', 7, 'The half-life of a first order reaction is', ['0.693/k', 'k/0.693', '0.693k', '1/k'], 0],
  ['che', 8, 'The pH of 0.001 M HCl solution is', ['1', '2', '3', '11'], 2],
  ['che', 5, 'The coordination number of Fe in [Fe(CN)₆]⁴⁻ is', ['4', '2', '3', '6'], 3],
  ['che', 6, 'Number of atoms per unit cell in a bcc lattice is', ['1', '2', '4', '6'], 1],
  ['che', 6, 'Number of atoms per unit cell in an fcc lattice is', ['1', '2', '4', '8'], 2],
  ['mat', 1, 'If A is a 3 × 3 matrix with |A| = 5, then |adj A| is', ['5', '15', '25', '125'], 2],
  ['mat', 1, 'The rank of the 3 × 3 identity matrix is', ['0', '1', '2', '3'], 3],
  ['mat', 2, 'The value of i²⁰²⁶ is', ['1', '−1', 'i', '−i'], 1],
  ['mat', 2, 'The modulus of 3 + 4i is', ['5', '7', '25', '√7'], 0],
  ['mat', 4, 'The principal value of sin⁻¹(1) is', ['0', 'π/4', 'π/2', 'π'], 2],
  ['mat', 5, 'The eccentricity of a parabola is', ['0', '1', 'Less than 1', 'Greater than 1'], 1],
  ['mat', 9, 'The value of ∫₀^π sin x dx is', ['0', '1', '2', 'π'], 2],
  ['mat', 10, 'The order of the differential equation d²y/dx² + (dy/dx)³ = 0 is', ['1', '2', '3', '6'], 1],
  ['mat', 11, 'The mean of a binomial distribution with n = 10, p = 0.5 is', ['2.5', '5', '10', '0.5'], 1],
  ['bio', 2, 'The father of genetics is', ['Charles Darwin', 'Gregor Mendel', 'Hugo de Vries', 'T. H. Morgan'], 1],
  ['bio', 2, 'A test cross is a cross between F₁ and its', ['Dominant parent', 'Recessive parent', 'Another F₁', 'F₂ hybrid'], 1],
  ['bio', 1, 'Pollination by wind is called', ['Hydrophily', 'Entomophily', 'Anemophily', 'Zoophily'], 2],
  ['bio', 1, 'Double fertilization is a characteristic feature of', ['Gymnosperms', 'Angiosperms', 'Pteridophytes', 'Bryophytes'], 1],
  ['bio', 7, 'DNA replication is', ['Conservative', 'Semi-conservative', 'Dispersive', 'Non-conservative'], 1],
  ['bio', 5, 'hCG is secreted by the', ['Pituitary', 'Ovary', 'Placenta', 'Hypothalamus'], 2],
  ['cs', 5, 'The output of 7 // 2 in Python is', ['3.5', '3', '4', '1'], 1],
  ['cs', 9, 'The type of (1, 2) in Python is', ['list', 'set', 'tuple', 'dict'], 2],
  ['cs', 7, 'Which keyword is used to define a function in Python?', ['func', 'define', 'def', 'function'], 2],
  ['cs', 12, 'Which SQL command removes a table along with its structure?', ['DELETE', 'DROP', 'REMOVE', 'TRUNCATE'], 1],
  ['cs', 8, 'The value of len("Tamil") is', ['4', '5', '6', 'Error'], 1],
  ['cs', 9, 'Which data type stores key–value pairs?', ['List', 'Tuple', 'Set', 'Dictionary'], 3],
  ['cs', 1, 'A function that always gives the same output for the same input, with no side effects, is', ['Impure function', 'Pure function', 'Recursive function', 'Lambda'], 1],
  ['cs', 4, 'The worst-case time complexity of selection sort is', ['O(n)', 'O(log n)', 'O(n log n)', 'O(n²)'], 3],
]

const studentSeeds: [string, string, string, string[], string][] = [
  ['Arun Kumar S', 'Govt. Hr. Sec. School, Thanjavur', 'Computer Science', ['phy', 'che', 'mat', 'cs'], '98400 11223'],
  ['Divya Lakshmi M', "St. Mary's Girls Hr. Sec. School", 'Bio-Maths', ['phy', 'che', 'mat', 'bio'], '98400 22314'],
  ['Mohammed Irfan', 'Govt. Hr. Sec. School, Thanjavur', 'Computer Science', ['phy', 'che', 'mat', 'cs'], '97890 43120'],
  ['Priya Dharshini K', 'Kamala Subramaniam Matric', 'Bio-Maths', ['phy', 'che', 'mat', 'bio'], '99441 55670'],
  ['Santhosh R', 'Blake Hr. Sec. School', 'Computer Science', ['phy', 'mat', 'cs'], '90030 77812'],
  ['Harini V', "St. Mary's Girls Hr. Sec. School", 'Bio-Maths', ['phy', 'che', 'bio'], '94433 21009'],
  ['Gokul Raj P', 'Blake Hr. Sec. School', 'Bio-Maths', ['phy', 'che', 'mat', 'bio'], '96000 31245'],
  ['Sneha J', 'Kamala Subramaniam Matric', 'Computer Science', ['phy', 'che', 'mat', 'cs'], '98942 66110'],
  ['Vignesh T', 'Govt. Boys Hr. Sec. School', 'Bio-Maths', ['phy', 'che', 'mat'], '97510 88213'],
  ['Keerthana S', "St. Mary's Girls Hr. Sec. School", 'Bio-Maths', ['phy', 'che', 'mat', 'bio'], '99620 12873'],
  ['Naveen Kumar B', 'Govt. Boys Hr. Sec. School', 'Computer Science', ['phy', 'che', 'mat', 'cs'], '93611 40022'],
  ['Abinaya R', 'Kamala Subramaniam Matric', 'Bio-Maths', ['che', 'mat', 'bio'], '95009 76541'],
]

export const DEMO_STUDENT_ID = 'stu-1'
export const DEMO_TEST_ID = 'test-phy-es'
export const DEMO_EXAM_ID = 'exam-phy-rt1'

export function buildSeed(): DB {
  const r = rng(42)
  const t = today()
  const ability: Record<string, number> = {}

  const students: Student[] = studentSeeds.map(([name, school, group, subjectIds, phone], i) => {
    const id = `stu-${i + 1}`
    ability[id] = 0.48 + r() * 0.42
    return {
      id,
      name,
      rollNo: `VT26${String(i + 1).padStart(3, '0')}`,
      phone,
      school,
      group,
      subjectIds,
      yearId: 'ay-2026',
      joined: addDays(t, -150 + Math.floor(r() * 30)),
      monthlyFee: subjectIds.length * 750,
    }
  })
  ability['stu-1'] = 0.78

  const questions: Question[] = qSeeds.map(([s, ch, marks, text, important, repeatedYears], i) => ({
    id: `q-${i + 1}`,
    subjectId: s,
    chapterId: `${s}-${ch}`,
    marks,
    text,
    important,
    repeatedYears,
    createdAt: addDays(t, -90 + i),
  }))

  const mcqs: Mcq[] = mSeeds.map(([s, ch, text, options, answer], i) => ({
    id: `m-${i + 1}`,
    subjectId: s,
    chapterId: `${s}-${ch}`,
    text,
    options,
    answer,
  }))
  const mcqIdsFor = (sid: string, chs?: number[]) =>
    mcqs.filter((m) => m.subjectId === sid && (!chs || chs.includes(Number(m.chapterId.split('-')[1])))).map((m) => m.id)

  const tests = [
    { id: DEMO_TEST_ID, title: 'Electrostatics – Quick Test', subjectId: 'phy', mcqIds: mcqIdsFor('phy', [1]), durationMin: 10, published: false, createdAt: addDays(t, -1) },
    { id: 'test-phy-ce', title: 'Current Electricity – 1 Mark Drill', subjectId: 'phy', mcqIds: mcqIdsFor('phy', [2]), durationMin: 5, published: true, createdAt: addDays(t, -12) },
    { id: 'test-che-1', title: 'Metallurgy, Kinetics & Solid State', subjectId: 'che', mcqIds: mcqIdsFor('che'), durationMin: 10, published: true, createdAt: addDays(t, -10) },
    { id: 'test-mat-1', title: 'Maths One-Markers – Set 1', subjectId: 'mat', mcqIds: mcqIdsFor('mat'), durationMin: 12, published: true, createdAt: addDays(t, -8) },
    { id: 'test-bio-1', title: 'Genetics & Reproduction', subjectId: 'bio', mcqIds: mcqIdsFor('bio'), durationMin: 8, published: true, createdAt: addDays(t, -6) },
    { id: 'test-cs-1', title: 'Python Basics & SQL', subjectId: 'cs', mcqIds: mcqIdsFor('cs'), durationMin: 8, published: true, createdAt: addDays(t, -5) },
  ]

  const attempts: DB['attempts'] = []
  for (const test of tests.filter((x) => x.published)) {
    for (const s of students.filter((st) => st.subjectIds.includes(test.subjectId))) {
      if (r() < 0.25) continue
      const answers = test.mcqIds.map((mid) => {
        const m = mcqs.find((x) => x.id === mid)!
        return r() < ability[s.id] + 0.08 ? m.answer : (m.answer + 1 + Math.floor(r() * 3)) % 4
      })
      const score = answers.filter((a, i) => a === mcqs.find((x) => x.id === test.mcqIds[i])!.answer).length
      const day = addDays(test.createdAt, 1 + Math.floor(r() * 4))
      attempts.push({
        id: `att-${test.id}-${s.id}`,
        testId: test.id,
        studentId: s.id,
        answers,
        score,
        total: test.mcqIds.length,
        timeSec: 120 + Math.floor(r() * 300),
        at: `${day}T${String(17 + Math.floor(r() * 4)).padStart(2, '0')}:${String(Math.floor(r() * 60)).padStart(2, '0')}:00`,
      })
    }
  }

  const exams: DB['exams'] = [
    { id: 'exam-phy-ut1', title: 'Unit Test 1 – Physics', subjectId: 'phy', date: addDays(t, -40), maxMarks: 50, syllabus: 'Electrostatics, Current Electricity', status: 'published' },
    { id: 'exam-che-ut1', title: 'Unit Test 1 – Chemistry', subjectId: 'che', date: addDays(t, -36), maxMarks: 50, syllabus: 'Metallurgy, p-Block I', status: 'published' },
    { id: 'exam-mat-ut1', title: 'Unit Test 1 – Mathematics', subjectId: 'mat', date: addDays(t, -33), maxMarks: 50, syllabus: 'Matrices, Complex Numbers', status: 'published' },
    { id: 'exam-phy-ut2', title: 'Unit Test 2 – Physics', subjectId: 'phy', date: addDays(t, -19), maxMarks: 50, syllabus: 'Magnetism, EMI & AC', status: 'published' },
    { id: 'exam-mat-ut2', title: 'Unit Test 2 – Mathematics', subjectId: 'mat', date: addDays(t, -15), maxMarks: 50, syllabus: 'Theory of Equations, Inverse Trigonometry', status: 'published' },
    { id: 'exam-bio-ut1', title: 'Unit Test 1 – Biology', subjectId: 'bio', date: addDays(t, -12), maxMarks: 50, syllabus: 'Reproduction, Classical Genetics', status: 'published' },
    { id: 'exam-cs-ut1', title: 'Unit Test 1 – Computer Science', subjectId: 'cs', date: addDays(t, -10), maxMarks: 50, syllabus: 'Function to Control Structures', status: 'published' },
    { id: DEMO_EXAM_ID, title: 'Revision Test 1 – Physics', subjectId: 'phy', date: addDays(t, -1), maxMarks: 70, syllabus: 'Units 1 – 6 (Full portion, public exam pattern)', status: 'marks-entry' },
    { id: 'exam-che-rt1', title: 'Revision Test 1 – Chemistry', subjectId: 'che', date: addDays(t, 6), maxMarks: 70, syllabus: 'Units 1 – 7', status: 'scheduled' },
    { id: 'exam-mat-hy', title: 'Half-Yearly Model – Mathematics', subjectId: 'mat', date: addDays(t, 11), maxMarks: 90, syllabus: 'Full portion', status: 'scheduled' },
  ]
  const marks: DB['marks'] = []
  for (const e of exams.filter((x) => x.status === 'published')) {
    for (const s of students.filter((st) => st.subjectIds.includes(e.subjectId))) {
      const absent = r() < 0.05
      const v = Math.min(e.maxMarks, Math.max(8, Math.round(e.maxMarks * (ability[s.id] + (r() - 0.45) * 0.22))))
      marks.push({ examId: e.id, studentId: s.id, marks: absent ? null : v })
    }
  }

  const papers: DB['papers'] = []
  for (const year of [2024, 2025, 2026]) {
    for (const s of subjects) {
      papers.push({ id: `pp-${s.id}-${year}-m`, subjectId: s.id, year, session: 'March', fileName: `TN_12th_${s.name.replace(/\s+/g, '_')}_March_${year}.pdf`, sizeKb: 600 + Math.floor(r() * 900) })
      if (year !== 2026 || r() < 0.4)
        papers.push({ id: `pp-${s.id}-${year}-j`, subjectId: s.id, year, session: 'June (Supplementary)', fileName: `TN_12th_${s.name.replace(/\s+/g, '_')}_June_${year}.pdf`, sizeKb: 500 + Math.floor(r() * 800) })
    }
  }

  const attendance: DB['attendance'] = []
  for (let d = 30; d >= 1; d--) {
    const date = addDays(t, -d)
    const dow = parse(date).getDay()
    if (dow === 0) continue
    attendance.push({ date, marked: true, present: students.filter((s) => r() < 0.8 + ability[s.id] * 0.18).map((s) => s.id) })
  }

  const fees: DB['fees'] = []
  const now = new Date()
  for (let k = 3; k >= 0; k--) {
    const m = new Date(now.getFullYear(), now.getMonth() - k, 1)
    const ym = iso(m).slice(0, 7)
    for (const s of students) {
      const paid = k > 0 ? r() < 0.94 : r() < 0.55
      fees.push({ id: `fee-${s.id}-${ym}`, studentId: s.id, month: ym, amount: s.monthlyFee, paidOn: paid ? iso(new Date(m.getFullYear(), m.getMonth(), 2 + Math.floor(r() * 8))) : null })
    }
  }

  const announcements: DB['announcements'] = [
    { id: 'an-1', title: 'Revision Test 1 – Chemistry on ' + addDays(t, 6).slice(8) + 'th', body: 'Units 1 to 7. Bring your own answer booklet and blue/black pen. Reporting time 5:30 PM.', audience: 'che', pinned: true, at: `${addDays(t, -1)}T18:20:00`, by: 'Ramesh Sir' },
    { id: 'an-2', title: 'Half-Yearly Model Exam schedule released', body: 'The full model exam timetable is now in the Exam Calendar. Practise all Important and Repeated questions for each unit.', audience: 'all', pinned: false, at: `${addDays(t, -3)}T19:05:00`, by: 'Suresh Sir' },
    { id: 'an-3', title: 'Special class on Sunday', body: 'Extra Physics problem-solving class this Sunday 9:00 AM – 12:00 PM. Attendance compulsory.', audience: 'phy', pinned: false, at: `${addDays(t, -5)}T17:40:00`, by: 'Ramesh Sir' },
    { id: 'an-4', title: 'December fees reminder', body: 'Kindly pay this month’s fees before the 10th. UPI and cash accepted at the office.', audience: 'all', pinned: false, at: `${addDays(t, -8)}T10:00:00`, by: 'Suresh Sir' },
  ]

  const y = now.getMonth() >= 5 ? now.getFullYear() + 1 : now.getFullYear()
  const events: DB['events'] = [
    ...exams.map((e) => ({ id: `ev-${e.id}`, title: e.title, date: e.date, type: 'offline' as const, subjectId: e.subjectId })),
    { id: 'ev-mcq-1', title: 'MCQ: Maths One-Markers – Set 1 closes', date: addDays(t, 3), type: 'mcq', subjectId: 'mat' },
    { id: 'ev-mcq-2', title: 'MCQ: Python Basics & SQL closes', date: addDays(t, 8), type: 'mcq', subjectId: 'cs' },
    { id: 'ev-hol-1', title: 'Holiday – Christmas', date: `${y - 1}-12-25`, type: 'holiday' },
    { id: 'ev-hol-2', title: 'Pongal holidays', date: `${y}-01-14`, type: 'holiday' },
    { id: 'ev-prac', title: 'Practical exams begin (tentative)', date: `${y}-02-16`, type: 'public' },
    { id: 'ev-pub', title: 'TN +2 Public Exams begin (tentative)', date: `${y}-03-02`, type: 'public' },
  ]

  const practice: DB['practice'] = questions
    .filter((q) => ['phy', 'che', 'mat', 'cs'].includes(q.subjectId) && r() < 0.35)
    .map((q) => ({ studentId: 'stu-1', questionId: q.id, at: `${addDays(t, -Math.floor(r() * 14))}T19:00:00` }))

  return {
    version: SEED_VERSION,
    centreName: 'Vetri Tuition Centre',
    admins: [
      { id: 'adm-1', name: 'Ramesh Sir', phone: '98400 00001' },
      { id: 'adm-2', name: 'Suresh Sir', phone: '98400 00002' },
    ],
    subjects,
    chapters,
    years: [
      { id: 'ay-2025', label: '2025 – 26', publicExam: '2026-03-02', active: false },
      { id: 'ay-2026', label: `${y - 1} – ${String(y).slice(2)}`, publicExam: `${y}-03-02`, active: true },
    ],
    students,
    questions,
    mcqs,
    tests,
    attempts,
    exams,
    marks,
    papers,
    attendance,
    fees,
    announcements,
    events,
    practice,
  }
}
