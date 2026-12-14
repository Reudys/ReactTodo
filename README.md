# React Todo List

Una aplicación de lista de tareas construida con React, TypeScript y Vite. Las tareas se gestionan mediante el hook `useTodos` y se persisten en localStorage para mantenerlas entre recargas del navegador.

## Características

- **Gestión de tareas (CRUD)**: Crear, completar, reactivar y eliminar tareas
- **Validación de almacenamiento**: Estados de localStorage (empty, valid, invalid, unavailable)
- **Filtrado de tareas**: Filtros all, active y completed mediante `setFilter`
- **Persistencia automática**: Guardado con versionado v1 y recuperación automática
- **Manejo de errores**: La aplicación continúa en memoria si falla localStorage
- **19 tests automatizados**: Cobertura completa del hook `useTodos`

## Tecnologías

- **React 19.3.1** - Biblioteca de interfaz de usuario
- **TypeScript** - Tipado estático para un código más seguro
- **Vite 8.4.0** - Herramienta de build y servidor de desarrollo
- **Vitest 5.1.2** - Entorno de pruebas
- **React Testing Library** - Pruebas de componentes y hooks
- **ESLint** - Linting y calidad de código

## Persistencia con localStorage

La aplicación guarda las tareas en `localStorage` usando la clave `todos-v1` con versión `1`.

- Cuando localStorage está disponible, las tareas persisten entre recargas del navegador
- Si localStorage falla o está desactivado, la aplicación continúa funcionando en memoria temporal
- Los datos se validan al cargar: estructura versionada, tipo de datos y validez de cada tarea
- Estados posibles: `empty` (sin datos), `valid` (datos correctos), `invalid` (estructura incorrecta), `unavailable` (localStorage no accesible)
- El versionado permite compatibilidad futura y detección de estructuras antiguas

## Scripts Disponibles

| Comando | Descripción |
|---------|-------------|
| `npm run dev` | Inicia el servidor de desarrollo Vite en `localhost:5173` |
| `npm test` | Ejecuta los 19 tests automatizados con Vitest |
| `npm run build` | Construye la aplicación para producción con Vite y TypeScript |
| `npm run lint` | Ejecuta ESLint para revisar el código en busca de problemas |
| `npm run preview` | Previsualiza el build de producción en `localhost:4173` |

## Estructura del Proyecto

```
src/
  hooks/
    useTodos.ts        # Hook principal de gestión de tareas (ETAPAS 1-4)
    useTodos.test.ts   # 19 tests automatizados (ETAPA 5)
  App.tsx             # Componente principal
  App.css             # Estilos
vitest.config.ts      # Configuración de Vitest
package.json          # Dependencias y scripts
.gitignore            # Archivos excluidos del repositorio

public/
  index.html          # Plantilla HTML raíz

package.json          # Dependencias y scripts del proyecto
package-lock.json     # Bloqueo exacto de versiones
tsconfig.app.json     # Configuración TypeScript aplicación
tsconfig.json         # Configuración TypeScript base
tsconfig.node.json    # Configuración TypeScript Node
vite.config.ts        # Configuración de Vite

## Pruebas Automatizadas

El proyecto incluye 19 tests automatizados independientes distribuidos en 5 grupos:

### A. Inicialización y validación (6 tests)
- A1: Almacenamiento vacío → `storageStatus === 'empty'`
- A2: Estructura versionada válida → `storageStatus === 'valid'`
- A3: JSON corrupto → `storageStatus === 'invalid'`
- A4: Estructura incorrecta → `storageStatus === 'invalid'`
- A5: Versión incompatible → `storageStatus === 'invalid'`
- A6: Array sin versión → `storageStatus === 'invalid'` y `todos.length === 0`

### B. Operaciones CRUD (5 tests)
- B1: Crear tarea → `todos.length === 1` y texto correcto
- B2: Completar tarea → `todos[0].completed === true`
- B3: Reactivar tarea → `todos[0].completed === false`
- B4: Toggle ID inexistente → estado sin cambios
- B5: Eliminar ID inexistente → estado sin cambios

### C. Filtros y contador (4 tests)
- C1: Mostrar todas las tareas → `visibleTodos.length`
- C2: pendingCount → cuenta tareas sin completar
- C3: Filtro active → `setFilter('active')`, muestra solo pendientes
- C4: Filtro completed → `setFilter('completed')`, muestra solo completadas

### D. Persistencia (2 tests)
- D1: Guardar con versión 1 → datos versionados en localStorage
- D2: Recuperar después de desmontar/montar → datos recuperados

### E. Manejo de errores (2 tests)
- E1: Error en getItem → `storageStatus === 'unavailable'`
- E2: Error en setItem → tarea en memoria, escritura fallida

Todas las pruebas obtienen IDs reales de `result.current.todos`, no utilizan IDs inventados como '2' o '3'. No agrupan múltiples operaciones en un mismo test y no anidan llamadas `act()`.

## Licencia

MIT
