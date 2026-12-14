# RetroDesk

Interactive desktop wallpaper UI (Lively Wallpaper) with clock, photo frame, to-do list, calendar & agenda, sticky notes, Pomodoro timer, daily journal, and Sage / Monochrome theme switcher.

## Setup for New Users

Personal files are excluded via `.gitignore`. After cloning, add your own:

1. **Photo Widget**: Place your photo at `wallpaper/couple-retro.jpg`.
2. **Calendar Sync (Optional)**: Create `scripts/ical-url.txt` containing your private iCal (`.ics`) URL(s) (one per line), then run `scripts/Sinkron-Sekarang.bat` to generate `wallpaper/calendar-data.js`.
3. **To-Do Sync Server (Optional)**: Run `python scripts/todo_sync_server.py` for 2-way sync with `todos.json`.
4. **Lively Wallpaper**: Point Lively Wallpaper to `wallpaper/index.html`.
