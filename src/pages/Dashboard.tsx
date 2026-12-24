import { useState, type CSSProperties } from 'react'
import {
  ArrowUpRight,
  CalendarDays,
  Check,
  Circle,
  Clock,
  Compass,
  Flame,
  Sparkles,
  Target,
  Zap,
} from 'lucide-react'
import { Ring } from '../components/Ring'
import { ScoreSimulator } from '../components/ScoreSimulator'
import { RevisionCard } from '../components/Daily'
import { useStore } from '../store'
import type { SubjectId } from '../types'
import { getSubjectContent } from '../data/content'
import { getSubjectMeta } from '../data/subjects'
import {
  getActivitySeries,
  getChapterProgress,
  getCoreBankedEstimate,
  getCoreProgress,
  getCoreRouteProgress,
  getPlanState,
  getStreak,
  getWeekProgress,
} from '../selectors'
import {
  getNextAction,
  getPathQueue,
  getPatternStage,
  getPipelineOverview,
  stageLabel,
} from '../pipeline'
import { getProjection } from '../projection'
import { getRevisionQueue, getSubjectWarmup } from '../daily'
import { pct, prettyDate } from '../utils'

function num1(value: number): string {
  const rounded = Math.round(value * 10) / 10
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1)
}

export function Dashboard({ subject }: { subject: SubjectId }) {
  const { state, toggleMission } = useStore()
  const [weekId, setWeekId] = useState<number | null>(null)
  const content = getSubjectContent(subject)
  const meta = getSubjectMeta(subject)
  const plan = getPlanState(state, subject)
  const projection = getProjection(state, subject)
  const projected = Math.round(projection.projected)
  const cleanAnswers = Math.ceil(meta.targetMarks / 4)
  const core = getCoreProgress(state, subject)
  const routeProgress = getCoreRouteProgress(state, subject)
  const banked = getCoreBankedEstimate(state, subject)
  const streak = getStreak(state)
  const activity = getActivitySeries(state, plan.today, 14)
  const activeWeek = content.plan.weeks.find((week) => week.id === (weekId ?? plan.week.id)) ?? plan.week
  const weekProgress = getWeekProgress(state, subject, activeWeek.id)
  const maxActivity = Math.max(1, ...activity.map((day) => day.total))
  const doneCount = plan.missions.filter((mission) => plan.missionsDone.includes(mission.id)).length
  const weekChapterIds = [...activeWeek.chapterIds, ...activeWeek.cushionIds]
  const nextAction = getNextAction(state, subject, plan.today)
  const overview = getPipelineOverview(state, subject, plan.today)
  const queue = getPathQueue(state, subject, plan.today, 5)
  const revision = getRevisionQueue(state, plan.today, subject)
  const subjectWarmup = getSubjectWarmup(state, subject, plan.today)
  const warmupDone = state.pyqTests.some(
    (test) => test.subject === subject && test.date === plan.today && test.mode === 'warmup',
  )
  const warmupMinutes = Math.max(2, subjectWarmup.questionIds.length * 2)

  return (
    <div className="page-stack">
      <section className="dash-hero">
        <div className="card hero-main algo-hero">
          <div className="hero-top">
            <span className="eyebrow-pill">
              <Sparkles size={13} /> Next best move
            </span>
            <span className="hero-day">
              {plan.isFinalLap ? 'Final lap' : `Plan day ${plan.dayNumber}`}
            </span>
          </div>

          {nextAction ? (
            <>
              <div className="algo-next-tags">
                <span className="chapter-tag">
                  <i style={{ background: nextAction.chipColor }} />
                  {nextAction.chipLabel}
                </span>
                <span className={`queue-stage is-${nextAction.stageKey}`}>{nextAction.badge}</span>
                <span className="path-tag">~{nextAction.minutes} min</span>
                <span className="path-tag">{nextAction.metric}</span>
              </div>
              <h2 className="hero-title algo-hero-title">{nextAction.title}</h2>
              <p className="hero-copy">{nextAction.explain}</p>
              <p className="algo-next-status">{nextAction.statusLine}</p>
            </>
          ) : (
            <>
              <h2 className="hero-title algo-hero-title">
                All {overview.total} core patterns are <em>ready.</em>
              </h2>
              <p className="hero-copy">
                Every concept has been taught, every question type guided, and every pattern passed a fresh
                test. Protect the score with mixed sets and full mocks.
              </p>
            </>
          )}

          <div className="hero-eq-grid">
            <div className="hero-eq-item">
              <span className="hero-eq-value mono-num">{cleanAnswers}</span>
              <span className="hero-eq-label">correct × 4 = {meta.targetMarks}</span>
            </div>
            <div className="hero-eq-item">
              <span className="hero-eq-value mono-num">{overview.readyCount}<small>/{overview.total}</small></span>
              <span className="hero-eq-label">patterns ready</span>
            </div>
            <div className="hero-eq-item">
              <span className="hero-eq-value mono-num">{projected}</span>
              <span className="hero-eq-label">projected / {meta.maxMarks}</span>
            </div>
            <div className="hero-eq-item">
              <span className="hero-eq-value mono-num">{plan.daysToExam > 0 ? `D−${plan.daysToExam}` : 'Now'}</span>
              <span className="hero-eq-label">until exam day</span>
            </div>
          </div>

          <div className="hero-actions">
            {nextAction ? (
              <a className="btn btn-primary" href={nextAction.href}>
                {nextAction.cta} <ArrowUpRight size={16} />
              </a>
            ) : (
              <a className="btn btn-primary" href="#/practice?mode=mock">
                Log a full mock <ArrowUpRight size={16} />
              </a>
            )}
            <a className="btn btn-ghost" href="#/path">
              Open guided path
            </a>
          </div>
          <p className="hero-algo-note">
            Pipeline: learn the concept → guided pass through every question type → 4 fresh questions at 75% →
            retest weak types → pattern ready. The queue re-ranks after every answer.
          </p>
        </div>

        <div className="card readiness-card">
          <div className="readiness-top">
            <Ring
              size={148}
              stroke={10}
              value={projection.projected / meta.maxMarks}
              color={meta.color}
              ariaLabel={`Projected ${projection.projected} of ${meta.maxMarks}`}
            >
              <div className="ring-inner">
                <strong className="mono-num">
                  {projected}
                  <small>/{meta.maxMarks}</small>
                </strong>
                <span>projected</span>
              </div>
            </Ring>
            <div className="readiness-copy">
              <span className="micro-label">
                {projection.status === 'cleared' ? 'Target cleared' : 'Projected marks'}
              </span>
              <h3>
                {projection.gap > 0
                  ? `${num1(projection.gap)} from ${meta.targetMarks}`
                  : projection.gap === 0
                    ? `On the ${meta.targetMarks} line`
                    : `${num1(-projection.gap)} above ${meta.targetMarks}`}
              </h3>
              <p>
                {projection.status === 'cleared'
                  ? 'Every logged answer keeps the line above target.'
                  : projection.status === 'close'
                    ? 'Within reach. The next move below closes the gap.'
                    : 'Blended from prep coverage, practice, PYQ tests and your latest paper.'}
              </p>
            </div>
          </div>

          <div className="readiness-list">
            {projection.components.map((component) => (
              <div className="ready-row" key={component.key}>
                <div className="ready-row-top">
                  <span>
                    {component.label} <em>{Math.round(component.weight * 100)}%</em>
                  </span>
                  <strong className="mono-num">{component.active ? num1(component.marks) : '—'}</strong>
                </div>
                <div className="mini-track">
                  <span
                    style={{
                      width: pct(component.estimate / meta.maxMarks),
                      background: component.active ? meta.color : undefined,
                    }}
                  />
                </div>
                <span className="goal-comp-hint">{component.detail}</span>
              </div>
            ))}
          </div>

          <a className="text-link" href="#/goal">
            Open the goal page <ArrowUpRight size={14} />
          </a>
        </div>
      </section>

      <section className="card dash-queue-card">
        <div className="card-head">
          <div>
            <span className="micro-label">
              <Compass size={13} /> Algorithm queue
            </span>
            <h3>What to do next, and why</h3>
            <p className="muted">
              Ranked by plan week, expected marks, in-progress work and retest urgency. Changes live.
            </p>
          </div>
          <div className="core-summary">
            <strong className="mono-num">{Math.round(overview.overallProgress * 100)}%</strong>
            <small>path ready</small>
          </div>
        </div>

        {queue.length === 0 ? (
          <div className="dash-queue-empty">
            <Check size={18} /> All core patterns are ready. The next move above now covers formula recall and
            mocks.
          </div>
        ) : (
          <ol className="dash-queue-grid">
            {queue.map((item, index) => (
              <li key={item.pattern.id}>
                <a
                  className={`dash-queue-item ${nextAction?.item?.pattern.id === item.pattern.id ? 'is-next' : ''}`}
                  href={`#/path?pattern=${item.pattern.id}`}
                  style={{ '--accent': item.chapter.color } as CSSProperties}
                >
                  <span className="dash-queue-top">
                    <span className="queue-rank mono-num">{String(index + 1).padStart(2, '0')}</span>
                    <span className={`queue-stage is-${item.stage}`}>{stageLabel(item.stage)}</span>
                    {nextAction?.item?.pattern.id === item.pattern.id && <em className="now-pill">Now</em>}
                  </span>
                  <strong>{item.pattern.title}</strong>
                  <span className="dash-queue-reason">{item.reason}</span>
                  <span className="dash-queue-status">{item.statusLine}</span>
                  <span className="queue-progress">
                    <span className="mini-track">
                      <span style={{ width: pct(item.progress), background: item.chapter.color }} />
                    </span>
                    <small>{Math.round(item.progress * 100)}%</small>
                  </span>
                </a>
              </li>
            ))}
          </ol>
        )}
      </section>

      <section className="dash-mid">
        <div className="card today-card">
          <div className="card-head">
            <div>
              <span className="micro-label">
                <CalendarDays size={13} /> Today · {plan.isFinalLap ? 'Final lap' : `Day ${plan.dayNumber} of ${plan.planDays}`}
              </span>
              <h3>{plan.focus.label}</h3>
              <p className="muted">{plan.focus.detail}</p>
            </div>
            <div className="today-progress">
              <span className="mono-num">
                {doneCount}/{plan.missions.length}
              </span>
              <small>missions</small>
            </div>
          </div>

          <div className="mission-progress">
            <div className="mini-track">
              <span style={{ width: pct(plan.missionsProgress) }} />
            </div>
            <span>{pct(plan.missionsProgress)}</span>
          </div>

          <ul className="missions">
            {plan.missions.map((mission) => {
              const done = plan.missionsDone.includes(mission.id)
              return (
                <li className={`mission ${done ? 'is-done' : ''}`} key={mission.id}>
                  <button
                    type="button"
                    className="mission-check"
                    aria-pressed={done}
                    aria-label={done ? `Mark “${mission.title}” not done` : `Mark “${mission.title}” done`}
                    onClick={() => toggleMission(plan.today, subject, mission.id)}
                  >
                    {done ? <Check size={15} /> : <Circle size={15} />}
                  </button>
                  <div className="mission-copy">
                    <strong>{mission.title}</strong>
                    <span>{mission.detail}</span>
                  </div>
                  <span className="mission-meta">
                    <Clock size={12} /> {mission.meta}
                  </span>
                  <a className="mission-link" href={mission.href}>
                    Open <ArrowUpRight size={13} />
                  </a>
                </li>
              )
            })}
          </ul>
        </div>

        <div className="stack">
          <ScoreSimulator targetMarks={meta.targetMarks} questionCount={meta.questionCount} />
          <RevisionCard
            items={revision}
            eyebrow="Warm-up & revision"
            title={`Spaced review · ${meta.shortName}`}
            note="Mistakes return after 1, 3 then 7 days; failed patterns the next day; ready patterns after two weeks. Clear what is due before new drills."
            limit={5}
            warmup={{
              title: `${meta.shortName} warm-up · ${subjectWarmup.questionIds.length} PYQ${subjectWarmup.questionIds.length === 1 ? '' : 's'}`,
              detail: `${subjectWarmup.fromMistakes > 0 ? `${subjectWarmup.fromMistakes} open mistake${subjectWarmup.fromMistakes === 1 ? '' : 's'} first, then your weakest chapters` : 'Weakest chapters first'} · ${warmupMinutes} min on the clock`,
              href: '#/test?warmup=1',
              done: warmupDone,
            }}
          />
        </div>
      </section>

      <section className="card core-card">
        <div className="card-head">
          <div>
            <span className="micro-label">The core {content.coreChapters.length}</span>
            <h3>
              {content.coreExpectedQ.toFixed(1)} questions ≈ {Math.round(content.coreExpectedQ * 4)} marks
            </h3>
            <p className="muted">
              {content.coreChapters.length} chapters, {content.corePatterns.length} patterns,{' '}
              {content.plan.weeks.length} weeks. Open a tile to run its guided pipeline.
            </p>
          </div>
          <div className="core-summary">
            <strong className="mono-num">{pct(routeProgress)}</strong>
            <small>route ready</small>
          </div>
        </div>

        <div className="core-tiles">
          {core.map((item, index) => {
            const chapterPatterns = content.corePatterns.filter((pattern) => pattern.chapterId === item.chapter.id)
            const targetPattern =
              chapterPatterns.find((pattern) => getPatternStage(state, pattern.id) !== 'ready') ?? chapterPatterns[0]
            return (
              <a
                className="core-tile"
                key={item.chapter.id}
                href={targetPattern ? `#/path?pattern=${targetPattern.id}` : '#/path'}
                style={{ '--accent': item.chapter.color } as CSSProperties}
              >
                <div className="core-tile-top">
                  <span className="core-rank">{String(index + 1).padStart(2, '0')}</span>
                  <span className="core-q">~{item.chapter.expectedQ.toFixed(1)} Q</span>
                </div>
                <strong className="core-name">{item.chapter.shortName}</strong>
                <div className="mini-track">
                  <span style={{ width: pct(item.progress), background: item.chapter.color }} />
                </div>
                <span className="core-pct mono-num">{Math.round(item.progress * 100)}%</span>
              </a>
            )
          })}
        </div>

        <div className="core-foot">
          <span>
            <Zap size={13} /> {overview.readyCount} of {overview.total} patterns ready · {banked.toFixed(1)} of{' '}
            {content.coreExpectedQ.toFixed(1)} Core-{content.coreChapters.length} questions banked
          </span>
          <a className="text-link" href="#/path">
            Open guided path <ArrowUpRight size={14} />
          </a>
        </div>
      </section>

      <section className="dash-bottom">
        <div className="card week-card">
          <div className="card-head">
            <div>
              <span className="micro-label">Four-week route</span>
              <h3>{activeWeek.title}</h3>
              <p className="muted">
                {activeWeek.days} · {activeWeek.detail}
              </p>
            </div>
            <div className="week-tabs" role="tablist" aria-label="Plan weeks">
              {content.plan.weeks.map((week) => (
                <button
                  key={week.id}
                  type="button"
                  role="tab"
                  aria-selected={activeWeek.id === week.id}
                  className={activeWeek.id === week.id ? 'is-active' : ''}
                  onClick={() => setWeekId(week.id)}
                >
                  W{week.id}
                </button>
              ))}
            </div>
          </div>

          <ul className="week-chapters">
            {weekChapterIds.map((id) => {
              const item = getChapterProgress(state, subject, id)
              return (
                <li key={id}>
                  <div className="week-chapter-top">
                    <span className="chapter-tag">
                      <i style={{ background: item.chapter.color }} />
                      {item.chapter.shortName}
                    </span>
                    <span className="week-chapter-q">~{item.chapter.expectedQ.toFixed(1)} Q</span>
                    <strong className="mono-num">{Math.round(item.progress * 100)}%</strong>
                  </div>
                  <div className="mini-track">
                    <span style={{ width: pct(item.progress), background: item.chapter.color }} />
                  </div>
                </li>
              )
            })}
          </ul>

          <div className="week-foot">
            <div className="mini-track">
              <span style={{ width: pct(weekProgress) }} />
            </div>
            <span>
              Week {activeWeek.id} progress · <strong>{pct(weekProgress)}</strong>
            </span>
          </div>
        </div>

        <div className="card activity-card">
          <div className="card-head">
            <div>
              <span className="micro-label">Momentum</span>
              <h3>
                <Flame size={20} /> {streak}-day streak
              </h3>
            </div>
            <span className="activity-range">Last 14 days</span>
          </div>

          <div className="activity-bars" aria-label="Activity over the last 14 days">
            {activity.map((day, index) => (
              <div className="activity-col" key={day.date} title={`${prettyDate(day.date)}: ${day.questions} questions, ${day.reviews} formula reviews, ${day.tasks} tasks`}>
                <div className="activity-track">
                  <span
                    className={`${day.total === 0 ? 'is-zero' : ''} ${index === activity.length - 1 ? 'is-today' : ''}`}
                    style={{ height: `${Math.max(6, (day.total / maxActivity) * 100)}%` }}
                  />
                </div>
                <span className="activity-day">{prettyDate(day.date, { weekday: 'short' }).slice(0, 1)}</span>
              </div>
            ))}
          </div>

          <div className="activity-facts">
            <div>
              <strong className="mono-num">{activity.reduce((sum, day) => sum + day.questions, 0)}</strong>
              <span>questions · 14 days</span>
            </div>
            <div>
              <strong className="mono-num">{activity.reduce((sum, day) => sum + day.minutes, 0)}</strong>
              <span>minutes · 14 days</span>
            </div>
            <div>
              <strong className="mono-num">{activity.filter((day) => day.total > 0).length}</strong>
              <span>active days</span>
            </div>
          </div>

          <a className="text-link" href="#/practice">
            Log today&rsquo;s session <ArrowUpRight size={14} />
          </a>
        </div>
      </section>
    </div>
  )
}
