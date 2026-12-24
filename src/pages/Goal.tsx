import type { CSSProperties } from 'react'
import {
  ArrowUpRight,
  Check,
  Clock,
  Flag,
  Layers3,
  Sparkles,
  Target,
  Trophy,
  Zap,
} from 'lucide-react'
import { Ring } from '../components/Ring'
import { AlertsStrip, RevisionCard, TodayPlanCard, WeaknessHeatmapCard } from '../components/Daily'
import { useStore } from '../store'
import type { SubjectId } from '../types'
import { getSubjectContent } from '../data/content'
import { getSubjectMeta, TOTAL_MAX, TOTAL_TARGET } from '../data/subjects'
import {
  cleanAnswersFor,
  getGoalOverview,
  targetSplit,
  type ProjectionStatus,
  type SubjectGoal,
} from '../projection'
import { getDailyPlan, getRevisionQueue, getWeaknessHeatmap } from '../daily'
import { pct, todayISO } from '../utils'

function num(value: number): string {
  const rounded = Math.round(value * 10) / 10
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1)
}

function gainText(gain: number): string {
  if (gain >= 0.1) return `+${gain.toFixed(1)}`
  if (gain > 0) return `+${gain.toFixed(2)}`
  return '+0'
}

function statusLabel(status: ProjectionStatus): string {
  if (status === 'cleared') return 'Target cleared'
  if (status === 'close') return 'Within reach'
  return 'Behind target'
}

