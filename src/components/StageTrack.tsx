import { Check } from 'lucide-react'

type Step = {
  key: string
  label: string
  state: 'done' | 'current' | 'upcoming'
}

export function StageTrack({ steps }: { steps: Step[] }) {
  return (
    <ol className="stage-track" aria-label="Learning pipeline">
      {steps.map((step, index) => (
        <li key={step.key} className={`stage-step is-${step.state}`}>
          <span className="stage-dot">{step.state === 'done' ? <Check size={12} strokeWidth={3} /> : index + 1}</span>
          <span className="stage-name">{step.label}</span>
          {index < steps.length - 1 && <span className="stage-line" aria-hidden="true" />}
        </li>
      ))}
    </ol>
  )
}
