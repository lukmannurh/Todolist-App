/**
 * app.test.js — Integration tests untuk app.js (Controller)
 *
 * Menguji alur lengkap: tambah, edit, hapus, toggle, dan filter todo.
 * Karena jest.config.js menggunakan testEnvironment: 'node', semua
 * dependensi (DOM, localStorage, globals dari modul lain) di-inject manual.
 *
 * Requirements: 1.2, 1.3, 4.2, 5.1, 5.2, 6.2, 6.3, 6.4
 */

'use strict';

// ─── localStorage mock ────────────────────────────────────────────────────────

let _storage = {};

function setupLocalStorage() {
  _storage = {};
  global.localStorage = {
    getItem: (key) => (key in _storage ? _storage[key] : null),
    setItem: (key, value) => { _storage[key] = String(value); },
    removeItem: (key) => { delete _storage[key]; },
    clear: () => { _storage = {}; },
  };
}

// ─── DOM mock ─────────────────────────────────────────────────────────────────

function createMockElement(tagName) {
  const el = {
    tagName: tagName.toUpperCase(),
    textContent: '',
    hidden: false,
    checked: false,
    type: '',
    value: '',
    children: [],
    _attributes: {},
    _eventListeners: {},

    setAttribute(name, value) {
      this._attributes[name] = String(value);
    },
    getAttribute(name) {
      return this._attributes[name] !== undefined ? this._attributes[name] : null;
    },
    appendChild(child) {
      this.children.push(child);
      return child;
    },
    replaceChild(newChild, oldChild) {
      const idx = this.children.indexOf(oldChild);
      if (idx !== -1) this.children[idx] = newChild;
    },
    querySelector(selector) {
      // Cari berdasarkan class selector atau attribute selector sederhana
      return findInTree(this, selector);
    },
    querySelectorAll(selector) {
      return findAllInTree(this, selector);
    },
    addEventListener(event, handler) {
      if (!this._eventListeners[event]) this._eventListeners[event] = [];
      this._eventListeners[event].push(handler);
    },
    focus() {},
    select() {},
    classList: null,
  };

  // innerHTML setter
  let _innerHTML = '';
  Object.defineProperty(el, 'innerHTML', {
    get() { return _innerHTML; },
    set(val) {
      _innerHTML = val;
      if (val === '') el.children = [];
    },
    enumerable: true,
    configurable: true,
  });

  // className + classList
  el.classList = {
    _classes: new Set(),
    add(cls) {
      this._classes.add(cls);
    },
    remove(cls) {
      this._classes.delete(cls);
    },
    contains(cls) {
      return this._classes.has(cls);
    },
  };

  Object.defineProperty(el, 'className', {
    get() { return Array.from(el.classList._classes).join(' '); },
    set(val) {
      el.classList._classes.clear();
      if (val) val.split(' ').filter(Boolean).forEach(c => el.classList._classes.add(c));
    },
    enumerable: true,
    configurable: true,
  });

  return el;
}

/**
 * Cari elemen pertama yang cocok dengan selector sederhana di dalam tree.
 * Mendukung: class selector (.cls), attribute selector ([attr="val"]), dan kombinasi.
 */
function matchesSelector(el, selector) {
  // [data-id="val"].editing  atau  .todo-edit-input  atau  [data-id="val"]
  const classMatches = (selector.match(/\.([a-zA-Z0-9_-]+)/g) || [])
    .every(c => el.classList && el.classList.contains(c.slice(1)));
  const attrMatches = (selector.match(/\[([^\]]+)\]/g) || [])
    .every(attr => {
      const m = attr.match(/\[([^=\]]+)(?:="([^"]*)")?\]/);
      if (!m) return false;
      if (m[2] !== undefined) return el.getAttribute(m[1]) === m[2];
      return el.getAttribute(m[1]) !== null;
    });
  return classMatches && attrMatches;
}

function findInTree(root, selector) {
  for (const child of root.children || []) {
    if (matchesSelector(child, selector)) return child;
    const found = findInTree(child, selector);
    if (found) return found;
  }
  return null;
}

function findAllInTree(root, selector) {
  let results = [];
  for (const child of root.children || []) {
    if (matchesSelector(child, selector)) results.push(child);
    results = results.concat(findAllInTree(child, selector));
  }
  return results;
}

