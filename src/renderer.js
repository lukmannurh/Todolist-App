/**
 * renderer.js — View: fungsi render DOM
 * Semua manipulasi DOM dilakukan di sini.
 *
 * Catatan kompatibilitas:
 * - File ini dijalankan di browser (tanpa require/import untuk DOM)
 * - Untuk Jest (testEnvironment: 'node'), test harus menyiapkan DOM environment sendiri
 *   menggunakan jsdom atau mock manual sebelum memanggil fungsi-fungsi ini.
 */

/**
 * Render satu todo item sebagai elemen <li>.
 *
 * Mode normal (isEditing = false):
 * <li class="todo-item [completed]" data-id="...">
 *   <input type="checkbox" class="todo-checkbox" [checked] />
 *   <span class="todo-title [completed]">...</span>
 *   <div class="todo-actions">
 *     <button class="btn btn-edit" data-id="...">Edit</button>
 *     <button class="btn btn-delete" data-id="...">Hapus</button>
 *   </div>
 * </li>
 *
 * Mode edit (isEditing = true):
 * <li class="todo-item editing [completed]" data-id="...">
 *   <input type="checkbox" class="todo-checkbox" [checked] hidden />
 *   <span class="todo-title [completed]" hidden>...</span>
 *   <input type="text" class="todo-edit-input" data-id="..." value="..." />
 *   <div class="todo-actions" hidden>...</div>
 *   <button class="btn btn-save" data-id="...">Simpan</button>
 *   <button class="btn btn-cancel" data-id="...">Batal</button>
 * </li>
 *
 * @param {import('./todoService').TodoItem} todo
 * @param {boolean} [isEditing=false] - Apakah item sedang dalam mode edit
 * @returns {HTMLElement}
 */
function renderTodoItem(todo, isEditing) {
  if (isEditing === undefined) isEditing = false;

  const li = document.createElement('li');
  li.className = 'todo-item' + (todo.completed ? ' completed' : '') + (isEditing ? ' editing' : '');
  li.setAttribute('data-id', todo.id);

  // Checkbox
  const checkbox = document.createElement('input');
  checkbox.type = 'checkbox';
  checkbox.className = 'todo-checkbox';
  checkbox.checked = todo.completed;
  checkbox.setAttribute('data-id', todo.id);
  checkbox.setAttribute('aria-label', 'Tandai selesai: ' + todo.title);
  if (isEditing) checkbox.hidden = true;

  // Judul todo (strikethrough via CSS class 'completed')
  const titleSpan = document.createElement('span');
  titleSpan.className = 'todo-title' + (todo.completed ? ' completed' : '');
  titleSpan.textContent = todo.title;
  if (isEditing) titleSpan.hidden = true;

  // Tombol aksi
  const actionsDiv = document.createElement('div');
  actionsDiv.className = 'todo-actions';

  const editBtn = document.createElement('button');
  editBtn.className = 'btn btn-edit';
  editBtn.setAttribute('data-id', todo.id);
  editBtn.textContent = 'Edit';
  editBtn.setAttribute('aria-label', 'Edit: ' + todo.title);

  const deleteBtn = document.createElement('button');
  deleteBtn.className = 'btn btn-delete';
  deleteBtn.setAttribute('data-id', todo.id);
  deleteBtn.textContent = 'Hapus';
  deleteBtn.setAttribute('aria-label', 'Hapus: ' + todo.title);

  actionsDiv.appendChild(editBtn);
  actionsDiv.appendChild(deleteBtn);
  if (isEditing) actionsDiv.hidden = true;

  li.appendChild(checkbox);
  li.appendChild(titleSpan);
  li.appendChild(actionsDiv);

  if (isEditing) {
    // Input field untuk edit
    const editInput = document.createElement('input');
    editInput.type = 'text';
    editInput.className = 'todo-edit-input';
    editInput.setAttribute('data-id', todo.id);
    editInput.value = todo.title;
    editInput.setAttribute('maxlength', '50');
    editInput.setAttribute('aria-label', 'Edit judul: ' + todo.title);

    // Tombol Simpan
    const saveBtn = document.createElement('button');
    saveBtn.className = 'btn btn-save';
    saveBtn.setAttribute('data-id', todo.id);
    saveBtn.textContent = 'Simpan';

    // Tombol Batal
    const cancelBtn = document.createElement('button');
    cancelBtn.className = 'btn btn-cancel';
    cancelBtn.setAttribute('data-id', todo.id);
    cancelBtn.textContent = 'Batal';

    li.appendChild(editInput);
    li.appendChild(saveBtn);
    li.appendChild(cancelBtn);
  }

  return li;
}

