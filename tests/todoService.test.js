/**
 * todoService.test.js — Unit & property tests untuk business logic
 */

const fc = require('fast-check');
const { validateTitle, createTodo, MIN_TITLE_LENGTH, MAX_TITLE_LENGTH } = require('../src/todoService');

// ─── Unit Tests: validateTitle ────────────────────────────────────────────────

describe('validateTitle', () => {
  test('menolak string kosong', () => {
    const result = validateTitle('');
    expect(result.valid).toBe(false);
    expect(result.error).toBeDefined();
  });

  test('menolak string yang hanya berisi spasi', () => {
    const result = validateTitle('   ');
    expect(result.valid).toBe(false);
    expect(result.error).toBeDefined();
  });

  test('menolak string yang hanya berisi tab dan newline', () => {
    const result = validateTitle('\t\n');
    expect(result.valid).toBe(false);
    expect(result.error).toBeDefined();
  });

  // Batas minimum: 3 karakter setelah trim
  test('menolak judul 1 karakter setelah trim', () => {
    const result = validateTitle('a');
    expect(result.valid).toBe(false);
    expect(result.error).toBe('Judul tugas minimal 3 karakter.');
  });

  test('menolak judul 2 karakter setelah trim', () => {
    const result = validateTitle('ab');
    expect(result.valid).toBe(false);
    expect(result.error).toBe('Judul tugas minimal 3 karakter.');
  });

  test('menerima judul tepat 3 karakter setelah trim', () => {
    const result = validateTitle('abc');
    expect(result.valid).toBe(true);
    expect(result.error).toBeUndefined();
  });

  test('menerima judul dengan spasi di awal dan akhir (hasil trim >= 3 karakter)', () => {
    const result = validateTitle('  Belajar  ');
    expect(result.valid).toBe(true);
  });

  test('menolak judul dengan spasi di awal/akhir yang setelah trim < 3 karakter', () => {
    const result = validateTitle('  ab  ');
    expect(result.valid).toBe(false);
    expect(result.error).toBe('Judul tugas minimal 3 karakter.');
  });

  test('menerima judul yang valid (antara 3-50 karakter)', () => {
    const result = validateTitle('Belajar JavaScript');
    expect(result.valid).toBe(true);
    expect(result.error).toBeUndefined();
  });

  // Batas maksimum: 50 karakter setelah trim
  test('menolak judul yang melebihi 50 karakter', () => {
    const longTitle = 'a'.repeat(51);
    const result = validateTitle(longTitle);
    expect(result.valid).toBe(false);
    expect(result.error).toBe('Judul tugas tidak boleh lebih dari 50 karakter.');
  });

  test('menerima judul tepat 50 karakter', () => {
    const maxTitle = 'a'.repeat(50);
    const result = validateTitle(maxTitle);
    expect(result.valid).toBe(true);
  });

  // Urutan pemeriksaan: kosong/whitespace diperiksa sebelum panjang minimum
  test('pesan error kosong muncul sebelum pesan error terlalu pendek', () => {
    const result = validateTitle('');
    expect(result.error).toBe('Judul tugas tidak boleh kosong.');
  });

  test('pesan error whitespace muncul sebelum pesan error terlalu pendek', () => {
    const result = validateTitle('  ');
    expect(result.error).toBe('Judul tugas tidak boleh kosong.');
  });
});

// ─── Property-Based Tests ─────────────────────────────────────────────────────

// Feature: todolist-app, Property 2: Judul whitespace ditolak
test('validateTitle menolak semua string yang hanya berisi whitespace', () => {
  // Validates: Requirements 1.4, 1.5, 4.4
  fc.assert(
    fc.property(
      fc.stringOf(fc.constantFrom(' ', '\t', '\n', '\r'), { minLength: 1 }),
      (whitespaceTitle) => {
        const result = validateTitle(whitespaceTitle);
        return result.valid === false;
      }
    ),
    { numRuns: 100 }
  );
});

