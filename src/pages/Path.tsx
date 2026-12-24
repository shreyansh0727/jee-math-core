import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Check,
  CheckCircle2,
  Compass,
  Lightbulb,
  RotateCcw,
  Target,
  X,
  XCircle,
} from 'lucide-react'
import { RichText } from '../components/RichText'
import { Ring } from '../components/Ring'
import { StageTrack } from '../components/StageTrack'
import { Tex } from '../components/Tex'
import { useStore } from '../store'
import type { FormulaCard, Lesson, Pattern, Question, SubjectId } from '../types'
import { composeTestRound, getSubjectContent, makeGuidedQuestion, templatesForPattern } from '../data/content'
import { getSubjectMeta } from '../data/subjects'
import {
  getGuidedCounts,
  getNextAction,
  getPathQueue,
  getPatternProgress,
  getPatternStage,
  getPatternSteps,
  getPipeline,
  getPipelineOverview,
  getPlanWeekForState,
  getWeakTemplateIds,
  stageLabel,
  TEST_PASS_ACCURACY,
  type PipelineStage,
} from '../pipeline'
import { getProjection } from '../projection'
import { pct, todayISO } from '../utils'

type Mode = 'auto' | 'learn' | 'guided' | 'test' | 'summary'

type TestSummaryData = {
  questions: Question[]
  selections: number[]
  correct: boolean[]
  score: number
  total: number
  accuracy: number
  passed: boolean
  before: number
}

