import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { ActivityDay, AppState, FormulaStatus, Mastery, PatternPipelineState, Session, SessionMode } from './types'
import { DEFAULT_EXAM_DATE } from './data/plan'
import { todayISO, uid } from './utils'
import { emptyPipelineState, TEST_PASS_ACCURACY } from './pipeline'
import { templatesForPattern } from './data/questions'

const STORAGE_KEY = 'sixty-jee-math-v1'

function emptyDay(): ActivityDay {
  return { reviews: 0, questions: 0, tasks: 0, minutes: 0 }
}

export function createInitialState(): AppState {
  return {
    version: 1,
    examDate: DEFAULT_EXAM_DATE,
    planStartDate: todayISO(),
    dailyMinutes: 90,
    formulaStatus: {},
    patternLevel: {},
    pipeline: {},
    sessions: [],
    missions: {},
    activity: {},
    selectedPatternOfDay: null,
  }
}

function loadState(): AppState {
  const base = createInitialState()
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return base
    const parsed = JSON.parse(raw) as Partial<AppState>
    if (!parsed || parsed.version !== 1) return base
    return {
      ...base,
      ...parsed,
      formulaStatus: parsed.formulaStatus ?? {},
      patternLevel: parsed.patternLevel ?? {},
      pipeline: parsed.pipeline ?? {},
      sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
      missions: parsed.missions ?? {},
      activity: parsed.activity ?? {},
    }
  } catch {
    return base
  }
}

function bumpDay(day: ActivityDay | undefined, patch: Partial<ActivityDay>): ActivityDay {
  const base = { ...emptyDay(), ...(day ?? {}) }
  return {
    reviews: Math.max(0, base.reviews + (patch.reviews ?? 0)),
    questions: Math.max(0, base.questions + (patch.questions ?? 0)),
    tasks: Math.max(0, base.tasks + (patch.tasks ?? 0)),
    minutes: Math.max(0, base.minutes + (patch.minutes ?? 0)),
  }
}

export type NewSession = {
  date: string
  mode: SessionMode
  chapterId?: string
  attempted: number
  correct: number
  wrong: number
  left: number
  minutes: number
  errorTags: string[]
  note: string
}

export type GuidedRecord = {
  patternId: string
  templateId: string
  firstTry: boolean
  eventual: boolean
  usedHint: boolean
}

export type TestRecord = {
  patternId: string
  answers: { templateId: string; correct: boolean }[]
  minutes?: number
}

function pipelineEntry(state: AppState, patternId: string): PatternPipelineState {
  return state.pipeline[patternId] ?? emptyPipelineState()
}

type StoreValue = {
  state: AppState
  toast: string | null
  notify: (message: string) => void
  setExamDate: (date: string) => void
  setDailyMinutes: (minutes: number) => void
  setFormulaStatus: (id: string, status: FormulaStatus) => void
  setPatternLevel: (id: string, level: Mastery) => void
  markLessonSeen: (patternId: string) => void
  recordGuidedQuestion: (input: GuidedRecord) => void
  completeGuided: (patternId: string) => void
  recordTestRound: (input: TestRecord) => void
  addSession: (session: NewSession) => void
  deleteSession: (id: string) => void
  toggleMission: (date: string, taskId: string) => void
  resetProgress: () => void
  importData: (raw: string) => { ok: boolean; error?: string }
  exportData: () => string
}

