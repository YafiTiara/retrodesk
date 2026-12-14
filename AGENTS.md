# RetroDesk — Project Map & Agent Guide

> Keep this file updated whenever you add/move files, change sync ports, or modify major sections in `wallpaper/app.js`.

## 1. Directory & File Map

### Root
- `todos.json` — Persistent JSON array of to-do items (`{ id, text, done }`) shared between the wallpaper UI and PhoneBox.
- `icons/` — Monochrome `.ico` files (`antigravity.ico`, `brave.ico`, `klien.ico`, `skripsi.ico`, `whatsapp.ico`).

### `wallpaper/` (Lively Wallpaper Frontend)
- `wallpaper/index.html` — Main HTML layout for the RetroDesk desktop UI.
- `wallpaper/styles.css` — Stylesheet for all widgets, themes (Sage / Monokrom), and layout.
- `wallpaper/calendar-data.js` — Calendar/agenda data loaded by the wallpaper.
- `wallpaper/couple-retro.jpg` — Photo displayed in the photo widget.
- `wallpaper/app.js` — Main frontend logic, organized into numbered sections:
  - `0. LIVELY DOUBLE-KEYSTROKE GUARD` — Prevents duplicate keystrokes in Lively's embedded browser.
  - `1. CLOCK & DATE` — Clock and date display.
  - `2. PHOTO B&W / COLOR TOGGLE` — Photo grayscale/color toggle.
  - `3. STATS & TO-DO LIST` — To-do CRUD, drag/button reorder, `localStorage` (`retrodesk_todos`), `sortTodos()` (undone on top, `done: true` auto-moved to bottom), and 2-way sync polling (`http://127.0.0.1:8799/todos`).
  - `4. CALENDAR & AGENDA` — Monthly calendar grid and agenda display.
  - `5. FREE-FLOATING MONOCHROME STICKY NOTES` — Draggable sticky notes.
  - `6. POMODORO & SUPER SNOW ECLIPSE GECKO` — Pomodoro timer and gecko companion.
  - `7. DAILY JOURNAL MODAL` — Daily journal modal.
  - `9. THEME SWITCHER (SAGE <-> MONOKROM) & BACKUP` — Theme switching and backup/restore.
  - `10. LIVELY DRAG-TO-SCROLL & SCROLL BUTTONS` — Drag-to-scroll and scroll buttons (including `#todoScrollUp` / `#todoScrollDown`).

### `scripts/` (Local Sync & Utilities)
- `scripts/todo_sync_server.py` — Local Python HTTP server on `127.0.0.1:8799` for 2-way sync between `todos.json`, `wallpaper/app.js`, and PhoneBox (`http://127.0.0.1:8765/api/push/retrodesk_todos`). Exposes `GET /todos`, `GET /toggle?index=<idx>`, and `POST /todos`, keeping undone items sorted above done items via `sort_todos()`.
- `scripts/toggle_todo.py` — CLI helper invoked by PhoneBox shortcut to toggle an item via `GET /toggle?index=<idx>`.
- `scripts/Sync-Calendar.ps1`, `scripts/Sinkron-Sekarang.bat`, `scripts/Install-AutoSync.bat`, `scripts/ical-url.txt` — Calendar sync scripts and iCal source configuration.
- `scripts/Buat-Icon-Monokrom.ps1`, `scripts/Buat-Shortcut-Desktop.ps1` — Monochrome icon and desktop shortcut setup scripts.

## 2. Quick Verification Commands (Windows PowerShell)
- Python syntax check: `python -m py_compile scripts\todo_sync_server.py`
- JS syntax check: `node --check wallpaper\app.js`
- Note: Do not run `rg` blindly if `rg` is not installed or hangs on the current shell; use `Select-String` in PowerShell for fast local searches.
