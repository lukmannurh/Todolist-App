/**
 * store.test.js — Unit & property tests untuk store
 * Task 4.2: Property 5 (Persistensi round-trip) + unit tests
 */

const fc = require('fast-check');
const { load, save, init, addTodo, removeTodo, updateTodo, setFilter } = require('../src/store');

// ─── localStorage mock (jest env = 'node', tidak ada localStorage bawaan) ───
let _storage = {};

beforeEach(() => {
  _storage = {};
  global.localStorage = {
    getItem: (key) => (key in _storage ? _storage[key] : null),
    setItem: (key, value) => { _storage[key] = String(value); },
    removeItem: (key) => { delete _storage[key]; },
    clear: () => { _storage = {}; },
  };
});

// ─── Arbitraries ─────────────────────────────────────────────────────────────

const todoArb = fc.record({
  id: fc.uuid(),
  title: fc.string({ minLength: 3, maxLength: 50 }).filter(s => s.trim().length >= 3),
  completed: fc.boolean(),
  createdAt: fc.integer({ min: 1 }),
});

const filterArb = fc.constantFrom('all', 'active', 'completed');

const appStateArb = fc.record({
  todos: fc.array(todoArb),
  filter: filterArb,
});

// ─── Unit Tests ───────────────────────────────────────────────────────────────

describe('load()', () => {
  test('mengembalikan null jika localStorage kosong', () => {
    expect(load()).toBeNull();
  });

  test('mengembalikan null jika data JSON corrupt', () => {
    localStorage.setItem('todolist-app-state', 'ini-bukan-json{{{');
    expect(load()).toBeNull();
  });

  test('mengembalikan null jika todos bukan array', () => {
    localStorage.setItem('todolist-app-state', JSON.stringify({ todos: 'bukan-array', filter: 'all' }));
    expect(load()).toBeNull();
  });

  test('mengembalikan state yang valid jika data benar', () => {
    const state = { todos: [], filter: 'all' };
    localStorage.setItem('todolist-app-state', JSON.stringify(state));
    expect(load()).toEqual(state);
  });
});

describe('save() + load()', () => {
  test('state yang disimpan dapat dimuat kembali', () => {
    const state = {
      todos: [{ id: 'abc-123', title: 'Belajar Jest', completed: false, createdAt: 1700000000000 }],
      filter: 'active',
    };
    save(state);
    expect(load()).toEqual(state);
  });
});

describe('init()', () => {
  test('mengembalikan state default jika localStorage kosong', () => {
    const state = init();
    expect(state).toEqual({ todos: [], filter: 'all' });
  });

  test('mengembalikan state dari localStorage jika tersedia', () => {
    const stored = { todos: [{ id: 'x', title: 'Test', completed: true, createdAt: 1 }], filter: 'completed' };
    localStorage.setItem('todolist-app-state', JSON.stringify(stored));
    expect(init()).toEqual(stored);
  });
});

describe('addTodo()', () => {
  test('menambahkan todo ke awal daftar', () => {
    const state = { todos: [], filter: 'all' };
    const todo = { id: '1', title: 'Tugas baru', completed: false, createdAt: 1 };
    const newState = addTodo(state, todo);
    expect(newState.todos).toHaveLength(1);
    expect(newState.todos[0]).toEqual(todo);
  });

  test('tidak mengubah state asli (immutable)', () => {
    const state = { todos: [], filter: 'all' };
    const todo = { id: '1', title: 'Tugas', completed: false, createdAt: 1 };
    addTodo(state, todo);
    expect(state.todos).toHaveLength(0);
  });
});

describe('removeTodo()', () => {
  test('menghapus todo berdasarkan id', () => {
    const todo = { id: 'del-1', title: 'Hapus saya', completed: false, createdAt: 1 };
    const state = { todos: [todo], filter: 'all' };
    const newState = removeTodo(state, 'del-1');
    expect(newState.todos).toHaveLength(0);
  });

  test('tidak mengubah state jika id tidak ditemukan', () => {
    const todo = { id: 'keep-1', title: 'Pertahankan', completed: false, createdAt: 1 };
    const state = { todos: [todo], filter: 'all' };
    const newState = removeTodo(state, 'tidak-ada');
    expect(newState.todos).toHaveLength(1);
  });
});

describe('updateTodo()', () => {
  test('memperbarui todo yang cocok berdasarkan id', () => {
    const todo = { id: 'upd-1', title: 'Lama', completed: false, createdAt: 1 };
    const state = { todos: [todo], filter: 'all' };
    const updated = { ...todo, title: 'Baru' };
    const newState = updateTodo(state, updated);
    expect(newState.todos[0].title).toBe('Baru');
  });

  test('tidak mengubah state jika id tidak ditemukan', () => {
    const todo = { id: 'upd-1', title: 'Asli', completed: false, createdAt: 1 };
    const state = { todos: [todo], filter: 'all' };
    const newState = updateTodo(state, { id: 'tidak-ada', title: 'X', completed: true, createdAt: 1 });
    expect(newState.todos[0].title).toBe('Asli');
  });
});

describe('setFilter()', () => {
  test('mengubah filter ke nilai baru', () => {
    const state = { todos: [], filter: 'all' };
    expect(setFilter(state, 'active').filter).toBe('active');
    expect(setFilter(state, 'completed').filter).toBe('completed');
  });

  test('tidak mengubah todos saat filter berubah', () => {
    const todo = { id: '1', title: 'T', completed: false, createdAt: 1 };
    const state = { todos: [todo], filter: 'all' };
    const newState = setFilter(state, 'active');
    expect(newState.todos).toEqual(state.todos);
  });
});

// ─── Property-Based Test ──────────────────────────────────────────────────────

// Feature: todolist-app, Property 5: Persistensi round-trip
describe('Property 5: Persistensi round-trip', () => {
  /**
   * Validates: Requirements 7.1, 7.2
   *
   * For any valid app state, saving to localStorage then loading it back
   * must produce an equivalent state (same todos with same fields, same filter).
   */
  test('save lalu load menghasilkan state yang ekuivalen', () => {
    fc.assert(
      fc.property(appStateArb, (state) => {
        save(state);
        const loaded = load();
        return JSON.stringify(loaded) === JSON.stringify(state);
      }),
      { numRuns: 100 }
    );
  });
});
