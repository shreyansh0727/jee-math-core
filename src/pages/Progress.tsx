import { ArrowUpRight, Check, Flag, Flame, Target, TrendingUp, Trophy } from 'lucide-react'
import { Ring } from '../components/Ring'
import { useStore } from '../store'
import type { Session, SubjectId } from '../types'
import { getSubjectContent } from '../data/content'
import { getSubjectMeta } from '../data/subjects'
import {
  getActivitySeries,
  getCoreBankedEstimate,
  getCoreProgress,
  getCoreRouteProgress,
  getErrorCounts,
  getMilestones,
  getMocks,
  getReadiness,
  getStreak,
  sessionScore,
} from '../selectors'
import { getProjection } from '../projection'
import { clamp, pct, prettyDate } from '../utils'

export function Progress({ subject }: { subject: SubjectId }) {
  const { state } = useStore()
  const content = getSubjectContent(subject)
  const meta = getSubjectMeta(subject)
  const breakdown = [
    {
      key: 'formulaScore',
      label: 'Formula recall',
      weight: '30%',
      hint: `Core ${content.coreFormulas.length} cards marked “I know it” ÷ ${content.coreFormulas.length}.`,
    },
    {
      key: 'patternScore',
      label: 'Pattern mastery',
      weight: '35%',
      hint: `Core ${content.corePatterns.length} patterns scored 0–3, summed and divided by ${content.corePatterns.length * 3}.`,
    },
    {
      key: 'practiceScore',
      label: 'Practice reps',
      weight: '20%',
      hint: 'Manual drills plus guided/test questions, up to 75, gated by accuracy.',
    },
    {
      key: 'mockScore',
      label: 'Latest mock',
      weight: '15%',
      hint: `Your most recent full mock net ÷ ${meta.targetMarks}, capped at 1.`,
    },
  ] as const satisfies readonly { key: 'formulaScore' | 'patternScore' | 'practiceScore' | 'mockScore'; label: string; weight: string; hint: string }[]
  const readiness = getReadiness(state, subject)
  const projection = getProjection(state, subject)
  const mocks = getMocks(state, subject)
  const series = getActivitySeries(state, undefined, 14)
  const streak = getStreak(state)
  const milestones = getMilestones(state, subject)
  const errors = getErrorCounts(state, subject)
  const core = getCoreProgress(state, subject)
  const routeProgress = getCoreRouteProgress(state, subject)
  const banked = getCoreBankedEstimate(state, subject)
  const maxError = Math.max(1, ...errors.map((item) => item.count))
  const bestMock = readiness.bestMock
  const lastMockScore = readiness.lastMockScore
  const activityMax = Math.max(1, ...series.map((day) => day.total))
  const doneMilestones = milestones.filter((item) => item.done).length

  return (
    <div className="page-stack">
      <section className="progress-top">
        <div className="card readiness-big">
          <div className="readiness-big-head">
            <Ring
              size={168}
              stroke={11}
              value={readiness.score}
              color={meta.color}
              ariaLabel={`Readiness ${pct(readiness.score)}`}
            >
              <div className="ring-inner">
                <strong className="mono-num">
                  {Math.round(readiness.score * 100)}
                  <small>%</small>
                </strong>
                <span>ready</span>
              </div>
            </Ring>
            <div className="readiness-big-copy">
              <span className="micro-label">Readiness score</span>
              <h3>
                Projected {projection.projected}
                <span>/{meta.maxMarks}</span>
              </h3>
              <p className="muted">
                Blended from prep coverage, practice accuracy, graded PYQ tests and your latest paper.
                The readiness breakdown below tracks formula recall, pattern mastery, practice volume
                and your latest mock.
              </p>
            </div>
          </div>

          <div className="breakdown-list">
            {breakdown.map((item) => {
              const value = readiness[item.key]
              return (
                <div className="breakdown-row" key={item.key}>
                  <div className="breakdown-top">
                    <span className="breakdown-label">
                      {item.label}
                      <em>{item.weight}</em>
                    </span>
                    <strong className="mono-num">{pct(value)}</strong>
                  </div>
                  <div className="mini-track">
                    <span style={{ width: pct(value) }} />
                  </div>
                  <span className="breakdown-hint">{item.hint}</span>
                </div>
              )
            })}
          </div>
        </div>

        <div className="card goal-card">
          <div className="card-head">
            <div>
              <span className="micro-label">Goal tracker</span>
              <h3>
                {bestMock !== null ? `${bestMock}` : '—'}
                <span className="goal-denom">/{meta.maxMarks} best mock</span>
              </h3>
            </div>
            <span className="goal-badge">
              <Trophy size={14} /> Target {meta.targetMarks}
            </span>
          </div>

          <div className="goal-track">
            <span
              className={bestMock !== null && bestMock >= meta.targetMarks ? 'is-cleared' : ''}
              style={{ width: pct(Math.max(0, bestMock ?? 0) / meta.maxMarks) }}
            />
            <i style={{ left: pct(meta.targetMarks / meta.maxMarks) }} />
          </div>
          <div className="goal-labels">
            <span>0</span>
            <span>{meta.targetMarks}</span>
            <span>{meta.maxMarks}</span>
          </div>

          <div className="goal-facts">
            <div>
              <strong className="mono-num">{lastMockScore !== null ? lastMockScore : '—'}</strong>
              <span>latest mock</span>
            </div>
            <div>
              <strong className="mono-num">{mocks.length}</strong>
              <span>mocks logged</span>
            </div>
            <div>
              <strong className="mono-num">{banked.toFixed(1)}</strong>
              <span>of {content.coreExpectedQ.toFixed(1)} Q banked</span>
            </div>
          </div>

          <div className="bank-track">
            <div className="mini-track">
              <span style={{ width: pct(routeProgress) }} />
            </div>
            <span>Core route {pct(routeProgress)} ready</span>
          </div>

          <p className="muted">
            {bestMock === null
              ? `No mock yet. A full ${meta.questionCount}-question set turns the projection into a measured score.`
              : bestMock >= meta.targetMarks
                ? `The ${meta.targetMarks} line has been crossed on a full mock. Now make it boring: repeat it and protect accuracy.`
                : `Best mock is ${meta.targetMarks - bestMock} marks short. Bank formulas and patterns first — the mock follows.`}
          </p>

          <a className="btn btn-primary btn-block" href="#/practice?mode=mock">
            <Target size={15} /> Log a mock
          </a>
        </div>
      </section>

      <section className="progress-two">
        <div className="card trajectory-card">
          <div className="card-head">
            <div>
              <span className="micro-label">Mock trajectory</span>
              <h3>Net marks across mocks</h3>
              <p className="muted">Every dot is a full mock. The dashed line is {meta.targetMarks}.</p>
            </div>
            <span className="best-pill">
              <TrendingUp size={13} /> {mocks.length} mock{mocks.length === 1 ? '' : 's'}
            </span>
          </div>
          <TrajectoryChart mocks={mocks} target={meta.targetMarks} maxMarks={meta.maxMarks} color={meta.color} />
          <div className="chart-legend">
            <span>
              <i className="legend-dot is-score" /> Your mock net
            </span>
            <span>
              <i className="legend-dot is-target" /> {meta.targetMarks}-mark target
            </span>
            <span className="chart-note">Scale 0–{meta.maxMarks} net marks</span>
          </div>
        </div>

        <div className="card activity-card progress-activity">
          <div className="card-head">
            <div>
              <span className="micro-label">Consistency</span>
              <h3>
                <Flame size={20} /> {streak}-day streak
              </h3>
            </div>
            <span className="activity-range">Last 14 days</span>
          </div>

          <div className="activity-bars" aria-label="Activity over the last 14 days">
            {series.map((day, index) => (
              <div
                className="activity-col"
                key={day.date}
                title={`${prettyDate(day.date)}: ${day.questions} questions, ${day.reviews} formula reviews, ${day.tasks} tasks`}
              >
                <div className="activity-track">
                  <span
                    className={`${day.total === 0 ? 'is-zero' : ''} ${index === series.length - 1 ? 'is-today' : ''}`}
                    style={{ height: `${Math.max(6, (day.total / activityMax) * 100)}%` }}
                  />
                </div>
                <span className="activity-day">{prettyDate(day.date, { weekday: 'short' }).slice(0, 1)}</span>
              </div>
            ))}
          </div>

          <div className="activity-facts">
            <div>
              <strong className="mono-num">{series.reduce((sum, day) => sum + day.questions, 0)}</strong>
              <span>questions · 14 days</span>
            </div>
            <div>
              <strong className="mono-num">{series.reduce((sum, day) => sum + day.minutes, 0)}</strong>
              <span>minutes · 14 days</span>
            </div>
            <div>
              <strong className="mono-num">{series.filter((day) => day.total > 0).length}</strong>
              <span>active days</span>
            </div>
          </div>
        </div>
      </section>

      <section className="progress-two">
        <div className="card core-progress-card">
          <div className="card-head">
            <div>
              <span className="micro-label">Core {content.coreChapters.length} progress</span>
              <h3>Chapter by chapter</h3>
              <p className="muted">
                Each chapter mixes formula recall (38%), pattern mastery (42%) and recent practice
                (20%).
              </p>
            </div>
            <div className="core-summary">
              <strong className="mono-num">{pct(routeProgress)}</strong>
              <small>route ready</small>
            </div>
          </div>

          <ul className="chapter-progress-list">
            {core.map((item, index) => (
              <li key={item.chapter.id} className="cp-row">
                <span className="cp-rank mono-num">{String(index + 1).padStart(2, '0')}</span>
                <div className="cp-main">
                  <div className="cp-top">
                    <strong>{item.chapter.shortName}</strong>
                    <span className="cp-q">~{item.chapter.expectedQ.toFixed(1)} Q</span>
                    <span className="cp-pct mono-num">{Math.round(item.progress * 100)}%</span>
                  </div>
                  <div className="mini-track">
                    <span style={{ width: pct(item.progress), background: item.chapter.color }} />
                  </div>
                  <div className="cp-sub">
                    Formulas {item.formulaKnown}/{item.formulaTotal} · Patterns{' '}
                    {item.patternLevelSum}/{item.patternCount * 3} · Practice {item.attempts} Q at{' '}
                    {item.attempts ? pct(item.accuracy) : '—'}
                  </div>
                </div>
                <a className="icon-button cp-link" href={`#/formulas?chapter=${item.chapter.id}`} aria-label={`Open ${item.chapter.name} formulas`}>
                  <ArrowUpRight size={15} />
                </a>
              </li>
            ))}
          </ul>
        </div>

        <div className="card error-card progress-errors">
          <div className="card-head">
            <div>
              <span className="micro-label">Error autopsies</span>
              <h3>Where marks leak</h3>
              <p className="muted">Every tag is a repeated question you logged as wrong.</p>
            </div>
          </div>
          {errors.length === 0 ? (
            <div className="empty-state compact">
              <p>No error tags yet. Tag misses in the Practice Log and the pattern will show up here.</p>
              <a className="text-link" href="#/practice">
                Go to practice log <ArrowUpRight size={14} />
              </a>
            </div>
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
          <div className="error-rule">
            <Flag size={14} /> Fix the top tag first. A formula gap is a deck problem; a slip is a
            pace problem.
          </div>
        </div>
      </section>

      <section className="card milestones-card">
        <div className="card-head">
          <div>
            <span className="micro-label">Milestones</span>
            <h3>
              {doneMilestones} of {milestones.length} checkpoint{milestones.length === 1 ? '' : 's'} crossed
            </h3>
            <p className="muted">Small proofs that the reps are compounding.</p>
          </div>
          <div className="milestone-count mono-num">
            {doneMilestones}
            <small>/{milestones.length}</small>
          </div>
        </div>

        <ul className="milestone-grid">
          {milestones.map((item) => (
            <li key={item.id} className={`milestone ${item.done ? 'is-done' : ''}`}>
              <span className="milestone-icon">{item.done ? <Check size={14} /> : <span />}</span>
              <div className="milestone-copy">
                <strong>{item.label}</strong>
                <span>{item.detail}</span>
                <div className="mini-track">
                  <span style={{ width: pct(item.target ? item.value / item.target : 0) }} />
                </div>
              </div>
              <span className="milestone-frac mono-num">
                {Math.round(item.value)}/{item.target}
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}

function TrajectoryChart({
  mocks,
  target,
  maxMarks,
  color,
}: {
  mocks: Session[]
  target: number
  maxMarks: number
  color: string
}) {
  const W = 680
  const H = 250
  const left = 38
  const right = 20
  const top = 20
  const bottom = 34
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((fraction) => Math.round(fraction * maxMarks))
  const y = (value: number) => top + (1 - clamp(value, 0, maxMarks) / maxMarks) * (H - top - bottom)
  const x = (index: number) =>
    mocks.length <= 1 ? left + (W - left - right) / 2 : left + (index / (mocks.length - 1)) * (W - left - right)
  const scores = mocks.map(sessionScore)
  const points = scores.map((score, index) => ({ x: x(index), y: y(score), score, session: mocks[index] }))
  const line = points.map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x.toFixed(1)} ${point.y.toFixed(1)}`).join(' ')
  const last = points[points.length - 1]
  const area =
    points.length > 1
      ? `${line} L ${points[points.length - 1].x.toFixed(1)} ${H - bottom} L ${points[0].x.toFixed(1)} ${H - bottom} Z`
      : ''

  const labelStep = mocks.length > 5 ? Math.ceil((mocks.length - 1) / 4) : 1
  const labelIndices = new Set<number>()
  for (let i = 0; i < mocks.length; i += labelStep) labelIndices.add(i)
  if (mocks.length) labelIndices.add(mocks.length - 1)

  return (
    <div className="trajectory-chart-wrap">
      <svg viewBox={`0 0 ${W} ${H}`} className="trajectory-chart" role="img" aria-label={`Line chart of net mock scores against the ${target}-mark target`}>
        <defs>
          <linearGradient id="traj-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.22" />
            <stop offset="100%" stopColor={color} stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {ticks.map((tick) => (
          <g key={tick}>
            <line
              x1={left}
              x2={W - right}
              y1={y(tick)}
              y2={y(tick)}
              stroke="rgba(20,53,44,0.09)"
              strokeWidth={tick === 0 || tick === maxMarks ? 1.2 : 1}
            />
            <text x={left - 9} y={y(tick) + 4} textAnchor="end" className="chart-tick">
              {tick}
            </text>
          </g>
        ))}

        <line
          x1={left}
          x2={W - right}
          y1={y(target)}
          y2={y(target)}
          stroke="#E46B46"
          strokeWidth={1.6}
          strokeDasharray="6 6"
        />
        <text x={W - right} y={y(target) - 7} textAnchor="end" className="chart-target-label">
          {target} target
        </text>

        {points.length > 0 && (
          <>
            {area && <path d={area} fill="url(#traj-fill)" />}
            {points.length > 1 && (
              <path d={line} fill="none" stroke={color} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" />
            )}
            {points.map((point, index) => (
              <g key={point.session.id}>
                <circle
                  cx={point.x}
                  cy={point.y}
                  r={index === points.length - 1 ? 5.5 : 4}
                  fill={index === points.length - 1 ? '#C8E45B' : '#FBF8F0'}
                  stroke={color}
                  strokeWidth={2.2}
                />
                {labelIndices.has(index) && (
                  <text x={point.x} y={H - 10} textAnchor="middle" className="chart-tick">
                    {prettyDate(point.session.date, { day: 'numeric', month: 'short' })}
                  </text>
                )}
              </g>
            ))}
            {last && (
              <g>
                <rect
                  x={clamp(last.x - 22, left, W - right - 44)}
                  y={Math.max(4, last.y - 30)}
                  width={44}
                  height={21}
                  rx={7}
                  fill="#14352C"
                />
                <text
                  x={clamp(last.x - 22, left, W - right - 44) + 22}
                  y={Math.max(4, last.y - 30) + 14.5}
                  textAnchor="middle"
                  className="chart-bubble"
                >
                  {last.score}
                </text>
              </g>
            )}
          </>
        )}

        {points.length === 0 && (
          <text x={left + (W - left - right) / 2} y={H / 2 - 8} textAnchor="middle" className="chart-empty-text">
            No mocks logged yet
          </text>
        )}
      </svg>
    </div>
  )
}
