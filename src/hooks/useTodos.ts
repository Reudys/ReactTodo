import { useState, useEffect, useCallback, useMemo, useRef } from 'react'

import type { Todo, Filter } from '../types/todo'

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
  return (
    typeof obj === 'object' &&
    obj !== null &&
    'id' in obj &&
    typeof (obj as { id: unknown }).id === 'string' &&
    'text' in obj &&
    typeof (obj as { text: unknown }).text === 'string' &&
    'completed' in obj &&
    typeof (obj as { completed: unknown }).completed === 'boolean' &&
    'createdAt' in obj &&
    typeof (obj as { createdAt: unknown }).createdAt === 'number'
  )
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

    // Todas las tareas son válidas: devuelve el array original tal como está
    // No filtres, preserves el contenido original tal como está en localStorage
    return { todos: parsed.todos, storageStatus: 'valid' }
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
  addTodo: (text: string) => void
  toggleTodo: (id: string) => void
  removeTodo: (id: string) => void
  visibleTodos: Todo[]
  pendingCount: number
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

  // Add todo: marca hay cambios sin guardar y actualiza la lista
  const addTodo = useCallback((text: string) => {
    if (!text.trim()) return
    const newTodo: Todo = {
      id: crypto.randomUUID(),
      text: text.trim(),
      completed: false,
      createdAt: Date.now(),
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

  // Memoized visibleTodos basado en el estado actual
  const visibleTodos = useMemo(() => {
    switch (filter) {
      case 'all': return state.todos
      case 'active': return state.todos.filter((t: Todo) => !t.completed)
      case 'completed': return state.todos.filter((t: Todo) => t.completed)
      default: return state.todos
    }
  }, [filter, state.todos])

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
    visibleTodos,
    storageStatus: state.storageStatus,
  }
}