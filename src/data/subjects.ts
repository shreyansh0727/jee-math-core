import type { SubjectId } from '../types'

export const DEFAULT_EXAM_DATE = '2027-01-22'

export type SubjectMeta = {
  id: SubjectId
  name: string
  shortName: string
  paperLabel: string
  tagline: string
  targetMarks: number
  maxMarks: number
  questionCount: number
  mcqCount: number
  numericalCount: number
  color: string
  colorSoft: string
  initial: string
  markRule: string
}

export const SUBJECTS: SubjectMeta[] = [
  {
    id: 'maths',
    name: 'Mathematics',
    shortName: 'Maths',
    paperLabel: 'JEE Main Maths',
    tagline: '15 clean answers',
    targetMarks: 60,
    maxMarks: 100,
    questionCount: 25,
    mcqCount: 20,
    numericalCount: 5,
    color: '#1D6B52',
    colorSoft: '#E4F0EA',
    initial: 'M',
    markRule: '+4 correct · −1 wrong · 0 left',
  },
  {
    id: 'physics',
    name: 'Physics',
    shortName: 'Physics',
    paperLabel: 'JEE Main Physics',
    tagline: '18 clean answers',
    targetMarks: 70,
    maxMarks: 100,
    questionCount: 25,
    mcqCount: 20,
    numericalCount: 5,
    color: '#3C7896',
    colorSoft: '#E3EEF4',
    initial: 'P',
    markRule: '+4 correct · −1 wrong · 0 left',
  },
  {
    id: 'chemistry',
    name: 'Chemistry',
    shortName: 'Chemistry',
    paperLabel: 'JEE Main Chemistry',
    tagline: '18 clean answers',
    targetMarks: 70,
    maxMarks: 100,
    questionCount: 25,
    mcqCount: 20,
    numericalCount: 5,
    color: '#6B5AC8',
    colorSoft: '#ECE9F8',
    initial: 'C',
    markRule: '+4 correct · −1 wrong · 0 left',
  },
]

export const SUBJECT_IDS: SubjectId[] = SUBJECTS.map((subject) => subject.id)

export const subjectMap: Record<SubjectId, SubjectMeta> = Object.fromEntries(
  SUBJECTS.map((subject) => [subject.id, subject]),
) as Record<SubjectId, SubjectMeta>

export function getSubjectMeta(id: SubjectId): SubjectMeta {
  return subjectMap[id] ?? subjectMap.maths
}

export const TOTAL_TARGET = SUBJECTS.reduce((sum, subject) => sum + subject.targetMarks, 0)
export const TOTAL_MAX = SUBJECTS.reduce((sum, subject) => sum + subject.maxMarks, 0)
