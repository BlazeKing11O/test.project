# Momentum — Habit & Task Tracker

A complete habit + task tracker in three files — `index.html` (markup),
`styles.css` (all CSS) and `script.js` (all JavaScript) — in this folder.
No account, no server, no dependencies beyond Google Fonts — open
`index.html` in any browser and everything is stored privately in
`localStorage` on this device.

(It lives beside the Male CNS fly-brain sim in the project root, which is untouched.)

## Open

- Double-click `tracker/index.html`, or serve the folder: `python3 -m http.server`
- First run shows an onboarding card — hit **Load sample data** to explore with
  six habits, eight tasks and focus history already filled in (relative to today),
  or start blank with your own.

## Habits

- Flexible schedules: **every day**, **specific weekdays**, **X times per week**,
  or **every N days** — streaks count consecutive *due* days, so rest days never break them
- Daily targets with units (8 glasses, 20 pages, 3 sets) and +/− steppers
- Current & longest streaks, 30-day completion rate, 12-week heatmap per habit
- Milestones (7 / 30 / 100 / 365 days…) trigger confetti; finishing every due
  habit today celebrates too
- Archive habits without losing their history; restore anytime

## Tasks

- Due dates with quick chips (Today / Tomorrow / Next Monday), priorities,
  projects/tags, time estimates, notes, and **subtask checklists**
- Recurring tasks (daily / weekdays / weekly) auto-create the next occurrence
  when completed — and clean it up if you undo
- Grouped by Overdue · Today · Coming up · Someday · Completed, with status
  filters, project chips, and full-text search

## Calendar & Stats

- Month view with habit-done / habit-due / task-due / overdue dots; tap any day
  to check in habits and see tasks for that day (past days are editable too)
- KPIs (30-day completion, best streak, tasks this week, focus time), weekly
  completion chart, tasks-per-week and focus-per-day charts, habit leaderboard

## Focus timer (Pomodoro)

- Lives behind a small floating button (bottom-right, clock icon) — click it
  and the timer pops up; click outside, press `Esc`, or click again to dismiss.
  While a session runs, the button shows the live countdown so nothing is ever
  permanently on screen
- Progress ring (15/25/50/90 min or a task's estimate), linked to any task or
  habit; survives page reloads while running
- Finished sessions are logged, count toward the task's logged minutes, and a
  linked habit gets a check-in

## Data & reminders

- **Export/import** a JSON backup (Stats & Data tab), or erase everything
- Optional daily browser notification reminder at a chosen time
- Six color themes — Paper, Ocean, Sunset (light) and Midnight, Violet,
  Graphite (dark) — plus "follow system". Clicking either **Theme** button
  pops up a chooser (like the focus timer); the preview tiles in Stats & Data
  apply the same choice.
  Keyboard shortcuts: `/` search, `t` today,
  `←` `→` change day, `n` new task, `Esc` close dialogs
- Print-friendly Today view

## Tech

Three files in `tracker/`: `index.html` (markup only), `styles.css` (all
styling, CSS-variable themes) and `script.js` (all app logic), loaded with
plain `<link>`/`<script src>` tags — no build step, no framework. Hand-rolled
dates/streaks/charts/confetti; icons are inline SVG + Material Symbols.