// Feature: todolist-app, Property 9: Semua judul valid dalam rentang [MIN, MAX] diterima
test('validateTitle menerima semua judul dengan panjang trim antara MIN_TITLE_LENGTH dan MAX_TITLE_LENGTH', () => {
  fc.assert(
    fc.property(
      fc.string({ minLength: MIN_TITLE_LENGTH, maxLength: MAX_TITLE_LENGTH }).filter(s => s.trim().length >= MIN_TITLE_LENGTH && s.trim().length <= MAX_TITLE_LENGTH),
      (title) => {
        const result = validateTitle(title);
        return result.valid === true;
      }
    ),
    { numRuns: 100 }
  );
});

// Feature: todolist-app, Property 10: Semua judul dengan trim > MAX_TITLE_LENGTH ditolak
test('validateTitle menolak semua judul dengan panjang trim lebih dari MAX_TITLE_LENGTH', () => {
  fc.assert(
    fc.property(
      fc.string({ minLength: MAX_TITLE_LENGTH + 1, maxLength: MAX_TITLE_LENGTH + 100 }).filter(s => s.trim().length > MAX_TITLE_LENGTH),
      (title) => {
        const result = validateTitle(title);
        return result.valid === false;
      }
    ),
    { numRuns: 100 }
  );
});

// ─── Unit Tests: createTodo ───────────────────────────────────────────────────

describe('createTodo', () => {
  test('menghasilkan todo dengan completed = false', () => {
    const todo = createTodo('Belajar testing');
    expect(todo.completed).toBe(false);
  });

  test('menghasilkan todo dengan title yang sudah di-trim', () => {
    const todo = createTodo('  Belajar testing  ');
    expect(todo.title).toBe('Belajar testing');
  });

  test('menghasilkan todo dengan id berupa string UUID', () => {
    const todo = createTodo('Test todo');
    expect(typeof todo.id).toBe('string');
    // UUID v4 format: xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx
    expect(todo.id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
    );
  });

  test('menghasilkan todo dengan createdAt berupa angka positif', () => {
    const before = Date.now();
    const todo = createTodo('Test todo');
    const after = Date.now();
    expect(typeof todo.createdAt).toBe('number');
    expect(todo.createdAt).toBeGreaterThanOrEqual(before);
    expect(todo.createdAt).toBeLessThanOrEqual(after);
  });

  test('setiap todo memiliki id yang unik', () => {
    const todo1 = createTodo('Todo satu');
    const todo2 = createTodo('Todo dua');
    expect(todo1.id).not.toBe(todo2.id);
  });

  test('menghasilkan todo dengan title yang benar', () => {
    const todo = createTodo('Belajar JavaScript');
    expect(todo.title).toBe('Belajar JavaScript');
  });
});

const {
  toggleTodo,
  updateTodoTitle,
  filterTodos,
  countActive,
  sortByCreatedAt,
} = require('../src/todoService');

// ─── Helper: sample todo ──────────────────────────────────────────────────────

function makeTodo(overrides = {}) {
  return {
    id: 'test-id-1',
    title: 'Contoh tugas',
    completed: false,
    createdAt: 1700000000000,
    ...overrides,
  };
}

// ─── Unit Tests: toggleTodo ───────────────────────────────────────────────────

describe('toggleTodo', () => {
  test('membalik completed dari false ke true', () => {
    const todo = makeTodo({ completed: false });
    expect(toggleTodo(todo).completed).toBe(true);
  });

  test('membalik completed dari true ke false', () => {
    const todo = makeTodo({ completed: true });
    expect(toggleTodo(todo).completed).toBe(false);
  });

  test('mengembalikan objek baru (immutable)', () => {
    const todo = makeTodo();
    const result = toggleTodo(todo);
    expect(result).not.toBe(todo);
  });

  test('mempertahankan id, title, dan createdAt', () => {
    const todo = makeTodo();
    const result = toggleTodo(todo);
    expect(result.id).toBe(todo.id);
    expect(result.title).toBe(todo.title);
    expect(result.createdAt).toBe(todo.createdAt);
  });
});

// ─── Unit Tests: updateTodoTitle ─────────────────────────────────────────────

