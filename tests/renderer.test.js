/**
 * renderer.test.js — Unit tests untuk renderer.js
 *
 * Karena jest.config.js menggunakan testEnvironment: 'node', kita perlu
 * menyiapkan DOM environment secara manual menggunakan mock sederhana.
 * Pendekatan ini mensimulasikan DOM API yang dibutuhkan oleh renderer.js.
 */

'use strict';

// ─── DOM Mock Setup ───────────────────────────────────────────────────────────

/**
 * Buat mock elemen DOM sederhana yang mensimulasikan HTMLElement.
 * Mendukung: className, textContent, hidden, setAttribute, getAttribute,
 * appendChild, innerHTML, querySelectorAll, children.
 */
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
    classList: null, // akan di-set di bawah
  };

  // innerHTML setter: mengosongkan children (simulasi DOM)
  let _innerHTML = '';
  Object.defineProperty(el, 'innerHTML', {
    get() { return _innerHTML; },
    set(val) {
      _innerHTML = val;
      if (val === '') {
        el.children = [];
      }
    },
    enumerable: true,
    configurable: true,
  });

  // classList mock
  el.classList = {
    _classes: new Set(),
    add(cls) {
      this._classes.add(cls);
      el.className = Array.from(this._classes).join(' ');
    },
    remove(cls) {
      this._classes.delete(cls);
      el.className = Array.from(this._classes).join(' ');
    },
    contains(cls) {
      return this._classes.has(cls);
    },
  };

  // Sinkronkan className awal dengan classList
  Object.defineProperty(el, 'className', {
    get() { return Array.from(el.classList._classes).join(' '); },
    set(val) {
      el.classList._classes.clear();
      if (val) {
        val.split(' ').filter(Boolean).forEach(c => el.classList._classes.add(c));
      }
    },
    enumerable: true,
    configurable: true,
  });

  return el;
}

/**
 * Setup global DOM mock sebelum setiap test.
 * Membuat elemen-elemen yang dibutuhkan renderer.js dan menyimpannya
 * di global.document.
 */
function setupDOM() {
  const elements = {
    'todo-list': createMockElement('ul'),
    'empty-state': createMockElement('div'),
    'empty-state-message': createMockElement('p'),
    'summary-text': createMockElement('span'),
    'validation-message': createMockElement('p'),
  };

  // Sembunyikan empty-state secara default
  elements['empty-state'].hidden = true;
  elements['validation-message'].hidden = true;

  // Mock querySelectorAll untuk filter buttons
  const filterButtons = [
    Object.assign(createMockElement('button'), { _attributes: { 'data-filter': 'all' } }),
    Object.assign(createMockElement('button'), { _attributes: { 'data-filter': 'active' } }),
    Object.assign(createMockElement('button'), { _attributes: { 'data-filter': 'completed' } }),
  ];
  filterButtons.forEach(btn => {
    btn.getAttribute = (name) => btn._attributes[name] !== undefined ? btn._attributes[name] : null;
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
      if (selector === '.btn-filter') {
        return filterButtons;
      }
      return [];
    },
  };
}

// ─── Load renderer setelah DOM mock siap ─────────────────────────────────────

// Hapus cache modul agar renderer.js di-load ulang dengan global.document yang baru
beforeEach(() => {
  setupDOM();
  // Hapus cache renderer agar module.exports segar
  jest.resetModules();
});

// Lazy-load renderer di dalam setiap test agar mendapat global.document yang sudah di-setup
function getRenderer() {
  return require('../src/renderer');
}

// ─── Tests: renderTodoItem ────────────────────────────────────────────────────

