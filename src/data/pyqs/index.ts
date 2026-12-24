import type { PyqQuestion } from '../../types'
import maths from './maths.json'
import physics from './physics.json'
import chemistry from './chemistry.json'

const asBank = (data: unknown): PyqQuestion[] => data as PyqQuestion[]

export const pyqBank: PyqQuestion[] = [...asBank(maths), ...asBank(physics), ...asBank(chemistry)]

export const pyqMap: Record<string, PyqQuestion> = Object.fromEntries(
  pyqBank.map((question) => [question.id, question]),
)
