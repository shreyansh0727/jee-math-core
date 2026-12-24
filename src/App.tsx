import { useCallback, useEffect, useState } from 'react'
import type { PageKey } from './types'
import { Sidebar, Topbar, MobileNav } from './components/Shell'
import { SettingsModal } from './components/SettingsModal'
import { Dashboard } from './pages/Dashboard'
import { Path } from './pages/Path'
import { Atlas } from './pages/Atlas'
import { Formulas } from './pages/Formulas'
import { Practice } from './pages/Practice'
import { Progress } from './pages/Progress'
import { useStore } from './store'
import { sources } from './data/research'
import { daysBetween, todayISO } from './utils'

const PAGES: PageKey[] = ['dashboard', 'path', 'atlas', 'formulas', 'practice', 'progress']

function parseHash(): { page: PageKey; params: URLSearchParams } {
  const raw = window.location.hash.replace(/^#\/?/, '')
  const [path, query = ''] = raw.split('?')
  const page = (PAGES as string[]).includes(path) ? (path as PageKey) : 'dashboard'
  return { page, params: new URLSearchParams(query) }
}

function useHashRoute() {
  const [route, setRoute] = useState(parseHash)
  useEffect(() => {
    const onChange = () => setRoute(parseHash())
    window.addEventListener('hashchange', onChange)
    if (!window.location.hash) window.location.hash = '#/dashboard'
    return () => window.removeEventListener('hashchange', onChange)
  }, [])
  return route
}

export default function App() {
  const { state, toast } = useStore()
  const { page, params } = useHashRoute()
  const [settingsOpen, setSettingsOpen] = useState(false)
  const daysToExam = daysBetween(todayISO(), state.examDate)
  const openSettings = useCallback(() => setSettingsOpen(true), [])
  const queryKey = params.toString()

  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [page, queryKey])

  return (
    <div className="app-shell">
      <Sidebar page={page} daysToExam={daysToExam} examDate={state.examDate} onSettings={openSettings} />
      <div className="app-main">
        <Topbar page={page} daysToExam={daysToExam} onSettings={openSettings} />
        <main className="page" key={`${page}:${queryKey}`}>
          {page === 'dashboard' && <Dashboard />}
          {page === 'path' && <Path params={params} />}
          {page === 'atlas' && <Atlas />}
          {page === 'formulas' && <Formulas params={params} />}
          {page === 'practice' && <Practice params={params} />}
          {page === 'progress' && <Progress />}
          <footer className="app-footer">
            <p>
              <strong>Trend estimates, not guarantees.</strong> NTA does not publish chapter-wise
              weightage. Counts map 2024–26 Maths questions onto a 25-question paper; pattern
              frequencies count shift appearances, not per-paper repeats.
            </p>
            <div className="footer-links">
              {sources.map((source) => (
                <a key={source.url} href={source.url} target="_blank" rel="noreferrer">
                  {source.label.split(' — ')[0]}
                </a>
              ))}
            </div>
          </footer>
        </main>
        <MobileNav page={page} />
      </div>
      {settingsOpen && <SettingsModal onClose={() => setSettingsOpen(false)} />}
      <div className={`toast ${toast ? 'is-visible' : ''}`} role="status" aria-live="polite">
        {toast ?? ''}
      </div>
    </div>
  )
}