describe('renderTodoItem()', () => {
  test('menghasilkan elemen li dengan data-id yang benar', () => {
    const { renderTodoItem } = getRenderer();
    const todo = { id: 'abc-123', title: 'Belajar Jest', completed: false, createdAt: 1000 };

    const el = renderTodoItem(todo);

    expect(el.tagName).toBe('LI');
    expect(el.getAttribute('data-id')).toBe('abc-123');
  });

  test('menghasilkan elemen dengan judul yang benar', () => {
    const { renderTodoItem } = getRenderer();
    const todo = { id: 'abc-123', title: 'Belajar Jest', completed: false, createdAt: 1000 };

    const el = renderTodoItem(todo);

    // Cari span judul di children
    const titleSpan = el.children.find(c => c.tagName === 'SPAN');
    expect(titleSpan).toBeDefined();
    expect(titleSpan.textContent).toBe('Belajar Jest');
  });

  test('checkbox tidak dicentang untuk todo yang belum selesai', () => {
    const { renderTodoItem } = getRenderer();
    const todo = { id: 'abc-123', title: 'Tugas aktif', completed: false, createdAt: 1000 };

    const el = renderTodoItem(todo);

    const checkbox = el.children.find(c => c.tagName === 'INPUT');
    expect(checkbox).toBeDefined();
    expect(checkbox.checked).toBe(false);
  });

  test('checkbox dicentang untuk todo yang sudah selesai', () => {
    const { renderTodoItem } = getRenderer();
    const todo = { id: 'xyz-456', title: 'Tugas selesai', completed: true, createdAt: 1000 };

    const el = renderTodoItem(todo);

    const checkbox = el.children.find(c => c.tagName === 'INPUT');
    expect(checkbox.checked).toBe(true);
  });

  test('menampilkan class "completed" pada li untuk todo selesai (Requirements 3.3)', () => {
    const { renderTodoItem } = getRenderer();
    const todo = { id: 'xyz-456', title: 'Tugas selesai', completed: true, createdAt: 1000 };

    const el = renderTodoItem(todo);

    expect(el.classList.contains('completed')).toBe(true);
  });

  test('tidak menampilkan class "completed" pada li untuk todo belum selesai', () => {
    const { renderTodoItem } = getRenderer();
    const todo = { id: 'abc-123', title: 'Tugas aktif', completed: false, createdAt: 1000 };

    const el = renderTodoItem(todo);

    expect(el.classList.contains('completed')).toBe(false);
  });

  test('span judul memiliki class "completed" untuk todo selesai (strikethrough — Requirements 3.3)', () => {
    const { renderTodoItem } = getRenderer();
    const todo = { id: 'xyz-456', title: 'Tugas selesai', completed: true, createdAt: 1000 };

    const el = renderTodoItem(todo);

    const titleSpan = el.children.find(c => c.tagName === 'SPAN');
    expect(titleSpan.classList.contains('completed')).toBe(true);
  });

  test('span judul tidak memiliki class "completed" untuk todo belum selesai', () => {
    const { renderTodoItem } = getRenderer();
    const todo = { id: 'abc-123', title: 'Tugas aktif', completed: false, createdAt: 1000 };

    const el = renderTodoItem(todo);

    const titleSpan = el.children.find(c => c.tagName === 'SPAN');
    expect(titleSpan.classList.contains('completed')).toBe(false);
  });

  test('tombol edit memiliki data-id yang benar', () => {
    const { renderTodoItem } = getRenderer();
    const todo = { id: 'abc-123', title: 'Belajar Jest', completed: false, createdAt: 1000 };

    const el = renderTodoItem(todo);

    // Tombol ada di dalam div actions (children terakhir)
    const actionsDiv = el.children.find(c => c.tagName === 'DIV');
    expect(actionsDiv).toBeDefined();
    const editBtn = actionsDiv.children.find(c => c.textContent === 'Edit');
    expect(editBtn).toBeDefined();
    expect(editBtn.getAttribute('data-id')).toBe('abc-123');
  });

  test('tombol hapus memiliki data-id yang benar', () => {
    const { renderTodoItem } = getRenderer();
    const todo = { id: 'abc-123', title: 'Belajar Jest', completed: false, createdAt: 1000 };

    const el = renderTodoItem(todo);

    const actionsDiv = el.children.find(c => c.tagName === 'DIV');
    const deleteBtn = actionsDiv.children.find(c => c.textContent === 'Hapus');
    expect(deleteBtn).toBeDefined();
    expect(deleteBtn.getAttribute('data-id')).toBe('abc-123');
  });
});

// ─── Tests: renderTodoItem — mode edit ───────────────────────────────────────

