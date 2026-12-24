import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Eye,
  Search,
  Shuffle,
  Sigma,
} from 'lucide-react'
import { Tex } from '../components/Tex'
import { useStore } from '../store'
import type { FormulaStatus, SubjectId } from '../types'
import { getSubjectContent } from '../data/content'
import { pct } from '../utils'

const statusMeta: { value: FormulaStatus; label: string; long: string }[] = [
  { value: 'new', label: 'New', long: 'Not recalled yet' },
  { value: 'learning', label: 'Learning', long: 'Shaky — say it again tomorrow' },
  { value: 'known', label: 'I know it', long: 'Can say it without looking' },
]

export function Formulas({ subject, params }: { subject: SubjectId; params: URLSearchParams }) {
  const { state, setFormulaStatus, notify } = useStore()
  const content = getSubjectContent(subject)
  const { chapterMap, formulas, coreFormulas } = content
  const formulaChapters = content.chapters.filter((chapter) =>
    formulas.some((card) => card.chapterId === chapter.id),
  )
  const paramChapter = params.get('chapter') ?? ''
  const initialChapter = paramChapter && chapterMap[paramChapter] ? paramChapter : 'all'
  const [chapterId, setChapterId] = useState(initialChapter)
  const [tier, setTier] = useState<'core' | 'bench' | 'all'>(initialChapter === 'all' ? 'core' : 'all')
  const [query, setQuery] = useState('')
  const [pos, setPos] = useState(0)
  const [revealed, setRevealed] = useState(false)

  const deck = useMemo(
    () =>
      formulas.filter((card) => {
        if (tier !== 'all' && card.priority !== tier) return false
        if (chapterId !== 'all' && card.chapterId !== chapterId) return false
        if (query.trim() && !card.front.toLowerCase().includes(query.trim().toLowerCase())) return false
        return true
      }),
    [formulas, tier, chapterId, query],
  )

  useEffect(() => {
    setPos(0)
    setRevealed(false)
  }, [tier, chapterId, query])

  useEffect(() => {
    if (pos > deck.length - 1) setPos(Math.max(0, deck.length - 1))
  }, [deck.length, pos])

  useEffect(() => {
    setRevealed(false)
  }, [pos])

  const card = deck[Math.min(pos, Math.max(0, deck.length - 1))]

  const knownCore = coreFormulas.filter((item) => state.formulaStatus[item.id] === 'known').length
  const learningCore = coreFormulas.filter((item) => state.formulaStatus[item.id] === 'learning').length

  const go = (delta: number) => {
    if (deck.length < 2) return
    setPos((current) => (current + delta + deck.length) % deck.length)
  }

  const shuffle = () => {
    if (deck.length < 2) return
    const next = Math.floor(Math.random() * (deck.length - 1))
    setPos((current) => (next >= current ? next + 1 : next))
    notify('Shuffled the deck.')
  }

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const el = event.target as HTMLElement | null
      if (el && ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName)) return
      if (event.key === 'ArrowRight') go(1)
      if (event.key === 'ArrowLeft') go(-1)
      if ((event.key === ' ' || event.key === 'Enter') && !revealed && el?.tagName !== 'BUTTON' && el?.tagName !== 'A') {
        event.preventDefault()
        setRevealed(true)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const mark = (status: FormulaStatus) => {
    if (!card) return
    setFormulaStatus(card.id, status)
    const meta = statusMeta.find((item) => item.value === status)
    notify(`Marked “${card.front}” — ${meta?.long ?? status}.`)
  }

  return (
    <div className="page-stack">
      <section className="card formula-overview">
        <div className="formula-overview-copy">
          <span className="micro-label">Formula wall</span>
          <h3>
            {knownCore} of {coreFormulas.length} core formulas recalled
          </h3>
          <p className="muted">
            One formula buys one mark. Say the formula out loud from the front of the card, reveal,
            then be honest about whether you really knew it.
          </p>
        </div>
        <div className="formula-overview-stats">
          <div className="formula-stat">
            <strong className="mono-num">{knownCore}</strong>
            <span>known</span>
          </div>
          <div className="formula-stat">
            <strong className="mono-num">{learningCore}</strong>
            <span>learning</span>
          </div>
          <div className="formula-stat">
            <strong className="mono-num">{coreFormulas.length - knownCore - learningCore}</strong>
            <span>untouched</span>
          </div>
        </div>
        <div className="formula-overview-bar">
          <div className="mini-track">
            <span style={{ width: pct(knownCore / coreFormulas.length) }} />
          </div>
          <span>
            {pct(knownCore / coreFormulas.length)} of the core deck · counts 30% of readiness
          </span>
        </div>
      </section>

      <section className="formula-layout">
        <aside className="card chapter-filter">
          <span className="micro-label">Chapters</span>
          <button
            type="button"
            className={`chapter-filter-btn ${chapterId === 'all' ? 'is-active' : ''}`}
            onClick={() => {
              setChapterId('all')
              setTier('all')
            }}
          >
            <span>All formulas</span>
            <small className="mono-num">{formulas.length}</small>
          </button>
          {formulaChapters.map((chapter) => {
            const all = formulas.filter((item) => item.chapterId === chapter.id)
            const known = all.filter((item) => state.formulaStatus[item.id] === 'known').length
            return (
              <button
                key={chapter.id}
                type="button"
                className={`chapter-filter-btn ${chapterId === chapter.id ? 'is-active' : ''}`}
                onClick={() => {
                  setChapterId(chapter.id)
                  setTier('all')
                }}
              >
                <span className="chapter-filter-name">
                  <i style={{ background: chapter.color }} />
                  {chapter.shortName}
                </span>
                <small className="mono-num">
                  {known}/{all.length}
                </small>
              </button>
            )
          })}
        </aside>

        <div className="formula-stage">
          <div className="deck-toolbar">
            <div className="segmented" role="group" aria-label="Filter deck by priority">
              {([
                { value: 'core', label: `Core ${coreFormulas.length}` },
                { value: 'bench', label: `Cushion ${formulas.length - coreFormulas.length}` },
                { value: 'all', label: `All ${formulas.length}` },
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
            <div className="deck-tools">
              <label className="search-wrap">
                <Search size={15} />
                <input
                  type="search"
                  placeholder="Find a formula…"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  aria-label="Search formulas"
                />
              </label>
              <button type="button" className="icon-button" onClick={shuffle} aria-label="Shuffle deck" title="Shuffle">
                <Shuffle size={16} />
              </button>
            </div>
          </div>

          {!card ? (
            <div className="card empty-state flash-empty">
              <Sigma size={26} />
              <p>No cards in this slice. Try “All” or clear the search.</p>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => {
                  setTier('all')
                  setChapterId('all')
                  setQuery('')
                }}
              >
                Reset deck
              </button>
            </div>
          ) : (
            <div className={`card flashcard ${revealed ? 'is-revealed' : ''}`} style={{ '--accent': chapterMap[card.chapterId]?.color ?? '#1D6B52' } as CSSProperties}>
              <div className="flash-top">
                <span className="chapter-tag">
                  <i style={{ background: chapterMap[card.chapterId]?.color }} />
                  {chapterMap[card.chapterId]?.shortName}
                </span>
                <span className={`prio-chip ${card.priority}`}>{card.priority === 'core' ? 'Core' : 'Cushion'}</span>
                <span className="flash-status-chip">
                  {statusMeta.find((item) => item.value === (state.formulaStatus[card.id] ?? 'new'))?.long}
                </span>
                <span className="flash-count mono-num">
                  {String(pos + 1).padStart(2, '0')} / {String(deck.length).padStart(2, '0')}
                </span>
              </div>

              <div className="flash-body">
                <span className="micro-label">Say it out loud</span>
                <h2>{card.front}</h2>

                {revealed ? (
                  <div className="flash-answer">
                    <div className="flash-tex">
                      <Tex tex={card.tex} block />
                    </div>
                    {card.note && <p className="flash-note">{card.note}</p>}
                  </div>
                ) : (
                  <div className="flash-hidden">
                    <button type="button" className="btn btn-primary reveal-btn" onClick={() => setRevealed(true)}>
                      Reveal formula <Eye size={16} />
                    </button>
                    <span className="flash-hint">Space or Enter · arrow keys move cards</span>
                  </div>
                )}
              </div>

              <div className="flash-foot">
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => go(-1)}
                  disabled={deck.length < 2}
                  aria-label="Previous card"
                >
                  <ChevronLeft size={16} /> Prev
                </button>

                <div className="flash-statuses" role="group" aria-label={`Mark ${card.front}`}>
                  {statusMeta.map((status) => {
                    const current = (state.formulaStatus[card.id] ?? 'new') === status.value
                    return (
                      <button
                        key={status.value}
                        type="button"
                        className={`status-btn status-${status.value} ${current ? 'is-active' : ''}`}
                        aria-pressed={current}
                        onClick={() => mark(status.value)}
                      >
                        {status.value === 'known' && current && <Check size={14} />}
                        {status.label}
                      </button>
                    )
                  })}
                </div>

                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => go(1)}
                  disabled={deck.length < 2}
                  aria-label="Next card"
                >
                  Next <ChevronRight size={16} />
                </button>
              </div>
            </div>
          )}

          <div className="card deck-list">
            <div className="card-head">
              <div>
                <span className="micro-label">Visible deck</span>
                <h3>
                  {deck.length} card{deck.length === 1 ? '' : 's'}
                </h3>
              </div>
              <span className="muted">Click any card to jump</span>
            </div>
            {deck.length === 0 ? (
              <p className="muted">Nothing to list yet.</p>
            ) : (
              <div className="deck-list-grid">
                {deck.map((item, index) => {
                  const status = state.formulaStatus[item.id] ?? 'new'
                  return (
                    <button
                      key={item.id}
                      type="button"
                      className={`deck-row ${index === pos ? 'is-current' : ''}`}
                      onClick={() => {
                        setPos(index)
                        setRevealed(false)
                        window.scrollTo({ top: 0, behavior: 'smooth' })
                      }}
                    >
                      <span className="deck-row-status-dot" data-status={status} />
                      <span className="deck-row-title">{item.front}</span>
                      <small>{chapterMap[item.chapterId]?.shortName}</small>
                    </button>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  )
}
