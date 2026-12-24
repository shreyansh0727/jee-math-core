import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { createServer } from 'vite'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const SEEDS = 24
const MIN_CORE_PATTERNS = 10
const MIN_TEMPLATES_PER_CORE = 2
const MIN_FORMULAS_PER_CORE_CHAPTER = 2
const MIN_PYQ_PER_SUBJECT = 10

const errors = []
const warnings = []
const fail = (message) => errors.push(message)
const warn = (message) => warnings.push(message)
const isText = (value) => typeof value === 'string' && value.trim().length > 0
const isHttps = (value) => typeof value === 'string' && value.startsWith('https://')
const isFiniteNumber = (value) => typeof value === 'number' && Number.isFinite(value)

const server = await createServer({
  root,
  configFile: false,
  server: { middlewareMode: true },
  appType: 'custom',
  logLevel: 'error',
})

try {
  const contentModule = await server.ssrLoadModule('/src/data/content.ts')
  const { subjectContent, buildQuestion } = await (async () => {
    const questionsModule = await server.ssrLoadModule('/src/data/questions.ts')
    return { subjectContent: contentModule.subjectContent, buildQuestion: questionsModule.buildQuestion }
  })()
  const { pyqBank } = await server.ssrLoadModule('/src/data/pyqs/index.ts')
  const { SUBJECTS } = await server.ssrLoadModule('/src/data/subjects.ts')

  const globalChapterIds = new Map()
  const globalPatternIds = new Map()
  const globalFormulaIds = new Map()
  const globalTemplateIds = new Map()
  const chapterOwner = new Map()
  const patternOwner = new Map()

  const summary = []

  for (const meta of SUBJECTS) {
    const id = meta.id
    const content = subjectContent[id]
    const tag = `[${id}]`
    if (!content) {
      fail(`${tag} missing subjectContent entry`)
      continue
    }

    if (!content.isEmpty) {
      // ------------------------------------------------------------ chapters
      if (content.chapters.length < 10) fail(`${tag} expected at least 10 chapters, found ${content.chapters.length}`)
      const chapterYearTotals = { y2024: 0, y2025: 0, y2026: 0 }
      for (const chapter of content.chapters) {
        if (!isText(chapter.id)) fail(`${tag} chapter with empty id`)
        if (globalChapterIds.has(chapter.id)) fail(`${tag} duplicate chapter id ${chapter.id} (also in ${globalChapterIds.get(chapter.id)})`)
        globalChapterIds.set(chapter.id, id)
        chapterOwner.set(chapter.id, id)
        if (id !== 'maths' && !chapter.id.startsWith(id === 'physics' ? 'phy-' : 'chem-')) {
          fail(`${tag} chapter ${chapter.id} should use the ${id === 'physics' ? 'phy-' : 'chem-'} prefix`)
        }
        if (chapter.subject !== id) fail(`${tag} chapter ${chapter.id} subject=${chapter.subject}`)
        if (!isText(chapter.name) || !isText(chapter.shortName)) fail(`${tag} chapter ${chapter.id} missing name/shortName`)
        if (!['XI', 'XII', 'XI–XII'].includes(chapter.classLevel)) fail(`${tag} chapter ${chapter.id} bad classLevel ${chapter.classLevel}`)
        if (!/^#[0-9A-Fa-f]{6}$/.test(chapter.color ?? '')) fail(`${tag} chapter ${chapter.id} bad color ${chapter.color}`)
        if (!['core', 'bench', 'later'].includes(chapter.tier)) fail(`${tag} chapter ${chapter.id} bad tier ${chapter.tier}`)
        const { y2024, y2025, y2026 } = chapter.counts ?? {}
        if (![y2024, y2025, y2026].every((n) => Number.isInteger(n) && n >= 0)) {
          fail(`${tag} chapter ${chapter.id} counts must be non-negative integers`)
        } else {
          chapterYearTotals.y2024 += y2024
          chapterYearTotals.y2025 += y2025
          chapterYearTotals.y2026 += y2026
        }
        const total = (y2024 ?? 0) + (y2025 ?? 0) + (y2026 ?? 0)
        if (chapter.total !== total) fail(`${tag} chapter ${chapter.id} total=${chapter.total} but counts sum to ${total}`)
        const expected = (chapter.total / content.research.stats.mappedQuestions) * meta.questionCount
        if (!(Math.abs(chapter.expectedQ - expected) < 1e-6)) {
          fail(`${tag} chapter ${chapter.id} expectedQ=${chapter.expectedQ} but formula gives ${expected}`)
        }
        if (!['rising', 'stable', 'cooling'].includes(chapter.trend)) fail(`${tag} chapter ${chapter.id} bad trend`)
        if (!isText(chapter.trendLabel)) fail(`${tag} chapter ${chapter.id} missing trendLabel`)
        if (!isText(chapter.why) || !isText(chapter.defer)) fail(`${tag} chapter ${chapter.id} missing why/defer`)
        if (!Array.isArray(chapter.master) || chapter.master.length < 3 || !chapter.master.every(isText)) {
          fail(`${tag} chapter ${chapter.id} needs at least 3 master items`)
        }
        if (!(chapter.formulaLoad >= 1 && chapter.formulaLoad <= 5)) fail(`${tag} chapter ${chapter.id} formulaLoad out of range`)
        if (!(chapter.difficulty >= 1 && chapter.difficulty <= 5)) fail(`${tag} chapter ${chapter.id} difficulty out of range`)
      }
      const chapterTotal = content.chapters.reduce((sum, chapter) => sum + chapter.total, 0)
      if (chapterTotal !== content.research.stats.mappedQuestions) {
        fail(`${tag} sum of chapter totals ${chapterTotal} !== research.stats.mappedQuestions ${content.research.stats.mappedQuestions}`)
      }
      const yearTotalSum = chapterYearTotals.y2024 + chapterYearTotals.y2025 + chapterYearTotals.y2026
      if (yearTotalSum !== chapterTotal) {
        fail(`${tag} year totals sum ${yearTotalSum} !== chapter total ${chapterTotal}`)
      }

      // ------------------------------------------------------------ patterns
      const corePatterns = content.corePatterns
      if (corePatterns.length < MIN_CORE_PATTERNS) {
        fail(`${tag} needs at least ${MIN_CORE_PATTERNS} core patterns, found ${corePatterns.length}`)
      }
      if (content.benchPatterns.length < 3) fail(`${tag} needs at least 3 bench patterns, found ${content.benchPatterns.length}`)
      const coreChapterPatterns = new Map()
      for (const pattern of content.patterns) {
        if (!isText(pattern.id)) fail(`${tag} pattern with empty id`)
        if (globalPatternIds.has(pattern.id)) fail(`${tag} duplicate pattern id ${pattern.id} (also in ${globalPatternIds.get(pattern.id)})`)
        globalPatternIds.set(pattern.id, id)
        patternOwner.set(pattern.id, id)
        if (id !== 'maths' && !pattern.id.startsWith(id === 'physics' ? 'phy-' : 'chem-')) {
          fail(`${tag} pattern ${pattern.id} should use the ${id === 'physics' ? 'phy-' : 'chem-'} prefix`)
        }
        if (pattern.subject !== id) fail(`${tag} pattern ${pattern.id} subject=${pattern.subject}`)
        const chapter = content.chapterMap[pattern.chapterId]
        if (!chapter) fail(`${tag} pattern ${pattern.id} references unknown chapter ${pattern.chapterId}`)
        if (!['core', 'bench'].includes(pattern.priority)) fail(`${tag} pattern ${pattern.id} bad priority ${pattern.priority}`)
        if (!isText(pattern.title) || !isText(pattern.tell) || !isText(pattern.formula) || !isText(pattern.note)) {
          fail(`${tag} pattern ${pattern.id} is missing title/tell/formula/note`)
        }
        if (!Array.isArray(pattern.moves) || pattern.moves.length < 2 || !pattern.moves.every(isText)) {
          fail(`${tag} pattern ${pattern.id} needs at least 2 moves`)
        }
        if (pattern.frequency !== undefined && !(Number.isInteger(pattern.frequency) && pattern.frequency > 0)) {
          fail(`${tag} pattern ${pattern.id} bad frequency ${pattern.frequency}`)
        }
        if (pattern.priority === 'core') {
          if (chapter && chapter.tier !== 'core') fail(`${tag} core pattern ${pattern.id} sits in ${chapter.tier} chapter ${chapter.id}`)
          coreChapterPatterns.set(pattern.chapterId, (coreChapterPatterns.get(pattern.chapterId) ?? 0) + 1)
        }
      }
      for (const chapter of content.coreChapters) {
        if (!coreChapterPatterns.has(chapter.id)) fail(`${tag} core chapter ${chapter.id} has no core pattern`)
      }

      // ------------------------------------------------------------ formulas
      const coreFormulasByChapter = new Map()
      for (const formula of content.formulas) {
        if (!isText(formula.id)) fail(`${tag} formula with empty id`)
        if (globalFormulaIds.has(formula.id)) fail(`${tag} duplicate formula id ${formula.id} (also in ${globalFormulaIds.get(formula.id)})`)
        globalFormulaIds.set(formula.id, id)
        if (id !== 'maths' && !formula.id.startsWith(id === 'physics' ? 'phy-' : 'chem-')) {
          fail(`${tag} formula ${formula.id} should use the ${id === 'physics' ? 'phy-' : 'chem-'} prefix`)
        }
        if (formula.subject !== id) fail(`${tag} formula ${formula.id} subject=${formula.subject}`)
        if (!content.chapterMap[formula.chapterId]) fail(`${tag} formula ${formula.id} references unknown chapter ${formula.chapterId}`)
        if (!['core', 'bench'].includes(formula.priority)) fail(`${tag} formula ${formula.id} bad priority ${formula.priority}`)
        if (!isText(formula.front) || !isText(formula.tex)) fail(`${tag} formula ${formula.id} missing front/tex`)
        if (formula.priority === 'core') {
          coreFormulasByChapter.set(formula.chapterId, (coreFormulasByChapter.get(formula.chapterId) ?? 0) + 1)
        }
      }
      for (const chapter of content.coreChapters) {
        const count = coreFormulasByChapter.get(chapter.id) ?? 0
        if (count < MIN_FORMULAS_PER_CORE_CHAPTER) {
          fail(`${tag} core chapter ${chapter.id} has ${count} core formulas (need ${MIN_FORMULAS_PER_CORE_CHAPTER})`)
        }
      }

      // ------------------------------------------------------------ lessons
      const lessonPatternIds = new Set()
      for (const lesson of content.lessons) {
        if (lessonPatternIds.has(lesson.patternId)) fail(`${tag} duplicate lesson for ${lesson.patternId}`)
        lessonPatternIds.add(lesson.patternId)
        const pattern = content.patternMap[lesson.patternId]
        if (!pattern) fail(`${tag} lesson references unknown pattern ${lesson.patternId}`)
        else if (pattern.priority !== 'core') fail(`${tag} lesson attached to bench pattern ${lesson.patternId}`)
        if (!isText(lesson.hook) || !isText(lesson.bigIdea)) fail(`${tag} lesson ${lesson.patternId} missing hook/bigIdea`)
        if (!Array.isArray(lesson.concept) || lesson.concept.length < 2 || !lesson.concept.every(isText)) {
          fail(`${tag} lesson ${lesson.patternId} needs at least 2 concept lines`)
        }
        if (!Array.isArray(lesson.moves) || lesson.moves.length < 2 || !lesson.moves.every(isText)) {
          fail(`${tag} lesson ${lesson.patternId} needs at least 2 moves`)
        }
        const worked = lesson.worked
        if (!worked || !isText(worked.prompt) || !isText(worked.answer) || !Array.isArray(worked.steps) || worked.steps.length < 2 || !worked.steps.every(isText)) {
          fail(`${tag} lesson ${lesson.patternId} has an incomplete worked example`)
        }
        if (!Array.isArray(lesson.formulaIds) || lesson.formulaIds.length === 0) {
          fail(`${tag} lesson ${lesson.patternId} has no formulaIds`)
        } else {
          for (const formulaId of lesson.formulaIds) {
            const formula = content.formulaMap[formulaId]
            if (!formula) fail(`${tag} lesson ${lesson.patternId} references unknown formula ${formulaId}`)
            else if (formula.subject !== id) fail(`${tag} lesson ${lesson.patternId} uses formula ${formulaId} from another subject`)
          }
        }
        if (!(Number.isInteger(lesson.minutes) && lesson.minutes >= 3 && lesson.minutes <= 20)) {
          fail(`${tag} lesson ${lesson.patternId} minutes out of range: ${lesson.minutes}`)
        }
      }
      for (const pattern of content.corePatterns) {
        if (!content.lessonMap[pattern.id]) fail(`${tag} core pattern ${pattern.id} has no lesson`)
      }

      // ------------------------------------------------------------ templates
      const templatesByPattern = new Map()
      for (const template of content.questionTemplates) {
        if (!isText(template.id)) fail(`${tag} template with empty id`)
        if (globalTemplateIds.has(template.id)) fail(`${tag} duplicate template id ${template.id} (also in ${globalTemplateIds.get(template.id)})`)
        globalTemplateIds.set(template.id, id)
        if (id !== 'maths' && !template.id.startsWith(id === 'physics' ? 'phy-' : 'chem-')) {
          fail(`${tag} template ${template.id} should use the ${id === 'physics' ? 'phy-' : 'chem-'} prefix`)
        }
        if (!isText(template.typeLabel)) fail(`${tag} template ${template.id} missing typeLabel`)
        const pattern = content.patternMap[template.patternId]
        if (!pattern) fail(`${tag} template ${template.id} references unknown pattern ${template.patternId}`)
        else if (pattern.priority !== 'core') fail(`${tag} template ${template.id} attached to bench pattern ${template.patternId}`)
        templatesByPattern.set(template.patternId, (templatesByPattern.get(template.patternId) ?? 0) + 1)
        if (typeof template.build !== 'function') {
          fail(`${tag} template ${template.id} has no build function`)
          continue
        }

        const corrects = new Set()
        let shortOptionSeeds = 0
        let buildFailure = false
        for (let s = 0; s < SEEDS; s += 1) {
          const seed = 1000003 + s * 7919 + template.id.length * 131
          let question
          try {
            question = buildQuestion(template, seed)
          } catch (error) {
            fail(`${tag} template ${template.id} threw on seed ${s}: ${error instanceof Error ? error.message : String(error)}`)
            buildFailure = true
            break
          }
          const where = `${tag} template ${template.id} seed ${s}`
          if (!isText(question.prompt) || question.prompt.trim().length < 8) fail(`${where}: empty prompt`)
          if (!isText(question.hint)) fail(`${where}: empty hint`)
          if (!Array.isArray(question.solution) || question.solution.length === 0 || !question.solution.every(isText)) {
            fail(`${where}: empty solution`)
          }
          if (!Array.isArray(question.options) || question.options.length < 2) {
            fail(`${where}: fewer than 2 options`)
          } else {
            if (new Set(question.options).size !== question.options.length) fail(`${where}: duplicate options`)
            if (!(Number.isInteger(question.answer) && question.answer >= 0 && question.answer < question.options.length)) {
              fail(`${where}: answer index ${question.answer} out of range`)
            }
            if (question.options.length < 4) shortOptionSeeds += 1
            for (const option of question.options) {
              if (!isText(option)) fail(`${where}: blank option`)
            }
            const correct = question.options[question.answer]
            if (!isText(correct)) fail(`${where}: missing correct option`)
            else corrects.add(correct)
          }
          const blob = JSON.stringify({ prompt: question.prompt, options: question.options, hint: question.hint, solution: question.solution })
          if (/NaN|undefined|Infinity/.test(blob)) fail(`${where}: generated text contains NaN/undefined/Infinity`)
        }
        if (buildFailure) continue
        if (corrects.size < 2) warn(`${tag} template ${template.id} always produces the same correct answer ("${[...corrects][0] ?? '?'}") across ${SEEDS} seeds`)
        if (shortOptionSeeds > 0) warn(`${tag} template ${template.id} produced fewer than 4 unique options in ${shortOptionSeeds}/${SEEDS} seeds`)
      }
      for (const pattern of content.corePatterns) {
        const count = templatesByPattern.get(pattern.id) ?? 0
        if (count < MIN_TEMPLATES_PER_CORE) fail(`${tag} core pattern ${pattern.id} has ${count} templates (need ${MIN_TEMPLATES_PER_CORE})`)
      }

      // ------------------------------------------------------------ plan
      const plan = content.plan
      if (!plan || !Number.isInteger(plan.days) || plan.days < 21) fail(`${tag} plan.days must be an integer >= 21`)
      if (!Array.isArray(plan.weeks) || plan.weeks.length < 3) fail(`${tag} plan needs at least 3 weeks`)
      else {
        const weekDays = plan.weeks.reduce((sum, week) => sum + 7, 0)
        if (weekDays !== plan.days) fail(`${tag} plan weeks cover ${weekDays} days but plan.days=${plan.days}`)
        plan.weeks.forEach((week, index) => {
          if (week.id !== index + 1) fail(`${tag} week ${index} has id ${week.id}`)
          if (!isText(week.days) || !isText(week.title) || !isText(week.target) || !isText(week.detail)) {
            fail(`${tag} week ${week.id} missing text fields`)
          }
          if (!Array.isArray(week.chapterIds) || week.chapterIds.length === 0) fail(`${tag} week ${week.id} has no chapterIds`)
          for (const chapterId of [...(week.chapterIds ?? []), ...(week.cushionIds ?? [])]) {
            if (!content.chapterMap[chapterId]) fail(`${tag} week ${week.id} references unknown chapter ${chapterId}`)
          }
        })
      }
      const plannedChapters = new Set(plan.weeks.flatMap((week) => [...week.chapterIds, ...(week.cushionIds ?? [])]))
      for (const chapter of content.coreChapters) {
        if (!plannedChapters.has(chapter.id)) warn(`${tag} core chapter ${chapter.id} never appears in the weekly plan`)
      }
      for (let day = 1; day <= plan.days; day += 1) {
        let focus
        try {
          focus = plan.getPlanDay(day)
        } catch (error) {
          fail(`${tag} getPlanDay(${day}) threw: ${error}`)
          break
        }
        if (!focus || !['chapter', 'mixed', 'mock', 'review'].includes(focus.type)) fail(`${tag} getPlanDay(${day}) returned bad type`)
        else {
          if (!isText(focus.label) || !isText(focus.detail)) fail(`${tag} getPlanDay(${day}) missing label/detail`)
          if (focus.type === 'chapter' && !content.chapterMap[focus.chapterId]) fail(`${tag} getPlanDay(${day}) references unknown chapter ${focus.chapterId}`)
        }
        const week = plan.getWeekForDay(day)
        if (!week) fail(`${tag} getWeekForDay(${day}) returned null`)
        else if (week.id !== Math.min(plan.weeks.length, Math.ceil(day / 7))) {
          fail(`${tag} getWeekForDay(${day}) returned week ${week.id}`)
        }
        let missions
        try {
          missions = plan.getDailyMissions(day)
        } catch (error) {
          fail(`${tag} getDailyMissions(${day}) threw: ${error}`)
          break
        }
        if (!Array.isArray(missions) || missions.length === 0) fail(`${tag} getDailyMissions(${day}) is empty`)
        else {
          for (const mission of missions) {
            if (!isText(mission.id) || !isText(mission.title) || !isText(mission.detail) || !isText(mission.meta) || !isText(mission.href)) {
              fail(`${tag} getDailyMissions(${day}) has an incomplete task`)
            }
            if (isText(mission.href) && !mission.href.startsWith('#/')) fail(`${tag} mission ${mission.id} href ${mission.href} must start with #/`)
          }
        }
      }
      for (const laterDay of [plan.days + 1, plan.days + 3, plan.days + 9]) {
        try {
          const focus = plan.getPlanDay(laterDay)
          const week = plan.getWeekForDay(laterDay)
          const missions = plan.getDailyMissions(laterDay)
          if (!focus || !week || !Array.isArray(missions) || missions.length === 0) {
            fail(`${tag} post-plan day ${laterDay} returned incomplete data`)
          }
        } catch (error) {
          fail(`${tag} post-plan day ${laterDay} threw: ${error}`)
        }
      }

      // ------------------------------------------------------------ research
      const research = content.research
      if (!Array.isArray(research.sources) || research.sources.length === 0) fail(`${tag} research needs at least 1 source`)
      else {
        for (const source of research.sources) {
          if (!isText(source.label) || !isHttps(source.url)) fail(`${tag} research source ${source.label ?? '?'} has bad label/url`)
        }
      }
      if (!Array.isArray(research.methodNotes) || research.methodNotes.length === 0 || !research.methodNotes.every(isText)) {
        fail(`${tag} research needs non-empty methodNotes`)
      }
      const stats = research.stats
      if (!stats || !Number.isInteger(stats.pyqsClassified) || stats.pyqsClassified <= 0) fail(`${tag} research.stats.pyqsClassified invalid`)
      if (!Number.isInteger(stats.uniquePatterns) || stats.uniquePatterns <= 0) fail(`${tag} research.stats.uniquePatterns invalid`)
      if (!Number.isInteger(stats.repeats) || stats.repeats < 0) fail(`${tag} research.stats.repeats invalid`)
      if (stats.pyqsClassified - stats.uniquePatterns !== stats.repeats) {
        fail(`${tag} research.stats: repeats ${stats.repeats} !== pyqsClassified ${stats.pyqsClassified} - uniquePatterns ${stats.uniquePatterns}`)
      }
      if (stats.repeatShare !== null) {
        const share = Math.round((stats.repeats / stats.pyqsClassified) * 100)
        if (stats.repeatShare !== share) fail(`${tag} research.stats.repeatShare ${stats.repeatShare} !== ${share}`)
      }
      if (!Number.isInteger(stats.mappedQuestions) || stats.mappedQuestions <= 0) fail(`${tag} research.stats.mappedQuestions invalid`)

      summary.push({
        subject: id,
        chapters: content.chapters.length,
        core: content.coreChapters.length,
        coreQ: content.coreExpectedQ.toFixed(2),
        patterns: `${content.corePatterns.length}/${content.benchPatterns.length}`,
        formulas: content.formulas.length,
        lessons: content.lessons.length,
        templates: content.questionTemplates.length,
        days: plan.days,
      })
    }
  }

  // ------------------------------------------------------------ PYQ bank
  if (!Array.isArray(pyqBank)) {
    fail('pyqBank is not an array')
  } else {
    const seen = new Set()
    const perSubject = new Map()
    const chaptersBySubject = new Map()
    const patternsBySubject = new Map()
    for (const question of pyqBank) {
      const tag = `[pyq ${question?.id ?? '?'}]`
      if (!isText(question.id)) fail(`${tag} missing id`)
      if (seen.has(question.id)) fail(`${tag} duplicate id`)
      seen.add(question.id)
      const subject = question.subject
      const content = subjectContent[subject]
      if (!content || content.isEmpty) {
        fail(`${tag} unknown or empty subject ${subject}`)
        continue
      }
      perSubject.set(subject, (perSubject.get(subject) ?? 0) + 1)
      const chapter = content.chapterMap[question.chapterId]
      const pattern = content.patternMap[question.patternId]
      if (!chapter) fail(`${tag} unknown chapter ${question.chapterId} for ${subject}`)
      if (!pattern) fail(`${tag} unknown pattern ${question.patternId} for ${subject}`)
      if (pattern && pattern.chapterId !== question.chapterId) {
        fail(`${tag} pattern ${question.patternId} belongs to ${pattern.chapterId}, not ${question.chapterId}`)
      }
      if (!Number.isInteger(question.year) || question.year < 2019 || question.year > 2026) fail(`${tag} bad year ${question.year}`)
      if (!isText(question.session)) fail(`${tag} missing session`)
      if (!isText(question.sourceLabel) || !isHttps(question.sourceUrl)) fail(`${tag} bad sourceLabel/sourceUrl`)
      if (!isText(question.prompt)) fail(`${tag} missing prompt`)
      if (!isText(question.hint)) fail(`${tag} missing hint`)
      if (!Array.isArray(question.solution) || question.solution.length === 0 || !question.solution.every(isText)) fail(`${tag} missing solution`)
      if (!['mcq', 'numerical'].includes(question.type)) fail(`${tag} bad type ${question.type}`)
      if (question.type === 'mcq') {
        if (!Array.isArray(question.options) || question.options.length !== 4) fail(`${tag} mcq needs exactly 4 options`)
        else {
          if (new Set(question.options).size !== 4) fail(`${tag} duplicate options`)
          if (!question.options.every(isText)) fail(`${tag} blank option`)
          if (!(Number.isInteger(question.answer) && question.answer >= 0 && question.answer < 4)) fail(`${tag} mcq answer ${question.answer} not an index 0–3`)
        }
      } else if (question.type === 'numerical') {
        const numeric = typeof question.answer === 'number' ? question.answer : Number(String(question.answer).trim())
        if (!Number.isFinite(numeric)) fail(`${tag} numerical answer "${question.answer}" is not numeric`)
        if (question.tolerance !== undefined && !(isFiniteNumber(question.tolerance) && question.tolerance > 0)) {
          fail(`${tag} bad tolerance ${question.tolerance}`)
        }
        if (question.options !== undefined) warn(`${tag} numerical question also defines options`)
      }
      const blob = JSON.stringify(question)
      if (/NaN|undefined|Infinity/.test(blob)) fail(`${tag} contains NaN/undefined/Infinity`)
      if (chapter) {
        const set = chaptersBySubject.get(subject) ?? new Set()
        set.add(question.chapterId)
        chaptersBySubject.set(subject, set)
      }
      if (pattern) {
        const set = patternsBySubject.get(subject) ?? new Set()
        set.add(question.patternId)
        patternsBySubject.set(subject, set)
      }
    }
    for (const meta of SUBJECTS) {
      const count = perSubject.get(meta.id) ?? 0
      if (count < MIN_PYQ_PER_SUBJECT) fail(`[pyq] ${meta.id} has ${count} questions (need at least ${MIN_PYQ_PER_SUBJECT})`)
    }
    summary.push({
      subject: 'pyq',
      chapters: '',
      core: '',
      coreQ: '',
      patterns: '',
      formulas: '',
      lessons: '',
      templates: pyqBank.length,
      days: '',
    })
    console.log('PYQ coverage:')
    for (const meta of SUBJECTS) {
      const count = perSubject.get(meta.id) ?? 0
      console.log(
        `  ${meta.id.padEnd(10)} ${String(count).padStart(3)} questions · ${chaptersBySubject.get(meta.id)?.size ?? 0} chapters · ${patternsBySubject.get(meta.id)?.size ?? 0} patterns`,
      )
    }
  }

  console.log('\nContent summary:')
  console.table(summary)
} catch (error) {
  fail(`validator crashed: ${error instanceof Error ? error.stack ?? error.message : String(error)}`)
} finally {
  await server.close()
}

if (warnings.length > 0) {
  console.log(`\n${warnings.length} warning(s):`)
  for (const warning of warnings) console.log(`  ~ ${warning}`)
}

if (errors.length > 0) {
  console.error(`\n${errors.length} error(s):`)
  for (const error of errors) console.error(`  ✗ ${error}`)
  process.exitCode = 1
} else {
  console.log(`\n✓ Content valid (${warnings.length} warning${warnings.length === 1 ? '' : 's'}).`)
}
