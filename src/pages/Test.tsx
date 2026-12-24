import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Clock,
  FileCheck2,
  History,
  ListChecks,
  NotebookPen,
  Play,
  RotateCcw,
  Target,
  Timer,
  Trash2,
  X,
  Zap,
} from 'lucide-react'
import { RichText } from '../components/RichText'
import { useStore } from '../store'
import type {
  PyqDraft,
  PyqMistake,
  PyqQuestion,
  PyqTestMode,
  PyqTestSession,
  SubjectId,
} from '../types'
import { errorTags, getSubjectContent } from '../data/content'
import { getSubjectMeta } from '../data/subjects'
import { pyqMap } from '../data/pyqs'
import {
  formatClock,
  formatPyqCorrect,
  formatPyqCorrectFull,
  formatPyqGiven,
  getOpenMistakes,
  getPyqChapterOptions,
  getPyqOverview,
  getPyqPatternOptions,
  getResolvedMistakes,
  gradePyqDraft,
  isPyqAnswered,
  isPyqTestPassed,
  selectPyqIds,
} from '../pyq'
import { getSubjectWarmup } from '../daily'
import { pct, prettyDate, todayISO } from '../utils'

const modeLabels: Record<PyqTestMode, string> = {
  chapter: 'Chapter PYQs',
  pattern: 'Pattern PYQs',
  mixed: 'Mixed PYQs',
  full: 'Full bank',
  mistakes: 'Mistake retest',
  warmup: 'Warm-up',
}

const buildModes: { mode: PyqTestMode; title: string; hint: string }[] = [
  { mode: 'chapter', title: 'Chapter', hint: 'One chapter of real PYQs' },
  { mode: 'pattern', title: 'Pattern', hint: 'One exact question pattern' },
  { mode: 'mixed', title: 'Mixed', hint: 'All PYQs, shuffled' },
  { mode: 'full', title: 'Full bank', hint: 'All PYQs in paper order' },
]

export function Test({ subject, params }: { subject: SubjectId; params: URLSearchParams }) {
  const { state } = useStore()
  const reviewId = params.get('review')
  if (reviewId) return <ReviewView subject={subject} sessionId={reviewId} />
  const draft = state.pyqDraft && state.pyqDraft.subject === subject ? state.pyqDraft : null
  if (draft) return <RunnerView draft={draft} />
  if (params.get('warmup')) return <WarmupLauncher subject={subject} />
  const tabParam = params.get('tab')
  const tab = tabParam === 'mistakes' || tabParam === 'history' ? tabParam : 'new'
  return <TestHome subject={subject} tab={tab} params={params} />
}

function TestHome({
  subject,
  tab,
  params,
}: {
  subject: SubjectId
  tab: 'new' | 'mistakes' | 'history'
  params: URLSearchParams
}) {
  const { state, setActiveSubject, discardPyqDraft, notify } = useStore()
  const meta = getSubjectMeta(subject)
  const overview = getPyqOverview(state, subject)
  const openMistakes = getOpenMistakes(state, subject)
  const resolvedMistakes = getResolvedMistakes(state, subject)
  const tests = useMemo(
    () => [...state.pyqTests].filter((test) => test.subject === subject).reverse(),
    [state.pyqTests, subject],
  )
  const foreignDraft = state.pyqDraft && state.pyqDraft.subject !== subject ? state.pyqDraft : null
  const today = todayISO()
  const subjectWarmup = getSubjectWarmup(state, subject, today)
  const warmupCount = subjectWarmup.questionIds.length
  const warmupMinutes = Math.max(2, warmupCount * 2)
  const warmupReason =
    subjectWarmup.fromMistakes > 0
      ? `${subjectWarmup.fromMistakes} open mistake${subjectWarmup.fromMistakes === 1 ? '' : 's'} first, then your weakest chapters`
      : 'Weakest chapters first'
  const warmupDoneToday = state.pyqTests.some(
    (test) => test.subject === subject && test.date === today && test.mode === 'warmup',
  )

  const tabs: { key: 'new' | 'mistakes' | 'history'; label: string; count?: number }[] = [
    { key: 'new', label: 'New test' },
    { key: 'mistakes', label: 'Mistakes', count: openMistakes.length },
    { key: 'history', label: 'History', count: tests.length },
  ]

  return (
    <div className="page-stack pyq-page">
      <section className="practice-stats">
        <div className="card stat-card">
          <span className="stat-icon"><FileCheck2 size={16} /></span>
          <strong className="mono-num">{overview.testsTaken}</strong>
          <span>PYQ tests taken</span>
        </div>
        <div className="card stat-card">
          <span className="stat-icon"><ListChecks size={16} /></span>
          <strong className="mono-num">{overview.uniqueAttempted}<small>/{overview.total}</small></strong>
          <span>PYQs attempted</span>
        </div>
        <div className="card stat-card">
          <span className="stat-icon"><Target size={16} /></span>
          <strong className="mono-num">{pct(overview.accuracy)}</strong>
          <span>accuracy incl. skipped</span>
        </div>
        <div className="card stat-card">
          <span className="stat-icon"><NotebookPen size={16} /></span>
          <strong className="mono-num">{overview.openMistakes}</strong>
          <span>mistakes still open</span>
        </div>
      </section>

      <section className="pyq-tabs">
        <div className="segmented" role="tablist" aria-label="PYQ workspace">
          {tabs.map((item) => {
            const active = tab === item.key
            return (
              <button
                key={item.key}
                type="button"
                role="tab"
                aria-selected={active}
                className={active ? 'is-active' : ''}
                onClick={() => {
                  window.location.hash = item.key === 'new' ? '#/test' : `#/test?tab=${item.key}`
                }}
              >
                {item.label}
                {item.count !== undefined && item.count > 0 ? ` (${item.count})` : ''}
              </button>
            )
          })}
        </div>
        <span className="pyq-tab-note">
          {meta.paperLabel} · {overview.total} verified PYQs · +4 correct · −1 wrong · 0 skipped
        </span>
      </section>

      {foreignDraft && (
        <section className="card pyq-foreign">
          <div>
            <span className="micro-label"><Timer size={13} /> Unfinished test</span>
            <h3>A {getSubjectMeta(foreignDraft.subject).shortName} PYQ test is still open</h3>
            <p className="muted">
              {Object.values(foreignDraft.answers).filter((value) => value !== null && value !== '').length} of{' '}
              {foreignDraft.questionIds.length} answered. Resume it, or discard it before starting another.
            </p>
          </div>
          <div className="pyq-foreign-actions">
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                setActiveSubject(foreignDraft.subject as SubjectId)
                window.location.hash = '#/test'
              }}
            >
              Resume test <ArrowRight size={15} />
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => {
                discardPyqDraft()
                notify('Unfinished test discarded.')
              }}
            >
              Discard
            </button>
          </div>
        </section>
      )}

      {tab === 'new' && !foreignDraft && warmupCount > 0 && (
        <section className="card warmup-banner">
          <div>
            <span className="micro-label">
              <Zap size={13} /> Daily warm-up · {warmupCount} PYQ{warmupCount === 1 ? '' : 's'}
            </span>
            <p className="muted">
              {warmupDoneToday ? 'Done today. ' : ''}
              {warmupReason}. {warmupMinutes} minutes on the clock — start here before the main block.
            </p>
          </div>
          <a className="btn btn-ghost" href="#/test?warmup=1">
            {warmupDoneToday ? 'Warm up again' : 'Open warm-up'} <ArrowRight size={15} />
          </a>
        </section>
      )}

      {tab === 'new' && (
        <TestBuilder subject={subject} params={params} blockedBy={foreignDraft ? foreignDraft.subject : null} />
      )}
      {tab === 'mistakes' && (
        <MistakesNotebook subject={subject} open={openMistakes} resolved={resolvedMistakes} />
      )}
      {tab === 'history' && <TestHistory subject={subject} tests={tests} />}
    </div>
  )
}

