import type { CSSProperties } from 'react'
import {
  AlertTriangle,
  ArrowUpRight,
  CalendarDays,
  Check,
  Flame,
  Grid3x3,
  Info,
  Repeat,
  TrendingUp,
  Zap,
} from 'lucide-react'
import type { SubjectId } from '../types'
import { getSubjectMeta } from '../data/subjects'
import type {
  AlertSeverity,
  DailyAlert,
  DailyPlan,
  PaceStatus,
  RevisionItem,
  RevisionKind,
  WeaknessHeatmap,
} from '../daily'
import { pct } from '../utils'

function num1(value: number): string {
  const rounded = Math.round(value * 10) / 10
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1)
}

const alertIcons: Record<AlertSeverity, typeof Info> = {
  critical: Flame,
  warn: AlertTriangle,
  info: Info,
}

const paceLabels: Record<PaceStatus, string> = {
  cleared: 'Target cleared',
  ahead: 'Ahead of pace',
  'on-track': 'On pace',
  behind: 'Behind pace',
}

const kindLabels: Record<RevisionKind, string> = {
  mistake: 'Mistake',
  retest: 'Retest',
  formula: 'Formula',
  pattern: 'Refresh',
}

function weaknessClass(weakness: number): string {
  if (weakness >= 0.72) return 'is-critical'
  if (weakness >= 0.5) return 'is-high'
  if (weakness >= 0.25) return 'is-mid'
  return 'is-low'
}

export function AlertsStrip({
  alerts,
  onOpen,
}: {
  alerts: DailyAlert[]
  onOpen: (subject: SubjectId) => void
}) {
  if (alerts.length === 0) return null
  return (
    <section className="alerts-strip" aria-label="Alerts">
      {alerts.map((alert) => {
        const Icon = alertIcons[alert.severity]
        return (
          <a
            key={alert.id}
            className={`alert-card is-${alert.severity}`}
            href={alert.href}
            onClick={() => {
              if (alert.subject) onOpen(alert.subject)
            }}
          >
            <span className="alert-icon">
              <Icon size={15} />
            </span>
            <span className="alert-copy">
              <strong>{alert.title}</strong>
              <span>{alert.detail}</span>
            </span>
            <em className="alert-cta">
              {alert.cta} <ArrowUpRight size={13} />
            </em>
          </a>
        )
      })}
    </section>
  )
}

