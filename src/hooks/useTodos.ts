import { useState, useEffect, useCallback, useMemo, useRef } from 'react'

import type { Todo, Filter, Priority, Category, SortMode } from '../types/todo'
import { CATEGORIES } from '../types/todo'

const STORAGE_KEY = 'todos-v1'
const STORAGE_VERSION = 1

interface StorageData {
  version: number
  todos: Todo[]
}

/**
 * Type guard: verifica si un objeto tiene la estructura de StorageData.
 */
function isStorageData(obj: unknown): obj is StorageData {
  return (
    typeof obj === 'object' &&
    obj !== null &&
    'version' in obj &&
    typeof (obj as { version: unknown }).version === 'number' &&
    'todos' in obj &&
    Array.isArray((obj as { todos: unknown }).todos)
  )
}

/**
 * Type guard: verifica si un objeto tiene la estructura de Todo.
 */
function isTodo(obj: unknown): obj is Todo {
  if (typeof obj !== 'object' || obj === null) return false
  if (!('id' in obj) || typeof (obj as { id: unknown }).id !== 'string') return false
  if (!('text' in obj) || typeof (obj as { text: unknown }).text !== 'string') return false
  if (!('completed' in obj) || typeof (obj as { completed: unknown }).completed !== 'boolean') return false
  if (!('createdAt' in obj) || typeof (obj as { createdAt: unknown }).createdAt !== 'number') return false
  if ('priority' in obj) {
    const priority = (obj as { priority: unknown }).priority
    if (priority !== null && priority !== 'low' && priority !== 'medium' && priority !== 'high') return false
  }
  if ('deadline' in obj) {
    if (!isValidDeadline((obj as { deadline: unknown }).deadline)) return false
  }
  if ('deadlineHour' in obj) {
    if (!isValidDeadlineHour((obj as { deadlineHour: unknown }).deadlineHour)) return false
  }
  if ('category' in obj) {
    if (!isValidCategory((obj as { category: unknown }).category)) return false
  }
  return true
}

/**
 * Valida que el deadline sea null o una cadena "YYYY-MM-DD"
 * que represente una fecha real (rechaza formatos incorrectos y fechas inexistentes).
 */
function isValidDeadline(value: unknown): value is string | null {
  if (value === null) return true
  if (typeof value !== 'string') return false
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const [year, month, day] = value.split('-').map(Number)
  const date = new Date(Date.UTC(year, month - 1, day))
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
}

/**
 * Valida que el deadlineHour sea null o una cadena "HH:mm"
 * que represente una hora real (rechaza formatos incorrectos y horas inexistentes).
 */
function isValidDeadlineHour(value: unknown): value is string | null {
  if (value === null) return true
  if (typeof value !== 'string') return false
  if (!/^\d{2}:\d{2}$/.test(value)) return false
  const [h, m] = value.split(':').map(Number)
  return h >= 0 && h <= 23 && m >= 0 && m <= 59
}

/**
 * Valida que el category sea null o uno de los valores del catálogo CATEGORIES.
 */
function isValidCategory(value: unknown): value is Category {
  if (value === null) return true
  if (typeof value !== 'string') return false
  return (CATEGORIES as readonly { value: string }[]).some((c) => c.value === value)
}

/**
 * Compara dos tareas por fecha límite (ascendente).
 * Las tareas sin fecha límite van al final.
 */
function compareDeadline(a: Todo, b: Todo): number {
  if (a.deadline === null && b.deadline === null) return 0
  if (a.deadline === null) return 1
  if (b.deadline === null) return -1
  return a.deadline < b.deadline ? -1 : a.deadline > b.deadline ? 1 : 0
}

/**
 * Compara dos tareas por fecha límite descendente.
 * Las tareas sin fecha límite van al final.
 */
function compareDeadlineDesc(a: Todo, b: Todo): number {
  if (a.deadline === null && b.deadline === null) return 0
  if (a.deadline === null) return 1
  if (b.deadline === null) return -1
  if (a.deadline > b.deadline) return -1
  if (a.deadline < b.deadline) return 1
  return 0
}

/**
 * Compara dos tareas por prioridad: alta > media > baja > sin prioridad.
 * El orden de llegada se conserva para valores iguales (sort estable).
 */
function priorityCompare(a: Todo, b: Todo): number {
  const rank = (t: Todo): number => {
    if (t.priority === 'high') return 0
    if (t.priority === 'medium') return 1
    if (t.priority === 'low') return 2
    return 3
  }
  return rank(a) - rank(b)
}