describe('updateTodoTitle', () => {
  test('memperbarui title dengan judul valid', () => {
    const todo = makeTodo();
    const result = updateTodoTitle(todo, 'Judul baru');
    expect(result.title).toBe('Judul baru');
  });

  test('mempertahankan id dan createdAt', () => {
    const todo = makeTodo();
    const result = updateTodoTitle(todo, 'Judul baru');
    expect(result.id).toBe(todo.id);
    expect(result.createdAt).toBe(todo.createdAt);
  });

  test('mengembalikan { error } jika judul kosong', () => {
    const todo = makeTodo();
    const result = updateTodoTitle(todo, '');
    expect(result.error).toBeDefined();
    expect(result.title).toBeUndefined();
  });

  test('mengembalikan { error } jika judul hanya spasi', () => {
    const todo = makeTodo();
    const result = updateTodoTitle(todo, '   ');
    expect(result.error).toBeDefined();
  });

  test('mengembalikan { error } jika judul kurang dari 3 karakter', () => {
    const todo = makeTodo();
    const result = updateTodoTitle(todo, 'ab');
    expect(result.error).toBe('Judul tugas minimal 3 karakter.');
  });

  test('menyimpan title setelah di-trim', () => {
    const todo = makeTodo();
    const result = updateTodoTitle(todo, '  Judul baru  ');
    expect(result.title).toBe('Judul baru');
  });

  test('mengembalikan { error } jika judul melebihi 50 karakter', () => {
    const todo = makeTodo();
    const result = updateTodoTitle(todo, 'a'.repeat(51));
    expect(result.error).toBe('Judul tugas tidak boleh lebih dari 50 karakter.');
  });

  test('menerima judul tepat 50 karakter', () => {
    const todo = makeTodo();
    const result = updateTodoTitle(todo, 'a'.repeat(50));
    expect(result.error).toBeUndefined();
    expect(result.title).toBe('a'.repeat(50));
  });
});

// ─── Unit Tests: filterTodos ──────────────────────────────────────────────────

describe('filterTodos', () => {
  const todos = [
    makeTodo({ id: '1', completed: false }),
    makeTodo({ id: '2', completed: true }),
    makeTodo({ id: '3', completed: false }),
  ];

  test("filter 'all' mengembalikan semua todo", () => {
    expect(filterTodos(todos, 'all')).toHaveLength(3);
  });

  test("filter 'active' mengembalikan hanya yang belum selesai", () => {
    const result = filterTodos(todos, 'active');
    expect(result).toHaveLength(2);
    result.forEach(t => expect(t.completed).toBe(false));
  });

  test("filter 'completed' mengembalikan hanya yang sudah selesai", () => {
    const result = filterTodos(todos, 'completed');
    expect(result).toHaveLength(1);
    result.forEach(t => expect(t.completed).toBe(true));
  });

  test('mengembalikan array kosong jika tidak ada yang cocok', () => {
    const allActive = [makeTodo({ id: '1', completed: false })];
    expect(filterTodos(allActive, 'completed')).toHaveLength(0);
  });
});

// ─── Unit Tests: countActive ──────────────────────────────────────────────────

describe('countActive', () => {
  test('menghitung todo yang belum selesai', () => {
    const todos = [
      makeTodo({ completed: false }),
      makeTodo({ completed: true }),
      makeTodo({ completed: false }),
    ];
    expect(countActive(todos)).toBe(2);
  });

  test('mengembalikan 0 jika semua selesai', () => {
    const todos = [makeTodo({ completed: true }), makeTodo({ completed: true })];
    expect(countActive(todos)).toBe(0);
  });

  test('mengembalikan 0 untuk array kosong', () => {
    expect(countActive([])).toBe(0);
  });
});

// ─── Unit Tests: sortByCreatedAt ──────────────────────────────────────────────

describe('sortByCreatedAt', () => {
  test('mengurutkan descending berdasarkan createdAt', () => {
    const todos = [
      makeTodo({ id: '1', createdAt: 1000 }),
      makeTodo({ id: '2', createdAt: 3000 }),
      makeTodo({ id: '3', createdAt: 2000 }),
    ];
    const sorted = sortByCreatedAt(todos);
    expect(sorted[0].createdAt).toBe(3000);
    expect(sorted[1].createdAt).toBe(2000);
    expect(sorted[2].createdAt).toBe(1000);
  });

  test('mengembalikan array baru (tidak mengubah asli)', () => {
    const todos = [makeTodo({ id: '1', createdAt: 1000 }), makeTodo({ id: '2', createdAt: 2000 })];
    const sorted = sortByCreatedAt(todos);
    expect(sorted).not.toBe(todos);
  });

  test('mengembalikan array kosong jika input kosong', () => {
    expect(sortByCreatedAt([])).toEqual([]);
  });
});