export function TodayPlanCard({
  plan,
  onOpen,
}: {
  plan: DailyPlan
  onOpen: (subject: SubjectId) => void
}) {
  const { pace, blocks, doneToday, budget, plannedMinutes, totalMinutes } = plan
  const budgetPct = pct(Math.min(1, plannedMinutes / Math.max(1, budget)))
  const paceNote =
    pace.status === 'cleared'
      ? `${num1(pace.totalProjected)} of ${pace.totalTarget} projected. Hold the line with timed papers.`
      : pace.status === 'behind'
        ? `Coverage trails the day-${pace.planDay} pace by ${pct(Math.max(0, -pace.drift))}. Clear the blocks above before adding anything new.`
        : pace.drift >= 0
          ? pace.drift >= 0.005
            ? `Coverage is ${pct(pace.drift)} ahead of the day-${pace.planDay} pace. Keep the queue moving.`
            : `Coverage is right on the day-${pace.planDay} pace. Keep the queue moving.`
          : `Coverage is within ${pct(Math.max(0, -pace.drift))} of the day-${pace.planDay} pace. Keep the queue moving.`

  return (
    <section className="card today-plan">
      <div className="card-head">
        <div>
          <span className="micro-label">
            <CalendarDays size={13} /> Today · cross-subject plan
          </span>
          <h3>
            Day {plan.dayNumber}: {blocks.length} block{blocks.length === 1 ? '' : 's'}, {plannedMinutes} of{' '}
            {budget} minutes
          </h3>
          <p className="muted">
            Warm-up first, then the highest-gain move in each subject, then anything due for revision — fitted
            to your {budget}-minute day.
          </p>
        </div>
        <div className="core-summary">
          <strong className="mono-num">
            {plannedMinutes}
            <small>/{budget}</small>
          </strong>
          <small>min planned</small>
        </div>
      </div>

      <div className="plan-budget">
        <div className="mini-track">
          <span style={{ width: budgetPct }} />
        </div>
        <div className="plan-budget-facts">
          <span>
            <strong className="mono-num">{doneToday.questions}</strong> questions logged today
          </span>
          <span>
            <strong className="mono-num">{doneToday.minutes}</strong> min
          </span>
          <span>
            <strong className="mono-num">
              {doneToday.missions}/{doneToday.missionsTotal}
            </strong>{' '}
            missions
          </span>
          {totalMinutes > plannedMinutes && (
            <span>
              <strong className="mono-num">{totalMinutes - plannedMinutes}</strong> min queued after the
              budget
            </span>
          )}
        </div>
      </div>

      <ol className="plan-blocks">
        {blocks.map((block, index) => {
          const meta = getSubjectMeta(block.subject)
          const ctaLabel =
            block.kind === 'warmup'
              ? block.done
                ? 'Warm up again'
                : 'Start warm-up'
              : block.kind === 'revision'
                ? 'Revise'
                : block.kind === 'mock'
                  ? 'Set it up'
                  : 'Open'
          return (
            <li
              key={block.id}
              className={`plan-block is-${block.kind} ${block.inBudget ? '' : 'is-later'} ${block.done ? 'is-done' : ''}`}
              style={{ '--accent': meta.color } as CSSProperties}
            >
              <span className="plan-rank mono-num">{String(index + 1).padStart(2, '0')}</span>
              <div className="plan-block-body">
                <span className="plan-block-tags">
                  <span className="chapter-tag">
                    <i style={{ background: meta.color }} />
                    {meta.shortName}
                  </span>
                  <span className={`plan-kind is-${block.kind}`}>{block.badge}</span>
                  {block.done && (
                    <span className="plan-done">
                      <Check size={12} /> Done today
                    </span>
                  )}
                  {!block.inBudget && <em className="plan-later">After the budget</em>}
                </span>
                <strong>{block.title}</strong>
                <span className="plan-block-detail">{block.detail}</span>
              </div>
              <div className="plan-block-side">
                <span className="plan-minutes mono-num">
                  {block.minutes}
                  <small> min</small>
                </span>
                <span className="plan-meta">{block.meta}</span>
                <a
                  className={`btn plan-open ${block.kind === 'warmup' && !block.done ? 'btn-primary' : 'btn-ghost'}`}
                  href={block.href}
                  onClick={() => onOpen(block.subject)}
                >
                  {ctaLabel} <ArrowUpRight size={14} />
                </a>
              </div>
            </li>
          )
        })}
      </ol>

      <div className="plan-pace">
        <div className="plan-pace-head">
          <span className="micro-label">
            <TrendingUp size={13} /> Pace to {pace.daysLeft > 0 ? `D−${pace.daysLeft}` : 'exam day'}
          </span>
          <span className={`pace-status is-${pace.status}`}>{paceLabels[pace.status]}</span>
        </div>
        <div className="goal-scale-track plan-pace-track" aria-hidden="true">
          <span
            className={pace.status === 'cleared' ? 'is-cleared' : ''}
            style={{ width: pct(pace.coverageShare) }}
          />
          <i style={{ left: pct(pace.timeShare) }} />
        </div>
        <div className="plan-pace-labels" aria-hidden="true">
          <span>Coverage {pct(pace.coverageShare)}</span>
          <span>Pace {pct(pace.timeShare)} · day {pace.planDay} of {pace.planDays}</span>
        </div>
        <div className="plan-pace-facts">
          <div>
            <strong className="mono-num">{num1(pace.marksToGo)}</strong>
            <span>marks to go</span>
          </div>
          <div>
            <strong className="mono-num">{pace.daysLeft}</strong>
            <span>days to exam</span>
          </div>
          <div>
            <strong className="mono-num">{pace.perDay.toFixed(1)}</strong>
            <span>marks / day needed</span>
          </div>
          <div>
            <strong className="mono-num">{pace.recentQuestions}</strong>
            <span>Q in last 7 days</span>
          </div>
          <div>
            <strong className="mono-num">{pace.minutesPerDay}</strong>
            <span>min / day · 7-day</span>
          </div>
        </div>
        <p className="plan-pace-note">{paceNote}</p>
      </div>
    </section>
  )
}