function WarmupLauncher({ subject }: { subject: SubjectId }) {
  const { state, startPyqTest, discardPyqDraft, notify } = useStore()
  const meta = getSubjectMeta(subject)
  const content = getSubjectContent(subject)
  const warmup = getSubjectWarmup(state, subject, todayISO())
  const foreignDraft = state.pyqDraft && state.pyqDraft.subject !== subject ? state.pyqDraft : null
  const questions = warmup.questionIds.map((id) => pyqMap[id]).filter(Boolean)
  const openIds = new Set(getOpenMistakes(state, subject).map((entry) => entry.pyqId))
  const minutes = Math.max(2, questions.length * 2)

  const start = () => {
    if (foreignDraft || questions.length === 0) return
    startPyqTest({
      subject,
      mode: 'warmup',
      questionIds: questions.map((question) => question.id),
      limitSeconds: minutes * 60,
    })
    notify(`Warm-up loaded · ${questions.length} PYQs · ${minutes} minutes on the clock`)
  }

  return (
    <div className="page-stack pyq-page">
      <section className="card warmup-card">
        <div className="card-head">
          <div>
            <span className="micro-label">
              <Zap size={13} /> Daily warm-up · {meta.paperLabel}
            </span>
            <h3>{questions.length} real PYQs before the main block</h3>
            <p className="muted">
              {warmup.fromMistakes > 0
                ? `${warmup.fromMistakes} open mistake${warmup.fromMistakes === 1 ? '' : 's'} first, then your weakest chapters.`
                : 'Drawn from your weakest chapters.'}{' '}
              {minutes} minutes on the clock; a correct retest resolves the mistake.
            </p>
          </div>
          <div className="core-summary">
            <strong className="mono-num">{minutes}</strong>
            <small>minutes</small>
          </div>
        </div>

        <ol className="warmup-list">
          {questions.map((question, index) => {
            const chapter = content.chapterMap[question.chapterId]
            const pattern = content.patternMap[question.patternId]
            return (
              <li key={question.id} className="warmup-item">
                <span className="warmup-index mono-num">{index + 1}</span>
                <div className="warmup-item-body">
                  <span className="warmup-tags">
                    <span className="chapter-tag">
                      <i style={{ background: chapter?.color }} />
                      {chapter?.shortName ?? question.chapterId}
                    </span>
                    <span className="path-tag">{question.type === 'mcq' ? 'MCQ' : 'Numerical'}</span>
                    <span className="path-tag">{question.session}</span>
                    {openIds.has(question.id) && <em className="now-pill">Missed earlier</em>}
                  </span>
                  <strong>{pattern?.title ?? 'PYQ'}</strong>
                  <span className="warmup-prompt">
                    <RichText text={question.prompt} />
                  </span>
                </div>
              </li>
            )
          })}
        </ol>

        {questions.length === 0 ? (
          <div className="empty-state compact">
            <p>No verified PYQs in the {meta.shortName} bank yet.</p>
            <a className="text-link" href="#/test">
              Back to PYQ tests <ArrowUpRight size={14} />
            </a>
          </div>
        ) : foreignDraft ? (
          <div className="warmup-actions">
            <p className="warmup-blocked">
              An unfinished {getSubjectMeta(foreignDraft.subject).shortName} test is still open. Discard it to
              start the warm-up.
            </p>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => {
                discardPyqDraft()
                notify('Unfinished test discarded.')
              }}
            >
              Discard open test
            </button>
            <a className="btn btn-ghost" href="#/test">
              Back to PYQ tests
            </a>
          </div>
        ) : (
          <div className="warmup-actions">
            <button type="button" className="btn btn-primary" onClick={start}>
              <Play size={15} /> Start warm-up · {minutes} min
            </button>
            <a className="btn btn-ghost" href="#/test">
              Back to PYQ tests
            </a>
          </div>
        )}
      </section>
    </div>
  )
}

