import { useMemo, useState } from 'react'
import {
  ArrowUpRight,
  Check,
  ClipboardList,
  Clock,
  Minus,
  Plus,
  Target,
  Trash2,
  TrendingUp,
} from 'lucide-react'
import { useStore } from '../store'
import type { Session, SessionMode, SubjectId } from '../types'
import { errorTags, getSubjectContent } from '../data/content'
import { getSubjectMeta } from '../data/subjects'
import {
  getErrorCounts,
  getMocks,
  getPracticeStats,
  sessionAccuracy,
  sessionScore,
  sortedSessions,
} from '../selectors'
import { clamp, fmt, pct, prettyDate, todayISO } from '../utils'

const modeMeta: Record<SessionMode, { label: string; hint: string }> = {
  drill: { label: 'Chapter drill', hint: 'One chapter, a short set' },
  mixed: { label: 'Mixed set', hint: 'Several chapters, no chapter tag' },
  mock: { label: 'Full mock', hint: 'Full paper, exam conditions' },
}

const modeLabels: Record<SessionMode, string> = {
  drill: 'Drill',
  mixed: 'Mixed',
  mock: 'Mock',
}

export function Practice({ subject, params }: { subject: SubjectId; params: URLSearchParams }) {
  const { state, addSession, deleteSession, notify } = useStore()
  const content = getSubjectContent(subject)
  const meta = getSubjectMeta(subject)
  const { chapterMap, chapters } = content
  const initialMode = params.get('mode')
  const initialChapter = params.get('chapter')

  const [date, setDate] = useState(todayISO())
  const [mode, setMode] = useState<SessionMode>(initialMode === 'mock' || initialMode === 'mixed' ? initialMode : 'drill')
  const [chapterId, setChapterId] = useState(
    initialChapter && chapterMap[initialChapter] ? initialChapter : chapters[0]?.id ?? '',
  )
  const [correct, setCorrect] = useState(0)
  const [wrong, setWrong] = useState(0)
  const [minutes, setMinutes] = useState(20)
  const [tags, setTags] = useState<string[]>([])
  const [note, setNote] = useState('')

  const attempted = correct + wrong
  const left = mode === 'mock' ? Math.max(0, meta.questionCount - attempted) : 0
  const net = 4 * correct - wrong
  const canSubmit = date !== '' && attempted > 0 && minValid(minutes)

  function minValid(value: number) {
    return Number.isFinite(value) && value >= 1 && value <= 300
  }

  const stats = getPracticeStats(state, subject)
  const errors = getErrorCounts(state, subject)
  const mocks = getMocks(state, subject)
  const lastMock = mocks.length ? mocks[mocks.length - 1] : null
  const bestMock = mocks.length ? Math.max(...mocks.map(sessionScore)) : null
  const maxError = Math.max(1, ...errors.map((item) => item.count))
  const sessions = useMemo(() => [...sortedSessions(state, subject)].reverse(), [state, subject])

  const changeCorrect = (next: number) => setCorrect(clamp(next, 0, meta.questionCount - wrong))
  const changeWrong = (next: number) => setWrong(clamp(next, 0, meta.questionCount - correct))

  const toggleTag = (tag: string) => {
    setTags((current) => (current.includes(tag) ? current.filter((item) => item !== tag) : [...current, tag]))
  }

  const switchMode = (next: SessionMode) => {
    setMode(next)
    if (next === 'mock') {
      setCorrect((c) => Math.min(c, meta.questionCount))
      setWrong((w) => Math.min(w, meta.questionCount))
      setTags([])
    }
  }

  const submit = () => {
    if (!canSubmit) return
    addSession({
      subject,
      date,
      mode,
      chapterId: mode === 'drill' ? chapterId : undefined,
      attempted,
      correct,
      wrong,
      left,
      minutes: Math.round(minutes),
      errorTags: tags,
      note: note.trim(),
    })
    const mockLine =
      mode === 'mock'
        ? net >= meta.targetMarks
          ? ` — ${meta.targetMarks} crossed!`
          : ` — ${meta.targetMarks - net} short of ${meta.targetMarks}`
        : ''
    notify(`Session logged: net ${net}${mockLine}`)
    setCorrect(0)
    setWrong(0)
    setTags([])
    setNote('')
  }

  return (
    <div className="page-stack">
      <section className="practice-stats">
        <div className="card stat-card">
          <span className="stat-icon"><ClipboardList size={16} /></span>
          <strong className="mono-num">{stats.sessions}</strong>
          <span>sessions logged</span>
        </div>
        <div className="card stat-card">
          <span className="stat-icon"><Check size={16} /></span>
          <strong className="mono-num">{stats.attempted}</strong>
          <span>questions attempted</span>
        </div>
        <div className="card stat-card">
          <span className="stat-icon"><Target size={16} /></span>
          <strong className="mono-num">{pct(stats.accuracy)}</strong>
          <span>accuracy across attempts</span>
        </div>
        <div className="card stat-card">
          <span className="stat-icon"><Clock size={16} /></span>
          <strong className="mono-num">{stats.minutes}</strong>
          <span>minutes practised</span>
        </div>
      </section>

      <section className="practice-layout">
        <div className="card log-card">
          <div className="card-head">
            <div>
              <span className="micro-label">New entry</span>
              <h3>Log a session</h3>
              <p className="muted">Count correct and wrong. The net is 4 × correct − wrong.</p>
            </div>
            <div className="segmented mode-segmented" role="group" aria-label="Session mode">
              {(Object.keys(modeMeta) as SessionMode[]).map((item) => (
                <button
                  key={item}
                  type="button"
                  className={mode === item ? 'is-active' : ''}
                  aria-pressed={mode === item}
                  title={item === 'mock' ? `${meta.questionCount} questions, exam conditions` : modeMeta[item].hint}
                  onClick={() => switchMode(item)}
                >
                  {modeMeta[item].label}
                </button>
              ))}
            </div>
          </div>

          <div className="log-fields">
            <label className="field">
              <span className="field-label">Date</span>
              <input
                type="date"
                className="field-input"
                value={date}
                max={todayISO()}
                onChange={(event) => setDate(event.target.value)}
              />
            </label>

            {mode === 'drill' ? (
              <label className="field">
                <span className="field-label">Chapter</span>
                <select className="field-input" value={chapterId} onChange={(event) => setChapterId(event.target.value)}>
                  {chapters.map((chapter) => (
                    <option key={chapter.id} value={chapter.id}>
                      {chapter.name}
                    </option>
                  ))}
                </select>
              </label>
            ) : (
              <div className="field field-static">
                <span className="field-label">{mode === 'mock' ? 'Scope' : 'Tag'}</span>
                <span className="static-value">
                  {mode === 'mock' ? `All chapters · ${meta.questionCount} questions` : 'Mixed · untagged'}
                </span>
              </div>
            )}

            <label className="field">
              <span className="field-label">Minutes</span>
              <input
                type="number"
                className="field-input"
                min={1}
                max={300}
                step={5}
                value={minutes}
                onChange={(event) => setMinutes(Number(event.target.value))}
              />
            </label>
          </div>

          <div className="log-counters">
            <div className="counter-field">
              <div className="counter-head">
                <span className="counter-label">
                  <i className="sim-dot correct" /> Correct <small>+4</small>
                </span>
                <span className="counter-points mono-num">{correct * 4} marks</span>
              </div>
              <div className="stepper">
                <button type="button" onClick={() => changeCorrect(correct - 1)} aria-label="One fewer correct">
                  <Minus size={15} />
                </button>
                <span className="stepper-value mono-num">{correct}</span>
                <button type="button" onClick={() => changeCorrect(correct + 1)} aria-label="One more correct">
                  <Plus size={15} />
                </button>
              </div>
            </div>

            <div className="counter-field">
              <div className="counter-head">
                <span className="counter-label">
                  <i className="sim-dot wrong" /> Wrong <small>−1</small>
                </span>
                <span className="counter-points mono-num">−{wrong} marks</span>
              </div>
              <div className="stepper">
                <button type="button" onClick={() => changeWrong(wrong - 1)} aria-label="One fewer wrong">
                  <Minus size={15} />
                </button>
                <span className="stepper-value mono-num">{wrong}</span>
                <button type="button" onClick={() => changeWrong(wrong + 1)} aria-label="One more wrong">
                  <Plus size={15} />
                </button>
              </div>
            </div>

            <div className="counter-field counter-static">
              <div className="counter-head">
                <span className="counter-label">
                  <i className="sim-dot left" /> {mode === 'mock' ? 'Left' : 'Skipped'}
                </span>
                <span className="counter-points">0 marks</span>
              </div>
              <span className="stepper-static mono-num">{mode === 'mock' ? left : 0}</span>
            </div>
          </div>

          <div className="log-net">
            <div className="log-net-score">
              <span className="micro-label">Session net</span>
              <strong className={`mono-num ${net >= meta.targetMarks ? 'is-cleared' : ''}`}>
                {net}
                <small>/{meta.maxMarks}</small>
              </strong>
            </div>
            <span className="log-net-eq mono-num">
              {correct} × 4 − {wrong} = {net}
            </span>
            <span className={`sim-status ${net >= meta.targetMarks ? 'is-cleared' : ''}`}>
              {net >= meta.targetMarks ? `${meta.targetMarks} crossed` : `${meta.targetMarks - net} short`}
            </span>
            {mode === 'mock' && attempted > meta.questionCount && (
              <span className="field-error">More than {meta.questionCount} questions — trim it.</span>
            )}
          </div>

          <div className="log-tags">
            <span className="field-label">What broke? (optional)</span>
            <div className="tag-chips">
              {errorTags.map((tag) => {
                const active = tags.includes(tag)
                return (
                  <button
                    key={tag}
                    type="button"
                    className={`tag-chip ${active ? 'is-active' : ''}`}
                    aria-pressed={active}
                    onClick={() => toggleTag(tag)}
                  >
                    {tag}
                  </button>
                )
              })}
            </div>
          </div>

          <label className="field">
            <span className="field-label">One-line autopsy</span>
            <textarea
              className="field-input field-textarea"
              rows={2}
              placeholder="One line: the step that broke, or the model that worked."
              value={note}
              onChange={(event) => setNote(event.target.value)}
            />
          </label>

          <div className="log-submit">
            <button type="button" className="btn btn-primary" disabled={!canSubmit} onClick={submit}>
              <Plus size={16} /> Log session
            </button>
            <span className="muted">
              {attempted === 0
                ? 'Add at least one correct or wrong answer.'
                : `Saved to ${prettyDate(date, { day: 'numeric', month: 'short' })} · ${attempted} attempted · ${minutes || 0} min`}
            </span>
          </div>
        </div>

        <div className="stack practice-side">
          <div className="card mock-card">
            <div className="card-head">
              <div>
                <span className="micro-label">
                  {subject === 'maths' ? 'Mock vs sixty' : `Mock vs ${meta.targetMarks}`}
                </span>
                <h3>{lastMock ? `${sessionScore(lastMock)} / ${meta.maxMarks}` : 'No mock yet'}</h3>
              </div>
              {bestMock !== null && (
                <span className="best-pill">
                  <TrendingUp size={13} /> best {bestMock}
                </span>
              )}
            </div>

            {lastMock ? (
              <>
                <div className="mock-gauge">
                  <div className="mock-gauge-track">
                    <span
                      className={sessionScore(lastMock) >= meta.targetMarks ? 'is-cleared' : ''}
                      style={{ width: pct(Math.max(0, sessionScore(lastMock)) / meta.maxMarks) }}
                    />
                    <i style={{ left: `${pct(meta.targetMarks / meta.maxMarks)}` }} />
                  </div>
                  <div className="mock-gauge-labels">
                    <span>0</span>
                    <span>{meta.targetMarks} target</span>
                    <span>{meta.maxMarks}</span>
                  </div>
                </div>
                <p className="muted">
                  Last mock on {prettyDate(lastMock.date, { day: 'numeric', month: 'short' })}:{' '}
                  {lastMock.correct} correct, {lastMock.wrong} wrong, {lastMock.left} left.
                  {sessionScore(lastMock) >= meta.targetMarks
                    ? ' The target is already crossed once — repeat it.'
                    : ` ${meta.targetMarks - sessionScore(lastMock)} marks short. Fix the biggest error tag first.`}
                </p>
              </>
            ) : (
              <p className="muted">
                Sit one {meta.questionCount}-question {meta.shortName} set in 60–65 minutes and log it. A
                baseline is a fact, not a judgement.
              </p>
            )}

            <button type="button" className="btn btn-ghost btn-block" onClick={() => switchMode('mock')}>
              <Target size={15} /> Log a mock
            </button>
          </div>

          <div className="card error-card">
            <div className="card-head">
              <div>
                <span className="micro-label">Error autopsies</span>
                <h3>{errors.length ? 'Where marks leak' : 'No leaks tagged yet'}</h3>
              </div>
            </div>
            {errors.length === 0 ? (
              <p className="muted">
                When a question goes wrong, tag the cause after logging. The most common tag tells you
                what to fix first.
              </p>
            ) : (
              <ul className="error-list">
                {errors.map((item) => (
                  <li key={item.tag}>
                    <div className="error-top">
                      <span>{item.tag}</span>
                      <strong className="mono-num">{item.count}</strong>
                    </div>
                    <div className="mini-track">
                      <span style={{ width: pct(item.count / maxError) }} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
            <a className="text-link" href="#/progress">
              See progress analytics <ArrowUpRight size={14} />
            </a>
          </div>
        </div>
      </section>

      <section className="card sessions-card">
        <div className="card-head">
          <div>
            <span className="micro-label">History</span>
            <h3>Recent sessions</h3>
            <p className="muted">Newest first. Delete anything logged by mistake.</p>
          </div>
          <span className="session-total">
            {stats.sessions} logged · {fmt(stats.accuracy * 100, 0)}% accuracy
          </span>
        </div>

        {sessions.length === 0 ? (
          <div className="empty-state">
            <ClipboardList size={26} />
            <p>No sessions yet. Your first drill is the first data point.</p>
            <a className="btn btn-primary" href={`#/practice?mode=drill&chapter=${chapters[0]?.id ?? ''}`}>
              Start {chapters[0]?.name ?? 'a chapter'} <ArrowUpRight size={15} />
            </a>
          </div>
        ) : (
          <ul className="session-list">
            {sessions.map((session) => (
              <SessionRow
                key={session.id}
                session={session}
                onDelete={() => {
                  deleteSession(session.id)
                  notify('Session removed.')
                }}
              />
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}

function SessionRow({ session, onDelete }: { session: Session; onDelete: () => void }) {
  const score = sessionScore(session)
  const meta = getSubjectMeta(session.subject)
  const content = getSubjectContent(session.subject)
  const chapter = session.chapterId ? content.chapterMap[session.chapterId] : undefined
  return (
    <li className="session-row">
      <div className={`session-score mono-num ${score >= meta.targetMarks ? 'is-cleared' : score < 0 ? 'is-negative' : ''}`}>
        {score}
        <small>marks</small>
      </div>
      <div className="session-main">
        <div className="session-title">
          <span className={`session-mode mode-${session.mode}`}>{modeLabels[session.mode]}</span>
          {chapter && (
            <span className="chapter-tag">
              <i style={{ background: chapter.color }} />
              {chapter.shortName}
            </span>
          )}
          <span className="session-date">
            {prettyDate(session.date, { day: 'numeric', month: 'short', year: 'numeric' })}
          </span>
        </div>
        <div className="session-meta mono-num">
          {session.attempted} attempted · {session.correct} ✓ · {session.wrong} ✗ · {session.left} left ·{' '}
          {session.minutes} min · {Math.round(sessionAccuracy(session) * 100)}% accuracy
        </div>
        {session.errorTags.length > 0 && (
          <div className="session-tags">
            {session.errorTags.map((tag) => (
              <span className="err-tag" key={tag}>
                {tag}
              </span>
            ))}
          </div>
        )}
        {session.note && <p className="session-note">{session.note}</p>}
      </div>
      <button type="button" className="icon-button danger" onClick={onDelete} aria-label="Delete session">
        <Trash2 size={16} />
      </button>
    </li>
  )
}
