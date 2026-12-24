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
import { useStore } from '../store'
import { coreExpectedQ } from '../data/chapters'
import { planWeeks } from '../data/plan'
import { corePatterns } from '../data/patterns'
import {
  getActivitySeries,
  getChapterProgress,
  getCoreBankedEstimate,
  getCoreProgress,
  getCoreRouteProgress,
  getPlanState,
  getReadiness,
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
import { pct, prettyDate } from '../utils'

const readinessParts = [
  { key: 'formulaScore', label: 'Formula recall', weight: 30 },
  { key: 'patternScore', label: 'Pattern mastery', weight: 35 },
  { key: 'practiceScore', label: 'Practice reps', weight: 20 },
  { key: 'mockScore', label: 'Latest mock', weight: 15 },
] as const

export function Dashboard() {
  const { state, toggleMission } = useStore()
  const [weekId, setWeekId] = useState<number | null>(null)
  const plan = getPlanState(state)
  const readiness = getReadiness(state)
  const projected = Math.round(readiness.score * 60)
  const core = getCoreProgress(state)
  const routeProgress = getCoreRouteProgress(state)
  const banked = getCoreBankedEstimate(state)
  const streak = getStreak(state)
  const activity = getActivitySeries(state, plan.today, 14)
  const activeWeek = planWeeks.find((week) => week.id === (weekId ?? plan.week.id)) ?? plan.week
  const weekProgress = getWeekProgress(state, activeWeek.id)
  const maxActivity = Math.max(1, ...activity.map((day) => day.total))
  const doneCount = plan.missions.filter((mission) => plan.missionsDone.includes(mission.id)).length
  const weekChapterIds = [...activeWeek.chapterIds, ...activeWeek.cushionIds]
  const nextAction = getNextAction(state, plan.today)
  const overview = getPipelineOverview(state, plan.today)
  const queue = getPathQueue(state, plan.today, 5)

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
                All 15 core patterns are <em>ready.</em>
              </h2>
              <p className="hero-copy">
                Every concept has been taught, every question type guided, and every pattern passed a fresh
                test. Protect the score with mixed sets and full mocks.
              </p>
            </>
          )}

          <div className="hero-eq-grid">
            <div className="hero-eq-item">
              <span className="hero-eq-value mono-num">15</span>
              <span className="hero-eq-label">correct × 4 = 60</span>
            </div>
            <div className="hero-eq-item">
              <span className="hero-eq-value mono-num">{overview.readyCount}<small>/{overview.total}</small></span>
              <span className="hero-eq-label">patterns ready</span>
            </div>
            <div className="hero-eq-item">
              <span className="hero-eq-value mono-num">{projected}</span>
              <span className="hero-eq-label">projected / 100</span>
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
            <Ring size={148} stroke={10} value={readiness.score} color="#1D6B52" ariaLabel={`Readiness ${pct(readiness.score)}`}>
              <div className="ring-inner">
                <strong className="mono-num">
                  {Math.round(readiness.score * 100)}
                  <small>%</small>
                </strong>
                <span>ready</span>
              </div>
            </Ring>
            <div className="readiness-copy">
              <span className="micro-label">Exam readiness</span>
              <h3>
                Projected {projected}
                <span>/100</span>
              </h3>
              <p>If the exam were today. Every guided answer and test moves it.</p>
            </div>
          </div>

          <div className="readiness-list">
            {readinessParts.map((part) => {
              const value = readiness[part.key]
              return (
                <div className="ready-row" key={part.key}>
                  <div className="ready-row-top">
                    <span>
                      {part.label} <em>{part.weight}%</em>
                    </span>
                    <strong className="mono-num">{pct(value)}</strong>
                  </div>
                  <div className="mini-track">
                    <span style={{ width: pct(value) }} />
                  </div>
                </div>
              )
            })}
          </div>

          <a className="text-link" href="#/progress">
            Open the full breakdown <ArrowUpRight size={14} />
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
                <CalendarDays size={13} /> Today · {plan.isFinalLap ? 'Final lap' : `Day ${plan.dayNumber} of 28`}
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
                    onClick={() => toggleMission(plan.today, mission.id)}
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
          <ScoreSimulator />
        </div>
      </section>

      <section className="card core-card">
        <div className="card-head">
          <div>
            <span className="micro-label">The core 8</span>
            <h3>
              {coreExpectedQ.toFixed(1)} questions ≈ {Math.round(coreExpectedQ * 4)} marks
            </h3>
            <p className="muted">
              Eight chapters, fifteen patterns, four weeks. Open a tile to run its guided pipeline.
            </p>
          </div>
          <div className="core-summary">
            <strong className="mono-num">{pct(routeProgress)}</strong>
            <small>route ready</small>
          </div>
        </div>

        <div className="core-tiles">
          {core.map((item, index) => {
            const chapterPatterns = corePatterns.filter((pattern) => pattern.chapterId === item.chapter.id)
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
            {coreExpectedQ.toFixed(1)} Core-8 questions banked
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
              {planWeeks.map((week) => (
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
              const item = getChapterProgress(state, id)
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