// ─── Property-Based Tests ─────────────────────────────────────────────────────

const todoArb = fc.record({
  id: fc.uuid(),
  title: fc.string({ minLength: 3, maxLength: 50 }).filter(s => s.trim().length >= 3),
  completed: fc.boolean(),
  createdAt: fc.integer({ min: 1 }),
});

// Feature: todolist-app, Property 1: Penambahan todo memperbesar daftar
test('createTodo + push ke array menambah panjang tepat 1 dan todo ada dalam daftar', () => {
  // Validates: Requirements 1.2, 1.3
  fc.assert(
    fc.property(
      fc.array(todoArb),
      fc.string({ minLength: 3, maxLength: 50 }).filter(s => s.trim().length >= 3),
      (todos, title) => {
        const newTodo = createTodo(title);
        const newList = [...todos, newTodo];
        return (
          newList.length === todos.length + 1 &&
          newList.some(t => t.id === newTodo.id)
        );
      }
    ),
    { numRuns: 100 }
  );
});

// Feature: todolist-app, Property 3: Toggle status adalah operasi round-trip
test('toggleTodo dua kali mengembalikan status semula', () => {
  // Validates: Requirements 3.1, 3.2
  fc.assert(
    fc.property(todoArb, (todo) => {
      return toggleTodo(toggleTodo(todo)).completed === todo.completed;
    }),
    { numRuns: 100 }
  );
});

// Feature: todolist-app, Property 4: Filter mengembalikan subset yang konsisten
test('filterTodos mengembalikan subset yang konsisten', () => {
  // Validates: Requirements 6.2, 6.3, 6.4
  fc.assert(
    fc.property(
      fc.array(todoArb),
      fc.constantFrom('all', 'active', 'completed'),
      (todos, filter) => {
        const result = filterTodos(todos, filter);
        if (filter === 'all') {
          return result.length === todos.length;
        }
        const expectedCompleted = filter === 'completed';
        return (
          result.every(t => t.completed === expectedCompleted) &&
          result.length === todos.filter(t => t.completed === expectedCompleted).length
        );
      }
    ),
    { numRuns: 100 }
  );
});

// Feature: todolist-app, Property 6: Penghitungan active count akurat
test('countActive menghitung tepat jumlah todo dengan completed === false', () => {
  // Validates: Requirements 8.1
  fc.assert(
    fc.property(fc.array(todoArb), (todos) => {
      return countActive(todos) === todos.filter(t => t.completed === false).length;
    }),
    { numRuns: 100 }
  );
});

// Feature: todolist-app, Property 7: Update judul mempertahankan identitas todo
test('updateTodoTitle mempertahankan id dan createdAt', () => {
  // Validates: Requirements 4.2
  fc.assert(
    fc.property(
      todoArb,
      fc.string({ minLength: 3, maxLength: 50 }).filter(s => s.trim().length >= 3),
      (todo, newTitle) => {
        const result = updateTodoTitle(todo, newTitle);
        return result.id === todo.id && result.createdAt === todo.createdAt;
      }
    ),
    { numRuns: 100 }
  );
});

// Feature: todolist-app, Property 8: Pengurutan konsisten berdasarkan waktu
test('sortByCreatedAt menghasilkan urutan descending yang konsisten', () => {
  // Validates: Requirements 2.1
  fc.assert(
    fc.property(fc.array(todoArb, { minLength: 2 }), (todos) => {
      const sorted = sortByCreatedAt(todos);
      for (let i = 0; i < sorted.length - 1; i++) {
        if (sorted[i].createdAt < sorted[i + 1].createdAt) return false;
      }
      return true;
    }),
    { numRuns: 100 }
  );
});