function TestBuilder({
  subject,
  params,
  blockedBy,
}: {
  subject: SubjectId
  params: URLSearchParams
  blockedBy: SubjectId | null
}) {
  const { state, startPyqTest, notify } = useStore()
  const meta = getSubjectMeta(subject)
  const content = getSubjectContent(subject)
  const overview = getPyqOverview(state, subject)
  const chapterOptions = useMemo(() => getPyqChapterOptions(subject), [subject])
  const patternOptions = useMemo(() => getPyqPatternOptions(subject), [subject])
  const initialMode = params.get('mode')
  const initialChapter = params.get('chapter')
  const initialPattern = params.get('pattern')

  const [mode, setMode] = useState<PyqTestMode>(() => {
    if (initialMode === 'chapter' || initialMode === 'pattern' || initialMode === 'mixed' || initialMode === 'full') {
      return initialMode
    }
    if (initialPattern) return 'pattern'
    if (initialChapter) return 'chapter'
    return chapterOptions.length ? 'chapter' : 'full'
  })
  const [chapterId, setChapterId] = useState(() =>
    initialChapter && content.chapterMap[initialChapter] ? initialChapter : chapterOptions[0]?.chapter.id ?? '',
  )
  const [patternId, setPatternId] = useState(() =>
    initialPattern && content.patternMap[initialPattern] ? initialPattern : patternOptions[0]?.pattern.id ?? '',
  )
  const [timed, setTimed] = useState(false)

  const ids = selectPyqIds({ subject, mode, chapterId, patternId, nonce: 0 })
  const count = ids.length
  const limitMinutes = Math.max(1, Math.round(count * 2))
  const limitSeconds = timed ? limitMinutes * 60 : null
  const chapterStat = mode === 'chapter' ? overview.byChapter[chapterId] : undefined
  const chapter = mode === 'chapter' ? content.chapterMap[chapterId] : undefined
  const pattern = mode === 'pattern' ? content.patternMap[patternId] : undefined
  const chapterPatterns = pattern?.chapterId
    ? content.chapterMap[pattern.chapterId]
    : undefined

  const scopeLine = (() => {
    if (mode === 'chapter') {
      if (!chapter) return 'Pick a chapter with verified PYQs.'
      if (!count) return `${chapter.name} has no verified PYQs yet — the next research run adds its first set.`
      const chapterSeen = chapterStat ? chapterStat.correct + chapterStat.wrong + chapterStat.skipped : 0
      const accuracyLine =
        chapterStat && chapterSeen > 0
          ? ` · ${pct(chapterStat.accuracy)} accuracy on ${chapterSeen} questions`
          : ''
      return `${chapter.name} · ${count} PYQ${count === 1 ? '' : 's'}${accuracyLine}`
    }
    if (mode === 'pattern') {
      if (!pattern) return 'Pick a pattern with verified PYQs.'
      if (!count) return `${pattern.title} has no verified PYQs yet.`
      return `${pattern.title}${chapterPatterns ? ` · ${chapterPatterns.name}` : ''} · ${count} PYQ${count === 1 ? '' : 's'}`
    }
    if (mode === 'mixed') return `All ${count} ${meta.shortName} PYQs in a fresh random order`
    return `All ${count} ${meta.shortName} PYQs in paper order — closest to exam conditions`
  })()

  const start = () => {
    if (blockedBy) return
    const questionIds = selectPyqIds({ subject, mode, chapterId, patternId, nonce: Date.now() })
    if (questionIds.length === 0) return
    startPyqTest({
      subject,
      mode,
      chapterId: mode === 'chapter' ? chapterId : undefined,
      patternId: mode === 'pattern' ? patternId : undefined,
      questionIds,
      limitSeconds,
    })
    notify(`${questionIds.length} PYQ${questionIds.length === 1 ? '' : 's'} loaded · ${timed ? `${limitMinutes} min` : 'untimed'}`)
  }

  return (
    <div className="pyq-setup">
      <section className="card pyq-build-card">
        <div className="card-head">
          <div>
            <span className="micro-label">New PYQ test</span>
            <h3>Build a paper from real questions</h3>
            <p className="muted">
              Every question appeared in a JEE Main paper, with the official answer key and a written
              solution. Wrong costs −1; a blank costs 0.
            </p>
          </div>
          <FileCheck2 size={20} />
        </div>

        <div className="pyq-mode-grid" role="group" aria-label="Test scope">
          {buildModes.map((item) => {
            const active = mode === item.mode
            const hint =
              item.mode === 'chapter'
                ? `${chapterOptions.length} chapter${chapterOptions.length === 1 ? '' : 's'} with PYQs`
                : item.mode === 'pattern'
                  ? `${patternOptions.length} pattern${patternOptions.length === 1 ? '' : 's'} with PYQs`
                  : item.mode === 'mixed'
                    ? 'Fresh shuffle each time'
                    : 'Paper order · exam feel'
            return (
              <button
                key={item.mode}
                type="button"
                className={`pyq-mode ${active ? 'is-active' : ''}`}
                aria-pressed={active}
                onClick={() => setMode(item.mode)}
              >
                <span className="pyq-mode-top">
                  <strong>{item.title}</strong>
                  {active && <Check size={14} />}
                </span>
                <span>{item.hint}</span>
              </button>
            )
          })}
        </div>

        {mode === 'chapter' && (
          <label className="field pyq-field">
            <span className="field-label">Chapter</span>
            <select
              className="field-input"
              value={chapterId}
              onChange={(event) => setChapterId(event.target.value)}
            >
              {chapterOptions.map((option) => (
                <option key={option.chapter.id} value={option.chapter.id}>
                  {option.chapter.name} · {option.count} PYQ{option.count === 1 ? '' : 's'}
                </option>
              ))}
            </select>
          </label>
        )}

        {mode === 'pattern' && (
          <label className="field pyq-field">
            <span className="field-label">Pattern</span>
            <select
              className="field-input"
              value={patternId}
              onChange={(event) => setPatternId(event.target.value)}
            >
              {content.chapters.map((item) => {
                const items = patternOptions.filter((option) => option.pattern.chapterId === item.id)
                if (items.length === 0) return null
                return (
                  <optgroup key={item.id} label={item.name}>
                    {items.map((option) => (
                      <option key={option.pattern.id} value={option.pattern.id}>
                        {option.pattern.title} · {option.count}
                      </option>
                    ))}
                  </optgroup>
                )
              })}
            </select>
          </label>
        )}

        <div className="pyq-timer-row">
          <span className="field-label">Timer</span>
          <div className="segmented" role="group" aria-label="Timer">
            <button
              type="button"
              className={!timed ? 'is-active' : ''}
              aria-pressed={!timed}
              onClick={() => setTimed(false)}
            >
              Untimed
            </button>
            <button
              type="button"
              className={timed ? 'is-active' : ''}
              aria-pressed={timed}
              disabled={count === 0}
              onClick={() => setTimed(true)}
            >
              Timed · {limitMinutes} min
            </button>
          </div>
          <span className="muted">
            {timed
              ? '2 minutes per question. The paper auto-submits at 0:00.'
              : 'Solve at your own pace. Time and seconds per question are still recorded.'}
          </span>
        </div>

        <div className="pyq-scope-note">
          <span className="pyq-scope-dot" />
          <span>{scopeLine}</span>
        </div>

        <div className="pyq-start-row">
          <button type="button" className="btn btn-primary" disabled={count === 0 || Boolean(blockedBy)} onClick={start}>
            <Play size={15} /> Start test · {count} Q
          </button>
          {blockedBy ? (
            <span className="muted">
              Resume or discard the unfinished {getSubjectMeta(blockedBy).shortName} test above first.
            </span>
          ) : (
            <span className="muted">
              +4 correct · −1 wrong · 0 skipped · max {count * 4} marks
            </span>
          )}
        </div>
      </section>

      <aside className="pyq-side">
        <section className="card pyq-record-card">
          <div className="card-head">
            <div>
              <span className="micro-label">Your PYQ record</span>
              <h3>{overview.lastTest ? `${pct(overview.accuracy)} accuracy` : 'No tests yet'}</h3>
              <p className="muted">
                {overview.total} verified {meta.shortName} PYQs in the bank. The daily research run adds new
                papers to it.
              </p>
            </div>
            <Target size={18} />
          </div>
          <div className="pyq-record-facts">
            <div>
              <strong className="mono-num">{overview.lastTest ? `${overview.lastTest.score}/${overview.lastTest.maxScore}` : '—'}</strong>
              <span>last test marks</span>
            </div>
            <div>
              <strong className="mono-num">{overview.bestPct !== null ? pct(overview.bestPct) : '—'}</strong>
              <span>best set score</span>
            </div>
            <div>
              <strong className="mono-num">{overview.uniqueCorrect}/{overview.total}</strong>
              <span>PYQs cleared</span>
            </div>
          </div>
          <div className="pyq-record-track">
            <div className="mini-track">
              <span style={{ width: pct(overview.total ? overview.uniqueAttempted / overview.total : 0) }} />
            </div>
            <span className="muted">
              {overview.uniqueAttempted} of {overview.total} PYQs attempted at least once
            </span>
          </div>
          <div className="pyq-record-links">
            {overview.lastTest && (
              <a className="text-link" href={`#/test?review=${overview.lastTest.id}`}>
                Review last test <ArrowUpRight size={14} />
              </a>
            )}
            <a className="text-link" href="#/test?tab=mistakes">
              Mistakes notebook ({overview.openMistakes}) <ArrowUpRight size={14} />
            </a>
          </div>
        </section>

        <section className="card pyq-rules-card">
          <span className="micro-label">Exam rules</span>
          <h3>Scored like the real paper</h3>
          <ul className="pyq-rules">
            <li><strong>+4</strong> for a correct MCQ or numerical answer.</li>
            <li><strong>−1</strong> for a wrong answer; <strong>0</strong> for a blank.</li>
            <li><strong>Numerical:</strong> type the value; ±0.01 is accepted unless the paper rounds.</li>
            <li><strong>Mistakes notebook:</strong> wrong or skipped PYQs land there automatically; a correct retest marks them fixed.</li>
            <li><strong>Pass line:</strong> 75% of the set — below that, retest the misses first.</li>
          </ul>
        </section>
      </aside>
    </div>
  )
}