function setupDOM() {
  const elements = {
    'todo-list': createMockElement('ul'),
    'empty-state': createMockElement('div'),
    'empty-state-message': createMockElement('p'),
    'summary-text': createMockElement('span'),
    'validation-message': createMockElement('p'),
    'todo-input': createMockElement('input'),
  };

  elements['empty-state'].hidden = true;
  elements['validation-message'].hidden = true;

  const filterButtons = [
    Object.assign(createMockElement('button'), { _attributes: { 'data-filter': 'all' } }),
    Object.assign(createMockElement('button'), { _attributes: { 'data-filter': 'active' } }),
    Object.assign(createMockElement('button'), { _attributes: { 'data-filter': 'completed' } }),
  ];
  filterButtons.forEach(btn => {
    btn.getAttribute = (name) =>
      btn._attributes[name] !== undefined ? btn._attributes[name] : null;
  });

  global.document = {
    _elements: elements,
    _filterButtons: filterButtons,

    createElement(tagName) {
      return createMockElement(tagName);
    },
    getElementById(id) {
      return elements[id] || null;
    },
    querySelectorAll(selector) {
      if (selector === '.btn-filter') return filterButtons;
      return [];
    },
    addEventListener() {},
  };
}

// ─── Inject globals dari modul lain ──────────────────────────────────────────

function injectGlobals() {
  const todoService = require('../src/todoService');
  const store = require('../src/store');
  const renderer = require('../src/renderer');

  // todoService globals
  global.validateTitle = todoService.validateTitle;
  global.createTodo = todoService.createTodo;
  global.toggleTodo = todoService.toggleTodo;
  global.updateTodoTitle = todoService.updateTodoTitle;
  global.filterTodos = todoService.filterTodos;
  global.countActive = todoService.countActive;
  global.sortByCreatedAt = todoService.sortByCreatedAt;

  // store globals
  global.load = store.load;
  global.save = store.save;
  global.addTodo = store.addTodo;
  global.removeTodo = store.removeTodo;
  global.updateTodo = store.updateTodo;
  global.setFilter = store.setFilter;

  // renderer globals
  global.renderTodoList = renderer.renderTodoList;
  global.renderSummary = renderer.renderSummary;
  global.renderFilters = renderer.renderFilters;
  global.showValidationMessage = renderer.showValidationMessage;
  global.clearValidationMessage = renderer.clearValidationMessage;
  global.renderTodoItem = renderer.renderTodoItem;
}

// ─── Setup / Teardown ─────────────────────────────────────────────────────────

beforeEach(() => {
  setupLocalStorage();
  setupDOM();
  jest.resetModules();
  injectGlobals();
});

function getApp() {
  return require('../src/app');
}

// ─── Helper ───────────────────────────────────────────────────────────────────

/** Ambil state saat ini dari app */
function getState() {
  return getApp().getState();
}

// ─── Integration Tests ────────────────────────────────────────────────────────

// ── Alur 1: Tambah todo ───────────────────────────────────────────────────────

