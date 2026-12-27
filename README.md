# Todolist App

A simple browser-based todo list app — no framework, no build step. Just open
`index.html` directly in a browser.

## Features

- Add, edit, and delete tasks
- Mark tasks done / not done
- Filters: All, Not Done, Done
- Summary count of unfinished tasks
- Data saved automatically through `localStorage`
- Title validation: minimum 3 characters, maximum 50 characters
- Neobrutalism design (thick black borders, hard shadows, contrasting yellow)

## Usage

Open `index.html` in a browser — no server or build step needed.

## Project structure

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

Uses **Jest** for unit tests and **fast-check** for property-based tests
(minimum 100 iterations per property).

## Tech stack

- HTML5 + CSS3 + vanilla JavaScript (ES6+)
- Jest — test runner
- fast-check — property-based testing
- localStorage — data persistence
