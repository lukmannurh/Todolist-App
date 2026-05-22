/**
 * app.js — Controller: event handlers & orchestration
 * Menghubungkan Model (store.js), View (renderer.js), dan Service (todoService.js).
 *
 * Di browser, semua fungsi dari store.js, todoService.js, dan renderer.js
 * tersedia sebagai global (dimuat via <script> tags di index.html).
 *
 * Untuk Jest tests, modul ini diekspor secara kondisional di bagian bawah.
 */

/** @type {import('./store').AppState|null} */
let state = null;

/**
 * Render ulang seluruh UI berdasarkan state saat ini.
 * Menampilkan todo list yang sudah difilter dan diurutkan, ringkasan, dan filter.
 */
function renderUI() {
  const sorted = sortByCreatedAt(state.todos);
  const filtered = filterTodos(sorted, state.filter);
  const activeCount = countActive(state.todos);

  renderTodoList(filtered, state.filter);
  renderSummary(activeCount);
  renderFilters(state.filter);
}

/**
 * Handler: tambah todo baru.
 * Validasi judul, buat todo, update state, simpan ke localStorage, render ulang.
 *
 * @param {string} title - Judul todo dari input field
 */
function handleAddTodo(title) {
  clearValidationMessage();

  const validation = validateTitle(title);
  if (!validation.valid) {
    showValidationMessage(validation.error);
    return;
  }

  const todo = createTodo(title);
  state = addTodo(state, todo);
  save(state);

  // Kosongkan input field
  const inputEl = document.getElementById('todo-input');
  if (inputEl) inputEl.value = '';

  renderUI();
}

/**
 * Handler: toggle status todo (selesai / belum selesai).
 *
 * @param {string} id - ID todo yang akan di-toggle
 */
function handleToggleTodo(id) {
  const todo = state.todos.find(function (t) { return t.id === id; });
  if (!todo) {
    console.warn('[TodoApp] handleToggleTodo: todo tidak ditemukan, id =', id);
    return;
  }
  const toggled = toggleTodo(todo);
  state = updateTodo(state, toggled);
  save(state);
  renderUI();
}

/**
 * Handler: hapus todo dari daftar.
 *
 * @param {string} id - ID todo yang akan dihapus
 */
function handleDeleteTodo(id) {
  state = removeTodo(state, id);
  save(state);
  renderUI();
}

/**
 * Handler: mulai mode edit pada todo.
 * Re-render item todo dalam mode edit.
 *
 * @param {string} id - ID todo yang akan diedit
 */
function handleStartEdit(id) {
  const todo = state.todos.find(function (t) { return t.id === id; });
  if (!todo) {
    console.warn('[TodoApp] handleStartEdit: todo tidak ditemukan, id =', id);
    return;
  }

  const todoListEl = document.getElementById('todo-list');
  const itemEl = todoListEl ? todoListEl.querySelector('[data-id="' + id + '"]') : null;
  if (!itemEl) return;

  const editItemEl = renderTodoItem(todo, true);
  todoListEl.replaceChild(editItemEl, itemEl);

  // Fokus ke input edit dan pilih semua teks
  const editInput = editItemEl.querySelector('.todo-edit-input');
  if (editInput) {
    editInput.focus();
    editInput.select();
  }
}

/**
 * Handler: simpan perubahan edit todo.
 *
 * @param {string} id - ID todo yang diedit
 * @param {string} newTitle - Judul baru
 */
function handleSaveEdit(id, newTitle) {
  const todo = state.todos.find(function (t) { return t.id === id; });
  if (!todo) {
    console.warn('[TodoApp] handleSaveEdit: todo tidak ditemukan, id =', id);
    return;
  }

  const result = updateTodoTitle(todo, newTitle);
  if (result.error) {
    // Tampilkan pesan validasi di dalam item edit
    const todoListEl = document.getElementById('todo-list');
    const itemEl = todoListEl ? todoListEl.querySelector('[data-id="' + id + '"]') : null;
    if (itemEl) {
      let errMsg = itemEl.querySelector('.edit-validation-message');
      if (!errMsg) {
        errMsg = document.createElement('p');
        errMsg.className = 'edit-validation-message validation-message';
        itemEl.appendChild(errMsg);
      }
      errMsg.textContent = result.error;
      errMsg.hidden = false;
    }
    return;
  }

  state = updateTodo(state, result);
  save(state);
  renderUI();
}

/**
 * Handler: batalkan mode edit, kembali ke tampilan normal.
 *
 * @param {string} id - ID todo yang sedang diedit
 */