export function Goal() {
  const { state, setActiveSubject } = useStore()
  const today = todayISO()
  const overview = getGoalOverview(state, today)
  const { combined, subjects, candidates, nextBest } = overview
  const plan = getDailyPlan(state, today)
  const revision = getRevisionQueue(state, today)
  const heatmap = getWeaknessHeatmap(state)
  const nextMeta = nextBest ? getSubjectMeta(nextBest.subject) : null
  const gapLine = subjects
    .map((item) => {
      const meta = getSubjectMeta(item.subject)
      return item.projection.gap > 0
        ? `${meta.shortName} ${num(item.projection.gap)} short`
        : `${meta.shortName} on target`
    })
    .join(' · ')

  return (
    <div className="page-stack goal-page">
      <section className="goal-hero">
        <div className="card goal-hero-main">
          <div className="hero-top">
            <span className="eyebrow-pill">
              <Trophy size={13} /> Combined goal · {TOTAL_TARGET}/{TOTAL_MAX}
            </span>
            <span className={`goal-status is-${combined.status}`}>{statusLabel(combined.status)}</span>
          </div>

          <div className="goal-hero-body">
            <Ring
              size={178}
              stroke={11}
              value={combined.projected / combined.maxMarks}
              color="#12352b"
              ariaLabel={`Combined projection ${num(combined.projected)} of ${combined.maxMarks} against a ${combined.target} target`}
            >
              <div className="ring-inner">
                <strong className="mono-num">
                  {Math.round(combined.projected)}
                  <small>/{combined.maxMarks}</small>
                </strong>
                <span>projected</span>
              </div>
            </Ring>

            <div className="goal-hero-copy">
              <span className="micro-label">Projected total</span>
              <h2 className="goal-hero-title">
                {combined.status === 'cleared'
                  ? `${TOTAL_TARGET} cleared by ${num(-combined.gap)} marks.`
                  : `${num(combined.gap)} marks from ${TOTAL_TARGET}.`}
              </h2>
              <p className="muted">{gapLine}.</p>
              <div className="goal-scale-track" aria-hidden="true">
                <span
                  className={combined.status === 'cleared' ? 'is-cleared' : ''}
                  style={{ width: pct(combined.projected / combined.maxMarks) }}
                />
                <i style={{ left: pct(combined.target / combined.maxMarks) }} />
              </div>
              <div className="goal-scale-labels" aria-hidden="true">
                <span style={{ left: 0 }}>0</span>
                <span style={{ left: pct(combined.target / combined.maxMarks) }}>{combined.target} target</span>
                <span style={{ right: 0 }}>{combined.maxMarks}</span>
              </div>
            </div>
          </div>

          <div className="goal-hero-actions">
            {nextBest && nextMeta ? (
              <a
                className="btn btn-primary"
                href={nextBest.action.href}
                onClick={() => setActiveSubject(nextBest.subject)}
              >
                {nextMeta.shortName}: {nextBest.action.cta} <ArrowUpRight size={16} />
              </a>
            ) : (
              <a className="btn btn-primary" href="#/test">
                Open PYQ tests <ArrowUpRight size={16} />
              </a>
            )}
            <a className="btn btn-ghost" href="#/progress">
              Open progress
            </a>
          </div>
          <p className="hero-algo-note">
            {nextBest && nextMeta
              ? `Next best move: ${nextBest.action.title} in ${nextMeta.shortName} — ${gainText(nextBest.gain)} projected marks in about ${nextBest.minutes} min. The queue re-ranks after every logged answer.`
              : 'Every subject is at its mock target with the core route cleared. Protect the line with mixed sets and full mocks.'}
          </p>
        </div>

        <div className="card goal-next-card">
          <div className="card-head">
            <div>
              <span className="micro-label">
                <Sparkles size={13} /> Cross-subject queue
              </span>
              <h3>Where the next marks are</h3>
              <p className="muted">
                Each subject&rsquo;s top move, ranked by projected gain per minute and weighted by the gap to
                target.
              </p>
            </div>
          </div>

          {candidates.length === 0 ? (
            <div className="empty-state compact">
              <p>All three subjects are at target with nothing queued. Hold the line with fresh mixed sets.</p>
              <a className="text-link" href="#/test">
                Open PYQ tests <ArrowUpRight size={14} />
              </a>
            </div>
          ) : (
            <ol className="goal-next-list">
              {candidates.map((candidate) => {
                const meta = getSubjectMeta(candidate.subject)
                return (
                  <li key={candidate.subject}>
                    <a
                      className={`goal-next-item ${candidate.rank === 1 ? 'is-next' : ''}`}
                      href={candidate.action.href}
                      onClick={() => setActiveSubject(candidate.subject)}
                      style={{ '--accent': meta.color } as CSSProperties}
                    >
                      <span className="goal-next-top">
                        <span className="queue-rank mono-num">{String(candidate.rank).padStart(2, '0')}</span>
                        <span className="chapter-tag">
                          <i style={{ background: meta.color }} />
                          {meta.shortName}
                        </span>
                        <span className={`queue-stage is-${candidate.action.stageKey}`}>{candidate.action.badge}</span>
                        {candidate.rank === 1 && <em className="now-pill">Now</em>}
                        <span className="goal-next-gain mono-num">{gainText(candidate.gain)} projected</span>
                      </span>
                      <strong>{candidate.action.title}</strong>
                      <span className="goal-next-meta">
                        <Clock size={12} /> ~{candidate.minutes} min · {candidate.action.statusLine}
                      </span>
                    </a>
                  </li>
                )
              })}
            </ol>
          )}
        </div>
      </section>

      <AlertsStrip alerts={plan.alerts} onOpen={setActiveSubject} />

      <TodayPlanCard plan={plan} onOpen={setActiveSubject} />

      <section className="goal-two goal-review">
        <RevisionCard
          items={revision}
          eyebrow="Spaced revision"
          title="What is due, and what comes back next"
          note="Open PYQ mistakes return after 1, 3 then 7 days. Patterns that missed the 75% check return the next day; ready patterns get a refresher after two weeks; shaky formulas stay due until known."
          limit={8}
          onOpen={setActiveSubject}
        />
        <WeaknessHeatmapCard heatmap={heatmap} onOpen={setActiveSubject} />
      </section>

      <section className="goal-subjects">
        {subjects.map((item) => (
          <SubjectCard key={item.subject} item={item} onOpen={setActiveSubject} />
        ))}
      </section>

      <section className="goal-two">
        <ArithmeticCard subjects={subjects} combined={overview.combined} onOpen={setActiveSubject} />
        <div className="card goal-how-card">
          <div className="card-head">
            <div>
              <span className="micro-label">
                <Layers3 size={13} /> How the projection works
              </span>
              <h3>Four signals, weighted by evidence</h3>
              <p className="muted">
                Prep coverage is the prior. Practice, PYQ tests and a timed paper replace it as evidence
                accumulates.
              </p>
            </div>
          </div>
          <ul className="goal-how-list">
            <li>
              <span className="goal-how-weight mono-num">×0.8</span>
              <div>
                <strong>Prep coverage</strong>
                <span>
                  Expected marks banked across the chapters (38% formula recall, 42% pattern mastery, 20%
                  practice). The covered share of the paper runs at an 80% execution ceiling; the rest runs
                  at your measured rate, discounted until the evidence sample is large enough.
                </span>
              </div>
            </li>
            <li>
              <span className="goal-how-weight mono-num">×0.8</span>
              <div>
                <strong>Practice accuracy</strong>
                <span>
                  Drill accuracy mapped to a 25-question paper: 25 × (5 × accuracy − 1). Weight grows with
                  attempts up to 50.
                </span>
              </div>
            </li>
            <li>
              <span className="goal-how-weight mono-num">×1.0</span>
              <div>
                <strong>PYQ accuracy</strong>
                <span>
                  Marks per question across every PYQ test you have graded, scaled to a full paper. Weight
                  grows to 25 answers.
                </span>
              </div>
            </li>
            <li>
              <span className="goal-how-weight mono-num">×1.6</span>
              <div>
                <strong>Latest paper</strong>
                <span>
                  Your latest full mock and latest mixed or full PYQ set, weighted by how many questions
                  they covered.
                </span>
              </div>
            </li>
          </ul>
          <p className="goal-how-note">
            Projected marks are the weighted average of the four estimates. Status: <strong>cleared</strong> at
            or above target, <strong>within reach</strong> from 85% of target, <strong>behind</strong> below
            that. Estimates come from the work you log — not a promise.
          </p>
        </div>
      </section>
    </div>
  )
}