export function Path({ subject, params }: { subject: SubjectId; params: URLSearchParams }) {
  const { state, markLessonSeen, completeGuided, recordTestRound } = useStore()
  const today = todayISO()
  const content = getSubjectContent(subject)
  const meta = getSubjectMeta(subject)

  const [resolvedId] = useState(() => {
    const requested = params.get('pattern')
    if (requested && content.patternMap[requested]) return requested
    return getNextAction(state, subject, today)?.item?.pattern.id ?? content.corePatterns[0].id
  })
  const pattern = content.patternMap[resolvedId] ?? content.corePatterns[0]
  const chapter = content.chapterMap[pattern.chapterId]
  const lesson = content.lessonMap[pattern.id]

  const [mode, setMode] = useState<Mode>('auto')
  const [summary, setSummary] = useState<TestSummaryData | null>(null)
  const [testNonce, setTestNonce] = useState(() => Date.now() % 1000000)
  const mainRef = useRef<HTMLDivElement>(null)

  const pipeline = getPipeline(state, pattern.id)
  const stage = getPatternStage(state, pattern.id)
  const steps = getPatternSteps(state, pattern.id)
  const progress = getPatternProgress(state, pattern.id)
  const projected = Math.round(getProjection(state, subject).projected)
  const overview = getPipelineOverview(state, subject, today)
  const queue = getPathQueue(state, subject, today, 6)
  const nextAction = getNextAction(state, subject, today)
  const week = getPlanWeekForState(state, subject, today)
  const guidedCounts = getGuidedCounts(pattern.id, pipeline)

  useEffect(() => {
    if (stage !== 'guided' || pipeline.guidedCompletedAt) return
    const pending = templatesForPattern(pattern.id).filter((template) => !pipeline.guidedDone.includes(template.id))
    if (pending.length === 0) completeGuided(pattern.id)
  }, [stage, pipeline.guidedCompletedAt, pipeline.guidedDone, pattern.id, completeGuided])

  const autoView: 'learn' | 'guided' | 'test' | 'ready' =
    stage === 'learn' ? 'learn' : stage === 'guided' ? 'guided' : stage === 'ready' ? 'ready' : 'test'
  const view = mode === 'summary' ? (summary ? 'summary' : autoView) : mode === 'auto' ? autoView : mode

  const scrollKey = `${view}:${pipeline.guidedDone.length}:${pipeline.testRounds}`
  const lastScrollKey = useRef(scrollKey)
  useEffect(() => {
    if (lastScrollKey.current === scrollKey) return
    lastScrollKey.current = scrollKey
    mainRef.current?.scrollIntoView({ block: 'start' })
  }, [scrollKey])

  const handleLessonContinue = () => {
    if (stage === 'learn') markLessonSeen(pattern.id)
    setMode('auto')
  }

  const startFreshTest = () => {
    setSummary(null)
    setTestNonce((value) => value + 1)
    setMode('test')
  }

  const handleTestSubmit = (questions: Question[], selections: number[]) => {
    const before = projected
    const correct = questions.map((question, index) => selections[index] === question.answer)
    const score = correct.filter(Boolean).length
    const accuracy = questions.length ? score / questions.length : 0
    recordTestRound({
      patternId: pattern.id,
      answers: questions.map((question, index) => ({
        templateId: question.templateId,
        correct: correct[index],
      })),
      minutes: 8,
    })
    setSummary({
      questions,
      selections,
      correct,
      score,
      total: questions.length,
      accuracy,
      passed: pipeline.passed || accuracy >= TEST_PASS_ACCURACY,
      before,
    })
    setMode('summary')
  }

  return (
    <div className="page-stack path-page">
      <section className="card path-head" style={{ '--accent': chapter.color } as CSSProperties}>
        <div className="path-head-main">
          <div className="path-crumb">
            <a href="#/path">Guided path</a>
            <span>/</span>
            <span>{chapter.shortName}</span>
          </div>
          <div className="path-tags">
            <span className="chapter-tag">
              <i style={{ background: chapter.color }} />
              {chapter.shortName}
            </span>
            <span className="path-tag">~{chapter.expectedQ.toFixed(1)} Q per paper</span>
            <span className="path-tag">{stageLabel(stage)}</span>
            <span className="path-tag">
              {pattern.frequency ? `Seen ${pattern.frequency}× in 2024–26` : `Core ${meta.targetMarks}-route model`}
            </span>
          </div>
          <h2>{pattern.title}</h2>
          <p className="muted path-tell">{pattern.tell}</p>
          <StageTrack steps={steps} />
        </div>
        <div className="path-head-side">
          <Ring size={116} stroke={9} value={progress} color={chapter.color} ariaLabel={`Pattern progress ${pct(progress)}`}>
            <div className="ring-inner path-ring-inner">
              <strong className="mono-num">{Math.round(progress * 100)}<small>%</small></strong>
              <span>{stage === 'ready' ? 'ready' : 'pattern'}</span>
            </div>
          </Ring>
          <div className="path-head-score">
            <span className="micro-label">Projected {meta.shortName}</span>
            <strong className="mono-num">{projected}<small>/{meta.maxMarks}</small></strong>
            <span>Target {meta.targetMarks} · updates live</span>
          </div>
        </div>
      </section>

      <div className="path-layout">
        <div className="path-main" ref={mainRef}>
          {view === 'learn' && lesson && (
            <LessonView
              lesson={lesson}
              formulaMap={content.formulaMap}
              stage={stage}
              guidedDone={guidedCounts.done}
              guidedTotal={guidedCounts.total}
              onContinue={handleLessonContinue}
            />
          )}

          {view === 'guided' && (
            <GuidedView
              key={`${pattern.id}:${pipeline.guidedDone.length}`}
              pattern={pattern}
              onFinished={() => setMode('auto')}
            />
          )}

          {view === 'test' && (
            <TestView
              key={`${pattern.id}:${pipeline.testRounds}:${testNonce}`}
              pattern={pattern}
              stage={stage}
              round={pipeline.testRounds}
              nonce={testNonce}
              onSubmit={handleTestSubmit}
            />
          )}

          {view === 'summary' && summary && (
            <TestSummaryView
              pattern={pattern}
              summary={summary}
              projectedNow={projected}
              nextAction={nextAction}
              onRetake={startFreshTest}
              onReviewLesson={() => setMode('learn')}
            />
          )}

          {view === 'ready' && (
            <ReadyView
              pattern={pattern}
              pipeline={pipeline}
              projected={projected}
              nextAction={nextAction}
              onReviewLesson={() => setMode('learn')}
              onFreshTest={startFreshTest}
            />
          )}
        </div>

        <aside className="path-side">
          <section className="card path-projection-card">
            <div className="card-head">
              <div>
                <span className="micro-label">Projected score</span>
                <h3>
                  <span className="mono-num">{projected}</span>
                  <span className="path-score-denom">/{meta.maxMarks}</span>
                </h3>
                <p className="muted">
                  Blended from prep coverage, practice, PYQ tests and your latest paper. Every lesson,
                  guided answer and test moves it.
                </p>
              </div>
              <Target size={18} />
            </div>
            <div className="path-goal-track">
              <span style={{ width: pct(projected / meta.maxMarks) }} />
              <i style={{ left: pct(meta.targetMarks / meta.maxMarks) }} />
            </div>
            <div className="path-goal-labels">
              <span>0</span>
              <span>{meta.targetMarks} target</span>
              <span>{meta.maxMarks}</span>
            </div>
            <div className="path-mini-facts">
              <div>
                <strong className="mono-num">{overview.readyCount}/{overview.total}</strong>
                <span>patterns ready</span>
              </div>
              <div>
                <strong className="mono-num">{Math.round(overview.overallProgress * 100)}%</strong>
                <span>path progress</span>
              </div>
            </div>
            <a className="text-link" href="#/goal">
              Open the goal page <ArrowUpRight size={14} />
            </a>
          </section>

          <section className="card path-queue-card">
            <div className="card-head">
              <div>
                <span className="micro-label">Algo queue</span>
                <h3>What to do next</h3>
                <p className="muted">
                  {week ? `Week ${week.id}: ${week.title.toLowerCase()}.` : 'Plan your weeks on the dashboard.'}
                </p>
              </div>
              <Compass size={18} />
            </div>
            {queue.length === 0 ? (
              <div className="path-queue-empty">
                <CheckCircle2 size={22} />
                <strong>All {overview.total} core patterns are ready.</strong>
                <span>Use the dashboard next move for remaining formula recall or mocks.</span>
                <a className="text-link" href="#/practice?mode=mock">
                  Log a full mock <ArrowUpRight size={14} />
                </a>
              </div>
            ) : (
              <ol className="path-queue">
                {queue.map((item, index) => (
                  <li key={item.pattern.id}>
                    <a
                      className={`queue-item ${item.pattern.id === pattern.id ? 'is-active' : ''}`}
                      href={`#/path?pattern=${item.pattern.id}`}
                    >
                      <span className="queue-rank mono-num">{String(index + 1).padStart(2, '0')}</span>
                      <span className="queue-copy">
                        <span className="queue-title-row">
                          <strong>{item.pattern.title}</strong>
                          <em className={`queue-stage is-${item.stage}`}>{stageLabel(item.stage)}</em>
                        </span>
                        <span className="queue-reason">{item.reason}</span>
                        <span className="queue-progress">
                          <span className="mini-track">
                            <span style={{ width: pct(item.progress), background: item.chapter.color }} />
                          </span>
                          <small>{Math.round(item.progress * 100)}%</small>
                        </span>
                      </span>
                    </a>
                  </li>
                ))}
              </ol>
            )}
          </section>

          <section className="card path-algo-card">
            <span className="micro-label">How the pipeline decides</span>
            <h3>The rule book</h3>
            <ul className="path-algo-rules">
              <li>
                <strong>Week focus first.</strong> Current plan-week chapters get a boost.
              </li>
              <li>
                <strong>Expected marks next.</strong> Chapters worth more questions rise to the top.
              </li>
              <li>
                <strong>Continue beats restart.</strong> A pattern you have started stays warm.
              </li>
              <li>
                <strong>Retest is mandatory.</strong> Below 75% unlocks a weak-type retest.
              </li>
              <li>
                <strong>75% gate.</strong> 3 of 4 fresh questions marks a pattern ready.
              </li>
            </ul>
            <p className="path-algo-note">
              The order updates after every answer, so the queue is always the current best move toward{' '}
              {meta.targetMarks}.
            </p>
          </section>
        </aside>
      </div>
    </div>
  )
}