function handleCancelEdit(id) {
  const todo = state.todos.find(function (t) { return t.id === id; });
  if (!todo) return;

  const todoListEl = document.getElementById('todo-list');
  const itemEl = todoListEl ? todoListEl.querySelector('[data-id="' + id + '"]') : null;
  if (!itemEl) return;

  const normalItemEl = renderTodoItem(todo, false);
  todoListEl.replaceChild(normalItemEl, itemEl);
}

/**
 * Handler: ganti filter aktif.
 *
 * @param {import('./todoService').FilterType} filter
 */
function handleFilterChange(filter) {
  state = setFilter(state, filter);
  save(state);
  renderUI();
}

/**
 * Pasang semua event listeners ke elemen DOM.
 * Menggunakan event delegation untuk todo list agar efisien.
 */
function attachEventListeners() {
  // Tombol tambah
  const addBtn = document.getElementById('add-btn');
  if (addBtn) {
    addBtn.addEventListener('click', function () {
      const inputEl = document.getElementById('todo-input');
      if (inputEl) handleAddTodo(inputEl.value);
    });
  }

  // Input field — Enter key untuk tambah todo
  const todoInput = document.getElementById('todo-input');
  if (todoInput) {
    todoInput.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') {
        handleAddTodo(todoInput.value);
      }
    });
    // Hapus pesan validasi saat pengguna mulai mengetik
    todoInput.addEventListener('input', function () {
      clearValidationMessage();
    });
  }

  // Event delegation pada todo list untuk toggle, edit, hapus, simpan, batal
  const todoListEl = document.getElementById('todo-list');
  if (todoListEl) {
    todoListEl.addEventListener('click', function (e) {
      const target = e.target;
      const id = target.getAttribute('data-id');

      if (target.classList.contains('todo-checkbox')) {
        handleToggleTodo(id);
      } else if (target.classList.contains('btn-edit')) {
        handleStartEdit(id);
      } else if (target.classList.contains('btn-delete')) {
        handleDeleteTodo(id);
      } else if (target.classList.contains('btn-save')) {
        const itemEl = todoListEl.querySelector('[data-id="' + id + '"].editing');
        const editInput = itemEl ? itemEl.querySelector('.todo-edit-input') : null;
        if (editInput) handleSaveEdit(id, editInput.value);
      } else if (target.classList.contains('btn-cancel')) {
        handleCancelEdit(id);
      }
    });

    // Enter/Escape key saat mode edit
    todoListEl.addEventListener('keydown', function (e) {
      const target = e.target;
      if (!target.classList.contains('todo-edit-input')) return;

      const id = target.getAttribute('data-id');
      if (e.key === 'Enter') {
        handleSaveEdit(id, target.value);
      } else if (e.key === 'Escape') {
        handleCancelEdit(id);
      }
    });
  }

  // Tombol filter
  const filterBtns = document.querySelectorAll('.btn-filter');
  filterBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      const filter = btn.getAttribute('data-filter');
      if (filter) handleFilterChange(filter);
    });
  });
}

/**
 * Inisialisasi aplikasi:
 * 1. Load state dari localStorage (atau buat state kosong)
 * 2. Render UI awal
 * 3. Pasang semua event listeners
 *
 * Catatan: store.js juga mengekspor fungsi bernama `init`, namun di browser
 * app.js dimuat terakhir sehingga fungsi `init` di sini menimpa global dari store.js.
 * Untuk inisialisasi state, kita gunakan `load()` dan `save()` langsung dari store.js
 * (keduanya tidak konflik nama).
 */
function init() {
  // Gunakan load() dari store.js (global di browser, atau di-inject saat testing)
  const loaded = load();
  state = loaded !== null ? loaded : { todos: [], filter: 'all' };
  renderUI();
  attachEventListeners();
}

// Jalankan init() saat DOM siap (hanya di browser)
if (typeof document !== 'undefined' && typeof module === 'undefined') {
  document.addEventListener('DOMContentLoaded', function () {
    init();
  });
}

// Ekspor kondisional untuk Jest tests
if (typeof module !== 'undefined') {
  module.exports = {
    init,
    handleAddTodo,
    handleToggleTodo,
    handleDeleteTodo,
    handleStartEdit,
    handleSaveEdit,
    handleCancelEdit,
    handleFilterChange,
    renderUI,
    // Expose state getter untuk testing
    getState: function () { return state; },
    setState: function (s) { state = s; },
  };
}