describe('handleAddTodo() — alur tambah todo', () => {
  /**
   * Requirements 1.2, 1.3
   * Test alur lengkap: tambah todo → tampil di daftar → tersimpan di localStorage
   */
  test('menambahkan todo valid ke state dan menyimpan ke localStorage (Requirements 1.2, 1.3)', () => {
    const app = getApp();
    app.setState({ todos: [], filter: 'all' });

    app.handleAddTodo('Belajar JavaScript');

    const state = app.getState();
    expect(state.todos).toHaveLength(1);
    expect(state.todos[0].title).toBe('Belajar JavaScript');
    expect(state.todos[0].completed).toBe(false);

    // Verifikasi tersimpan di localStorage
    const saved = JSON.parse(_storage['todolist-app-state']);
    expect(saved.todos).toHaveLength(1);
    expect(saved.todos[0].title).toBe('Belajar JavaScript');
  });

  test('todo baru muncul di daftar (todo-list DOM diperbarui) (Requirements 1.2)', () => {
    const app = getApp();
    app.setState({ todos: [], filter: 'all' });

    app.handleAddTodo('Tugas baru');

    const todoListEl = global.document.getElementById('todo-list');
    expect(todoListEl.children.length).toBe(1);
  });

  test('menambahkan beberapa todo secara berurutan (Requirements 1.2)', () => {
    const app = getApp();
    app.setState({ todos: [], filter: 'all' });

    app.handleAddTodo('Tugas pertama');
    app.handleAddTodo('Tugas kedua');
    app.handleAddTodo('Tugas ketiga');

    const state = app.getState();
    expect(state.todos).toHaveLength(3);
  });

  test('judul todo di-trim sebelum disimpan (Requirements 1.3)', () => {
    const app = getApp();
    app.setState({ todos: [], filter: 'all' });

    app.handleAddTodo('  Judul dengan spasi  ');

    const state = app.getState();
    expect(state.todos[0].title).toBe('Judul dengan spasi');
  });

  test('menolak judul kosong — state tidak berubah, pesan validasi ditampilkan (Requirements 1.4)', () => {
    const app = getApp();
    app.setState({ todos: [], filter: 'all' });

    app.handleAddTodo('');

    const state = app.getState();
    expect(state.todos).toHaveLength(0);

    const validationEl = global.document.getElementById('validation-message');
    expect(validationEl.hidden).toBe(false);
    expect(validationEl.textContent).toBeTruthy();
  });

  test('menolak judul yang hanya berisi spasi — state tidak berubah (Requirements 1.4)', () => {
    const app = getApp();
    app.setState({ todos: [], filter: 'all' });

    app.handleAddTodo('   ');

    const state = app.getState();
    expect(state.todos).toHaveLength(0);
  });

  test('input field dikosongkan setelah todo berhasil ditambahkan', () => {
    const app = getApp();
    app.setState({ todos: [], filter: 'all' });
    global.document.getElementById('todo-input').value = 'Tugas baru';

    app.handleAddTodo('Tugas baru');

    const inputEl = global.document.getElementById('todo-input');
    expect(inputEl.value).toBe('');
  });
});

// ── Alur 2: Toggle todo ───────────────────────────────────────────────────────

describe('handleToggleTodo() — alur toggle status', () => {
  /**
   * Requirements 5.1, 5.2
   * Test alur toggle: status completed berubah dan tersimpan
   */
  test('mengubah status todo dari belum selesai menjadi selesai (Requirements 5.1)', () => {
    const app = getApp();
    const todo = { id: 'todo-1', title: 'Tugas A', completed: false, createdAt: 1000 };
    app.setState({ todos: [todo], filter: 'all' });

    app.handleToggleTodo('todo-1');

    const state = app.getState();
    expect(state.todos[0].completed).toBe(true);
  });

  test('mengubah status todo dari selesai menjadi belum selesai (Requirements 5.2)', () => {
    const app = getApp();
    const todo = { id: 'todo-1', title: 'Tugas A', completed: true, createdAt: 1000 };
    app.setState({ todos: [todo], filter: 'all' });

    app.handleToggleTodo('todo-1');

    const state = app.getState();
    expect(state.todos[0].completed).toBe(false);
  });

  test('menyimpan perubahan toggle ke localStorage', () => {
    const app = getApp();
    const todo = { id: 'todo-1', title: 'Tugas A', completed: false, createdAt: 1000 };
    app.setState({ todos: [todo], filter: 'all' });

    app.handleToggleTodo('todo-1');

    const saved = JSON.parse(_storage['todolist-app-state']);
    expect(saved.todos[0].completed).toBe(true);
  });

  test('tidak mengubah state jika id tidak ditemukan', () => {
    const app = getApp();
    const todo = { id: 'todo-1', title: 'Tugas A', completed: false, createdAt: 1000 };
    app.setState({ todos: [todo], filter: 'all' });

    app.handleToggleTodo('id-tidak-ada');

    const state = app.getState();
    expect(state.todos[0].completed).toBe(false);
  });

  test('toggle dua kali mengembalikan status semula (round-trip)', () => {
    const app = getApp();
    const todo = { id: 'todo-1', title: 'Tugas A', completed: false, createdAt: 1000 };
    app.setState({ todos: [todo], filter: 'all' });

    app.handleToggleTodo('todo-1');
    app.handleToggleTodo('todo-1');

    const state = app.getState();
    expect(state.todos[0].completed).toBe(false);
  });
});

// ── Alur 3: Hapus todo ────────────────────────────────────────────────────────