const StoreContext = createContext<StoreValue | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(() => loadState())
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      // Storage can be unavailable in private modes; the app still works for the session.
    }
  }, [state])

  useEffect(() => {
    if (!toast) return
    const id = window.setTimeout(() => setToast(null), 2800)
    return () => window.clearTimeout(id)
  }, [toast])

  const value = useMemo<StoreValue>(() => {
    const notify = (message: string) => setToast(message)

    return {
      state,
      toast,
      notify,
      setExamDate: (date) => setState((s) => ({ ...s, examDate: date })),
      setDailyMinutes: (minutes) => setState((s) => ({ ...s, dailyMinutes: Math.max(30, Math.min(240, minutes)) })),
      setFormulaStatus: (id, status) =>
        setState((s) => {
          const date = todayISO()
          const day = s.activity[date]
          return {
            ...s,
            formulaStatus: { ...s.formulaStatus, [id]: status },
            activity: { ...s.activity, [date]: bumpDay(day, { reviews: 1 }) },
          }
        }),
      setPatternLevel: (id, level) =>
        setState((s) => {
          const current = s.patternLevel[id] ?? 0
          if (current === level) return s
          const date = todayISO()
          return {
            ...s,
            patternLevel: { ...s.patternLevel, [id]: level },
            activity: { ...s.activity, [date]: bumpDay(s.activity[date], { tasks: 1 }) },
          }
        }),
      markLessonSeen: (patternId) =>
        setState((s) => {
          const p = pipelineEntry(s, patternId)
          if (p.lessonSeen) return s
          const date = todayISO()
          const current = s.patternLevel[patternId] ?? 0
          return {
            ...s,
            pipeline: { ...s.pipeline, [patternId]: { ...p, lessonSeen: true } },
            patternLevel: current < 1 ? { ...s.patternLevel, [patternId]: 1 } : s.patternLevel,
            activity: { ...s.activity, [date]: bumpDay(s.activity[date], { tasks: 1 }) },
          }
        }),
      recordGuidedQuestion: (input) =>
        setState((s) => {
          const p = pipelineEntry(s, input.patternId)
          if (p.guidedDone.includes(input.templateId)) return s
          const date = todayISO()
          const next: PatternPipelineState = {
            ...p,
            guidedDone: [...p.guidedDone, input.templateId],
            guidedAttempts: p.guidedAttempts + 1,
            guidedCorrect: p.guidedCorrect + (input.firstTry ? 1 : 0),
            guidedFirstTry: p.guidedFirstTry + (input.firstTry ? 1 : 0),
            guidedHints: p.guidedHints + (input.usedHint ? 1 : 0),
          }
          return {
            ...s,
            pipeline: { ...s.pipeline, [input.patternId]: next },
            activity: { ...s.activity, [date]: bumpDay(s.activity[date], { questions: 1, minutes: 2 }) },
          }
        }),
      completeGuided: (patternId) =>
        setState((s) => {
          const p = pipelineEntry(s, patternId)
          if (p.guidedCompletedAt) return s
          const total = templatesForPattern(patternId).length
          if (total === 0 || p.guidedDone.length < total) return s
          const date = todayISO()
          const threshold = Math.ceil(total / 2)
          const level = p.guidedFirstTry >= threshold ? 2 : 1
          const current = s.patternLevel[patternId] ?? 0
          return {
            ...s,
            pipeline: { ...s.pipeline, [patternId]: { ...p, guidedCompletedAt: Date.now() } },
            patternLevel: current < level ? { ...s.patternLevel, [patternId]: level } : s.patternLevel,
            activity: { ...s.activity, [date]: bumpDay(s.activity[date], { tasks: 1 }) },
          }
        }),
      recordTestRound: (input) =>
        setState((s) => {
          const p = pipelineEntry(s, input.patternId)
          const total = input.answers.length
          if (!total) return s
          const correct = input.answers.filter((answer) => answer.correct).length
          const accuracy = correct / total
          const nowPassed = p.passed || accuracy >= TEST_PASS_ACCURACY
          const templateStats = { ...p.templateStats }
          for (const answer of input.answers) {
            const current = templateStats[answer.templateId] ?? { attempts: 0, correct: 0 }
            templateStats[answer.templateId] = {
              attempts: current.attempts + 1,
              correct: current.correct + (answer.correct ? 1 : 0),
            }
          }
          const next: PatternPipelineState = {
            ...p,
            testRounds: p.testRounds + 1,
            testAttempts: p.testAttempts + total,
            testCorrect: p.testCorrect + correct,
            lastTestAt: Date.now(),
            lastTestAcc: accuracy,
            bestTestAcc: Math.max(p.bestTestAcc, accuracy),
            passed: nowPassed,
            passedAt: nowPassed ? p.passedAt ?? Date.now() : p.passedAt,
            templateStats,
          }
          const date = todayISO()
          const currentLevel = s.patternLevel[input.patternId] ?? 0
          const level: Mastery = nowPassed ? 3 : currentLevel
          return {
            ...s,
            pipeline: { ...s.pipeline, [input.patternId]: next },
            patternLevel: currentLevel < level ? { ...s.patternLevel, [input.patternId]: level } : s.patternLevel,
            activity: {
              ...s.activity,
              [date]: bumpDay(s.activity[date], {
                questions: total,
                minutes: input.minutes ?? 8,
                tasks: 1,
              }),
            },
          }
        }),
      addSession: (input) =>
        setState((s) => {
          const session: Session = {
            ...input,
            id: uid('session'),
            createdAt: Date.now(),
          }
          return {
            ...s,
            sessions: [...s.sessions, session],
            activity: {
              ...s.activity,
              [input.date]: bumpDay(s.activity[input.date], {
                questions: input.attempted,
                minutes: input.minutes,
              }),
            },
          }
        }),
      deleteSession: (id) =>
        setState((s) => {
          const target = s.sessions.find((item) => item.id === id)
          if (!target) return s
          return {
            ...s,
            sessions: s.sessions.filter((item) => item.id !== id),
            activity: {
              ...s.activity,
              [target.date]: bumpDay(s.activity[target.date], {
                questions: -target.attempted,
                minutes: -target.minutes,
              }),
            },
          }
        }),
      toggleMission: (date, taskId) =>
        setState((s) => {
          const current = s.missions[date] ?? []
          const done = current.includes(taskId)
          const next = done ? current.filter((id) => id !== taskId) : [...current, taskId]
          return {
            ...s,
            missions: { ...s.missions, [date]: next },
            activity: {
              ...s.activity,
              [date]: bumpDay(s.activity[date], { tasks: done ? -1 : 1 }),
            },
          }
        }),
      resetProgress: () =>
        setState((s) => ({
          ...createInitialState(),
          examDate: s.examDate,
          dailyMinutes: s.dailyMinutes,
        })),
      importData: (raw) => {
        try {
          const parsed = JSON.parse(raw) as Partial<AppState>
          if (!parsed || parsed.version !== 1 || !Array.isArray(parsed.sessions)) {
            return { ok: false, error: 'That file is not a SIXTY progress export.' }
          }
          const base = createInitialState()
          const next: AppState = {
            ...base,
            ...parsed,
            version: 1,
            formulaStatus: parsed.formulaStatus ?? {},
            patternLevel: parsed.patternLevel ?? {},
            pipeline: parsed.pipeline ?? {},
            sessions: parsed.sessions,
            missions: parsed.missions ?? {},
            activity: parsed.activity ?? {},
          }
          setState(next)
          return { ok: true }
        } catch {
          return { ok: false, error: 'Could not read that JSON file.' }
        }
      },
      exportData: () => JSON.stringify(state, null, 2),
    }
  }, [state, toast])

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useStore(): StoreValue {
  const ctx = useContext(StoreContext)
  if (!ctx) throw new Error('useStore must be used inside StoreProvider')
  return ctx
}