function SubjectCard({ item, onOpen }: { item: SubjectGoal; onOpen: (subject: SubjectId) => void }) {
  const meta = getSubjectMeta(item.subject)
  const content = getSubjectContent(item.subject)
  const { projection } = item
  const perQ = meta.maxMarks / meta.questionCount
  const cleanToGo = Math.ceil(projection.gap / perQ)
  const gapText =
    projection.gap > 0
      ? `${num(projection.gap)} marks to go — about ${cleanToGo} clean answer${cleanToGo === 1 ? '' : 's'}`
      : projection.gap === 0
        ? `Right on the ${projection.target} target`
        : `${num(-projection.gap)} marks above target`

  return (
    <article className="card goal-subject" style={{ '--accent': meta.color } as CSSProperties}>
      <div className="goal-subject-head">
        <span className="goal-subject-id">
          <span className="goal-subject-dot">{meta.initial}</span>
          <span>
            <strong>{meta.name}</strong>
            <small>
              {meta.paperLabel} · {meta.questionCount} Q
            </small>
          </span>
        </span>
        <span className={`goal-status is-${projection.status}`}>{statusLabel(projection.status)}</span>
      </div>

      {content.isEmpty ? (
        <div className="empty-state compact">
          <p>{meta.name} content is not loaded yet.</p>
        </div>
      ) : (
        <>
          <div className="goal-subject-score">
            <strong className="mono-num">{num(projection.projected)}</strong>
            <span>/ {projection.maxMarks} projected</span>
            <em>target {projection.target}</em>
          </div>
          <div className="goal-track" aria-hidden="true">
            <span
              className={projection.status === 'cleared' ? 'is-cleared' : ''}
              style={{
                width: pct(projection.projected / projection.maxMarks),
                background: projection.status === 'cleared' ? undefined : meta.color,
              }}
            />
            <i style={{ left: pct(projection.target / projection.maxMarks) }} />
          </div>
          <div className="goal-subject-gap">{gapText}</div>

          <ul className="goal-comp-list">
            {projection.components.map((component) => (
              <li key={component.key} className={component.active ? '' : 'is-idle'}>
                <div className="goal-comp-top">
                  <span>
                    {component.label} <em>{Math.round(component.weight * 100)}%</em>
                  </span>
                  <strong className="mono-num">{component.active ? num(component.marks) : '—'}</strong>
                </div>
                <div className="mini-track">
                  <span style={{ width: pct(component.estimate / projection.maxMarks), background: meta.color }} />
                </div>
                <span className="goal-comp-hint">{component.detail}</span>
              </li>
            ))}
          </ul>

          <div className="goal-facts">
            <div>
              <strong className="mono-num">
                {item.readyPatterns}
                <small>/{item.totalPatterns}</small>
              </strong>
              <span>core patterns ready</span>
            </div>
            <div>
              <strong className="mono-num">
                {item.formulasKnown}
                <small>/{item.formulasTotal}</small>
              </strong>
              <span>core formulas known</span>
            </div>
            <div>
              <strong className="mono-num">{item.openMistakes}</strong>
              <span>open PYQ mistakes</span>
            </div>
          </div>

          <span className="goal-evidence">
            <Flag size={12} /> Evidence {pct(projection.evidenceShare)} · {projection.evidenceLabel}
          </span>

          {item.coreGain > 0 && (
            <div className="goal-lever">
              <Zap size={13} /> Finish the core route: <strong>{num(item.coreProjected)}</strong> projected{' '}
              <em>({gainText(item.coreGain)})</em>
            </div>
          )}

          {item.nextAction ? (
            <a
              className="goal-subject-next"
              href={item.nextAction.href}
              onClick={() => onOpen(item.subject)}
              style={{ '--accent': meta.color } as CSSProperties}
            >
              <span>
                <small>
                  Next in {meta.shortName} · ~{item.minutes} min
                </small>
                <strong>{item.nextAction.title}</strong>
              </span>
              <em className="mono-num">{gainText(item.gain)}</em>
            </a>
          ) : (
            <div className="goal-subject-done">
              <Check size={14} /> Target cleared on a full mock. Protect it with mixed sets.
            </div>
          )}

          <a className="text-link goal-subject-open" href="#/dashboard" onClick={() => onOpen(item.subject)}>
            Open the {meta.shortName} dashboard <ArrowUpRight size={14} />
          </a>
        </>
      )}
    </article>
  )
}

