export type Lesson = {
  patternId: string
  hook: string
  bigIdea: string
  concept: string[]
  moves: string[]
  worked: {
    prompt: string
    steps: string[]
    answer: string
  }
  formulaIds: string[]
  minutes: number
}

export const lessons: Lesson[] = [
  {
    patternId: 'coordinate-circle',
    hook: 'A circle question is almost never about the whole circle. It is about the centre, the radius, and one perpendicular.',
    bigIdea: 'Turn every circle into centre + radius. Then every line becomes a distance from the centre.',
    concept: [
      'The general equation $x^2+y^2+2gx+2fy+c=0$ is hiding a centre and a radius. Complete the square: the centre is $(-g,-f)$ and $r=\\sqrt{g^2+f^2-c}$. Never work with $g,f,c$ directly when centre–radius form is one line away.',
      'A line cutting a circle makes a chord. Drop a perpendicular from the centre to the line: it bisects the chord. If the perpendicular distance is $d$, half the chord is $\\sqrt{r^2-d^2}$, so the full chord is $2\\sqrt{r^2-d^2}$.',
      'A line is a tangent exactly when that same distance equals $r$. For a circle centred at the origin, the line $ax+by=k$ has distance $|k|/\\sqrt{a^2+b^2}$ from the origin, so tangency means $k^2=r^2(a^2+b^2)$.',
    ],
    moves: [
      'Rewrite the circle as $(x-h)^2+(y-k)^2=r^2$.',
      'Find the perpendicular distance $d$ from the centre to the line.',
      'Chord: $2\\sqrt{r^2-d^2}$. Tangent: $d=r$. No intersection: $d>r$.',
    ],
    worked: {
      prompt: 'Find the length of the chord cut from $x^2+y^2=25$ by the line $x=3$.',
      steps: [
        'The circle has centre $(0,0)$ and radius $r=5$.',
        'The line $x=3$ is vertical, so its distance from the centre is $d=3$.',
        'Half-chord $=\\sqrt{r^2-d^2}=\\sqrt{25-9}=4$.',
        'Full chord $=2\\times 4=8$.',
      ],
      answer: 'The chord length is $8$.',
    },
    formulaIds: ['cg-circle-center', 'cg-chord', 'cg-tangent-circle', 'cg-distance-line'],
    minutes: 7,
  },
  {
    patternId: 'coordinate-conic',
    hook: 'The minus sign tells you it is a hyperbola. Everything else is reading $a$, $b$, $c$ off the standard form.',
    bigIdea: 'For $\\frac{x^2}{a^2}-\\frac{y^2}{b^2}=1$, the hyperbola’s $c$ uses a plus: $c^2=a^2+b^2$.',
    concept: [
      'A hyperbola has two branches because of the minus between the squared terms. In standard form $\\frac{x^2}{a^2}-\\frac{y^2}{b^2}=1$, $a$ sits under the positive term and $b$ under the negative term. The vertices are $(\\pm a,0)$ and the foci are $(\\pm c,0)$.',
      'Unlike an ellipse, the focus distance satisfies $c^2=a^2+b^2$. That gives eccentricity $e=\\frac ca=\\sqrt{1+\\frac{b^2}{a^2}}$, which is always greater than 1.',
      'The latus rectum is the chord through a focus perpendicular to the transverse axis. Its length is $\\frac{2b^2}{a}$. These three facts — $c$, $e$, latus rectum — cover almost every short hyperbola question.',
    ],
    moves: [
      'Match the equation to $\\frac{x^2}{a^2}-\\frac{y^2}{b^2}=1$.',
      'Compute $c=\\sqrt{a^2+b^2}$.',
      'Eccentricity $e=c/a$; latus rectum $=2b^2/a$; foci $(\\pm c,0)$.',
    ],
    worked: {
      prompt: 'For the hyperbola $\\frac{x^2}{9}-\\frac{y^2}{16}=1$, find its eccentricity.',
      steps: [
        'Read $a^2=9$ and $b^2=16$, so $a=3$, $b=4$.',
        'For a hyperbola, $c^2=a^2+b^2=9+16=25$, so $c=5$.',
        'Eccentricity $e=\\frac ca=\\frac53$.',
      ],
      answer: '$e=\\frac53$.',
    },
    formulaIds: ['cg-conic-e', 'cg-parabola'],
    minutes: 6,
  },
  {
    patternId: 'matrix-system',
    hook: 'Three words — unique, infinite, no solution — are three statements about one determinant, plus one consistency check.',
    bigIdea: 'Determinant decides “unique”. Consistency decides between “infinite” and “none”.',
    concept: [
      'Write the system as $AX=B$. If $|A|\\ne 0$, the system has exactly one solution, no matter what the right-hand side is. So “unique solution for all values except $k=a$” means: solve $|A|=0$ for $k$.',
      'If $|A|=0$, the equations are dependent or contradictory. Eliminating one variable is faster than memorising three determinants: if the two equations reduce to the same line you get infinitely many solutions; if they reduce to $0=\\text{nonzero}$ you get no solution.',
      'For a 2×2 system $a_1x+b_1y=c_1$, $a_2x+b_2y=c_2$, the key number is $\\Delta=a_1b_2-a_2b_1$. Then compare the ratios: same ratio of coefficients and constants → infinite; same ratio of coefficients but different constants → no solution.',
    ],
    moves: [
      'Compute $|A|$ and set it equal to zero to find the critical value of the parameter.',
      'Substitute that value back into both equations.',
      'Eliminate: identical equations → infinite; contradiction → no solution.',
    ],
    worked: {
      prompt: 'Find $k$ if the system $x+2y=3$, $2x+ky=5$ has no solution.',
      steps: [
        'Coefficient matrix $A=\\begin{pmatrix}1&2\\\\2&k\\end{pmatrix}$, so $|A|=k-4$.',
        'For a unique solution we need $k\\ne4$. The only candidate for “no solution” is $k=4$.',
        'At $k=4$: the first equation gives $2x+4y=6$, but the second says $2x+4y=5$. Contradiction.',
        'So there is no solution when $k=4$.',
      ],
      answer: '$k=4$.',
    },
    formulaIds: ['mat-system', 'mat-determinant'],
    minutes: 7,
  },
  {
    patternId: 'matrix-adjoint',
    hook: 'Adjoint questions are formula look-ups with one extra idea: everything is controlled by $|A|$.',
    bigIdea: '$A\\,\\operatorname{adj}A=|A|I$, and $|\\operatorname{adj}A|=|A|^{n-1}$.',
    concept: [
      'For any square matrix, $A\\operatorname{adj}A=|A|I$. This one identity generates the inverse $A^{-1}=\\frac{\\operatorname{adj}A}{|A|}$ and almost every adjoint result.',
      'Taking determinants of $A\\operatorname{adj}A=|A|I$ gives $|A|\\,|\\operatorname{adj}A|=|A|^n$, so $|\\operatorname{adj}A|=|A|^{n-1}$. For a 2×2 matrix this is just $|A|$; for a 3×3 it is $|A|^2$.',
      'The adjoint of the adjoint has a simple power: $\\operatorname{adj}(\\operatorname{adj}A)=|A|^{n-2}A$. For a 3×3 matrix it is $|A|A$. If you forget the exponent, test it on a 2×2 where $\\operatorname{adj}(\\operatorname{adj}A)=A$.',
    ],
    moves: [
      'For 2×2 $A=\\begin{pmatrix}a&b\\\\c&d\\end{pmatrix}$, $\\operatorname{adj}A=\\begin{pmatrix}d&-b\\\\-c&a\\end{pmatrix}$.',
      'Use $|\\operatorname{adj}A|=|A|^{n-1}$.',
      'Use $\\operatorname{adj}(\\operatorname{adj}A)=|A|^{n-2}A$.',
    ],
    worked: {
      prompt: 'If $A$ is a 3×3 matrix with $|A|=4$, find $|\\operatorname{adj}A|$.',
      steps: [
        'Use the determinant identity $|\\operatorname{adj}A|=|A|^{n-1}$.',
        'Here $n=3$, so $|\\operatorname{adj}A|=|A|^2$.',
        'With $|A|=4$: $|\\operatorname{adj}A|=4^2=16$.',
      ],
      answer: '$16$.',
    },
    formulaIds: ['mat-inverse', 'mat-adj-adj'],
    minutes: 6,
  },
  {
    patternId: 'integral-area',
    hook: 'Bounded area is an integral with a decision attached: which curve is on top, and where do they meet?',
    bigIdea: 'Find intersections, then integrate (upper − lower).',
    concept: [
      'The area between $y=f(x)$ and $y=g(x)$ is $\\int_a^b|f(x)-g(x)|\\,dx$, where $a$ and $b$ are the intersection x-values. Do not integrate until you know the limits; they almost always come from setting $f(x)=g(x)$.',
      'For the common pair $y=x^2$ and $y=mx$, the intersections are $x=0$ and $x=m$. Between them the line is on top, so the area is $\\int_0^m(mx-x^2)\\,dx=\\frac{m^3}{6}$. Recognising this template can save a full minute.',
      'If the region is between a curve and the x-axis over given limits, there is no intersection work: just integrate the curve and check if it stays above the axis. For $y=3x^2$ from $0$ to $a$, the area is $\\int_0^a3x^2\\,dx=a^3$.',
    ],
    moves: [
      'Set the two curves equal and solve for intersection points.',
      'Test a point between them to see which curve is above.',
      'Integrate upper minus lower; split if the curves cross inside the interval.',
    ],
    worked: {
      prompt: 'Find the area bounded by $y=x^2$ and $y=x$.',
      steps: [
        'Intersections: $x^2=x\\Rightarrow x(x-1)=0$, so $x=0$ and $x=1$.',
        'On $(0,1)$, $x>x^2$, so the line is on top.',
        'Area $=\\int_0^1(x-x^2)\\,dx=\\left[\\frac{x^2}{2}-\\frac{x^3}{3}\\right]_0^1=\\frac12-\\frac13=\\frac16$.',
      ],
      answer: 'Area $=\\frac16$.',
    },
    formulaIds: ['int-area'],
    minutes: 6,
  },
  {
    patternId: 'integral-properties',
    hook: 'The integral looks impossible, so it is probably not asking you to integrate. It is asking you to use a property.',
    bigIdea: 'King’s rule, symmetry, and periods collapse hard-looking definite integrals in one line.',
    concept: [
      'King’s rule: $\\int_a^b f(x)\\,dx=\\int_a^b f(a+b-x)\\,dx$. It is most powerful when the integrand is a fraction like $\\frac{e^x}{e^x+e^{a-x}}$ or $\\frac{\\sin x}{\\sin x+\\cos x}$. Replace $x$ by $a+b-x$, add the original and the swapped version, and the numerator usually becomes the denominator.',
      'Symmetric limits are a free shortcut: if $f(-x)=f(x)$, the integral over $[-a,a]$ is twice the integral over $[0,a]$. If $f(-x)=-f(x)$, it is zero. Test parity before doing any antiderivative.',
      'Periodic functions repeat their area. If $f$ has period $T$, then $\\int_0^{nT}f(x)\\,dx=n\\int_0^Tf(x)\\,dx$. For $|\\sin x|$, one period is $\\pi$ and its area is $2$, so $\\int_0^{n\\pi}|\\sin x|\\,dx=2n$.',
    ],
    moves: [
      'Look at the limits first: do they add to something nice? Try $x\\mapsto a+b-x$.',
      'Check whether the integrand is even or odd.',
      'If it repeats, split into full periods.',
    ],
    worked: {
      prompt: 'Evaluate $\\int_0^\\pi\\frac{\\sin x}{\\sin x+\\cos x}\\,dx$.',
      steps: [
        'Let $I=\\int_0^\\pi\\frac{\\sin x}{\\sin x+\\cos x}\\,dx$.',
        'Apply $x\\mapsto \\pi-x$: $I=\\int_0^\\pi\\frac{\\cos x}{\\cos x+\\sin x}\\,dx$.',
        'Add: $2I=\\int_0^\\pi1\\,dx=\\pi$.',
        'So $I=\\frac{\\pi}{2}$.',
      ],
      answer: '$I=\\frac{\\pi}{2}$.',
    },
    formulaIds: ['int-king', 'int-even-odd'],
    minutes: 7,
  },
  {
    patternId: 'limits-standard',
    hook: 'A limit question is a form-check first, algebra second. The form tells you which standard limit to use.',
    bigIdea: 'Recognise $0/0$, use the three standard limits; recognise $1^\\infty$, use $e^{\\lim g(f-1)}$.',
    concept: [
      'For $\\sin(ax)/(bx)$ as $x\\to0$, the angles must match. Since $\\sin(ax)\\sim ax$, the limit is $\\frac ab$. This covers every sine-over-x limit as long as the numerator and denominator both vanish.',
      'For an exponential, $\\frac{a^x-1}{x}\\to\\ln a$ as $x\\to0$. In particular, $\\frac{e^x-1}{x}\\to1$. If the exponent is scaled, match it: $\\frac{a^{bx}-1}{x}\\to b\\ln a$.',
      'For $1^\\infty$, write the limit as $e^{\\lim g(x)(f(x)-1)}$ when $f(x)^{g(x)}$ has base tending to 1 and exponent tending to infinity. For $(1+ax)^{b/x}$, the exponent is $\\frac bx\\cdot ax=ab$, so the limit is $e^{ab}$.',
    ],
    moves: [
      'Substitute the limit point and name the form.',
      'Match the standard limit: sine, exponential, or $1^\\infty$.',
      'If $0/0$ persists, try L’Hôpital once — but only after simplifying.',
    ],
    worked: {
      prompt: 'Evaluate $\\lim_{x\\to0}(1+2x)^{3/x}$.',
      steps: [
        'As $x\\to0$, the base tends to $1$ and the exponent tends to $\\infty$: form $1^\\infty$.',
        'Use $\\lim f^g=e^{\\lim g(f-1)}$.',
        'Here $g(f-1)=\\frac3x\\cdot2x=6$.',
        'So the limit is $e^6$.',
      ],
      answer: '$e^6$.',
    },
    formulaIds: ['lim-sinx', 'lim-1inf', 'lim-exp', 'lim-lhopital'],
    minutes: 7,
  },
  {
    patternId: 'limits-continuity',
    hook: 'Continuity is three numbers agreeing. Differentiability is two slopes agreeing.',
    bigIdea: 'Compute left limit, right limit, and the value at the join. Then compute left and right derivatives.',
    concept: [
      'A function is continuous at $x=a$ when the left-hand limit, the right-hand limit and $f(a)$ are all equal. For a piecewise function, each side gives one limit; set them equal and solve for the unknown.',
      'For differentiability at the join, both pieces must first be continuous, and their derivatives must also match. Differentiate each piece separately, then substitute $x=a$. For $f(x)=x^2$ for $x\\le c$ and $ax+b$ for $x>c$, continuity gives $ac+b=c^2$, and the slopes give $a=2c$.',
      'A corner is the standard failure: $|x-a|$ is continuous everywhere but not differentiable at $x=a$. When the question gives absolute values or max/min, check the join points where the formula changes.',
    ],
    moves: [
      'Find the join point $x=a$.',
      'Continuity: left limit = right limit = $f(a)$.',
      'Differentiability: left derivative = right derivative at $x=a$.',
    ],
    worked: {
      prompt: 'For what value of $k$ is $f(x)=\\frac{x^2-9}{x-3}$ for $x\\ne3$, $f(3)=k$, continuous at $x=3$?',
      steps: [
        'For $x\\ne3$, factor: $\\frac{x^2-9}{x-3}=\\frac{(x-3)(x+3)}{x-3}=x+3$.',
        'As $x\\to3$, $f(x)\\to6$.',
        'Continuity requires $f(3)=6$, so $k=6$.',
      ],
      answer: '$k=6$.',
    },
    formulaIds: ['lim-continuity'],
    minutes: 6,
  },
  {
    patternId: 'complex-modulus',
    hook: 'Modulus is distance from the origin; argument is angle; cube roots of unity are three points at 120°.',
    bigIdea: 'Use $|z|^2=z\\bar z$, polar form for powers, and $1+\\omega+\\omega^2=0$ for roots of unity.',
    concept: [
      'For $z=x+iy$, $|z|=\\sqrt{x^2+y^2}$ and $z\\bar z=|z|^2$. Modulus is multiplicative: $|z_1z_2|=|z_1||z_2|$ and $|z_1/z_2|=|z_1|/|z_2|$. So a ratio of complex numbers is just a ratio of their moduli.',
      'Polar form converts powers into angle arithmetic: $z=r(\\cos\\theta+i\\sin\\theta)$ gives $z^n=r^n(\\cos n\\theta+i\\sin n\\theta)$. For example, $\\sqrt3+i$ has modulus $2$ and angle $\\pi/6$, so its sixth power has modulus $2^6=64$ and angle $\\pi$, giving $-64$.',
      'If $\\omega$ is a non-real cube root of unity, then $\\omega^3=1$ and $1+\\omega+\\omega^2=0$. Any power of $\\omega$ reduces modulo 3: exponents $3n+1\\to\\omega$, $3n+2\\to\\omega^2$, $3n\\to1$.',
    ],
    moves: [
      'For modulus: use $|z|=\\sqrt{x^2+y^2}$ or a Pythagorean triple.',
      'For a quotient: divide the moduli.',
      'For roots of unity: reduce powers modulo 3, then use $\\omega+\\omega^2=-1$.',
    ],
    worked: {
      prompt: 'Find $|(3+4i)/(5+12i)|$.',
      steps: [
        'Modulus of numerator: $|3+4i|=\\sqrt{9+16}=5$.',
        'Modulus of denominator: $|5+12i|=\\sqrt{25+144}=13$.',
        'Modulus is multiplicative over division: $\\frac{5}{13}$.',
      ],
      answer: '$\\frac{5}{13}$.',
    },
    formulaIds: ['cq-modulus', 'cq-euler', 'cq-roots-unity'],
    minutes: 7,
  },
  {
    patternId: 'complex-quadratic',
    hook: 'You rarely solve the quadratic. You use the roots without finding them.',
    bigIdea: 'Sum $=-b/a$, product $=c/a$. Complex roots come in conjugate pairs when coefficients are real.',
    concept: [
      'For $ax^2+bx+c=0$ with roots $\\alpha,\\beta$: $\\alpha+\\beta=-\\frac ba$ and $\\alpha\\beta=\\frac ca$. Any symmetric expression in the roots can be built from these two numbers. In particular, $\\alpha^2+\\beta^2=(\\alpha+\\beta)^2-2\\alpha\\beta$.',
      'If the coefficients are real, a complex root $m+ni$ forces its conjugate $m-ni$ to be a root too. So the quadratic is $(x-(m+ni))(x-(m-ni))=x^2-2mx+(m^2+n^2)$. This gives both $b$ and $c$ at once.',
      'For equal roots, the discriminant is zero: $b^2-4ac=0$. For the nature of roots, the sign of $D=b^2-4ac$ is enough: positive → distinct real, zero → equal real, negative → complex conjugates.',
    ],
    moves: [
      'Write $\\alpha+\\beta$ and $\\alpha\\beta$ from the coefficients.',
      'Rewrite the target expression using the sum and product.',
      'For complex roots: conjugate pair, then multiply out.',
    ],
    worked: {
      prompt: 'If $\\alpha,\\beta$ are the roots of $x^2-5x+6=0$, find $\\alpha^2+\\beta^2$.',
      steps: [
        'Here $\\alpha+\\beta=5$ and $\\alpha\\beta=6$.',
        'Use $\\alpha^2+\\beta^2=(\\alpha+\\beta)^2-2\\alpha\\beta$.',
        'So $\\alpha^2+\\beta^2=25-12=13$.',
      ],
      answer: '$13$.',
    },
    formulaIds: ['cq-quadratic'],
    minutes: 6,
  },
  {
    patternId: 'sets-relations',
    hook: 'Counting sets is inclusion–exclusion; counting functions is a power; domain is three guard rails.',
    bigIdea: '$n(A\\cup B)=n(A)+n(B)-n(A\\cap B)$. Functions $A\\to B$: $n^m$. Relations: $2^{mn}$.',
    concept: [
      'For two finite sets, $n(A\\cup B)=n(A)+n(B)-n(A\\cap B)$. Rearrange it to find whichever of the four numbers is missing. The intersection is counted twice in $n(A)+n(B)$, so you subtract it once.',
      'If $|A|=m$ and $|B|=n$, a function chooses one of $n$ outputs for each of the $m$ inputs: $n^m$ functions. A relation is any subset of $A\\times B$, and $A\\times B$ has $mn$ elements, so there are $2^{mn}$ relations. The number of subsets of an $n$-element set is $2^n$.',
      'For a domain, scan the formula for forbidden inputs: denominators cannot be zero; radicands must be nonnegative; log arguments must be positive. For $\\sqrt{x-a}+\\sqrt{b-x}$, both conditions force $a\\le x\\le b$.',
    ],
    moves: [
      'For unions/intersections: write $n(A\\cup B)=n(A)+n(B)-n(A\\cap B)$ and fill in three values.',
      'For functions: (size of target)$^{\\text{(size of source)}}$. For relations: $2^{mn}$.',
      'For domain: denominator ≠ 0, radicand ≥ 0, log > 0. Intersect the conditions.',
    ],
    worked: {
      prompt: 'If $|A|=3$ and $|B|=4$, how many functions are there from $A$ to $B$?',
      steps: [
        'Each of the 3 elements of $A$ chooses one of the 4 outputs in $B$.',
        'Choices multiply: $4\\times4\\times4=4^3$.',
        'So there are $64$ functions.',
      ],
      answer: '$64$.',
    },
    formulaIds: ['sets-union', 'sets-subsets', 'sets-functions'],
    minutes: 7,
  },
  {
    patternId: 'sequence-apgp',
    hook: 'Sequences are two formulas and one inequality. Identify the type, then plug in.',
    bigIdea: 'AP: add $d$. GP: multiply by $r$. Minimum of a positive sum: AM–GM with equality.',
    concept: [
      'An AP has $a_n=a+(n-1)d$ and $S_n=\\frac n2[2a+(n-1)d]$. The quickest test is the difference between consecutive terms: if it is constant, it is an AP.',
      'A GP has $a_n=ar^{n-1}$ and $S_n=\\frac{a(r^n-1)}{r-1}$. If $|r|<1$, the infinite sum is $S_\\infty=\\frac{a}{1-r}$. The test is a constant ratio, not a constant difference.',
      'AM–GM says that for positive numbers, arithmetic mean ≥ geometric mean, with equality when the numbers are equal. For $x>0$, $x+\\frac{a^2}{x}\\ge2a$, and the minimum $2a$ is reached at $x=a$.',
    ],
    moves: [
      'Check differences (AP) or ratios (GP).',
      'Write the relevant formula and substitute.',
      'For a minimum involving a positive sum, match terms so their product is constant, then apply AM–GM.',
    ],
    worked: {
      prompt: 'Find the sum of the first 10 terms of the AP with first term $3$ and common difference $2$.',
      steps: [
        'Use $S_n=\\frac n2[2a+(n-1)d]$.',
        'Here $a=3$, $d=2$, $n=10$.',
        '$S_{10}=\\frac{10}{2}[6+9\\cdot2]=5[6+18]=5\\cdot24=120$.',
      ],
      answer: '$S_{10}=120$.',
    },
    formulaIds: ['seq-ap', 'seq-gp', 'seq-gp-inf', 'seq-amgm'],
    minutes: 7,
  },
  {
    patternId: 'stats-classical',
    hook: 'Classical probability is counting. Write the sample space and the event, then divide.',
    bigIdea: '$P(E)=\\frac{n(E)}{n(S)}$, with equally likely outcomes. Use complement when “at least” appears.',
    concept: [
      'When outcomes are equally likely, probability is just a ratio of counts. For two dice there are $36$ outcomes; the number of ways to get a sum $s$ is $6-|7-s|$. So $P(\\text{sum}=s)=\\frac{6-|7-s|}{36}$.',
      'For drawing without replacement, both the numerator and denominator lose one object after the first draw. The probability of two reds from $r$ red and $b$ blue is $\\frac{r}{r+b}\\cdot\\frac{r-1}{r+b-1}$. With replacement, the second factor stays $\\frac{r}{r+b}$.',
      '“At least one” is almost always easier through the complement. For $n$ fair coin tosses, $P(\\text{at least one head})=1-P(\\text{all tails})=1-\\frac{1}{2^n}$.',
    ],
    moves: [
      'Count the total equally likely outcomes.',
      'Count favourable outcomes, or count the complement.',
      'Reduce the fraction.',
    ],
    worked: {
      prompt: 'Two fair dice are thrown. Find the probability that the sum is 9.',
      steps: [
        'Total outcomes $=6\\times6=36$.',
        'Ways to get 9: $(3,6),(4,5),(5,4),(6,3)$ — four ways.',
        'Probability $=\\frac{4}{36}=\\frac19$.',
      ],
      answer: '$\\frac19$.',
    },
    formulaIds: ['stats-classical'],
    minutes: 6,
  },
  {
    patternId: 'stats-conditional',
    hook: '“Given that” shrinks the sample space. Bayes reverses the direction of the question.',
    bigIdea: '$P(A\\mid B)=\\frac{P(A\\cap B)}{P(B)}$. For reverse probability, weight each cause by its likelihood.',
    concept: [
      'Conditional probability restricts the sample space to $B$. So $P(A\\mid B)=\\frac{P(A\\cap B)}{P(B)}$. A 2×2 table with rows and columns is often faster than remembering notation: “given B” means look only at the B row/column.',
      'Bayes’ theorem reverses the condition. If two bags are chosen at random and a red ball is observed, the probability the bag was Bag I is proportional to (chance of choosing Bag I) × (chance of red from Bag I). Divide by the total probability of red. With equally likely bags, the $\\frac12$ cancels and you compare $\\frac{r_1}{r_1+b_1}$ with $\\frac{r_2}{r_2+b_2}$.',
      'For independent events, $P(A\\cap B)=P(A)P(B)$, and $P(\\text{at least one})=1-P(\\text{neither})=1-(1-P(A))(1-P(B))$.',
    ],
    moves: [
      'For “given B”: keep only the B row and divide by its total.',
      'For reverse/Bayes: make a tree; weight each path; divide the path you want by the sum of all paths that produce the event.',
      'For independent “at least one”: compute one minus the probability of none.',
    ],
    worked: {
      prompt: 'If $P(A)=\\frac{1}{3}$, $P(B)=\\frac{1}{2}$ and $P(A\\cap B)=\\frac{1}{6}$, find $P(A\\mid B)$.',
      steps: [
        'Use $P(A\\mid B)=\\frac{P(A\\cap B)}{P(B)}$.',
        'Substitute: $\\frac{1/6}{1/2}=\\frac16\\times2$.',
        'So $P(A\\mid B)=\\frac13$.',
      ],
      answer: '$\\frac13$.',
    },
    formulaIds: ['stats-conditional', 'stats-bayes'],
    minutes: 7,
  },
  {
    patternId: 'stats-variance-binomial',
    hook: 'Variance measures spread; shifting data does not change it, scaling squares the effect. Binomial is just $n$ repeats.',
    bigIdea: '$\\sigma^2=\\overline{x^2}-\\bar x^2$, $\\operatorname{Var}(aX+b)=a^2\\operatorname{Var}(X)$, and for $X\\sim B(n,p)$: mean $np$, variance $npq$.',
    concept: [
      'The computational formula is $\\sigma^2=\\frac1n\\sum x_i^2-\\bar x^2$: mean of squares minus square of mean. Rearranged, the mean of squares is $\\sigma^2+\\bar x^2$.',
      'Adding a constant shifts every observation but does not change spread; multiplying by $a$ multiplies variance by $a^2$: $\\operatorname{Var}(aX+b)=a^2\\operatorname{Var}(X)$. So if the variance is $9$, the variance of $2X+5$ is $4\\times9=36$, and its standard deviation is $6$.',
      'For a binomial $X\\sim B(n,p)$, $P(X=r)=\\binom nr p^r q^{n-r}$ with $q=1-p$, and the mean and variance are $np$ and $npq$. For $p=\\frac12$, $P(X=r)=\\binom nr/2^n$.',
    ],
    moves: [
      'Data: use $\\sigma^2=\\overline{x^2}-\\bar x^2$ or $\\operatorname{Var}(aX+b)=a^2\\operatorname{Var}(X)$.',
      'Binomial probability: identify $n$, $p$, $r$, then plug into $\\binom nr p^r q^{n-r}$.',
      'Binomial mean/variance: $np$ and $npq$ — no distribution table needed.',
    ],
    worked: {
      prompt: 'If $X\\sim B(10,\\frac12)$, find $\\operatorname{Var}(X)$.',
      steps: [
        'For a binomial, $\\operatorname{Var}(X)=npq$.',
        'Here $n=10$, $p=\\frac12$, $q=\\frac12$.',
        '$\\operatorname{Var}(X)=10\\cdot\\frac12\\cdot\\frac12=\\frac{10}{4}=\\frac52$.',
      ],
      answer: '$\\frac52$.',
    },
    formulaIds: ['stats-variance', 'stats-transform', 'stats-binomial', 'stats-binomial-mv'],
    minutes: 8,
  },
]

export const lessonMap = Object.fromEntries(lessons.map((lesson) => [lesson.patternId, lesson]))
