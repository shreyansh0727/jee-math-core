import type { SubjectInput } from '../../types'
import { chapters } from './chapters'
import { patterns } from './patterns'
import { formulas } from './formulas'
import { lessons } from './lessons'
import { questionTemplates } from './questions'
import { physicsPlan } from './plan'
import { methodNotes, researchStats, sources } from './research'

export const physicsInput: SubjectInput = {
  chapters,
  patterns,
  formulas,
  lessons,
  questionTemplates,
  plan: physicsPlan,
  research: {
    sources,
    methodNotes,
    stats: researchStats,
  },
}
