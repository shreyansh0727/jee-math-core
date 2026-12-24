import { Minus, Plus, Target } from 'lucide-react'
import { useState } from 'react'
import { clamp } from '../utils'

const presets = [
  { label: 'Clean 15', correct: 15, wrong: 0 },
  { label: 'Cushion', correct: 16, wrong: 3 },
  { label: 'Aggressive', correct: 18, wrong: 6 },
]

export function ScoreSimulator() {
  const [correct, setCorrect] = useState(15)
  const [wrong, setWrong] = useState(0)
  const left = 25 - correct - wrong
  const score = 4 * correct - wrong
  const cleared = score >= 60

  const changeCorrect = (next: number) => {
    const c = clamp(next, 0, 25 - wrong)
    setCorrect(c)
  }
  const changeWrong = (next: number) => {
    const w = clamp(next, 0, 25 - correct)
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
          {cleared ? 'Target cleared' : `${60 - score} short`}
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
            15 clean = 60. 16 correct with 3 wrong = 61.
          </div>
        </div>
      </div>
    </div>
  )
}