describe('renderTodoItem() — mode edit (isEditing = true)', () => {
  test('menampilkan input edit dengan class "todo-edit-input" (Requirements 4.1)', () => {
    const { renderTodoItem } = getRenderer();
    const todo = { id: 'abc-123', title: 'Belajar Jest', completed: false, createdAt: 1000 };

    const el = renderTodoItem(todo, true);

    const editInput = el.children.find(c => c.tagName === 'INPUT' && c.classList.contains('todo-edit-input'));
    expect(editInput).toBeDefined();
  });

  test('input edit diisi dengan judul todo saat ini (Requirements 4.1)', () => {
    const { renderTodoItem } = getRenderer();
    const todo = { id: 'abc-123', title: 'Belajar Jest', completed: false, createdAt: 1000 };

    const el = renderTodoItem(todo, true);

    const editInput = el.children.find(c => c.tagName === 'INPUT' && c.classList.contains('todo-edit-input'));
    expect(editInput.value).toBe('Belajar Jest');
  });

  test('input edit memiliki data-id yang benar', () => {
    const { renderTodoItem } = getRenderer();
    const todo = { id: 'abc-123', title: 'Belajar Jest', completed: false, createdAt: 1000 };

    const el = renderTodoItem(todo, true);

    const editInput = el.children.find(c => c.tagName === 'INPUT' && c.classList.contains('todo-edit-input'));
    expect(editInput.getAttribute('data-id')).toBe('abc-123');
  });

  test('menampilkan tombol Simpan dengan class "btn-save" (Requirements 4.3)', () => {
    const { renderTodoItem } = getRenderer();
    const todo = { id: 'abc-123', title: 'Belajar Jest', completed: false, createdAt: 1000 };

    const el = renderTodoItem(todo, true);

    const saveBtn = el.children.find(c => c.tagName === 'BUTTON' && c.classList.contains('btn-save'));
    expect(saveBtn).toBeDefined();
    expect(saveBtn.textContent).toBe('Simpan');
    expect(saveBtn.getAttribute('data-id')).toBe('abc-123');
  });

  test('menampilkan tombol Batal dengan class "btn-cancel" (Requirements 4.3)', () => {
    const { renderTodoItem } = getRenderer();
    const todo = { id: 'abc-123', title: 'Belajar Jest', completed: false, createdAt: 1000 };

    const el = renderTodoItem(todo, true);

    const cancelBtn = el.children.find(c => c.tagName === 'BUTTON' && c.classList.contains('btn-cancel'));
    expect(cancelBtn).toBeDefined();
    expect(cancelBtn.textContent).toBe('Batal');
    expect(cancelBtn.getAttribute('data-id')).toBe('abc-123');
  });

  test('span judul disembunyikan saat mode edit aktif (Requirements 4.1)', () => {
    const { renderTodoItem } = getRenderer();
    const todo = { id: 'abc-123', title: 'Belajar Jest', completed: false, createdAt: 1000 };

    const el = renderTodoItem(todo, true);

    const titleSpan = el.children.find(c => c.tagName === 'SPAN');
    expect(titleSpan.hidden).toBe(true);
  });

  test('div aksi (Edit/Hapus) disembunyikan saat mode edit aktif (Requirements 4.1)', () => {
    const { renderTodoItem } = getRenderer();
    const todo = { id: 'abc-123', title: 'Belajar Jest', completed: false, createdAt: 1000 };

    const el = renderTodoItem(todo, true);

    const actionsDiv = el.children.find(c => c.tagName === 'DIV');
    expect(actionsDiv.hidden).toBe(true);
  });

  test('li memiliki class "editing" saat mode edit aktif', () => {
    const { renderTodoItem } = getRenderer();
    const todo = { id: 'abc-123', title: 'Belajar Jest', completed: false, createdAt: 1000 };

    const el = renderTodoItem(todo, true);

    expect(el.classList.contains('editing')).toBe(true);
  });

  test('mode normal (isEditing = false) tidak menampilkan input edit', () => {
    const { renderTodoItem } = getRenderer();
    const todo = { id: 'abc-123', title: 'Belajar Jest', completed: false, createdAt: 1000 };

    const el = renderTodoItem(todo, false);

    const editInput = el.children.find(c => c.tagName === 'INPUT' && c.classList.contains('todo-edit-input'));
    expect(editInput).toBeUndefined();
  });

  test('mode normal tidak menampilkan tombol Simpan atau Batal', () => {
    const { renderTodoItem } = getRenderer();
    const todo = { id: 'abc-123', title: 'Belajar Jest', completed: false, createdAt: 1000 };

    const el = renderTodoItem(todo, false);

    const saveBtn = el.children.find(c => c.tagName === 'BUTTON' && c.classList.contains('btn-save'));
    const cancelBtn = el.children.find(c => c.tagName === 'BUTTON' && c.classList.contains('btn-cancel'));
    expect(saveBtn).toBeUndefined();
    expect(cancelBtn).toBeUndefined();
  });

  test('span judul dan div aksi terlihat di mode normal', () => {
    const { renderTodoItem } = getRenderer();
    const todo = { id: 'abc-123', title: 'Belajar Jest', completed: false, createdAt: 1000 };

    const el = renderTodoItem(todo, false);

    const titleSpan = el.children.find(c => c.tagName === 'SPAN');
    const actionsDiv = el.children.find(c => c.tagName === 'DIV');
    expect(titleSpan.hidden).toBe(false);
    expect(actionsDiv.hidden).toBe(false);
  });
});

