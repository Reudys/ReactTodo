export type Filter = 'all' | 'active' | 'completed'

export type Priority = 'low' | 'medium' | 'high' | null

export type Category = 'trabajo' | 'personal' | 'estudios' | 'hogar' | null

export type SortMode = 'original' | 'recent' | 'oldest' | 'deadline_asc' | 'deadline_desc' | 'priority'

export const CATEGORIES = [
  { value: 'trabajo', label: 'Trabajo' },
  { value: 'personal', label: 'Personal' },
  { value: 'estudios', label: 'Estudios' },
  { value: 'hogar', label: 'Hogar' },
] as const

export interface Todo {
  id: string
  text: string
  completed: boolean
  createdAt: number
  priority: Priority
  deadline: string | null
  deadlineHour?: string | null
  category: Category
}