/**
 * Inicializa el estado leyendo y validando localStorage,
 * sin escribir ni eliminar datos. Clasifica el almacenamiento
 * en uno de los cuatro estados posibles.
 * 
 * Requisito clave: valida que TODAS las tareas sean válidas usando every().
 * Si una sola tarea es inválida, devuelve 'invalid' y preserva el contenido original.
 */
function initializeTodosState(): {
  todos: Todo[]
  storageStatus: 'empty' | 'valid' | 'invalid' | 'unavailable'
} {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) {
      return { todos: [], storageStatus: 'empty' }
    }

    let parsed: unknown
    try {
      parsed = JSON.parse(raw)
    } catch {
      // Datos corruptos: clasifica como inválido y preserva el contenido original
      return { todos: [], storageStatus: 'invalid' }
    }

    if (!isStorageData(parsed)) {
      // Estructura inválida: clasifica como inválido y preserva el contenido original
      return { todos: [], storageStatus: 'invalid' }
    }

    if (parsed.version !== STORAGE_VERSION) {
      // Versión incompatibles: clasifica como inválido y preserva el contenido original
      return { todos: [], storageStatus: 'invalid' }
    }

    // Valida que TODAS las tareas sean válidas usando every()
    // Si una sola tarea es inválida, devuelve 'invalid' y preserva el contenido original
    const allTodosValid = parsed.todos.every((t): t is Todo => {
      if (t === null || typeof t !== 'object') return false
      return isTodo(t)
    })

    if (!allTodosValid) {
      // Al menos una tarea es inválida: devuelve [] con status 'invalid'
      // No eliminas, modificas ni sobrescribes el contenido original
      return { todos: [], storageStatus: 'invalid' }
    }

    // Normaliza las tareas antiguas: si no tienen "priority" o "deadline", se asignan null
    const todos: Todo[] = parsed.todos.map((t) => ({
      ...t,
      priority: (t as Partial<Todo>).priority ?? null,
      deadline: (t as Partial<Todo>).deadline ?? null,
      category: (t as Partial<Todo>).category ?? null,
    }));

    return { todos, storageStatus: 'valid' }
  } catch {
    // localStorage inaccesible (desactivado, cuota agotada, etc.)
    // La aplicación sigue funcionando en memoria
    return { todos: [], storageStatus: 'unavailable' }
  }
}

/**
 * Guarda las tareas en localStorage con la estructura versionada.
 * Devuelve true cuando la escritura tiene éxito, false en caso de error.
 * No lanza excepción; el llamado controla el valor de retorno.
 */