function LessonView({
  lesson,
  formulaMap,
  stage,
  guidedDone,
  guidedTotal,
  onContinue,
}: {
  lesson: Lesson
  formulaMap: Record<string, FormulaCard>
  stage: PipelineStage
  guidedDone: number
  guidedTotal: number
  onContinue: () => void
}) {
  const { state, setFormulaStatus } = useStore()
  const [revealed, setRevealed] = useState<Record<string, boolean>>({})
  const formulaCards = lesson.formulaIds.map((id) => formulaMap[id]).filter(Boolean)
  const continueLabel =
    stage === 'learn'
      ? 'I get the idea — start guided types'
      : stage === 'guided'
        ? `Continue guided (${guidedDone}/${guidedTotal})`
        : stage === 'test' || stage === 'retest'
          ? 'Go to the test'
          : 'Back to pattern summary'

  return (
    <div className="path-stack">
      <section className="card lesson-card">
        <div className="lesson-top">
          <span className="micro-label">
            <BookOpen size={13} /> Step 1 · Learn the concept
          </span>
          <h3>
            <RichText text={lesson.hook} />
          </h3>
          <p className="lesson-bigidea">
            <RichText text={lesson.bigIdea} />
          </p>
        </div>

        <div className="lesson-concept">
          {lesson.concept.map((paragraph, index) => (
            <p key={index}>
              <RichText text={paragraph} />
            </p>
          ))}
        </div>

        <div className="lesson-moves">
          <span className="micro-label">The moves to rehearse</span>
          <ol>
            {lesson.moves.map((move) => (
              <li key={move}>
                <span className="lesson-move-dot">
                  <Check size={12} strokeWidth={3} />
                </span>
                <RichText text={move} />
              </li>
            ))}
          </ol>
        </div>

        <div className="lesson-worked">
          <span className="micro-label">Worked example</span>
          <p className="lesson-worked-prompt">
            <RichText text={lesson.worked.prompt} />
          </p>
          <ol className="lesson-worked-steps">
            {lesson.worked.steps.map((step, index) => (
              <li key={index}>
                <span className="mono-num">{index + 1}</span>
                <RichText text={step} />
              </li>
            ))}
          </ol>
          <p className="lesson-worked-answer">
            <strong>Answer:</strong> <RichText text={lesson.worked.answer} />
          </p>
        </div>
      </section>

      <section className="card formula-kit-card">
        <div className="card-head">
          <div>
            <span className="micro-label">Formula kit for this pattern</span>
            <h3>Say it first, then reveal</h3>
            <p className="muted">Mark cards as you learn them. This also feeds formula recall in your projected score.</p>
          </div>
        </div>
        <div className="formula-kit-list">
          {formulaCards.map((card) => {
            const status = state.formulaStatus[card.id] ?? 'new'
            const open = Boolean(revealed[card.id])
            return (
              <div key={card.id} className={`formula-kit-item is-${status}`}>
                <div className="formula-kit-head">
                  <strong>{card.front}</strong>
                  <button
                    type="button"
                    className="formula-reveal-btn"
                    onClick={() => setRevealed((prev) => ({ ...prev, [card.id]: !prev[card.id] }))}
                  >
                    {open ? 'Hide' : 'Reveal'}
                  </button>
                </div>
                {open && (
                  <div className="formula-kit-body">
                    <Tex tex={card.tex} block />
                    {card.note && <p>{card.note}</p>}
                  </div>
                )}
                <div className="formula-kit-actions">
                  <button
                    type="button"
                    className={`chip-btn ${status === 'known' ? 'is-active' : ''}`}
                    onClick={() => setFormulaStatus(card.id, 'known')}
                  >
                    I know it
                  </button>
                  <button
                    type="button"
                    className={`chip-btn ${status === 'learning' ? 'is-active' : ''}`}
                    onClick={() => setFormulaStatus(card.id, 'learning')}
                  >
                    Still learning
                  </button>
                </div>
              </div>
            )
          })}
        </div>
        <div className="path-actions">
          <button type="button" className="btn btn-primary" onClick={onContinue}>
            {continueLabel} <ArrowRight size={16} />
          </button>
        </div>
      </section>
    </div>
  )
}

