import { ArrowRight, Clock, Layers3, Target } from 'lucide-react'
import type { CSSProperties } from 'react'
import type { SubjectId } from '../types'
import { SUBJECTS, getSubjectMeta } from '../data/subjects'

export function SubjectEmpty({
  subject,
  onSwitch,
}: {
  subject: SubjectId
  onSwitch: (subject: SubjectId) => void
}) {
  const meta = getSubjectMeta(subject)
  const ready = SUBJECTS.filter((item) => item.id === 'maths' && item.id !== subject)
  return (
    <section className="subject-empty" style={{ '--subject-color': meta.color, '--subject-soft': meta.colorSoft } as CSSProperties}>
      <span className="subject-empty-icon" aria-hidden="true">
        {meta.initial}
      </span>
      <span className="micro-label">Content pipeline</span>
      <h2>
        {meta.name} is being <em>built.</em>
      </h2>
      <p className="subject-empty-copy">
        The seed pack for {meta.name} — chapters, patterns, formula cards and the first verified PYQ
        bank — lands in the next stage. After that, the daily research job appends fresh questions
        and the {meta.paperLabel} paper comes alive here.
      </p>

      <div className="subject-empty-facts">
        <div>
          <Target size={15} />
          <strong className="mono-num">
            {meta.targetMarks}
            <small>/{meta.maxMarks}</small>
          </strong>
          <span>goal · {meta.tagline}</span>
        </div>
        <div>
          <Layers3 size={15} />
          <strong className="mono-num">
            {meta.questionCount}
            <small> Q</small>
          </strong>
          <span>
            {meta.mcqCount} MCQ · {meta.numericalCount} numerical
          </span>
        </div>
        <div>
          <Clock size={15} />
          <strong className="mono-num">Daily</strong>
          <span>automation research</span>
        </div>
      </div>

      <p className="subject-empty-rule">{meta.markRule}</p>

      <div className="subject-empty-actions">
        {ready.map((item) => (
          <button
            key={item.id}
            type="button"
            className="btn btn-primary"
            onClick={() => onSwitch(item.id)}
          >
            Open {item.shortName} <ArrowRight size={16} />
          </button>
        ))}
      </div>
    </section>
  )
}
