import type { SubjectInput } from '../../types'
import { chapters } from './chapters'
import { patterns } from './patterns'
import { formulas } from './formulas'
import { lessons } from './lessons'
import { questionTemplates } from './questions'
import { chemistryPlan } from './plan'
import { methodNotes, researchStats, sources } from './research'

export const chemistryInput: SubjectInput = {
  chapters,
  patterns,
  formulas,
  lessons,
  questionTemplates,
  plan: chemistryPlan,
  research: {
    sources,
    methodNotes,
    stats: researchStats,
  },
}
