# Todolist App

Aplikasi todo list sederhana berbasis browser — tanpa framework, tanpa build step. Cukup buka `index.html` langsung di browser.

## Fitur

- Tambah, edit, hapus tugas
- Tandai tugas selesai / belum selesai
- Filter: Semua, Belum Selesai, Selesai
- Ringkasan jumlah tugas yang belum selesai
- Data tersimpan otomatis via `localStorage`
- Validasi judul: minimal 3 karakter, maksimal 50 karakter
- Desain Neobrutalism (border hitam tebal, hard shadow, warna kuning kontras)

## Cara Pakai

Buka file `index.html` di browser — tidak perlu server atau build step.

## Struktur Proyek

```
todolist-app/
├── index.html          # Entry point
├── style.css           # Styling (Neobrutalism)
├── package.json
├── jest.config.js
├── src/
│   ├── todoService.js  # Business logic (pure functions)
│   ├── store.js        # State management & localStorage
│   ├── renderer.js     # DOM rendering
│   └── app.js          # Controller & event handlers
└── tests/
    ├── todoService.test.js
    ├── store.test.js
    ├── renderer.test.js
    └── app.test.js
```

## Testing

```bash
npm install
npm test
```

Menggunakan **Jest** untuk unit tests dan **fast-check** untuk property-based tests (min. 100 iterasi per property).

## Tech Stack

- HTML5 + CSS3 + JavaScript Vanilla (ES6+)
- Jest — test runner
- fast-check — property-based testing
- localStorage — persistensi data