function RunnerView({ draft }: { draft: PyqDraft }) {
  const { state, setPyqDraftAnswer, setPyqDraftIndex, finishPyqTest, discardPyqDraft, notify } = useStore()
  const subject = draft.subject
  const content = getSubjectContent(subject)
  const questions = useMemo(
    () => draft.questionIds.map((id) => pyqMap[id]).filter(Boolean) as PyqQuestion[],
    [draft.questionIds],
  )
  const total = questions.length
  const index = Math.max(0, Math.min(draft.index, Math.max(0, total - 1)))
  const question = questions[index]
  const activeDraft = state.pyqDraft
  const answers = activeDraft?.answers ?? draft.answers
  const given = question ? answers[question.id] ?? null : null

  const [now, setNow] = useState(() => Date.now())
  const [confirming, setConfirming] = useState(false)
  const [confirmAbandon, setConfirmAbandon] = useState(false)
  const submittedRef = useRef(false)
  const mainRef = useRef<HTMLElement>(null)

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(id)
  }, [])

  const elapsed = Math.max(0, Math.floor((now - draft.startedAt) / 1000))
  const limit = draft.limitSeconds
  const remaining = limit !== null ? Math.max(0, limit - elapsed) : null

  const submit = () => {
    if (submittedRef.current) return
    const current = activeDraft && activeDraft.id === draft.id ? activeDraft : draft
    submittedRef.current = true
    const session = gradePyqDraft(current, Date.now())
    finishPyqTest(session)
    notify(`Test logged: ${session.score} marks · ${session.correct}/${session.answers.length} correct`)
    window.location.hash = `#/test?review=${session.id}`
  }

  useEffect(() => {
    if (limit === null || remaining === null || remaining > 0) return
    if (submittedRef.current) return
    submit()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remaining, limit])

  useEffect(() => {
    if (index === 0) return
    mainRef.current?.scrollIntoView({ block: 'start' })
  }, [index])

  if (!question) {
    return (
      <section className="card pyq-missing">
        <span className="micro-label">PYQ test</span>
        <h3>This test has no questions</h3>
        <p className="muted">The draft could not find its questions. Discard it and build a fresh set.</p>
        <button type="button" className="btn btn-primary" onClick={() => discardPyqDraft()}>
          Discard draft
        </button>
      </section>
    )
  }

  const chapter = content.chapterMap[question.chapterId]
  const pattern = content.patternMap[question.patternId]
  const answeredCount = questions.filter((item) => isPyqAnswered(item, answers[item.id])).length
  const unanswered = total - answeredCount
  const isLast = index + 1 >= total
  const urgent = remaining !== null && remaining <= 60

  const goTo = (next: number) => {
    setConfirming(false)
    setConfirmAbandon(false)
    setPyqDraftIndex(next)
  }

  const submitOrConfirm = () => {
    if (unanswered > 0) {
      setConfirming(true)
      return
    }
    submit()
  }

  return (
    <div className="pyq-runner">
      <section className="card question-card pyq-runner-main" ref={mainRef}>
        <div className="question-top">
          <div>
            <span className="micro-label">
              <FileCheck2 size={13} /> {modeLabels[draft.mode]} · {chapter?.shortName ?? 'PYQ'}
            </span>
            <h3>Question {index + 1} of {total}</h3>
            <p className="muted">
              {pattern?.title ?? 'JEE Main PYQ'} · {question.session} ·{' '}
              {question.type === 'mcq' ? 'MCQ · +4 / −1' : 'Numerical · +4 / −1'}
            </p>
          </div>
          <div className="question-count">
            <strong className="mono-num">{index + 1}<small>/{total}</small></strong>
            <span>question</span>
          </div>
        </div>

        <div className="question-progress">
          <div className="mini-track">
            <span style={{ width: pct(answeredCount / total) }} />
          </div>
          <span>{answeredCount} of {total} answered</span>
        </div>

        <div className="question-prompt">
          <RichText text={question.prompt} />
        </div>

        {question.type === 'mcq' && question.options ? (
          <div className="q-options" role="group" aria-label="Answer options">
            {question.options.map((option, optionIndex) => {
              const picked = given === optionIndex
              return (
                <button
                  key={`${option}-${optionIndex}`}
                  type="button"
                  className={`q-option ${picked ? 'is-picked' : ''}`}
                  aria-pressed={picked}
                  onClick={() => setPyqDraftAnswer(question.id, optionIndex)}
                >
                  <span className="q-option-letter">{String.fromCharCode(65 + optionIndex)}</span>
                  <span className="q-option-text">
                    <RichText text={option} />
                  </span>
                </button>
              )
            })}
          </div>
        ) : (
          <div className="pyq-num-wrap">
            <label className="field">
              <span className="field-label">Your answer</span>
              <input
                type="text"
                inputMode="decimal"
                autoComplete="off"
                className="field-input pyq-num-input"
                placeholder="e.g. 202"
                value={typeof given === 'string' ? given : ''}
                onChange={(event) => setPyqDraftAnswer(question.id, event.target.value)}
              />
            </label>
            <span className="muted">
              Type the number only. Decimals and negatives are fine; ±0.01 is accepted.
            </span>
          </div>
        )}

        <div className="q-actions">
          <button
            type="button"
            className="btn btn-ghost"
            disabled={index === 0}
            onClick={() => goTo(index - 1)}
          >
            <ArrowLeft size={15} /> Previous
          </button>
          {(typeof given === 'number' || (typeof given === 'string' && given.trim() !== '')) && (
            <button
              type="button"
              className="text-link q-skip-link"
              onClick={() => setPyqDraftAnswer(question.id, null)}
            >
              Clear response
            </button>
          )}
          {isLast ? (
            <button type="button" className="btn btn-primary" onClick={submitOrConfirm}>
              Submit test <Check size={16} />
            </button>
          ) : (
            <button type="button" className="btn btn-primary" onClick={() => goTo(index + 1)}>
              Next question <ArrowRight size={16} />
            </button>
          )}
        </div>

        {confirming && (
          <div className="pyq-confirm">
            <div>
              <strong>{unanswered} of {total} questions are still blank.</strong>
              <span>Blank questions score 0. You can go back and fill them, or submit as is.</span>
            </div>
            <div className="pyq-confirm-actions">
              <button type="button" className="btn btn-danger" onClick={submit}>
                Submit anyway
              </button>
              <button type="button" className="btn btn-ghost" onClick={() => setConfirming(false)}>
                Keep solving
              </button>
            </div>
          </div>
        )}
      </section>

      <aside className="pyq-runner-side">
        <section className="card pyq-timer-card">
          <span className="micro-label">
            <Timer size={13} /> {remaining !== null ? 'Time left' : 'Elapsed'}
          </span>
          <strong className={`pyq-timer mono-num ${urgent ? 'is-urgent' : ''}`}>
            {formatClock(remaining !== null ? remaining : elapsed)}
          </strong>
          <p className="muted">
            {remaining !== null
              ? `Auto-submits at 0:00 · ${Math.round((limit ?? 0) / 60)} min for ${total} questions`
              : 'Untimed. The clock still records your pace.'}
          </p>
          {remaining !== null && (
            <div className="mini-track pyq-timer-track">
              <span
                className={urgent ? 'is-urgent' : ''}
                style={{ width: pct(limit ? remaining / limit : 0) }}
              />
            </div>
          )}
        </section>

        <section className="card pyq-palette-card">
          <div className="card-head">
            <div>
              <span className="micro-label">Question map</span>
              <h3>Jump anywhere</h3>
            </div>
          </div>
          <div className="pyq-palette" role="group" aria-label="Questions">
            {questions.map((item, itemIndex) => {
              const answered = isPyqAnswered(item, answers[item.id])
              const current = itemIndex === index
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`pyq-pal-btn ${answered ? 'is-answered' : ''} ${current ? 'is-current' : ''}`}
                  aria-label={`Question ${itemIndex + 1}${answered ? ', answered' : ', blank'}`}
                  aria-current={current ? 'true' : undefined}
                  onClick={() => goTo(itemIndex)}
                >
                  {itemIndex + 1}
                </button>
              )
            })}
          </div>
          <div className="pyq-legend">
            <span><i className="pyq-legend-dot is-answered" /> Answered</span>
            <span><i className="pyq-legend-dot" /> Blank</span>
            <span><i className="pyq-legend-dot is-current" /> Current</span>
          </div>
          <div className="pyq-palette-actions">
            <button type="button" className="btn btn-primary btn-block" onClick={submitOrConfirm}>
              <Check size={16} /> Submit test
            </button>
            {confirmAbandon ? (
              <div className="pyq-abandon-confirm">
                <span>Discard this attempt? Nothing is logged.</span>
                <div>
                  <button
                    type="button"
                    className="btn btn-danger"
                    onClick={() => {
                      discardPyqDraft()
                      notify('Test discarded.')
                    }}
                  >
                    Discard
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={() => setConfirmAbandon(false)}
                  >
                    Keep going
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                className="text-link q-skip-link pyq-abandon"
                onClick={() => setConfirmAbandon(true)}
              >
                Abandon test
              </button>
            )}
          </div>
        </section>
      </aside>
    </div>
  )
}