describe('handleDeleteTodo() — alur hapus todo', () => {
  /**
   * Test alur hapus: todo hilang dari daftar dan localStorage
   */
  test('menghapus todo dari state (Requirements 5.1)', () => {
    const app = getApp();
    const todo = { id: 'todo-del', title: 'Hapus saya', completed: false, createdAt: 1000 };
    app.setState({ todos: [todo], filter: 'all' });

    app.handleDeleteTodo('todo-del');

    const state = app.getState();
    expect(state.todos).toHaveLength(0);
  });

  test('todo yang dihapus tidak ada di daftar DOM', () => {
    const app = getApp();
    const todo = { id: 'todo-del', title: 'Hapus saya', completed: false, createdAt: 1000 };
    app.setState({ todos: [todo], filter: 'all' });

    app.handleDeleteTodo('todo-del');

    const todoListEl = global.document.getElementById('todo-list');
    expect(todoListEl.children.length).toBe(0);
  });

  test('menyimpan state setelah hapus ke localStorage', () => {
    const app = getApp();
    const todo = { id: 'todo-del', title: 'Hapus saya', completed: false, createdAt: 1000 };
    app.setState({ todos: [todo], filter: 'all' });

    app.handleDeleteTodo('todo-del');

    const saved = JSON.parse(_storage['todolist-app-state']);
    expect(saved.todos).toHaveLength(0);
  });

  test('hanya menghapus todo yang ditarget, todo lain tetap ada', () => {
    const app = getApp();
    const todos = [
      { id: 'todo-1', title: 'Pertahankan', completed: false, createdAt: 2000 },
      { id: 'todo-2', title: 'Hapus saya', completed: false, createdAt: 1000 },
    ];
    app.setState({ todos, filter: 'all' });

    app.handleDeleteTodo('todo-2');

    const state = app.getState();
    expect(state.todos).toHaveLength(1);
    expect(state.todos[0].id).toBe('todo-1');
  });
});

// ── Alur 4: Edit todo ─────────────────────────────────────────────────────────

describe('handleSaveEdit() — alur edit todo', () => {
  /**
   * Requirements 4.2
   * Test alur edit: ubah judul → simpan → judul terupdate
   */
  test('memperbarui judul todo di state (Requirements 4.2)', () => {
    const app = getApp();
    const todo = { id: 'todo-edit', title: 'Judul lama', completed: false, createdAt: 1000 };
    app.setState({ todos: [todo], filter: 'all' });

    app.handleSaveEdit('todo-edit', 'Judul baru');

    const state = app.getState();
    expect(state.todos[0].title).toBe('Judul baru');
  });

  test('id dan createdAt todo tidak berubah setelah edit (Requirements 4.2)', () => {
    const app = getApp();
    const todo = { id: 'todo-edit', title: 'Judul lama', completed: false, createdAt: 9999 };
    app.setState({ todos: [todo], filter: 'all' });

    app.handleSaveEdit('todo-edit', 'Judul baru');

    const state = app.getState();
    expect(state.todos[0].id).toBe('todo-edit');
    expect(state.todos[0].createdAt).toBe(9999);
  });

  test('menyimpan perubahan edit ke localStorage', () => {
    const app = getApp();
    const todo = { id: 'todo-edit', title: 'Judul lama', completed: false, createdAt: 1000 };
    app.setState({ todos: [todo], filter: 'all' });

    app.handleSaveEdit('todo-edit', 'Judul baru');

    const saved = JSON.parse(_storage['todolist-app-state']);
    expect(saved.todos[0].title).toBe('Judul baru');
  });

  test('judul baru di-trim sebelum disimpan', () => {
    const app = getApp();
    const todo = { id: 'todo-edit', title: 'Judul lama', completed: false, createdAt: 1000 };
    app.setState({ todos: [todo], filter: 'all' });

    app.handleSaveEdit('todo-edit', '  Judul dengan spasi  ');

    const state = app.getState();
    expect(state.todos[0].title).toBe('Judul dengan spasi');
  });

  test('menolak judul kosong saat edit — state tidak berubah (Requirements 4.4)', () => {
    const app = getApp();
    const todo = { id: 'todo-edit', title: 'Judul lama', completed: false, createdAt: 1000 };
    app.setState({ todos: [todo], filter: 'all' });

    app.handleSaveEdit('todo-edit', '');

    const state = app.getState();
    expect(state.todos[0].title).toBe('Judul lama');
  });

  test('menolak judul hanya spasi saat edit — state tidak berubah', () => {
    const app = getApp();
    const todo = { id: 'todo-edit', title: 'Judul lama', completed: false, createdAt: 1000 };
    app.setState({ todos: [todo], filter: 'all' });

    app.handleSaveEdit('todo-edit', '   ');

    const state = app.getState();
    expect(state.todos[0].title).toBe('Judul lama');
  });

  test('tidak mengubah state jika id tidak ditemukan', () => {
    const app = getApp();
    const todo = { id: 'todo-edit', title: 'Judul lama', completed: false, createdAt: 1000 };
    app.setState({ todos: [todo], filter: 'all' });

    app.handleSaveEdit('id-tidak-ada', 'Judul baru');

    const state = app.getState();
    expect(state.todos[0].title).toBe('Judul lama');
  });
});