function ArithmeticCard({
  subjects,
  combined,
  onOpen,
}: {
  subjects: SubjectGoal[]
  combined: { projected: number; target: number; maxMarks: number; gap: number; status: ProjectionStatus }
  onOpen: (subject: SubjectId) => void
}) {
  const rows = subjects.map((item) => {
    const meta = getSubjectMeta(item.subject)
    const perQ = meta.maxMarks / meta.questionCount
    const split = targetSplit(meta.targetMarks, meta.questionCount, perQ)
    const clean = cleanAnswersFor(meta.targetMarks, perQ)
    return {
      item,
      meta,
      split,
      clean,
      cleanLeft: meta.questionCount - clean,
      cleanMarks: clean * perQ,
    }
  })
  const totalClean = rows.reduce((sum, row) => sum + row.clean, 0)
  const totalCleanLeft = rows.reduce((sum, row) => sum + row.cleanLeft, 0)
  const totalCleanMarks = rows.reduce((sum, row) => sum + row.cleanMarks, 0)
  const totalCorrect = rows.reduce((sum, row) => sum + row.split.correct, 0)
  const totalWrong = rows.reduce((sum, row) => sum + row.split.wrong, 0)
  const totalAttemptMarks = rows.reduce((sum, row) => sum + row.split.marks, 0)
  const totalTarget = rows.reduce((sum, row) => sum + row.meta.targetMarks, 0)

  return (
    <div className="card goal-math-card">
      <div className="card-head">
        <div>
          <span className="micro-label">
            <Target size={13} /> The arithmetic of {TOTAL_TARGET}
          </span>
          <h3>What {TOTAL_TARGET} actually costs</h3>
          <p className="muted">
            +4 for a correct answer, −1 for a wrong one, nothing for a skip. A clean answer is a correct
            one with no negative attached.
          </p>
        </div>
        <div className="core-summary">
          <strong className="mono-num">{combined.status === 'cleared' ? 0 : Math.ceil(Math.max(0, combined.gap) / 4)}</strong>
          <small>clean answers to go</small>
        </div>
      </div>

      <div className="goal-table-wrap">
        <table className="goal-table">
          <thead>
            <tr>
              <th>Subject</th>
              <th>Target</th>
              <th>Clean path</th>
              <th>All 25 attempted</th>
              <th>Projected</th>
              <th>Gap</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ item, meta, split, clean, cleanLeft, cleanMarks }) => (
              <tr key={item.subject}>
                <td>
                  <a
                    className="chapter-tag goal-table-subject"
                    href="#/dashboard"
                    onClick={() => onOpen(item.subject)}
                  >
                    <i style={{ background: meta.color }} />
                    {meta.shortName}
                  </a>
                </td>
                <td className="mono-num">{meta.targetMarks}</td>
                <td className="mono-num">
                  {clean} correct · {cleanLeft} left = {cleanMarks}
                </td>
                <td className="mono-num">
                  {split.correct} + {split.wrong} wrong = {split.marks}
                </td>
                <td className="mono-num">
                  <strong>{num(item.projection.projected)}</strong>
                </td>
                <td className="mono-num">
                  <span className={`goal-gap ${item.projection.gap <= 0 ? 'is-cleared' : ''}`}>
                    {item.projection.gap > 0 ? `+${num(item.projection.gap)}` : `${num(-item.projection.gap)} over`}
                  </span>
                </td>
              </tr>
            ))}
            <tr className="is-total">
              <td>Total</td>
              <td className="mono-num">{totalTarget}</td>
              <td className="mono-num">
                {totalClean} correct · {totalCleanLeft} left = {totalCleanMarks}
              </td>
              <td className="mono-num">
                {totalCorrect} + {totalWrong} wrong = {totalAttemptMarks}
              </td>
              <td className="mono-num">
                <strong>{num(combined.projected)}</strong>
              </td>
              <td className="mono-num">
                <span className={`goal-gap ${combined.gap <= 0 ? 'is-cleared' : ''}`}>
                  {combined.gap > 0 ? `+${num(combined.gap)}` : `${num(-combined.gap)} over`}
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <p className="goal-math-note">
        Skips cost nothing, so the clean path leaves the rest blank: {rows.map((row) => `${row.clean}`).join(' + ')} ={' '}
        {totalClean} correct answers is {totalCleanMarks} marks. Attempting all 25 with a few wrong still clears the
        line: {rows.map((row) => `${row.meta.shortName} ${row.split.correct} correct, ${row.split.wrong} wrong`).join(' · ')}.
      </p>
    </div>
  )
}
