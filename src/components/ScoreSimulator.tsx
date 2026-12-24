import { Minus, Plus, Target } from 'lucide-react'
import { useState } from 'react'
import { clamp } from '../utils'

export function ScoreSimulator({
  targetMarks = 60,
  questionCount = 25,
}: {
  targetMarks?: number
  questionCount?: number
}) {
  const clean = Math.ceil(targetMarks / 4)
  const presets = [
    { label: `Clean ${clean}`, correct: clean, wrong: 0 },
    { label: 'Cushion', correct: clean + 1, wrong: 3 },
    { label: 'Aggressive', correct: clean + 3, wrong: 6 },
  ]
  const [correct, setCorrect] = useState(clean)
  const [wrong, setWrong] = useState(0)
  const left = questionCount - correct - wrong
  const score = 4 * correct - wrong
  const cleared = score >= targetMarks

  const changeCorrect = (next: number) => {
    const c = clamp(next, 0, questionCount - wrong)
    setCorrect(c)
  }
  const changeWrong = (next: number) => {
    const w = clamp(next, 0, questionCount - correct)
    setWrong(w)
  }
  const applyPreset = (preset: (typeof presets)[number]) => {
    setCorrect(preset.correct)
    setWrong(preset.wrong)
  }

  return (
    <div className="score-sim">
      <div className="sim-topline">
        <span className="micro-label">Score simulator</span>
        <span className={`sim-status ${cleared ? 'is-cleared' : ''}`}>
          {cleared ? 'Target cleared' : `${targetMarks - score} short`}
        </span>
      </div>

      <div className="sim-grid">
        <div className="sim-controls">
          <div className="sim-row">
            <div className="sim-label">
              <span className="sim-dot correct" />
              Correct
            </div>
            <div className="stepper">
              <button type="button" onClick={() => changeCorrect(correct - 1)} aria-label="One fewer correct">
                <Minus size={15} />
              </button>
              <span className="stepper-value">{correct}</span>
              <button type="button" onClick={() => changeCorrect(correct + 1)} aria-label="One more correct">
                <Plus size={15} />
              </button>
            </div>
            <span className="sim-points">× 4</span>
          </div>

          <div className="sim-row">
            <div className="sim-label">
              <span className="sim-dot wrong" />
              Wrong
            </div>
            <div className="stepper">
              <button type="button" onClick={() => changeWrong(wrong - 1)} aria-label="One fewer wrong">
                <Minus size={15} />
              </button>
              <span className="stepper-value">{wrong}</span>
              <button type="button" onClick={() => changeWrong(wrong + 1)} aria-label="One more wrong">
                <Plus size={15} />
              </button>
            </div>
            <span className="sim-points">− 1</span>
          </div>

          <div className="sim-row sim-row-left">
            <div className="sim-label">
              <span className="sim-dot left" />
              Left
            </div>
            <span className="stepper-static">{left}</span>
            <span className="sim-points">0</span>
          </div>

          <div className="sim-presets" aria-label="Score presets">
            {presets.map((preset) => (
              <button
                key={preset.label}
                type="button"
                className={correct === preset.correct && wrong === preset.wrong ? 'is-active' : ''}
                onClick={() => applyPreset(preset)}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        <div className="sim-score-wrap">
          <div className="sim-score" aria-live="polite">
            {score}
            <span className="sim-score-denom">/100</span>
          </div>
          <div className="sim-equation">
            <span>{correct} × 4</span>
            <span>− {wrong}</span>
            <span>= {score}</span>
          </div>
          <div className="sim-note">
            <Target size={14} />
            {clean} clean = {clean * 4}. {clean + 1} correct with 3 wrong = {(clean + 1) * 4 - 3}.
          </div>
        </div>
      </div>
    </div>
  )
}