function GuidedView({ pattern, onFinished }: { pattern: Pattern; onFinished: () => void }) {
  const { state, recordGuidedQuestion, completeGuided } = useStore()
  const templates = useMemo(() => templatesForPattern(pattern.id), [pattern.id])
  const [sequence] = useState(() => {
    const done = getPipeline(state, pattern.id).guidedDone
    return templates.filter((template) => !done.includes(template.id))
  })
  const totalTypes = templates.length
  const alreadyDone = totalTypes - sequence.length
  const [index, setIndex] = useState(0)
  const [selected, setSelected] = useState<number | null>(null)
  const [status, setStatus] = useState<'answering' | 'wrong' | 'revealed'>('answering')
  const [attempts, setAttempts] = useState(0)
  const [hintShown, setHintShown] = useState(false)
  const [usedHint, setUsedHint] = useState(false)
  const [outcome, setOutcome] = useState<{ firstTry: boolean; eventual: boolean } | null>(null)
  const [finished, setFinished] = useState(false)

  const template = sequence[index]
  const question = useMemo(
    () => (template ? makeGuidedQuestion(template.id, pattern.id) : null),
    [template, pattern.id],
  )

  if (!template || !question) {
    return (
      <section className="card lesson-card">
        <span className="micro-label">Guided types complete</span>
        <h3>All question types are done. Unlocking the test…</h3>
        <p className="muted">Your first-try accuracy decides whether the pattern is marked Drilled.</p>
      </section>
    )
  }

  const checkAnswer = () => {
    if (selected === null || status === 'revealed') return
    const isCorrect = selected === question.answer
    const isFirstAttempt = attempts === 0
    if (isCorrect) {
      setOutcome({ firstTry: isFirstAttempt, eventual: true })
      setStatus('revealed')
      return
    }
    if (isFirstAttempt) {
      setAttempts(1)
      setStatus('wrong')
      setSelected(null)
      return
    }
    setOutcome({ firstTry: false, eventual: false })
    setStatus('revealed')
  }

  const showSolution = () => {
    if (status === 'revealed') return
    setOutcome({ firstTry: false, eventual: false })
    setStatus('revealed')
  }

  const nextQuestion = () => {
    if (!outcome) return
    recordGuidedQuestion({
      patternId: pattern.id,
      templateId: template.id,
      firstTry: outcome.firstTry,
      eventual: outcome.eventual,
      usedHint,
    })
    const isLast = index + 1 >= sequence.length
    if (isLast) {
      completeGuided(pattern.id)
      setFinished(true)
      onFinished()
      return
    }
    setIndex((value) => value + 1)
    setSelected(null)
    setStatus('answering')
    setAttempts(0)
    setHintShown(false)
    setUsedHint(false)
    setOutcome(null)
  }

  if (finished) return null

  return (
    <section className="card question-card">
      <div className="question-top">
        <div>
          <span className="micro-label">
            <Lightbulb size={13} /> Step 2 · Guided solving
          </span>
          <h3>Question type {alreadyDone + index + 1} of {totalTypes}</h3>
          <p className="muted">{question.typeLabel}</p>
        </div>
        <div className="question-count">
          <strong className="mono-num">{alreadyDone + index + 1}<small>/{totalTypes}</small></strong>
          <span>types</span>
        </div>
      </div>

      <div className="question-progress">
        <div className="mini-track">
          <span style={{ width: pct((alreadyDone + index) / totalTypes) }} />
        </div>
        <span>First attempt: no hint, one retry allowed</span>
      </div>

      <div className="question-prompt">
        <RichText text={question.prompt} />
      </div>

      <div className="q-options" role="group" aria-label="Answer options">
        {question.options.map((option, optionIndex) => {
          const picked = selected === optionIndex
          const isCorrect = status === 'revealed' && optionIndex === question.answer
          const isWrongPick = status === 'revealed' && picked && optionIndex !== question.answer
          return (
            <button
              key={`${option}-${optionIndex}`}
              type="button"
              disabled={status === 'revealed'}
              className={`q-option ${picked ? 'is-picked' : ''} ${isCorrect ? 'is-correct' : ''} ${isWrongPick ? 'is-wrong' : ''}`}
              onClick={() => setSelected(optionIndex)}
              aria-pressed={picked}
            >
              <span className="q-option-letter">{String.fromCharCode(65 + optionIndex)}</span>
              <span className="q-option-text">
                <RichText text={option} />
              </span>
              {isCorrect && <Check size={16} />}
              {isWrongPick && <X size={16} />}
            </button>
          )
        })}
      </div>

      {(hintShown || status === 'wrong') && (
        <div className="q-hint">
          <span className="q-hint-label">
            <Lightbulb size={14} /> Hint
          </span>
          <p>
            <RichText text={question.hint} />
          </p>
        </div>
      )}

      {status === 'wrong' && (
        <div className="q-feedback is-wrong">
          <XCircle size={16} /> Not yet. Use the hint, then try one more time.
        </div>
      )}

      {status === 'revealed' && (
        <div className={`q-feedback ${outcome?.eventual ? 'is-ok' : 'is-miss'}`}>
          {outcome?.eventual ? (
            <>
              <CheckCircle2 size={16} /> {outcome.firstTry ? 'Correct first try.' : 'Correct on the retry.'}
            </>
          ) : (
            <>
              <XCircle size={16} /> Solution revealed. Read the move, then try a fresh version in the test.
            </>
          )}
        </div>
      )}

      {status === 'revealed' && (
        <div className="q-solution">
          <span className="micro-label">Why this works</span>
          <ol>
            {question.solution.map((step, stepIndex) => (
              <li key={stepIndex}>
                <span className="mono-num">{stepIndex + 1}</span>
                <RichText text={step} />
              </li>
            ))}
          </ol>
          <p className="q-answer">
            Answer: <strong><RichText text={question.options[question.answer]} /></strong>
          </p>
        </div>
      )}

      <div className="q-actions">
        {status !== 'revealed' && (
          <>
            <button
              type="button"
              className="btn btn-primary"
              disabled={selected === null}
              onClick={checkAnswer}
            >
              Check answer
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => {
                setHintShown(true)
                setUsedHint(true)
              }}
            >
              <Lightbulb size={15} /> {hintShown ? 'Hint shown' : 'Give me a hint'}
            </button>
            <button type="button" className="text-link q-skip-link" onClick={showSolution}>
              Show the solution
            </button>
          </>
        )}
        {status === 'revealed' && (
          <button type="button" className="btn btn-primary" onClick={nextQuestion}>
            {index + 1 >= sequence.length ? 'Finish guided & unlock test' : 'Next question type'} <ArrowRight size={16} />
          </button>
        )}
      </div>
    </section>
  )
}

