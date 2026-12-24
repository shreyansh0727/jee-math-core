import type { SubjectInput } from '../../types'
import { chapters } from './chapters'
import { patterns } from './patterns'
import { formulas } from './formulas'
import { lessons } from './lessons'
import { questionTemplates } from './questions'
import { mathsPlan } from './plan'
import { methodNotes, researchStats, sources } from './research'

export const mathsInput: SubjectInput = {
  chapters,
  patterns,
  formulas,
  lessons,
  questionTemplates,
  plan: mathsPlan,
  research: {
    sources,
    methodNotes,
    stats: researchStats,
  },
}