// ─── Tests: renderEmptyState ──────────────────────────────────────────────────

describe('renderEmptyState()', () => {
  test('menampilkan pesan yang benar untuk filter "all" (Requirements 2.2)', () => {
    const { renderEmptyState } = getRenderer();

    renderEmptyState('all');

    const emptyStateEl = global.document.getElementById('empty-state');
    const emptyMsgEl = global.document.getElementById('empty-state-message');
    expect(emptyStateEl.hidden).toBe(false);
    expect(emptyMsgEl.textContent).toBe('Belum ada tugas. Tambahkan tugas baru!');
  });

  test('menampilkan pesan yang benar untuk filter "active"', () => {
    const { renderEmptyState } = getRenderer();

    renderEmptyState('active');

    const emptyMsgEl = global.document.getElementById('empty-state-message');
    expect(emptyMsgEl.textContent).toBe('Tidak ada tugas yang belum selesai.');
  });

  test('menampilkan pesan yang benar untuk filter "completed"', () => {
    const { renderEmptyState } = getRenderer();

    renderEmptyState('completed');

    const emptyMsgEl = global.document.getElementById('empty-state-message');
    expect(emptyMsgEl.textContent).toBe('Tidak ada tugas yang sudah selesai.');
  });

  test('membuat empty-state menjadi visible (hidden = false)', () => {
    const { renderEmptyState } = getRenderer();

    renderEmptyState('all');

    const emptyStateEl = global.document.getElementById('empty-state');
    expect(emptyStateEl.hidden).toBe(false);
  });
});

// ─── Tests: renderTodoList ────────────────────────────────────────────────────

describe('renderTodoList()', () => {
  test('menampilkan empty state jika array todos kosong (Requirements 2.2)', () => {
    const { renderTodoList } = getRenderer();

    renderTodoList([], 'all');

    const emptyStateEl = global.document.getElementById('empty-state');
    const emptyMsgEl = global.document.getElementById('empty-state-message');
    expect(emptyStateEl.hidden).toBe(false);
    expect(emptyMsgEl.textContent).toBe('Belum ada tugas. Tambahkan tugas baru!');
  });

  test('menyembunyikan empty state jika ada todos', () => {
    const { renderTodoList } = getRenderer();
    const todos = [
      { id: '1', title: 'Todo pertama', completed: false, createdAt: 2000 },
      { id: '2', title: 'Todo kedua', completed: true, createdAt: 1000 },
    ];

    renderTodoList(todos, 'all');

    const emptyStateEl = global.document.getElementById('empty-state');
    expect(emptyStateEl.hidden).toBe(true);
  });

  test('merender semua todo ke dalam todo-list (Requirements 2.1)', () => {
    const { renderTodoList } = getRenderer();
    const todos = [
      { id: '1', title: 'Todo pertama', completed: false, createdAt: 2000 },
      { id: '2', title: 'Todo kedua', completed: true, createdAt: 1000 },
    ];

    renderTodoList(todos, 'all');

    const todoListEl = global.document.getElementById('todo-list');
    expect(todoListEl.children.length).toBe(2);
  });

  test('setiap item yang dirender memiliki data-id yang benar', () => {
    const { renderTodoList } = getRenderer();
    const todos = [
      { id: 'id-aaa', title: 'Todo A', completed: false, createdAt: 2000 },
      { id: 'id-bbb', title: 'Todo B', completed: false, createdAt: 1000 },
    ];

    renderTodoList(todos, 'all');

    const todoListEl = global.document.getElementById('todo-list');
    expect(todoListEl.children[0].getAttribute('data-id')).toBe('id-aaa');
    expect(todoListEl.children[1].getAttribute('data-id')).toBe('id-bbb');
  });

  test('membersihkan daftar sebelumnya sebelum render ulang', () => {
    const { renderTodoList } = getRenderer();
    const todos1 = [{ id: '1', title: 'Lama', completed: false, createdAt: 1000 }];
    const todos2 = [
      { id: '2', title: 'Baru A', completed: false, createdAt: 2000 },
      { id: '3', title: 'Baru B', completed: false, createdAt: 1500 },
    ];

    renderTodoList(todos1, 'all');
    renderTodoList(todos2, 'all');

    const todoListEl = global.document.getElementById('todo-list');
    // innerHTML di-reset, children diisi ulang
    expect(todoListEl.children.length).toBe(2);
  });

  test('menampilkan empty state dengan pesan filter "active" saat todos kosong', () => {
    const { renderTodoList } = getRenderer();

    renderTodoList([], 'active');

    const emptyMsgEl = global.document.getElementById('empty-state-message');
    expect(emptyMsgEl.textContent).toBe('Tidak ada tugas yang belum selesai.');
  });
});