function TestView({
  pattern,
  stage,
  round,
  nonce,
  onSubmit,
}: {
  pattern: Pattern
  stage: PipelineStage
  round: number
  nonce: number
  onSubmit: (questions: Question[], selections: number[]) => void
}) {
  const { state } = useStore()
  const [questions] = useState(() =>
    composeTestRound(pattern.id, round, nonce, getWeakTemplateIds(state, pattern.id)),
  )
  const [index, setIndex] = useState(0)
  const [selected, setSelected] = useState<number | null>(null)
  const [answers, setAnswers] = useState<number[]>([])
  const [startedAt] = useState(() => Date.now())
  const cardRef = useRef<HTMLElement>(null)

  useEffect(() => {
    if (index === 0) return
    cardRef.current?.scrollIntoView({ block: 'start' })
  }, [index])

  const question = questions[index]
  if (!question) {
    return (
      <section className="card question-card">
        <h3>No test questions found.</h3>
      </section>
    )
  }

  const isLast = index + 1 >= questions.length
  const goNext = () => {
    if (selected === null) return
    const nextAnswers = [...answers, selected]
    if (isLast) {
      onSubmit(questions, nextAnswers)
      return
    }
    setAnswers(nextAnswers)
    setIndex((value) => value + 1)
    setSelected(null)
  }

  return (
    <section className="card question-card test-card" ref={cardRef}>
      <div className="question-top">
        <div>
          <span className="micro-label">
            <Target size={13} /> Step 3 · {stage === 'retest' ? 'Weak-type retest' : 'Fresh test'}
          </span>
          <h3>Question {index + 1} of {questions.length}</h3>
          <p className="muted">
            {stage === 'retest'
              ? 'Weak types are drawn first. Same pass rule: 3 of 4.'
              : 'No hints, no solutions. New numbers — not the guided versions.'}
          </p>
        </div>
        <div className="question-count">
          <strong className="mono-num">{index + 1}<small>/{questions.length}</small></strong>
          <span>test</span>
        </div>
      </div>

      <div className="test-dots" aria-label="Test progress">
        {questions.map((item, dotIndex) => (
          <span
            key={`${item.id}-${dotIndex}`}
            className={`test-dot ${dotIndex < answers.length ? 'is-done' : ''} ${dotIndex === index ? 'is-current' : ''}`}
          />
        ))}
      </div>

      <div className="question-prompt">
        <RichText text={question.prompt} />
      </div>

      <div className="q-options" role="group" aria-label="Answer options">
        {question.options.map((option, optionIndex) => {
          const picked = selected === optionIndex
          return (
            <button
              key={`${option}-${optionIndex}`}
              type="button"
              className={`q-option ${picked ? 'is-picked' : ''}`}
              onClick={() => setSelected(optionIndex)}
              aria-pressed={picked}
            >
              <span className="q-option-letter">{String.fromCharCode(65 + optionIndex)}</span>
              <span className="q-option-text">
                <RichText text={option} />
              </span>
            </button>
          )
        })}
      </div>

      <div className="q-actions">
        <button type="button" className="btn btn-primary" disabled={selected === null} onClick={goNext}>
          {isLast ? 'Submit test' : 'Next question'} <ArrowRight size={16} />
        </button>
        <span className="q-timer-note">
          <span className="mono-num">{formatElapsed(startedAt)}</span> · pass mark 75%
        </span>
      </div>
    </section>
  )
}

