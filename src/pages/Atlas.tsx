import { useMemo, useState, type CSSProperties } from 'react'
import { ArrowUpRight, ChevronDown, Crosshair, Layers3, Repeat2, Search } from 'lucide-react'
import { Tex } from '../components/Tex'
import { useStore } from '../store'
import type { Mastery, SubjectId } from '../types'
import { getSubjectContent, tierLabelFor } from '../data/content'
import { getSubjectMeta } from '../data/subjects'
import { getCorePatternStats } from '../selectors'
import { pct } from '../utils'

const masteryLevels: { value: Mastery; label: string; full: string }[] = [
  { value: 0, label: 'New', full: 'Not seen' },
  { value: 1, label: 'Seen', full: 'Recognise the tell' },
  { value: 2, label: 'Drilled', full: 'Can do it without help' },
  { value: 3, label: 'Ready', full: 'Exam-ready' },
]

function joinNames(names: string[]): string {
  if (names.length <= 1) return names.join('')
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`
}

export function Atlas({ subject }: { subject: SubjectId }) {
  const { state, setPatternLevel, notify } = useStore()
  const [tier, setTier] = useState<'core' | 'bench' | 'all'>('core')
  const [chapterFilter, setChapterFilter] = useState<string>('all')
  const [openId, setOpenId] = useState<string | null>(null)
  const content = getSubjectContent(subject)
  const meta = getSubjectMeta(subject)
  const { chapters, patterns } = content
  const methodNotes = content.research.methodNotes
  const sources = content.research.sources
  const researchStats = content.research.stats
  const patternStats = getCorePatternStats(state, subject)
  const ranking = useMemo(() => [...chapters].sort((a, b) => b.total - a.total), [chapters])
  const maxExpected = ranking[0]?.expectedQ ?? 1
  const cleanAnswers = Math.ceil(meta.targetMarks / 4)

  const filtered = useMemo(
    () =>
      patterns.filter((pattern) => {
        if (tier !== 'all' && pattern.priority !== tier) return false
        if (chapterFilter !== 'all' && pattern.chapterId !== chapterFilter) return false
        return true
      }),
    [patterns, tier, chapterFilter],
  )

  const selectChapter = (id: string) => {
    setChapterFilter((current) => (current === id ? 'all' : id))
    setTier('all')
    setOpenId(null)
    window.setTimeout(() => {
      document.getElementById('pattern-files')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }, 30)
  }

  const setLevel = (patternId: string, title: string, level: Mastery) => {
    setPatternLevel(patternId, level)
    const label = masteryLevels.find((item) => item.value === level)?.full ?? 'Updated'
    notify(`“${title}” marked ${label}.`)
  }

  const coreCount = patterns.filter((pattern) => pattern.priority === 'core').length
  const benchCount = patterns.filter((pattern) => pattern.priority === 'bench').length

  return (
    <div className="page-stack">
      <section className="research-strip">
        <div className="research-tile">
          <span className="research-icon"><Layers3 size={16} /></span>
          <div>
            <strong className="mono-num">{researchStats.pyqsClassified.toLocaleString('en-IN')}</strong>
            <span>{meta.shortName} PYQs classified · 2019–26</span>
          </div>
        </div>
        <div className="research-tile">
          <span className="research-icon"><Repeat2 size={16} /></span>
          <div>
            <strong className="mono-num">
              {researchStats.repeatShare !== null ? `${researchStats.repeatShare}%` : '—'}
            </strong>
            <span>repeat models · {researchStats.repeats.toLocaleString('en-IN')} of {researchStats.uniquePatterns.toLocaleString('en-IN')} patterns recur</span>
          </div>
        </div>
        <div className="research-tile">
          <span className="research-icon"><Crosshair size={16} /></span>
          <div>
            <strong className="mono-num">{patterns.length}</strong>
            <span>high-yield skeletons in this atlas</span>
          </div>
        </div>
        <div className="research-tile">
          <span className="research-icon"><ArrowUpRight size={16} /></span>
          <div>
            <strong className="mono-num">{content.coreExpectedQ.toFixed(1)} Q</strong>
            <span>expected from the core {content.coreChapters.length} each paper</span>
          </div>
        </div>
      </section>

      <section className="atlas-grid">
        <div className="card heatmap-card">
          <div className="card-head">
            <div>
              <span className="micro-label">Most repeated chapters</span>
              <h3>Where the {meta.questionCount} questions live</h3>
              <p className="muted">
                Ranked by 2024–26 {meta.shortName} question count. Click a chapter to filter its pattern files
                below.
              </p>
            </div>
            <span className="heat-unit">~Q / paper</span>
          </div>

          <div className="heat-list">
            {ranking.map((chapter, index) => (
              <button
                key={chapter.id}
                type="button"
                className={`heat-row ${chapterFilter === chapter.id ? 'is-active' : ''}`}
                onClick={() => selectChapter(chapter.id)}
                aria-pressed={chapterFilter === chapter.id}
                style={{ '--accent': chapter.color } as CSSProperties}
              >
                <span className="heat-rank mono-num">{String(index + 1).padStart(2, '0')}</span>
                <span className="heat-name">
                  <strong>{chapter.name}</strong>
                  <small>
                    {tierLabelFor(subject, chapter.tier)} · Class {chapter.classLevel}
                  </small>
                </span>
                <span className="heat-bar">
                  <i style={{ width: `${(chapter.expectedQ / maxExpected) * 100}%`, background: chapter.color }} />
                </span>
                <span className="heat-q mono-num">
                  {chapter.expectedQ.toFixed(1)}
                  <small>Q</small>
                </span>
                <span className={`heat-trend ${chapter.trend}`}>{chapter.trendLabel}</span>
              </button>
            ))}
          </div>

          <p className="method-foot">
            Expected questions = chapter count ÷ {researchStats.mappedQuestions.toLocaleString('en-IN')} ×{' '}
            {meta.questionCount}. <strong>Trend estimate, not official
            weightage</strong> — NTA does not publish chapter-wise marks.
          </p>
        </div>

        <div className="stack atlas-side">
          <div className="card pattern-summary">
            <span className="micro-label">Core pattern readiness</span>
            <h3>
              {patternStats.drilled}/{patternStats.total} <small>drilled</small>
            </h3>
            <div className="mini-track">
              <span style={{ width: pct(patternStats.ratio) }} />
            </div>
            <p className="muted">
              {patternStats.ready} of {patternStats.total} core skeletons are exam-ready. A pattern
              can be “Seen” without being “Drilled” — only mark what you can execute cold.
            </p>
            <div className="summary-split">
              <div>
                <strong className="mono-num">{patternStats.drilled}</strong>
                <span>drilled (2+)</span>
              </div>
              <div>
                <strong className="mono-num">{patternStats.ready}</strong>
                <span>ready (3)</span>
              </div>
              <div>
                <strong className="mono-num">{patternStats.max - patternStats.points}</strong>
                <span>points left</span>
              </div>
            </div>
          </div>

          <div className="card how-card">
            <span className="micro-label">The {meta.targetMarks} route</span>
            <h3>{content.coreChapters.length} chapters, ~{Math.round(content.coreExpectedQ)} questions</h3>
            <p>
              {joinNames(content.coreChapters.map((chapter) => chapter.shortName))}. Even at 85%
              accuracy, {Math.round(content.coreExpectedQ)} questions with {cleanAnswers} correct clears{' '}
              {meta.targetMarks}. {joinNames(content.benchChapters.map((chapter) => chapter.shortName))} stay
              as cushion.
            </p>
            <div className="how-route">
              {ranking
                .filter((chapter) => chapter.tier === 'core')
                .map((chapter) => (
                  <span key={chapter.id} className="route-pill" style={{ '--accent': chapter.color } as CSSProperties}>
                    <i style={{ background: chapter.color }} />
                    {chapter.shortName}
                  </span>
                ))}
            </div>
          </div>

          <div className="card method-card">
            <span className="micro-label">Method notes</span>
            <ul className="method-list">
              {methodNotes.map((note) => (
                <li key={note}>{note}</li>
              ))}
            </ul>
            <div className="source-list">
              {sources.map((source) => (
                <a key={source.url} href={source.url} target="_blank" rel="noreferrer">
                  <span>{source.label}</span>
                  <ArrowUpRight size={14} />
                </a>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="card pattern-section" id="pattern-files">
        <div className="card-head pattern-head">
          <div>
            <span className="micro-label">Pattern files · {patterns.length} skeletons</span>
            <h3>The pattern is the product</h3>
            <p className="muted">
              Each file gives you the tell, the first moves and the one formula that does the work.
              Test yourself before opening the moves.
            </p>
          </div>
          <div className="pattern-controls">
            <div className="segmented" role="group" aria-label="Filter patterns by priority">
              {([
                { value: 'core', label: `Core ${coreCount}` },
                { value: 'bench', label: `Cushion ${benchCount}` },
                { value: 'all', label: `All ${patterns.length}` },
              ] as const).map((option) => (
                <button
                  key={option.value}
                  type="button"
                  className={tier === option.value ? 'is-active' : ''}
                  aria-pressed={tier === option.value}
                  onClick={() => setTier(option.value)}
                >
                  {option.label}
                </button>
              ))}
            </div>
            <label className="select-wrap">
              <Search size={15} />
              <select
                className="select"
                value={chapterFilter}
                onChange={(event) => setChapterFilter(event.target.value)}
                aria-label="Filter patterns by chapter"
              >
                <option value="all">All chapters</option>
                {chapters.map((chapter) => (
                  <option key={chapter.id} value={chapter.id}>
                    {chapter.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="empty-state">
            <p>No pattern files for that combination.</p>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => {
                setTier('all')
                setChapterFilter('all')
              }}
            >
              Clear filters
            </button>
          </div>
        ) : (
          <div className="pattern-grid">
            {filtered.map((pattern) => {
              const chapter = chapters.find((item) => item.id === pattern.chapterId)
              const level = (state.patternLevel[pattern.id] ?? 0) as Mastery
              const open = openId === pattern.id
              return (
                <article
                  key={pattern.id}
                  className={`pattern-card ${open ? 'is-open' : ''} lvl-${level}`}
                  style={{ '--accent': chapter?.color ?? '#1D6B52' } as CSSProperties}
                >
                  <div className="pattern-top">
                    <span className="chapter-tag">
                      <i style={{ background: chapter?.color }} />
                      {chapter?.shortName}
                    </span>
                    <span className={`prio-chip ${pattern.priority}`}>
                      {pattern.priority === 'core' ? 'Core' : 'Cushion'}
                    </span>
                    {pattern.frequency && (
                      <span className="freq-pill">
                        <strong className="mono-num">{pattern.frequency}</strong> sightings
                      </span>
                    )}
                    <span className={`mastery-chip lvl-${level}`}>{masteryLevels[level].label}</span>
                  </div>

                  <h3>{pattern.title}</h3>

                  <p className="pattern-tell">
                    <span className="micro-label">The tell</span>
                    {pattern.tell}
                  </p>

                  <div className="mastery-row">
                    <div className="mastery-buttons" role="group" aria-label={`Mastery for ${pattern.title}`}>
                      {masteryLevels.map((item) => (
                        <button
                          key={item.value}
                          type="button"
                          className={level === item.value ? 'is-active' : ''}
                          aria-pressed={level === item.value}
                          title={item.full}
                          onClick={() => setLevel(pattern.id, pattern.title, item.value)}
                        >
                          {item.label}
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      className="pattern-toggle"
                      aria-expanded={open}
                      onClick={() => setOpenId(open ? null : pattern.id)}
                    >
                      {open ? 'Hide moves' : 'Show moves'} <ChevronDown size={15} className={open ? 'is-open' : ''} />
                    </button>
                  </div>

                  {open && (
                    <div className="pattern-body">
                      <div className="pattern-moves">
                        <span className="micro-label">The moves</span>
                        <ol>
                          {pattern.moves.map((move) => (
                            <li key={move}>{move}</li>
                          ))}
                        </ol>
                      </div>
                      <div className="pattern-formula">
                        <span className="micro-label">Formula that does the work</span>
                        <Tex tex={pattern.formula} block />
                      </div>
                      <p className="pattern-note">{pattern.note}</p>
                    </div>
                  )}
                </article>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}