function ReviewView({ subject, sessionId }: { subject: SubjectId; sessionId: string }) {
  const { state, startPyqTest, notify } = useStore()
  const meta = getSubjectMeta(subject)
  const content = getSubjectContent(subject)
  const session = state.pyqTests.find((test) => test.id === sessionId && test.subject === subject) ?? null

  if (!session) {
    return (
      <section className="card pyq-missing">
        <span className="micro-label">Test review</span>
        <h3>That test is not in this subject's history</h3>
        <p className="muted">
          It may have been deleted, or it belongs to another subject. Switch subjects or open the test
          history to find it.
        </p>
        <a className="btn btn-primary" href="#/test">
          Back to PYQ tests <ArrowRight size={15} />
        </a>
      </section>
    )
  }

  const total = session.answers.length
  const accuracy = total ? session.correct / total : 0
  const passed = isPyqTestPassed(session)
  const missedIds = session.answers
    .filter((answer) => answer.status !== 'correct')
    .map((answer) => answer.pyqId)
  const pace = session.maxScore > 0 ? Math.round((session.score / session.maxScore) * 100) : 0
  const isPaper = session.mode === 'full' || session.mode === 'mixed'
  const chapter = session.chapterId ? content.chapterMap[session.chapterId] : undefined
  const pattern = session.patternId ? content.patternMap[session.patternId] : undefined
  const scope =
    chapter?.name ??
    pattern?.title ??
    (session.mode === 'mixed'
      ? `Mixed ${meta.shortName} PYQs`
      : session.mode === 'full'
        ? `Full ${meta.shortName} PYQ bank`
        : 'Mistake retest')
  const secondsPerQuestion = total ? Math.round(session.seconds / total) : 0

  const retestMissed = () => {
    if (missedIds.length === 0) return
    startPyqTest({ subject, mode: 'mistakes', questionIds: missedIds, limitSeconds: null })
    notify(`${missedIds.length} missed PYQ${missedIds.length === 1 ? '' : 's'} loaded for retest`)
    window.location.hash = '#/test'
  }

  const retakeSet = () => {
    if (total === 0) return
    startPyqTest({
      subject,
      mode: session.mode,
      chapterId: session.chapterId,
      patternId: session.patternId,
      questionIds: session.questionIds,
      limitSeconds: null,
    })
    notify(`${total} PYQ${total === 1 ? '' : 's'} loaded for a retake`)
    window.location.hash = '#/test'
  }

  return (
    <div className="page-stack pyq-review-page">
      <section className={`card test-summary ${passed ? 'is-passed' : 'is-failed'}`}>
        <div className="summary-top">
          <div>
            <span className="micro-label">
              PYQ test review · {prettyDate(session.date, { day: 'numeric', month: 'short', year: 'numeric' })}
            </span>
            <h3>
              {passed ? (
                <>
                  <CheckCircle2 size={22} /> Cleared the 75% line
                </>
              ) : (
                <>
                  <RotateCcw size={22} /> Below the 75% line
                </>
              )}
            </h3>
            <p className="muted">
              {passed
                ? `You answered ${session.correct} of ${total} correctly${
                    missedIds.length
                      ? `. The ${missedIds.length} you missed are already in the mistakes notebook.`
                      : '. Nothing missed — nothing to re-test.'
                  }`
                : `${session.correct} of ${total} correct. Every miss went to the mistakes notebook so it keeps coming back until you clear it.`}
            </p>
          </div>
          <div className="summary-score">
            <strong className="mono-num">{session.score}<small>/{session.maxScore}</small></strong>
            <span>{pct(accuracy)} accuracy</span>
          </div>
        </div>

        <div className="pyq-review-stats">
          <div>
            <strong className="mono-num">{session.correct}</strong>
            <span>correct · +{session.correct * 4}</span>
          </div>
          <div>
            <strong className="mono-num">{session.wrong}</strong>
            <span>wrong · −{session.wrong}</span>
          </div>
          <div>
            <strong className="mono-num">{session.skipped}</strong>
            <span>skipped · 0</span>
          </div>
          <div>
            <strong className="mono-num">{formatClock(session.seconds)}</strong>
            <span>{secondsPerQuestion}s per question</span>
          </div>
        </div>

        {isPaper && (
          <div className="summary-projection">
            <div>
              <span className="micro-label">Raw pace on a 25-question paper</span>
              <div className="summary-projection-values">
                <strong className="mono-num">{pace}</strong>
                <small>/100 · target {meta.targetMarks}</small>
              </div>
            </div>
            <div className="summary-summary-note">
              <span>
                {pace >= meta.targetMarks
                  ? `This set runs ${pace - meta.targetMarks} marks above your ${meta.targetMarks} goal. Repeat it on a fresh set before trusting it.`
                  : `${meta.targetMarks - pace} marks below your ${meta.targetMarks} goal. Clear the misses below, then sit another set.`}
              </span>
              <div className="mini-track">
                <span style={{ width: pct(Math.max(0, Math.min(100, pace)) / 100) }} />
              </div>
            </div>
          </div>
        )}

        <div className="summary-actions">
          {missedIds.length > 0 ? (
            <button type="button" className="btn btn-primary" onClick={retestMissed}>
              <RotateCcw size={15} /> Retest missed ({missedIds.length})
            </button>
          ) : (
            <a className="btn btn-primary" href="#/test?mode=mixed">
              Fresh mixed set <ArrowUpRight size={16} />
            </a>
          )}
          {session.mode !== 'mistakes' && (
            <button type="button" className="btn btn-ghost" onClick={retakeSet}>
              <Play size={15} /> Retake this set
            </button>
          )}
          <a className="btn btn-ghost" href="#/test?tab=mistakes">
            <NotebookPen size={15} /> Mistakes notebook
          </a>
          <a className="btn btn-ghost" href="#/test">
            <ArrowLeft size={15} /> New test
          </a>
        </div>
      </section>

      <div className="card review-card">
        <div className="card-head">
          <div>
            <span className="micro-label">Autopsy · {scope}</span>
            <h3>Every question, every step</h3>
            <p className="muted">
              Tag why a miss broke. The notebook keeps the tag with the question until it is cleared.
            </p>
          </div>
        </div>
        <ol className="review-list">
          {session.answers.map((answer, answerIndex) => (
            <PyqReviewItem key={answer.pyqId} answer={answer} index={answerIndex} />
          ))}
        </ol>
      </div>
    </div>
  )
}