/**
 * Render seluruh daftar todo ke DOM.
 * Jika array todos kosong setelah filter, tampilkan empty state.
 * Sebaliknya, render setiap todo menggunakan renderTodoItem.
 *
 * @param {import('./todoService').TodoItem[]} todos - Array todo yang sudah difilter
 * @param {import('./todoService').FilterType} filter - Filter aktif saat ini
 */
function renderTodoList(todos, filter) {
  const todoListEl = document.getElementById('todo-list');
  const emptyStateEl = document.getElementById('empty-state');

  // Bersihkan daftar sebelumnya
  todoListEl.innerHTML = '';

  if (todos.length === 0) {
    todoListEl.hidden = true;
    renderEmptyState(filter);
  } else {
    todoListEl.hidden = false;
    if (emptyStateEl) emptyStateEl.hidden = true;

    todos.forEach(function (todo) {
      todoListEl.appendChild(renderTodoItem(todo));
    });
  }
}

/**
 * Tampilkan pesan empty state yang sesuai berdasarkan filter aktif.
 * Pesan berbeda untuk setiap jenis filter.
 *
 * @param {import('./todoService').FilterType} filter
 */
function renderEmptyState(filter) {
  const emptyStateEl = document.getElementById('empty-state');
  const emptyMessageEl = document.getElementById('empty-state-message');

  if (!emptyStateEl || !emptyMessageEl) return;

  const messages = {
    all: 'Belum ada tugas. Tambahkan tugas baru!',
    active: 'Tidak ada tugas yang belum selesai.',
    completed: 'Tidak ada tugas yang sudah selesai.',
  };

  emptyMessageEl.textContent = messages[filter] || messages['all'];
  emptyStateEl.hidden = false;
}

/**
 * Render ringkasan jumlah todo yang belum selesai.
 *
 * @param {number} activeCount - Jumlah todo dengan completed === false
 */
function renderSummary(activeCount) {
  const summaryTextEl = document.getElementById('summary-text');
  if (!summaryTextEl) return;

  if (activeCount === 0) {
    summaryTextEl.textContent = 'Semua tugas telah selesai!';
  } else {
    summaryTextEl.textContent = activeCount + ' tugas belum selesai.';
  }
}

/**
 * Render tombol filter dengan menandai filter aktif.
 *
 * @param {import('./todoService').FilterType} activeFilter
 */
function renderFilters(activeFilter) {
  const filterBtns = document.querySelectorAll('.btn-filter');
  filterBtns.forEach(function (btn) {
    if (btn.getAttribute('data-filter') === activeFilter) {
      btn.classList.add('active');
    } else {
      btn.classList.remove('active');
    }
  });
}

/**
 * Tampilkan pesan validasi inline di bawah input field.
 *
 * @param {string} message - Pesan yang akan ditampilkan
 */
function showValidationMessage(message) {
  const validationEl = document.getElementById('validation-message');
  if (!validationEl) return;
  validationEl.textContent = message;
  validationEl.hidden = false;
}

/**
 * Hapus pesan validasi inline.
 */
function clearValidationMessage() {
  const validationEl = document.getElementById('validation-message');
  if (!validationEl) return;
  validationEl.textContent = '';
  validationEl.hidden = true;
}

module.exports = {
  renderTodoItem,
  renderTodoList,
  renderEmptyState,
  renderSummary,
  renderFilters,
  showValidationMessage,
  clearValidationMessage,
};