// ── Alur 5: Filter todo ───────────────────────────────────────────────────────

describe('handleFilterChange() — alur filter todo', () => {
  /**
   * Requirements 6.2, 6.3, 6.4
   * Test alur filter: pilih filter → hanya todo yang sesuai ditampilkan
   */
  test('mengubah state.filter ke nilai baru (Requirements 6.2)', () => {
    const app = getApp();
    app.setState({ todos: [], filter: 'all' });

    app.handleFilterChange('active');

    const state = app.getState();
    expect(state.filter).toBe('active');
  });

  test('mengubah filter ke "completed" (Requirements 6.3)', () => {
    const app = getApp();
    app.setState({ todos: [], filter: 'all' });

    app.handleFilterChange('completed');

    const state = app.getState();
    expect(state.filter).toBe('completed');
  });

  test('mengubah filter ke "all" (Requirements 6.4)', () => {
    const app = getApp();
    app.setState({ todos: [], filter: 'active' });

    app.handleFilterChange('all');

    const state = app.getState();
    expect(state.filter).toBe('all');
  });

  test('menyimpan perubahan filter ke localStorage', () => {
    const app = getApp();
    app.setState({ todos: [], filter: 'all' });

    app.handleFilterChange('active');

    const saved = JSON.parse(_storage['todolist-app-state']);
    expect(saved.filter).toBe('active');
  });

  test('filter "active" hanya menampilkan todo yang belum selesai di DOM (Requirements 6.2)', () => {
    const app = getApp();
    const todos = [
      { id: 'a', title: 'Belum selesai', completed: false, createdAt: 2000 },
      { id: 'b', title: 'Sudah selesai', completed: true, createdAt: 1000 },
    ];
    app.setState({ todos, filter: 'all' });

    app.handleFilterChange('active');

    const todoListEl = global.document.getElementById('todo-list');
    expect(todoListEl.children.length).toBe(1);
    expect(todoListEl.children[0].getAttribute('data-id')).toBe('a');
  });

  test('filter "completed" hanya menampilkan todo yang sudah selesai di DOM (Requirements 6.3)', () => {
    const app = getApp();
    const todos = [
      { id: 'a', title: 'Belum selesai', completed: false, createdAt: 2000 },
      { id: 'b', title: 'Sudah selesai', completed: true, createdAt: 1000 },
    ];
    app.setState({ todos, filter: 'all' });

    app.handleFilterChange('completed');

    const todoListEl = global.document.getElementById('todo-list');
    expect(todoListEl.children.length).toBe(1);
    expect(todoListEl.children[0].getAttribute('data-id')).toBe('b');
  });

  test('filter "all" menampilkan semua todo di DOM (Requirements 6.4)', () => {
    const app = getApp();
    const todos = [
      { id: 'a', title: 'Belum selesai', completed: false, createdAt: 2000 },
      { id: 'b', title: 'Sudah selesai', completed: true, createdAt: 1000 },
    ];
    app.setState({ todos, filter: 'active' });

    app.handleFilterChange('all');

    const todoListEl = global.document.getElementById('todo-list');
    expect(todoListEl.children.length).toBe(2);
  });
});

// ── Alur 6: init() ────────────────────────────────────────────────────────────

describe('init() — inisialisasi aplikasi', () => {
  test('memuat state dari localStorage jika tersedia', () => {
    const storedState = {
      todos: [{ id: 'x', title: 'Tersimpan', completed: false, createdAt: 1000 }],
      filter: 'all',
    };
    _storage['todolist-app-state'] = JSON.stringify(storedState);

    const app = getApp();
    app.init();

    const state = app.getState();
    expect(state.todos).toHaveLength(1);
    expect(state.todos[0].title).toBe('Tersimpan');
  });

  test('memulai dengan state kosong jika localStorage kosong', () => {
    const app = getApp();
    app.init();

    const state = app.getState();
    expect(state.todos).toHaveLength(0);
    expect(state.filter).toBe('all');
  });
});