export function RevisionCard({
  items,
  eyebrow,
  title,
  note,
  limit = 8,
  warmup,
  onOpen,
}: {
  items: RevisionItem[]
  eyebrow: string
  title: string
  note?: string
  limit?: number
  warmup?: { title: string; detail: string; href: string; done: boolean }
  onOpen?: (subject: SubjectId) => void
}) {
  const shown = items.slice(0, limit)
  const dueCount = items.filter((item) => item.due).length
  return (
    <div className="card revision-card">
      <div className="card-head">
        <div>
          <span className="micro-label">
            <Repeat size={13} /> {eyebrow}
          </span>
          <h3>{title}</h3>
          {note && <p className="muted">{note}</p>}
        </div>
        <div className="core-summary">
          <strong className="mono-num">{dueCount}</strong>
          <small>due now</small>
        </div>
      </div>

      {warmup && (
        <a className={`revision-warmup ${warmup.done ? 'is-done' : ''}`} href={warmup.href}>
          <span className="revision-warmup-icon">{warmup.done ? <Check size={15} /> : <Zap size={15} />}</span>
          <span>
            <strong>{warmup.done ? 'Warm-up done today' : warmup.title}</strong>
            <small>{warmup.detail}</small>
          </span>
          <em>{warmup.done ? 'Again' : 'Start'}</em>
        </a>
      )}

      {shown.length === 0 ? (
        <div className="empty-state compact">
          <p>Nothing is due for revision. Finish today&apos;s blocks and the queue refills on its own.</p>
        </div>
      ) : (
        <ul className="revision-list">
          {shown.map((item) => {
            const meta = getSubjectMeta(item.subject)
            const when =
              item.daysUntil < 0
                ? `${-item.daysUntil}d overdue`
                : item.daysUntil === 0
                  ? 'Due today'
                  : `in ${item.daysUntil}d`
            return (
              <li key={item.id} className={`revision-item ${item.due ? 'is-due' : 'is-upcoming'}`}>
                <span className="revision-when">{when}</span>
                <div className="revision-body">
                  <span className="revision-tags">
                    <span className="chapter-tag">
                      <i style={{ background: meta.color }} />
                      {meta.shortName}
                    </span>
                    <span className={`revision-kind is-${item.kind}`}>{kindLabels[item.kind]}</span>
                  </span>
                  <strong>{item.title}</strong>
                  <span className="revision-detail">{item.detail}</span>
                </div>
                <a
                  className="revision-open"
                  href={item.href}
                  onClick={() => onOpen?.(item.subject)}
                  aria-label={`Open ${item.title}`}
                >
                  <ArrowUpRight size={15} />
                </a>
              </li>
            )
          })}
        </ul>
      )}
      {items.length > limit && (
        <span className="revision-more">+{items.length - limit} more queued after these</span>
      )}
    </div>
  )
}

export function WeaknessHeatmapCard({
  heatmap,
  onOpen,
}: {
  heatmap: WeaknessHeatmap
  onOpen: (subject: SubjectId) => void
}) {
  return (
    <div className="card heatmap-card">
      <div className="card-head">
        <div>
          <span className="micro-label">
            <Grid3x3 size={13} /> Weakness heatmap
          </span>
          <h3>Where the marks are still at risk</h3>
          <p className="muted">
            Each cell is a chapter: weakness = 1 − built progress × PYQ accuracy. Hotter cells leak more
            marks.
          </p>
        </div>
        <div className="core-summary">
          <strong className="mono-num">{Math.round(heatmap.marksAtRisk)}</strong>
          <small>marks at risk</small>
        </div>
      </div>

      <div className="heatmap-rows">
        {heatmap.rows.map((row) => {
          const meta = getSubjectMeta(row.subject)
          return (
            <div className="heatmap-row" key={row.subject}>
              <div className="heatmap-row-head">
                <span className="chapter-tag">
                  <i style={{ background: meta.color }} />
                  {meta.shortName}
                </span>
                <span className="heatmap-row-stat mono-num">{Math.round(row.weakness * 100)}% weak</span>
              </div>
              <div className="heatmap-cells">
                {row.cells.map((cell) => (
                  <a
                    key={cell.chapterId}
                    className={`heatmap-cell ${weaknessClass(cell.weakness)}`}
                    href={cell.href}
                    onClick={() => onOpen(row.subject)}
                    title={`${cell.name} · ${cell.reason} · ~${cell.expectedQ.toFixed(1)} Q per paper`}
                  >
                    <strong>{cell.shortName}</strong>
                    <span className="heatmap-cell-val mono-num">{Math.round(cell.weakness * 100)}</span>
                    <small>~{cell.expectedQ.toFixed(1)} Q</small>
                  </a>
                ))}
              </div>
            </div>
          )
        })}
      </div>

      <div className="heatmap-legend" aria-hidden="true">
        <span>Clear</span>
        <i className="is-low" />
        <i className="is-mid" />
        <i className="is-high" />
        <i className="is-critical" />
        <span>At risk</span>
      </div>

      {heatmap.weakest.length > 0 && (
        <div className="heatmap-weakest">
          <span className="micro-label">Biggest leaks</span>
          <ol>
            {heatmap.weakest.map((cell) => {
              const meta = getSubjectMeta(cell.subject)
              return (
                <li key={`${cell.subject}:${cell.chapterId}`}>
                  <a href={cell.href} onClick={() => onOpen(cell.subject)}>
                    <span className="chapter-tag">
                      <i style={{ background: meta.color }} />
                      {meta.shortName}
                    </span>
                    <strong>{cell.shortName}</strong>
                    <em className="mono-num">{cell.marksAtRisk.toFixed(1)} marks at risk</em>
                  </a>
                </li>
              )
            })}
          </ol>
        </div>
      )}
    </div>
  )
}
