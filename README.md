# Question Tracker

A structured notepad for capturing questions while reading or learning — built with React and styled with an Apple-inspired UI.

![Question Tracker screenshot](https://placehold.co/600x400?text=Question+Tracker)

## Why it exists

When reading deeply or watching long-form content, questions stack up fast. By the time you reach the end, the early ones are gone. Question Tracker gives you a persistent side-panel to capture every question the moment it surfaces, organised and prioritised so nothing slips through.

## Features

- **Topic-based organisation** — group questions by chapter, speaker, or concept
- **Three-tier priority** — High `!`, Medium `•`, Low `↓` — click the badge to cycle
- **Mark as resolved** — tap the circle to tick off answered questions
- **Filter view** — All / Open / Urgent
- **Session progress bar** — see how much of your curiosity has been satisfied
- **Keyboard shortcut** — press `Enter` in any row to instantly insert the next question below it
- **Persistent storage** — questions are saved to `localStorage` and survive page refresh
- **Apple-style UI** — frosted glass header, SF Pro typography, iOS system colours

## Getting started

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build
```

Requires **Node 18+**.

## Project structure

```
src/
  App.jsx       # All components and logic
  index.css     # Global reset + base styles
  main.jsx      # React entry point
index.html
vite.config.js
```

## Tech stack

- [React 18](https://react.dev/)
- [Vite 5](https://vitejs.dev/)

## Licence

MIT
