import { useCallback, useEffect, useState } from 'react'
import type { PageKey } from './types'
import { Sidebar, Topbar, MobileNav } from './components/Shell'
import { SettingsModal } from './components/SettingsModal'
import { SubjectEmpty } from './components/SubjectEmpty'
import { Dashboard } from './pages/Dashboard'
import { Goal } from './pages/Goal'
import { Path } from './pages/Path'
import { Test } from './pages/Test'
import { Atlas } from './pages/Atlas'
import { Formulas } from './pages/Formulas'
import { Practice } from './pages/Practice'
import { Progress } from './pages/Progress'
import { useStore } from './store'
import { getSubjectContent } from './data/content'
import { getSubjectMeta } from './data/subjects'
import { daysBetween, todayISO } from './utils'

const PAGES: PageKey[] = ['dashboard', 'goal', 'path', 'test', 'atlas', 'formulas', 'practice', 'progress']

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
  const { state, toast, setActiveSubject } = useStore()
  const { page, params } = useHashRoute()
  const [settingsOpen, setSettingsOpen] = useState(false)
  const subject = state.activeSubject
  const content = getSubjectContent(subject)
  const subjectMeta = getSubjectMeta(subject)
  const daysToExam = daysBetween(todayISO(), state.examDate)
  const openSettings = useCallback(() => setSettingsOpen(true), [])
  const queryKey = params.toString()

  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [page, queryKey, subject])

  return (
    <div className="app-shell">
      <Sidebar
        page={page}
        subject={subject}
        onSubject={setActiveSubject}
        daysToExam={daysToExam}
        examDate={state.examDate}
        onSettings={openSettings}
      />
      <div className="app-main">
        <Topbar
          page={page}
          subject={subject}
          onSubject={setActiveSubject}
          daysToExam={daysToExam}
          onSettings={openSettings}
        />
        <main className="page" key={`${subject}:${page}:${queryKey}`}>
          {page === 'goal' ? (
            <Goal />
          ) : content.isEmpty ? (
            <SubjectEmpty subject={subject} onSwitch={setActiveSubject} />
          ) : (
            <>
              {page === 'dashboard' && <Dashboard subject={subject} />}
              {page === 'path' && <Path subject={subject} params={params} />}
              {page === 'test' && <Test subject={subject} params={params} />}
              {page === 'atlas' && <Atlas subject={subject} />}
              {page === 'formulas' && <Formulas subject={subject} params={params} />}
              {page === 'practice' && <Practice subject={subject} params={params} />}
              {page === 'progress' && <Progress subject={subject} />}
            </>
          )}
          <footer className="app-footer">
            {page === 'goal' ? (
              <p>
                <strong>Projected marks, not guarantees.</strong> Each subject blends prep coverage,
                practice accuracy, graded PYQ tests and the latest timed paper, weighted by how much
                evidence exists. Log answers to move the number.
              </p>
            ) : content.isEmpty ? (
              <p>
                <strong>Content pipeline.</strong> {subjectMeta.name} chapters, patterns, formulas and
                the verified PYQ bank are added in the next stage. The daily research job then appends
                fresh questions and pushes them to the site.
              </p>
            ) : (
              <p>
                <strong>Trend estimates, not guarantees.</strong> NTA does not publish chapter-wise
                weightage. Counts map 2024–26 {subjectMeta.shortName} questions onto a{' '}
                {subjectMeta.questionCount}-question paper; pattern frequencies count shift
                appearances, not per-paper repeats.
              </p>
            )}
            <div className="footer-links">
              {content.research.sources.map((source) => (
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
