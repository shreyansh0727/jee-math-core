import {
  CalendarDays,
  ChartNoAxesCombined,
  Compass,
  ClipboardList,
  Layers3,
  LayoutDashboard,
  Settings,
  Sigma,
} from 'lucide-react'
import type { ComponentType } from 'react'
import type { PageKey } from '../types'
import { longDate, prettyDate, todayISO } from '../utils'

type NavItem = {
  page: PageKey
  label: string
  shortLabel: string
  icon: ComponentType<{ size?: number; strokeWidth?: number }>
}

export const navItems: NavItem[] = [
  { page: 'dashboard', label: 'Dashboard', shortLabel: 'Home', icon: LayoutDashboard },
  { page: 'path', label: 'Guided Path', shortLabel: 'Path', icon: Compass },
  { page: 'atlas', label: 'Pattern Atlas', shortLabel: 'Atlas', icon: Layers3 },
  { page: 'formulas', label: 'Formula Deck', shortLabel: 'Formulas', icon: Sigma },
  { page: 'practice', label: 'Practice Log', shortLabel: 'Log', icon: ClipboardList },
  { page: 'progress', label: 'Progress', shortLabel: 'Progress', icon: ChartNoAxesCombined },
]

export const pageMeta: Record<PageKey, { label: string; title: string; subtitle: string }> = {
  dashboard: {
    label: 'Dashboard',
    title: 'Your next best move',
    subtitle: 'The algorithm picks the concept, teaches it, then tests it.',
  },
  path: {
    label: 'Guided Path',
    title: 'Teach → guide → test → prove',
    subtitle: 'Learn the concept, walk every question type, then pass 4 fresh ones.',
  },
  atlas: {
    label: 'Pattern Atlas',
    title: 'The pattern is the product',
    subtitle: 'Where the 25 questions come from — and which skeletons return.',
  },
  formulas: {
    label: 'Formula Deck',
    title: 'Only the formulas that buy marks',
    subtitle: 'Say it first. Reveal second. Mark what is still shaky.',
  },
  practice: {
    label: 'Practice Log',
    title: 'A drill is data',
    subtitle: 'Log the misses, not just the score. The pattern will show up.',
  },
  progress: {
    label: 'Progress',
    title: 'Proof that the reps compound',
    subtitle: 'Readiness, mock trajectory, accuracy and error patterns.',
  },
}

function Brand() {
  return (
    <a className="brand" href="#/dashboard" aria-label="SIXTY home">
      <span className="brand-mark">60</span>
      <span className="brand-copy">
        <strong>SIXTY</strong>
        <small>JEE MAIN · MATHS</small>
      </span>
    </a>
  )
}

export function Sidebar({
  page,
  daysToExam,
  examDate,
  onSettings,
}: {
  page: PageKey
  daysToExam: number
  examDate: string
  onSettings: () => void
}) {
  return (
    <aside className="sidebar">
      <Brand />
      <div className="sidebar-rule" />
      <div className="sidebar-label">Workspace</div>
      <nav className="side-nav" aria-label="Primary">
        {navItems.map((item) => {
          const Icon = item.icon
          const active = page === item.page
          return (
            <a key={item.page} href={`#/${item.page}`} className={`side-link ${active ? 'is-active' : ''}`} aria-current={active ? 'page' : undefined}>
              <Icon size={18} strokeWidth={active ? 2.2 : 1.7} />
              <span>{item.label}</span>
              {active && <span className="side-link-dot" />}
            </a>
          )
        })}
      </nav>

      <div className="sidebar-foot">
        <div className="exam-mini">
          <div className="exam-mini-top">
            <span className="micro-label">Exam day</span>
            <CalendarDays size={14} />
          </div>
          {daysToExam > 0 ? (
            <div className="exam-days">
              {daysToExam}
              <span>days</span>
            </div>
          ) : (
            <div className="exam-days exam-days-now">Now</div>
          )}
          <div className="exam-date">
            {examDate ? prettyDate(examDate, { day: 'numeric', month: 'short', year: 'numeric' }) : 'Not set'}
          </div>
        </div>
        <button type="button" className="side-settings" onClick={onSettings}>
          <Settings size={17} />
          Settings
        </button>
      </div>
    </aside>
  )
}

export function Topbar({
  page,
  daysToExam,
  onSettings,
}: {
  page: PageKey
  daysToExam: number
  onSettings: () => void
}) {
  const meta = pageMeta[page]
  const today = todayISO()
  return (
    <header className="topbar">
      <div className="topbar-left">
        <a className="mobile-brand" href="#/dashboard" aria-label="SIXTY home">
          <span>60</span>
        </a>
        <div>
          <div className="topbar-eyebrow">JEE Main Maths · {meta.label}</div>
          <h1>{meta.title}</h1>
          <p>{meta.subtitle}</p>
        </div>
      </div>
      <div className="topbar-actions">
        <span className="top-date">
          <CalendarDays size={15} />
          {longDate(today)}
        </span>
        <span className={`top-days ${daysToExam <= 7 ? 'is-urgent' : ''}`}>
          {daysToExam > 0 ? `D−${daysToExam}` : daysToExam === 0 ? 'Exam day' : 'Exam passed'}
        </span>
        <button type="button" className="icon-button top-settings" onClick={onSettings} aria-label="Open settings">
          <Settings size={18} />
        </button>
      </div>
    </header>
  )
}

export function MobileNav({ page }: { page: PageKey }) {
  return (
    <nav className="mobile-nav" aria-label="Primary mobile">
      {navItems.map((item) => {
        const Icon = item.icon
        const active = page === item.page
        return (
          <a key={item.page} href={`#/${item.page}`} className={active ? 'is-active' : ''} aria-current={active ? 'page' : undefined}>
            <Icon size={19} strokeWidth={active ? 2.3 : 1.7} />
            <span>{item.shortLabel}</span>
          </a>
        )
      })}
    </nav>
  )
}