function TestSummaryView({
  pattern,
  summary,
  projectedNow,
  nextAction,
  onRetake,
  onReviewLesson,
}: {
  pattern: Pattern
  summary: TestSummaryData
  projectedNow: number
  nextAction: ReturnType<typeof getNextAction>
  onRetake: () => void
  onReviewLesson: () => void
}) {
  const meta = getSubjectMeta(pattern.subject)
  const content = getSubjectContent(pattern.subject)
  const weakTypes = [
    ...new Set(
      summary.questions
        .map((question, index) => ({ question, correct: summary.correct[index] }))
        .filter((item) => !item.correct)
        .map((item) => item.question.typeLabel),
    ),
  ]

  return (
    <section className="path-stack">
      <div className={`card test-summary ${summary.passed ? 'is-passed' : 'is-failed'}`}>
        <div className="summary-top">
          <div>
            <span className="micro-label">Step 3 · Test result</span>
            <h3>
              {summary.passed ? (
                <>
                  <CheckCircle2 size={22} /> Pattern tested and marked ready
                </>
              ) : (
                <>
                  <RotateCcw size={22} /> Not yet — retest unlocked
                </>
              )}
            </h3>
            <p className="muted">
              {summary.passed
                ? `Passed at ${pct(summary.accuracy)}. The pattern level is now 3/3 and the queue moves on.`
                : `You scored ${pct(summary.accuracy)}. The pass line is 75% (3 of 4). Weak question types are first in the retest.`}
            </p>
          </div>
          <div className="summary-score">
            <strong className="mono-num">{summary.score}<small>/{summary.total}</small></strong>
            <span>{pct(summary.accuracy)}</span>
          </div>
        </div>

        <div className="summary-projection">
          <div>
            <span className="micro-label">Projected {meta.shortName} score</span>
            <div className="summary-projection-values">
              <span className="mono-num">{summary.before}</span>
              <ArrowRight size={15} />
              <strong className="mono-num">{projectedNow}</strong>
              <small>/{meta.maxMarks} · target {meta.targetMarks}</small>
            </div>
          </div>
          <div className="summary-summary-note">
            <span>
              {summary.passed
                ? projectedNow > summary.before
                  ? `Projected +${projectedNow - summary.before} as the pattern turns ready.`
                  : 'Pattern ready. Projected holds until the next rep.'
                : projectedNow > summary.before
                  ? `Practice moved the projection +${projectedNow - summary.before}. Mastery waits on the retest.`
                  : 'Practice logged. Mastery waits on the 75% retest pass.'}
            </span>
            <div className="mini-track">
              <span style={{ width: pct(projectedNow / meta.maxMarks) }} />
            </div>
          </div>
        </div>

        <div className="summary-actions">
          {summary.passed ? (
            <>
              {nextAction ? (
                <a className="btn btn-primary" href={nextAction.href}>
                  Next move: {nextAction.title} <ArrowUpRight size={16} />
                </a>
              ) : (
                <a className="btn btn-primary" href="#/practice?mode=mock">
                  All patterns ready — log a mock <ArrowUpRight size={16} />
                </a>
              )}
              <a className="btn btn-ghost" href="#/dashboard">
                <ArrowLeft size={15} /> Dashboard
              </a>
              <button type="button" className="text-link" onClick={onReviewLesson}>
                Review the lesson
              </button>
            </>
          ) : (
            <>
              <button type="button" className="btn btn-primary" onClick={onRetake}>
                <RotateCcw size={15} /> Retest weak types now
              </button>
              <button type="button" className="btn btn-ghost" onClick={onReviewLesson}>
                <BookOpen size={15} /> Review the lesson
              </button>
              <a className="btn btn-ghost" href="#/dashboard">
                <ArrowLeft size={15} /> Dashboard
              </a>
            </>
          )}
        </div>

        {!summary.passed && weakTypes.length > 0 && (
          <div className="summary-weak">
            <span className="micro-label">Retest priority</span>
            <div className="summary-weak-tags">
              {weakTypes.map((label) => (
                <span key={label} className="weak-tag">
                  {label}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="card review-card">
        <div className="card-head">
          <div>
            <span className="micro-label">Autopsy · {content.chapterMap[pattern.chapterId]?.shortName ?? 'Chapter'}</span>
            <h3>Every question, every step</h3>
            <p className="muted">Fix the exact step that broke before the retest.</p>
          </div>
        </div>
        <ol className="review-list">
          {summary.questions.map((question, questionIndex) => {
            const isCorrect = summary.correct[questionIndex]
            const selected = summary.selections[questionIndex]
            return (
              <li key={`${question.id}-${questionIndex}`} className={`review-item ${isCorrect ? 'is-correct' : 'is-wrong'}`}>
                <div className="review-head">
                  <span className={`review-status ${isCorrect ? 'is-correct' : 'is-wrong'}`}>
                    {isCorrect ? <Check size={14} /> : <X size={14} />}
                  </span>
                  <div className="review-head-copy">
                    <strong>Q{questionIndex + 1} · {question.typeLabel}</strong>
                    <span>{isCorrect ? 'Correct' : `You chose ${selected !== undefined ? answerLetter(selected) : '—'} · correct is ${answerLetter(question.answer)}`}</span>
                  </div>
                </div>
                <p className="review-prompt">
                  <RichText text={question.prompt} />
                </p>
                <div className="review-answers">
                  {question.options.map((option, optionIndex) => {
                    const wrongPick = !isCorrect && optionIndex === selected
                    const correct = optionIndex === question.answer
                    return (
                      <span
                        key={`${option}-${optionIndex}`}
                        className={`review-answer ${correct ? 'is-correct' : ''} ${wrongPick ? 'is-wrong' : ''}`}
                      >
                        <em>{String.fromCharCode(65 + optionIndex)}</em>
                        <RichText text={option} />
                      </span>
                    )
                  })}
                </div>
                <details className="review-solution" open={!isCorrect}>
                  <summary>Show solution</summary>
                  <ol>
                    {question.solution.map((step, stepIndex) => (
                      <li key={stepIndex}>
                        <span className="mono-num">{stepIndex + 1}</span>
                        <RichText text={step} />
                      </li>
                    ))}
                  </ol>
                </details>
              </li>
            )
          })}
        </ol>
      </div>
    </section>
  )
}

function ReadyView({
  pattern,
  pipeline,
  projected,
  nextAction,
  onReviewLesson,
  onFreshTest,
}: {
  pattern: Pattern
  pipeline: ReturnType<typeof getPipeline>
  projected: number
  nextAction: ReturnType<typeof getNextAction>
  onReviewLesson: () => void
  onFreshTest: () => void
}) {
  const readiness = Math.round(pipeline.bestTestAcc * 100)
  return (
    <section className="path-stack">
      <div className="card ready-card">
        <div className="ready-top">
          <span className="ready-icon">
            <CheckCircle2 size={30} />
          </span>
          <div>
            <span className="micro-label">Pattern ready</span>
            <h3>{pattern.title}</h3>
            <p className="muted">
              Passed the fresh test and marked level 3/3. The algorithm now skips this pattern until it is
              clearly not holding.
            </p>
          </div>
        </div>
        <div className="ready-stats">
          <div>
            <strong className="mono-num">{readiness}%</strong>
            <span>best test</span>
          </div>
          <div>
            <strong className="mono-num">{pipeline.testRounds}</strong>
            <span>test round{pipeline.testRounds === 1 ? '' : 's'}</span>
          </div>
          <div>
            <strong className="mono-num">{pipeline.guidedFirstTry}/{pipeline.guidedAttempts}</strong>
            <span>guided first-try</span>
          </div>
          <div>
            <strong className="mono-num">{projected}</strong>
            <span>projected now</span>
          </div>
        </div>
        <div className="ready-actions">
          {nextAction ? (
            <a className="btn btn-primary" href={nextAction.href}>
              Next algo move: {nextAction.title} <ArrowUpRight size={16} />
            </a>
          ) : (
            <a className="btn btn-primary" href="#/practice?mode=mock">
              All patterns ready — log a mock <ArrowUpRight size={16} />
            </a>
          )}
          <button type="button" className="btn btn-ghost" onClick={onReviewLesson}>
            <BookOpen size={15} /> Review lesson
          </button>
          <button type="button" className="btn btn-ghost" onClick={onFreshTest}>
            <RotateCcw size={15} /> Fresh test
          </button>
          <a className="text-link" href="#/dashboard">
            Dashboard <ArrowUpRight size={14} />
          </a>
        </div>
      </div>

      <div className="card path-algo-card ready-algo">
        <span className="micro-label">What changed</span>
        <h3>Why this pattern counts as ready</h3>
        <p className="muted">
          <strong>Lesson:</strong> concept and patterns seen. <strong>Guided:</strong> every question type
          attempted with hints and retry. <strong>Test:</strong> at least 3 of 4 fresh questions correct
          without help. That combination is what moves pattern mastery to 3/3 and lifts your projected score.
        </p>
      </div>
    </section>
  )
}

function answerLetter(index: number): string {
  return String.fromCharCode(65 + index)
}

function formatElapsed(startedAt: number): string {
  const seconds = Math.max(0, Math.floor((Date.now() - startedAt) / 1000))
  const minutes = Math.floor(seconds / 60)
  const rest = seconds % 60
  return `${minutes}:${String(rest).padStart(2, '0')}`
}

