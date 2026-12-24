import { useEffect, useRef, useState } from 'react'
import { Download, RotateCcw, Upload, X } from 'lucide-react'
import { useStore } from '../store'

export function SettingsModal({ onClose }: { onClose: () => void }) {
  const { state, setExamDate, setDailyMinutes, exportData, importData, resetProgress, notify } = useStore()
  const [confirmReset, setConfirmReset] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const handleExport = () => {
    const blob = new Blob([exportData()], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = 'sixty-jee-math-progress.json'
    anchor.click()
    URL.revokeObjectURL(url)
    notify('Progress exported as JSON.')
  }

  const handleImport = (file: File | undefined) => {
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      const result = importData(String(reader.result ?? ''))
      notify(result.ok ? 'Progress imported.' : result.error ?? 'Import failed.')
      if (fileRef.current) fileRef.current.value = ''
    }
    reader.readAsText(file)
  }

  const handleReset = () => {
    if (!confirmReset) {
      setConfirmReset(true)
      return
    }
    resetProgress()
    setConfirmReset(false)
    notify('Progress reset. Blank slate.')
  }

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="settings-title">
        <div className="modal-head">
          <div>
            <span className="micro-label">Preferences</span>
            <h2 id="settings-title">Settings &amp; data</h2>
          </div>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Close settings">
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          <label className="field">
            <span className="field-label">Exam date</span>
            <input
              type="date"
              className="field-input"
              value={state.examDate}
              onChange={(event) => setExamDate(event.target.value)}
            />
            <span className="field-hint">
              JEE Main 2027 Session 1 is expected across 20–28 Jan 2027. Update this once your exact
              shift is confirmed on the NTA admit card. Countdowns and the daily plan follow this date.
            </span>
          </label>

          <label className="field">
            <span className="field-label">Daily study minutes</span>
            <input
              type="number"
              className="field-input"
              min={30}
              max={240}
              step={5}
              value={state.dailyMinutes}
              onChange={(event) => setDailyMinutes(Number(event.target.value) || 90)}
            />
            <span className="field-hint">A planning anchor between 30 and 240 minutes. The daily missions stay the same size.</span>
          </label>

          <div className="modal-section">
            <span className="field-label">Your data</span>
            <p className="field-hint">
              Everything is stored in this browser only. Export a backup before switching devices or
              clearing browser data.
            </p>
            <div className="modal-actions">
              <button type="button" className="btn btn-ghost" onClick={handleExport}>
                <Download size={15} /> Export progress
              </button>
              <button type="button" className="btn btn-ghost" onClick={() => fileRef.current?.click()}>
                <Upload size={15} /> Import JSON
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="application/json,.json"
                hidden
                onChange={(event) => handleImport(event.target.files?.[0])}
              />
            </div>
          </div>

          <div className="modal-section modal-danger">
            <span className="field-label">Danger zone</span>
            <p className="field-hint">
              Reset clears formula marks, pattern mastery, pipeline progress, missions, sessions, PYQ
              tests, mistakes and activity. Your exam date, daily minutes and current subject are
              kept.
            </p>
            <button type="button" className={`btn ${confirmReset ? 'btn-danger' : 'btn-ghost'}`} onClick={handleReset}>
              <RotateCcw size={15} />
              {confirmReset ? 'Tap again to erase all progress' : 'Reset all progress'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