function PyqReviewItem({
  answer,
  index,
}: {
  answer: PyqTestSession['answers'][number]
  index: number
}) {
  const { state, setMistakeTag } = useStore()
  const question = pyqMap[answer.pyqId]
  if (!question) return null
  const content = getSubjectContent(question.subject)
  const chapter = content.chapterMap[question.chapterId]
  const pattern = content.patternMap[question.patternId]
  const mistake = state.pyqMistakes[question.id]
  const status = answer.status
  const givenText = formatPyqGiven(question, answer.given)
  const correctText = formatPyqCorrect(question)
  const statusLine =
    status === 'correct'
      ? 'Correct'
      : status === 'wrong'
        ? `You answered ${givenText} · correct is ${correctText}`
        : 'Skipped'
  return (
    <li
      className={`review-item ${status === 'correct' ? 'is-correct' : status === 'wrong' ? 'is-wrong' : 'is-skipped'}`}
    >
      <div className="review-head">
        <span className={`review-status is-${status}`}>
          {status === 'correct' ? <Check size={14} /> : status === 'wrong' ? <X size={14} /> : <Clock size={13} />}
        </span>
        <div className="review-head-copy">
          <strong>
            Q{index + 1} · {chapter?.shortName ?? 'PYQ'} · {pattern?.title ?? 'JEE Main pattern'}
          </strong>
          <span>
            {question.session} · {question.type === 'mcq' ? 'MCQ' : 'Numerical'} · {statusLine}
          </span>
        </div>
        <span
          className={`pyq-marks mono-num ${answer.marks > 0 ? 'is-plus' : answer.marks < 0 ? 'is-minus' : ''}`}
        >
          {answer.marks > 0 ? `+${answer.marks}` : answer.marks}
        </span>
      </div>

      <p className="review-prompt">
        <RichText text={question.prompt} />
      </p>

      {question.type === 'mcq' && question.options ? (
        <div className="review-answers">
          {question.options.map((option, optionIndex) => {
            const isCorrect = optionIndex === question.answer
            const isWrongPick = status === 'wrong' && answer.given === optionIndex
            return (
              <span
                key={`${option}-${optionIndex}`}
                className={`review-answer ${isCorrect ? 'is-correct' : ''} ${isWrongPick ? 'is-wrong' : ''}`}
              >
                <em>{String.fromCharCode(65 + optionIndex)}</em>
                <RichText text={option} />
              </span>
            )
          })}
        </div>
      ) : (
        <div className="pyq-num-compare">
          <span className={status === 'correct' ? 'is-correct' : status === 'wrong' ? 'is-wrong' : ''}>
            Your answer <strong className="mono-num">{givenText}</strong>
          </span>
          <span className="is-correct">
            Correct answer <strong className="mono-num">{correctText}</strong>
          </span>
        </div>
      )}

      <details className="review-solution" open={status !== 'correct'}>
        <summary>Worked solution</summary>
        <ol>
          {question.solution.map((step, stepIndex) => (
            <li key={stepIndex}>
              <span className="mono-num">{stepIndex + 1}</span>
              <RichText text={step} />
            </li>
          ))}
        </ol>
      </details>

      <details className="review-solution pyq-hint-details">
        <summary>Hint</summary>
        <p>
          <RichText text={question.hint} />
        </p>
      </details>

      {status !== 'correct' && mistake && (
        <div className="pyq-mistake-tags">
          <span className="field-label">Why did it break?</span>
          <div className="tag-chips">
            {errorTags.map((tag) => {
              const active = mistake.errorTags.includes(tag)
              return (
                <button
                  key={tag}
                  type="button"
                  className={`tag-chip ${active ? 'is-active' : ''}`}
                  aria-pressed={active}
                  onClick={() => setMistakeTag(question.id, tag)}
                >
                  {tag}
                </button>
              )
            })}
          </div>
        </div>
      )}

      <div className="pyq-review-foot">
        <a
          className="text-link pyq-source"
          href={question.sourceUrl}
          target="_blank"
          rel="noreferrer"
          title={question.sourceLabel}
        >
          {question.sourceLabel.split(' — ')[0]} <ArrowUpRight size={13} />
        </a>
        <span className="pyq-review-note">
          {status === 'correct'
            ? 'Cleared'
            : mistake && mistake.resolvedAt === null
              ? 'In the mistakes notebook'
              : 'Logged'}
        </span>
      </div>
    </li>
  )
}