// ─── Tests: renderSummary ─────────────────────────────────────────────────────

describe('renderSummary()', () => {
  test('menampilkan pesan "semua selesai" saat activeCount = 0 (Requirements 8.1)', () => {
    const { renderSummary } = getRenderer();

    renderSummary(0);

    const summaryTextEl = global.document.getElementById('summary-text');
    expect(summaryTextEl.textContent).toBe('Semua tugas telah selesai!');
  });

  test('menampilkan jumlah tugas belum selesai saat activeCount > 0 (Requirements 8.2)', () => {
    const { renderSummary } = getRenderer();

    renderSummary(3);

    const summaryTextEl = global.document.getElementById('summary-text');
    expect(summaryTextEl.textContent).toBe('3 tugas belum selesai.');
  });

  test('menampilkan "1 tugas belum selesai." saat activeCount = 1', () => {
    const { renderSummary } = getRenderer();

    renderSummary(1);

    const summaryTextEl = global.document.getElementById('summary-text');
    expect(summaryTextEl.textContent).toBe('1 tugas belum selesai.');
  });

  test('tidak melempar error jika elemen summary-text tidak ada', () => {
    const { renderSummary } = getRenderer();
    // Hapus elemen summary-text dari DOM mock
    global.document._elements['summary-text'] = null;

    expect(() => renderSummary(0)).not.toThrow();
  });
});

// ─── Tests: renderFilters ─────────────────────────────────────────────────────

describe('renderFilters()', () => {
  test('menandai tombol filter aktif dengan class "active" (Requirements 6.5)', () => {
    const { renderFilters } = getRenderer();

    renderFilters('all');

    const filterBtns = global.document._filterButtons;
    const allBtn = filterBtns.find(b => b.getAttribute('data-filter') === 'all');
    expect(allBtn.classList.contains('active')).toBe(true);
  });

  test('menghapus class "active" dari tombol filter yang tidak aktif', () => {
    const { renderFilters } = getRenderer();

    renderFilters('active');

    const filterBtns = global.document._filterButtons;
    const allBtn = filterBtns.find(b => b.getAttribute('data-filter') === 'all');
    const completedBtn = filterBtns.find(b => b.getAttribute('data-filter') === 'completed');
    expect(allBtn.classList.contains('active')).toBe(false);
    expect(completedBtn.classList.contains('active')).toBe(false);
  });

  test('menandai filter "active" dengan benar', () => {
    const { renderFilters } = getRenderer();

    renderFilters('active');

    const filterBtns = global.document._filterButtons;
    const activeBtn = filterBtns.find(b => b.getAttribute('data-filter') === 'active');
    expect(activeBtn.classList.contains('active')).toBe(true);
  });

  test('menandai filter "completed" dengan benar', () => {
    const { renderFilters } = getRenderer();

    renderFilters('completed');

    const filterBtns = global.document._filterButtons;
    const completedBtn = filterBtns.find(b => b.getAttribute('data-filter') === 'completed');
    expect(completedBtn.classList.contains('active')).toBe(true);
  });

  test('hanya satu tombol yang memiliki class "active" pada satu waktu', () => {
    const { renderFilters } = getRenderer();

    renderFilters('active');

    const filterBtns = global.document._filterButtons;
    const activeBtns = filterBtns.filter(b => b.classList.contains('active'));
    expect(activeBtns.length).toBe(1);
  });

  test('berpindah filter menghapus class "active" dari filter sebelumnya', () => {
    const { renderFilters } = getRenderer();

    renderFilters('all');
    renderFilters('completed');

    const filterBtns = global.document._filterButtons;
    const allBtn = filterBtns.find(b => b.getAttribute('data-filter') === 'all');
    const completedBtn = filterBtns.find(b => b.getAttribute('data-filter') === 'completed');
    expect(allBtn.classList.contains('active')).toBe(false);
    expect(completedBtn.classList.contains('active')).toBe(true);
  });
});
