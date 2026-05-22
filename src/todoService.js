/**
 * todoService.js — Business logic (pure functions, no side effects)
 *
 * @typedef {Object} TodoItem
 * @property {string} id          - UUID unik
 * @property {string} title       - Judul tugas (non-empty, trimmed)
 * @property {boolean} completed  - Status: false = belum selesai, true = selesai
 * @property {number} createdAt   - Unix timestamp (ms)
 *
 * @typedef {'all' | 'active' | 'completed'} FilterType
 */

const MIN_TITLE_LENGTH = 3;
const MAX_TITLE_LENGTH = 50;

/**
 * Validasi judul todo.
 * Urutan pemeriksaan:
 * 1. Kosong / hanya whitespace → error kosong
 * 2. Setelah trim < MIN_TITLE_LENGTH → error terlalu pendek
 * 3. Setelah trim > MAX_TITLE_LENGTH → error terlalu panjang
 * @param {string} title
 * @returns {{ valid: boolean, error?: string }}
 */
function validateTitle(title) {
  if (typeof title !== 'string' || title.trim() === '') {
    return { valid: false, error: 'Judul tugas tidak boleh kosong.' };
  }
  const trimmed = title.trim();
  if (trimmed.length < MIN_TITLE_LENGTH) {
    return { valid: false, error: `Judul tugas minimal ${MIN_TITLE_LENGTH} karakter.` };
  }
  if (trimmed.length > MAX_TITLE_LENGTH) {
    return { valid: false, error: `Judul tugas tidak boleh lebih dari ${MAX_TITLE_LENGTH} karakter.` };
  }
  return { valid: true };
}

/**
 * Membuat todo baru.
 * @param {string} title - Judul todo (akan di-trim)
 * @returns {TodoItem}
 */
function createTodo(title) {
  return {
    id: crypto.randomUUID(),
    title: title.trim(),
    completed: false,
    createdAt: Date.now(),
  };
}

/**
 * Membalik nilai completed pada todo (immutable).
 * @param {TodoItem} todo
 * @returns {TodoItem}
 */
function toggleTodo(todo) {
  return { ...todo, completed: !todo.completed };
}

/**
 * Memperbarui judul todo. Mempertahankan id dan createdAt.
 * @param {TodoItem} todo
 * @param {string} newTitle
 * @returns {TodoItem | { error: string }}
 */
function updateTodoTitle(todo, newTitle) {
  const validation = validateTitle(newTitle);
  if (!validation.valid) {
    return { error: validation.error };
  }
  return { ...todo, title: newTitle.trim() };
}

/**
 * Memfilter todos berdasarkan FilterType.
 * @param {TodoItem[]} todos
 * @param {FilterType} filter
 * @returns {TodoItem[]}
 */
function filterTodos(todos, filter) {
  if (filter === 'active') return todos.filter(t => t.completed === false);
  if (filter === 'completed') return todos.filter(t => t.completed === true);
  return todos; // 'all'
}

/**
 * Menghitung jumlah todo yang belum selesai (completed === false).
 * @param {TodoItem[]} todos
 * @returns {number}
 */
function countActive(todos) {
  return todos.filter(t => t.completed === false).length;
}

/**
 * Mengurutkan todos secara descending berdasarkan createdAt (terbaru di atas).
 * Mengembalikan array baru tanpa mengubah array asli.
 * @param {TodoItem[]} todos
 * @returns {TodoItem[]}
 */
function sortByCreatedAt(todos) {
  return [...todos].sort((a, b) => b.createdAt - a.createdAt);
}

module.exports = { validateTitle, createTodo, toggleTodo, updateTodoTitle, filterTodos, countActive, sortByCreatedAt, MIN_TITLE_LENGTH, MAX_TITLE_LENGTH };