function saveToStorage(todos: Todo[]): boolean {
  try {
    const data: StorageData = {
      version: STORAGE_VERSION,
      todos,
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
    return true
  } catch {
    // Silently fail if storage is unavailable (cuota agotada, desactivado, etc.)
    return false
  }
}

/**
 * Estado público del hook: mantiene el contrato existente.
 * Agrega storageStatus al retorno para validación y pruebas.
 */
export interface UseTodosReturn {
  todos: Todo[]
  filter: Filter
  setFilter: (newFilter: Filter) => void
  addTodo: (text: string, priority?: Priority, deadline?: string | null, deadlineHour?: string | null, category?: Category) => void
  toggleTodo: (id: string) => void
  removeTodo: (id: string) => void
  setTodoPriority: (id: string, priority: Priority) => void
  setDeadline: (id: string, deadline: string | null) => void
  setDeadlineHour: (id: string, deadlineHour: string | null) => void
  setCategory: (id: string, category: Category) => void
  updateTodo: (id: string, text: string) => void
  saveTodo: (id: string, draft: Todo) => boolean
  visibleTodos: Todo[]
  pendingCount: number
  categoryFilter: Category | 'all'
  setCategoryFilter: (filter: Category | 'all') => void
  searchQuery: string
  setSearchQuery: (query: string) => void
  sortMode: SortMode
  setSortMode: (mode: SortMode) => void
  storageStatus: 'empty' | 'valid' | 'invalid' | 'unavailable'
}

export function useTodos(): UseTodosReturn {
  // Estado inicial: lee y valida localStorage una sola vez,
  // sin escribir ni eliminar datos del almacenamiento.
  const [state, setState] = useState<{
    todos: Todo[]
    storageStatus: 'empty' | 'valid' | 'invalid' | 'unavailable'
  }>(initializeTodosState)

  // Ref para rastrear si hay cambios sin guardar (sustituto del estado `dirty`)
  // que evita llamar setState dentro del efecto, cumpliendo con las reglas de lint.
  const dirtyRef = useRef<boolean>(false)

  // [ESLint] El efecto depende de `state.todos` para ejecutarse cuando
  // el usuario realice modificaciones legítimas. No llama setState directamente
  // en el cuerpo, sino que usa el ref para coordinar la persistencia.
  // Guarda únicamente cuando dirty es true y la escritura tiene éxito.
  // Si falla, mantiene dirty en true para un nuevo intento posterior.
  useEffect(() => {
    if (dirtyRef.current) {
      const saved = saveToStorage(state.todos)
      if (saved) {
        dirtyRef.current = false
      }
      // Si saved es false, dirtyRef.current se queda en true
      // para que un próximo llamado a addTodo/toggleTodo/removeIntente guardar nuevamente
    }
  }, [state.todos])

  const [filter, setFilter] = useState<Filter>('all')
  // Filtro independiente de categoría: 'all' significa todas las categorías
  const [categoryFilter, setCategoryFilter] = useState<Category | 'all'>( 'all' )
  // Búsqueda por texto (vacía = sin filtro)
  const [searchQuery, setSearchQuery] = useState<string>('')
  // Ordenamiento de la lista visible
  const [sortMode, setSortMode] = useState<SortMode>('original')

  // Add todo: marca hay cambios sin guardar y actualiza la lista
  const addTodo = useCallback((text: string, priority: Priority = null, deadline: string | null = null, deadlineHour: string | null = null, category: Category = null) => {
    if (!text.trim()) return
    if (priority !== null && priority !== 'low' && priority !== 'medium' && priority !== 'high') return
    if (!isValidDeadline(deadline)) return
    if (deadline === null && deadlineHour !== null) return
    if (!isValidDeadlineHour(deadlineHour)) return
    if (!isValidCategory(category)) return
    const newTodo: Todo = {
      id: crypto.randomUUID(),
      text: text.trim(),
      completed: false,
      createdAt: Date.now(),
      priority,
      deadline,
      deadlineHour,
      category,
    }
    setState(prev => ({
      ...prev,
      todos: [newTodo, ...prev.todos],
    }))
    dirtyRef.current = true
  }, [])

  // Toggle todo: marca hay cambios sin guardar y actualiza la lista
  // Solo marca cambio si el ID existe en el estado actual
  // No marques cambios cuando se recibe un identificador inexistente
  // Patrones de uso seguro: consulta state antes de setState, sin variables externas
  const toggleTodo = useCallback((id: string) => {
    // 1. Comprueba si el ID existe ANTES de llamar a setState
    const todoExists = state.todos.some((t: Todo) => t.id === id)
    if (!todoExists) {
      // ID no encontrado: retorna inmediatamente, no hay estado ni dirty
      return
    }
    // 3. Si existe, establece dirtyRef.current = true
    dirtyRef.current = true
    // 4. Después llama a setState con un actualizador funcional puro
    setState(prev => ({
      ...prev,
      todos: prev.todos.map((t: Todo) => (t.id === id ? { ...t, completed: !t.completed } : t)),
    }))
  }, [state.todos])

  // Remove todo: marca hay cambios sin guardar y actualiza la lista
  // Solo marca cambio si el ID existe en el estado actual
  // No marques cambios cuando se recibe un identificador inexistente
  // Patrones de uso seguro: consulta state antes de setState, sin variables externas
  const removeTodo = useCallback((id: string) => {
    // 1. Comprueba si el ID existe ANTES de llamar a setState
    const todoExists = state.todos.some((t: Todo) => t.id === id)
    if (!todoExists) {
      // ID no encontrado: retorna inmediatamente, no hay estado ni dirty
      return
    }
    // 3. Si existe, establece dirtyRef.current = true
    dirtyRef.current = true
    // 4. Después llama a setState con un actualizador funcional puro
    setState(prev => ({
      ...prev,
      todos: prev.todos.filter((t: Todo) => t.id !== id),
    }))
  }, [state.todos])

  // Update todo: marca cambios sin guardar y actualiza la lista
  // Valida el ID (debe existir) y el texto (no puede estar vacío o solo espacios)
  // Aplica trim() al texto y conserva id, completed y createdAt
  // Patrones de uso seguro: consulta state antes de setState, sin variables externas
  const updateTodo = useCallback((id: string, text: string) => {
    // 1. Comprueba si el ID existe ANTES de llamar a setState
    const todoExists = state.todos.some((t: Todo) => t.id === id)
    if (!todoExists) {
      // ID no encontrado: retorna inmediatamente, no hay estado ni dirty
      return
    }
    // 2. Valida el texto: rechaza vacío o compuesto únicamente por espacios
    const trimmed = text.trim()
    if (!trimmed) {
      // Texto inválido: retorna inmediatamente, sin cambios
      return
    }
    // 3. Si existe y el texto es válido, establece dirtyRef.current = true
    dirtyRef.current = true
    // 4. Actualiza únicamente la propiedad text, conservando el resto de la tarea
    setState(prev => ({
      ...prev,
      todos: prev.todos.map((t: Todo) => (t.id === id ? { ...t, text: trimmed } : t)),
    }))
  }, [state.todos])

  // Save todo: aplica todos los campos editables de una tarea en una sola operación
  // Valida el ID, el texto, la prioridad, la categoría, la fecha y la hora
  // La hora solo puede existir cuando la fecha no es null
  const saveTodo = useCallback((id: string, draft: Todo): boolean => {
    // Normaliza la hora: una tarea antigua sin "deadlineHour" se trata como null
    const deadlineHour = draft.deadlineHour ?? null
    // 1. Comprueba si el ID existe ANTES de llamar a setState
    const todoExists = state.todos.some((t: Todo) => t.id === id)
    if (!todoExists) {
      return false
    }
    // 2. Valida el texto: rechaza vacío o compuesto únicamente por espacios
    const trimmed = draft.text.trim()
    if (!trimmed) return false
    // 3. Valida la prioridad
    if (draft.priority !== null && draft.priority !== 'low' && draft.priority !== 'medium' && draft.priority !== 'high') return false
    // 4. Valida la categoría
    if (!isValidCategory(draft.category)) return false
    // 5. Valida la fecha
    if (!isValidDeadline(draft.deadline)) return false
    // 6. La hora solo puede existir cuando la fecha existe
    if (draft.deadline === null && deadlineHour !== null) return false
    // 7. Valida la hora si existe
    if (!isValidDeadlineHour(deadlineHour)) return false
    // 8. Si todo es válido, actualiza todos los campos de una sola operación
    dirtyRef.current = true
    setState(prev => ({
      ...prev,
      todos: prev.todos.map((t) => (t.id === id ? { ...t, text: trimmed, priority: draft.priority, category: draft.category, deadline: draft.deadline, deadlineHour: deadlineHour } : t)),
    }))
    return true
  }, [state.todos])

  // Set priority: marca cambios sin guardar y actualiza únicamente la propiedad priority
  // Rechaza valores de prioridad inválidos y no hace nada si el ID no existe
  const setTodoPriority = useCallback((id: string, priority: Priority) => {
    // 1. Valida el valor de prioridad
    if (priority !== null && priority !== 'low' && priority !== 'medium' && priority !== 'high') {
      // Prioridad inválida: retorna inmediatamente, sin cambios
      return
    }
    // 2. Comprueba si el ID existe ANTES de llamar a setState
    const todoExists = state.todos.some((t: Todo) => t.id === id)
    if (!todoExists) {
      // ID no encontrado: retorna inmediatamente, no hay estado ni dirty
      return
    }
    // 3. Si existe y la prioridad es válida, establece dirtyRef.current = true
    dirtyRef.current = true
    // 4. Actualiza únicamente la propiedad priority, conservando el resto de la tarea
    setState(prev => ({
      ...prev,
      todos: prev.todos.map((t) => (t.id === id ? { ...t, priority } : t)),
    }))
  }, [state.todos])

  // Set deadline: marca cambios sin guardar y actualiza únicamente la propiedad deadline
  // Rechaza valores de deadline inválidos y no hace nada si el ID no existe
  const setDeadline = useCallback((id: string, deadline: string | null) => {
    // 1. Valida el deadline
    if (!isValidDeadline(deadline)) {
      // Deadline inválida: retorna inmediatamente, sin cambios
      return
    }
    // 2. Comprueba si el ID existe ANTES de llamar a setState
    const todoExists = state.todos.some((t: Todo) => t.id === id)
    if (!todoExists) {
      // ID no encontrado: retorna inmediatamente, no hay estado ni dirty
      return
    }
    // 3. Si existe y el deadline es válido, establece dirtyRef.current = true
    dirtyRef.current = true
    // 4. Actualiza únicamente la propiedad deadline, conservando el resto de la tarea
    setState(prev => ({
      ...prev,
      todos: prev.todos.map((t) => (t.id === id ? { ...t, deadline, deadlineHour: deadline === null ? null : (t.deadlineHour ?? null) } : t)),
    }))
  }, [state.todos])

  // Set deadlineHour: marca cambios sin guardar y actualiza únicamente la propiedad deadlineHour
  // Rechaza valores de deadlineHour inválidos y no hace nada si el ID no existe
  const setDeadlineHour = useCallback((id: string, deadlineHour: string | null) => {
    // 1. Valida el deadlineHour
    if (!isValidDeadlineHour(deadlineHour)) {
      // deadlineHour inválida: retorna inmediatamente, sin cambios
      return
    }
    // 2. Comprueba si el ID existe y tiene fecha límite
    const todo = state.todos.find((t: Todo) => t.id === id)
    if (!todo || todo.deadline === null) {
      // ID no encontrado o sin fecha límite: retorna inmediatamente
      return
    }
    // 3. Si existe y el deadlineHour es válido, establece dirtyRef.current = true
    dirtyRef.current = true
    // 4. Actualiza únicamente la propiedad deadlineHour, conservando el resto de la tarea
    setState(prev => ({
      ...prev,
      todos: prev.todos.map((t) => (t.id === id ? { ...t, deadlineHour } : t)),
    }))
  }, [state.todos])

  // Set category: marca cambios sin guardar y actualiza únicamente la propiedad category
  // Rechaza valores de category inválidos y no hace nada si el ID no existe
  const setCategory = useCallback((id: string, category: Category) => {
    // 1. Valida el category
    if (!isValidCategory(category)) {
      // Category inválida: retorna inmediatamente, sin cambios
      return
    }
    // 2. Comprueba si el ID existe ANTES de llamar a setState
    const todoExists = state.todos.some((t: Todo) => t.id === id)
    if (!todoExists) {
      // ID no encontrado: retorna inmediatamente, no hay estado ni dirty
      return
    }
    // 3. Si existe y el category es válido, establece dirtyRef.current = true
    dirtyRef.current = true
    // 4. Actualiza únicamente la propiedad category, conservando el resto de la tarea
    setState(prev => ({
      ...prev,
      todos: prev.todos.map((t) => (t.id === id ? { ...t, category } : t)),
    }))
  }, [state.todos])

  // Memoized visibleTodos basado en el estado actual
  // Combina el filtro de estado (filter) con el filtro de categoría (categoryFilter) mediante AND
  const visibleTodos = useMemo(() => {
    // 1. Búsqueda por texto (coincidencia parcial, sin distinguir mayúsculas)
    let list: Todo[]
    const query = searchQuery.trim()
    if (query !== '') {
      const q = query.toLowerCase()
      list = state.todos.filter((t: Todo) => t.text.toLowerCase().includes(q))
    } else {
      list = state.todos
    }
    // 2. Filtro de estado
    switch (filter) {
      case 'active': list = list.filter((t: Todo) => !t.completed); break
      case 'completed': list = list.filter((t: Todo) => t.completed); break
      default: break
    }
    // 3. Filtro de categoría
    if (categoryFilter !== 'all') {
      list = list.filter((t: Todo) => t.category === categoryFilter)
    }
    // 4. Ordenamiento (copia antes de ordenar; nunca mutar state.todos)
    if (sortMode !== 'original') {
      const sorted = [...list]
      switch (sortMode) {
        case 'recent':
          sorted.sort((a: Todo, b: Todo) => b.createdAt - a.createdAt)
          break
        case 'oldest':
          sorted.sort((a: Todo, b: Todo) => a.createdAt - b.createdAt)
          break
        case 'deadline_asc':
          sorted.sort((a: Todo, b: Todo) => compareDeadline(a, b))
          break
        case 'deadline_desc':
          sorted.sort((a: Todo, b: Todo) => compareDeadlineDesc(a, b))
          break
        case 'priority':
          sorted.sort(priorityCompare)
          break
        default:
          break
      }
      list = sorted
    }
    return list
  }, [filter, categoryFilter, searchQuery, sortMode, state.todos])

  // Contador de tareas pendientes (independiente del filtro activo)
  const pendingCount = state.todos.filter((t: Todo) => !t.completed).length

  return {
    todos: state.todos,
    filter,
    pendingCount,
    setFilter,
    addTodo,
    toggleTodo,
    removeTodo,
    setTodoPriority,
    setDeadline,
    setDeadlineHour,
    setCategory,
    updateTodo,
    saveTodo,
    visibleTodos,
    categoryFilter,
    setCategoryFilter,
    searchQuery,
    setSearchQuery,
    sortMode,
    setSortMode,
    storageStatus: state.storageStatus,
  }
}