function MistakesNotebook({
  subject,
  open,
  resolved,
}: {
  subject: SubjectId
  open: PyqMistake[]
  resolved: PyqMistake[]
}) {
  const { startPyqTest, setMistakeTag, setMistakeResolved, removeMistake, notify } = useStore()

  const startRetest = (ids: string[], label: string) => {
    if (ids.length === 0) return
    startPyqTest({ subject, mode: 'mistakes', questionIds: ids, limitSeconds: null })
    notify(`${label} loaded — untimed retest`)
    window.location.hash = '#/test'
  }

  return (
    <div className="pyq-notebook">
      <section className="card pyq-notebook-head">
        <div className="card-head">
          <div>
            <span className="micro-label"><NotebookPen size={13} /> Mistakes notebook</span>
            <h3>{open.length ? `${open.length} PYQ${open.length === 1 ? '' : 's'} still open` : 'Nothing open'}</h3>
            <p className="muted">
              Every wrong or skipped PYQ lands here automatically. A correct retest marks it fixed; miss it
              again and it reopens.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-primary"
            disabled={open.length === 0}
            onClick={() => startRetest(open.map((entry) => entry.pyqId), `${open.length} open mistake${open.length === 1 ? '' : 's'}`)}
          >
            <RotateCcw size={15} /> Retest open ({open.length})
          </button>
        </div>

        {open.length === 0 ? (
          <div className="empty-state compact">
            <p>No open mistakes. Sit a PYQ set — anything you miss will show up here with its solution and cause tags.</p>
            <a className="text-link" href="#/test">
              Start a PYQ test <ArrowUpRight size={14} />
            </a>
          </div>
        ) : (
          <ul className="pyq-mistake-list">
            {open.map((mistake) => (
              <MistakeItem
                key={mistake.pyqId}
                mistake={mistake}
                onRetest={() => startRetest([mistake.pyqId], '1 mistake')}
                onToggleResolved={() => {
                  setMistakeResolved(mistake.pyqId, true)
                  notify('Marked fixed — it leaves the open list.')
                }}
                onRemove={() => {
                  removeMistake(mistake.pyqId)
                  notify('Removed from the notebook.')
                }}
                onTag={(tag) => setMistakeTag(mistake.pyqId, tag)}
              />
            ))}
          </ul>
        )}
      </section>

      {resolved.length > 0 && (
        <section className="card pyq-resolved-card">
          <div className="card-head">
            <div>
              <span className="micro-label">Fixed</span>
              <h3>{resolved.length} cleared</h3>
              <p className="muted">Cleared by a correct retest or marked fixed by hand. Reopen if it comes back.</p>
            </div>
          </div>
          <ul className="pyq-mistake-list">
            {resolved.map((mistake) => (
              <MistakeItem
                key={mistake.pyqId}
                mistake={mistake}
                resolved
                onRetest={() => startRetest([mistake.pyqId], '1 cleared PYQ')}
                onToggleResolved={() => {
                  setMistakeResolved(mistake.pyqId, false)
                  notify('Reopened in the notebook.')
                }}
                onRemove={() => {
                  removeMistake(mistake.pyqId)
                  notify('Removed from the notebook.')
                }}
                onTag={(tag) => setMistakeTag(mistake.pyqId, tag)}
              />
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}

function MistakeItem({
  mistake,
  resolved = false,
  onRetest,
  onToggleResolved,
  onRemove,
  onTag,
}: {
  mistake: PyqMistake
  resolved?: boolean
  onRetest: () => void
  onToggleResolved: () => void
  onRemove: () => void
  onTag: (tag: string) => void
}) {
  const question = pyqMap[mistake.pyqId]
  if (!question) return null
  const content = getSubjectContent(question.subject)
  const chapter = content.chapterMap[question.chapterId]
  const pattern = content.patternMap[question.patternId]
  return (
    <li className={`pyq-mistake ${resolved ? 'is-resolved' : ''}`}>
      <div className="pyq-mistake-head">
        <div className="pyq-mistake-tags-row">
          <span className="chapter-tag">
            <i style={{ background: chapter?.color }} />
            {chapter?.shortName ?? 'PYQ'}
          </span>
          <span className="pyq-meta-chip">{question.session}</span>
          <span className="pyq-meta-chip">{question.type === 'mcq' ? 'MCQ' : 'Numerical'}</span>
          {resolved ? (
            <span className="pyq-meta-chip is-fixed">Fixed</span>
          ) : (
            <span className="pyq-meta-chip is-missed">Missed {mistake.wrongCount}×</span>
          )}
        </div>
        <span className="pyq-mistake-pattern">{pattern?.title ?? 'JEE Main pattern'}</span>
      </div>

      <p className="pyq-mistake-prompt">
        <RichText text={question.prompt} />
      </p>

      {!resolved && (
        <div className="pyq-mistake-cause">
          <span className="field-label">Why did it break?</span>
          <div className="tag-chips">
            {errorTags.map((tag) => {
              const active = mistake.errorTags.includes(tag)
              return (
                <button
                  key={tag}
                  type="button"
                  className={`tag-chip ${active ? 'is-active' : ''}`}
                  aria-pressed={active}
                  onClick={() => onTag(tag)}
                >
                  {tag}
                </button>
              )
            })}
          </div>
        </div>
      )}

      <details className="review-solution">
        <summary>Worked solution</summary>
        <ol>
          {question.solution.map((step, stepIndex) => (
            <li key={stepIndex}>
              <span className="mono-num">{stepIndex + 1}</span>
              <RichText text={step} />
            </li>
          ))}
        </ol>
        <p className="q-answer">
          Answer: <strong><RichText text={formatPyqCorrectFull(question)} /></strong>
        </p>
      </details>

      <div className="pyq-mistake-actions">
        <button type="button" className="btn btn-primary" onClick={onRetest}>
          <RotateCcw size={14} /> Retest this
        </button>
        {resolved ? (
          <button type="button" className="btn btn-ghost" onClick={onToggleResolved}>
            Reopen
          </button>
        ) : (
          <button type="button" className="btn btn-ghost" onClick={onToggleResolved}>
            <Check size={14} /> Mark fixed
          </button>
        )}
        <button type="button" className="text-link q-skip-link" onClick={onRemove}>
          <Trash2 size={13} /> Remove
        </button>
        <a
          className="text-link q-skip-link"
          href={question.sourceUrl}
          target="_blank"
          rel="noreferrer"
          title={question.sourceLabel}
        >
          Source <ArrowUpRight size={13} />
        </a>
      </div>
    </li>
  )
}

function TestHistory({ subject, tests }: { subject: SubjectId; tests: PyqTestSession[] }) {
  const { deletePyqTest, notify } = useStore()
  const [confirmId, setConfirmId] = useState<string | null>(null)
  const content = getSubjectContent(subject)
  const meta = getSubjectMeta(subject)
  return (
    <section className="card sessions-card">
      <div className="card-head">
        <div>
          <span className="micro-label"><History size={13} /> Test history</span>
          <h3>{tests.length ? `${tests.length} PYQ test${tests.length === 1 ? '' : 's'} taken` : 'No PYQ tests yet'}</h3>
          <p className="muted">
            Newest first. Every test is scored with JEE Main marking and can be reviewed question by
            question.
          </p>
        </div>
      </div>

      {tests.length === 0 ? (
        <div className="empty-state">
          <ListChecks size={26} />
          <p>Nothing here yet. Start with a chapter set or the full {meta.shortName} bank.</p>
          <a className="btn btn-primary" href="#/test">
            Build a test <ArrowUpRight size={15} />
          </a>
        </div>
      ) : (
        <ul className="session-list">
          {tests.map((test) => {
            const total = test.answers.length
            const chapter = test.chapterId ? content.chapterMap[test.chapterId] : undefined
            const pattern = test.patternId ? content.patternMap[test.patternId] : undefined
            const accuracy = total ? test.correct / total : 0
            const cleared = isPyqTestPassed(test)
            return (
              <li key={test.id} className="session-row pyq-history-row">
                <div
                  className={`session-score mono-num ${test.score >= 0 ? (cleared ? 'is-cleared' : '') : 'is-negative'}`}
                >
                  {test.score}
                  <small>marks</small>
                </div>
                <div className="session-main">
                  <div className="session-title">
                    <span className="pyq-mode-tag">{modeLabels[test.mode]}</span>
                    {chapter && (
                      <span className="chapter-tag">
                        <i style={{ background: chapter.color }} />
                        {chapter.shortName}
                      </span>
                    )}
                    {pattern && <span className="pyq-meta-chip">{pattern.title}</span>}
                    <span className="session-date">
                      {prettyDate(test.date, { day: 'numeric', month: 'short', year: 'numeric' })}
                    </span>
                  </div>
                  <div className="session-meta mono-num">
                    {test.score}/{test.maxScore} marks · {total} Q · {test.correct} ✓ · {test.wrong} ✗ ·{' '}
                    {test.skipped} skipped · {formatClock(test.seconds)} · {pct(accuracy)} accuracy
                  </div>
                </div>
                <div className="pyq-history-actions">
                  {confirmId === test.id ? (
                    <div className="pyq-history-confirm" role="group" aria-label="Confirm delete test">
                      <span>Delete this test and its activity?</span>
                      <div>
                        <button
                          type="button"
                          className="btn btn-danger"
                          onClick={() => {
                            deletePyqTest(test.id)
                            setConfirmId(null)
                            notify('Test removed from history.')
                          }}
                        >
                          Delete
                        </button>
                        <button type="button" className="btn btn-ghost" onClick={() => setConfirmId(null)}>
                          Keep
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <a className="btn btn-ghost pyq-review-link" href={`#/test?review=${test.id}`}>
                        Review
                      </a>
                      <button
                        type="button"
                        className="icon-button danger"
                        aria-label="Delete test"
                        onClick={() => setConfirmId(test.id)}
                      >
                        <Trash2 size={16} />
                      </button>
                    </>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
