/**
 * store.js — State management & localStorage persistence
 *
 * @typedef {Object} AppState
 * @property {import('./todoService').TodoItem[]} todos
 * @property {import('./todoService').FilterType} filter
 */

const STORAGE_KEY = 'todolist-app-state';

/** @type {AppState} */
const DEFAULT_STATE = { todos: [], filter: 'all' };

/**
 * Load state from localStorage.
 * Returns null if localStorage is unavailable, empty, or data is corrupt/invalid.
 *
 * @returns {AppState|null}
 */
function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;

    const parsed = JSON.parse(raw);

    // Validate structure: todos must be an Array of todo items,
    // filter must be a known value.
    if (!parsed || !Array.isArray(parsed.todos)) return null;
    const validTodo = (t) =>
      t && typeof t.id === 'string' && typeof t.title === 'string' &&
      typeof t.completed === 'boolean' && typeof t.createdAt === 'number';
    if (!parsed.todos.every(validTodo)) return null;
    if (!['all', 'active', 'completed'].includes(parsed.filter)) {
      parsed.filter = 'all';
    }

    return parsed;
  } catch (e) {
    console.warn('[TodoApp] Gagal memuat data dari localStorage:', e);
    return null;
  }
}

/**
 * Save state to localStorage.
 * Silently handles errors (e.g. storage full, localStorage unavailable).
 *
 * @param {AppState} state
 */
function save(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {
    console.warn('[TodoApp] Gagal menyimpan data ke localStorage:', e);
  }
}

/**
 * Initialize state: load from localStorage or return default empty state.
 *
 * @returns {AppState}
 */
function init() {
  const loaded = load();
  return loaded !== null ? loaded : { ...DEFAULT_STATE };
}

/**
 * Add a todo to state. Returns a new state object (pure function).
 *
 * @param {AppState} state
 * @param {import('./todoService').TodoItem} todo
 * @returns {AppState}
 */
function addTodo(state, todo) {
  return {
    ...state,
    todos: [todo, ...state.todos],
  };
}

/**
 * Remove a todo by id from state. Returns a new state object (pure function).
 *
 * @param {AppState} state
 * @param {string} id
 * @returns {AppState}
 */
function removeTodo(state, id) {
  return {
    ...state,
    todos: state.todos.filter((todo) => todo.id !== id),
  };
}

/**
 * Update a todo in state by matching id. Returns a new state object (pure function).
 * If no todo with the given id is found, state is returned unchanged.
 *
 * @param {AppState} state
 * @param {import('./todoService').TodoItem} updatedTodo
 * @returns {AppState}
 */
function updateTodo(state, updatedTodo) {
  return {
    ...state,
    todos: state.todos.map((todo) =>
      todo.id === updatedTodo.id ? updatedTodo : todo
    ),
  };
}

/**
 * Set the active filter in state. Returns a new state object (pure function).
 *
 * @param {AppState} state
 * @param {import('./todoService').FilterType} filter
 * @returns {AppState}
 */
function setFilter(state, filter) {
  return {
    ...state,
    filter,
  };
}

module.exports = { load, save, init, addTodo, removeTodo, updateTodo, setFilter };
