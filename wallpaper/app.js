(function () {
  const DAYS = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
  const MONTHS = [
    "Januari", "Februari", "Maret", "April", "Mei", "Juni",
    "Juli", "Agustus", "September", "Oktober", "November", "Desember"
  ];

  const todayKey = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  };

  /* ---------------- 0. LIVELY DOUBLE-KEYSTROKE GUARD ---------------- */
  let lastKeyVal = "";
  let lastKeyAt = 0;
  document.addEventListener("keydown", (e) => {
    if (e.repeat || e.altKey) return;
    const isShortcut = (e.ctrlKey || e.metaKey) && ["v", "x", "z", "y"].includes(e.key.toLowerCase());
    if (!isShortcut && e.key.length !== 1 && e.key !== "Backspace" && e.key !== "Delete" && e.key !== "Enter") return;
    const sig = `${e.ctrlKey ? "C+" : ""}${e.key.toLowerCase()}`;
    const now = performance.now();
    if (sig === lastKeyVal && now - lastKeyAt < 40) {
      e.preventDefault();
      e.stopImmediatePropagation();
      return;
    }
    lastKeyVal = sig;
    lastKeyAt = now;
  }, true);

  let lastInputType = "";
  let lastInputData = "";
  let lastInputAt = 0;
  document.addEventListener("beforeinput", (e) => {
    const guarded = ["insertText", "insertFromPaste", "deleteContentBackward", "deleteContentForward", "insertLineBreak"];
    if (!guarded.includes(e.inputType)) return;
    const now = performance.now();
    const data = e.data || "";
    if (e.inputType === lastInputType && data === lastInputData && now - lastInputAt < 40) {
      e.preventDefault();
      return;
    }
    lastInputType = e.inputType;
    lastInputData = data;
    lastInputAt = now;
  }, true);

  /* ---------------- 1. CLOCK & DATE ---------------- */
  const clockDate = document.getElementById("clockDate");
  const clockTime = document.getElementById("clockTime");
  function updateClock() {
    const now = new Date();
    clockDate.textContent = `${DAYS[now.getDay()]}, ${now.getDate()} ${MONTHS[now.getMonth()]}`;
    clockTime.textContent = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  }
  updateClock();
  setInterval(updateClock, 1000);

  /* ---------------- 2. PHOTO B&W / COLOR TOGGLE ---------------- */
  const couplePhoto = document.getElementById("couplePhoto");
  const photoToneBtn = document.getElementById("photoToneBtn");
  let isMono = localStorage.getItem("retrodesk_photo_mono") !== "false";
  function applyPhotoTone() {
    couplePhoto.classList.toggle("mono", isMono);
    photoToneBtn.textContent = isMono ? "B&W" : "Color";
  }
  applyPhotoTone();
  photoToneBtn.addEventListener("click", () => {
    isMono = !isMono;
    localStorage.setItem("retrodesk_photo_mono", String(isMono));
    applyPhotoTone();
  });

  /* ---------------- 3. STATS & TO-DO LIST ---------------- */
  let stats = JSON.parse(localStorage.getItem("retrodesk_stats") || "null");
  if (!stats || stats.date !== todayKey()) {
    stats = { date: todayKey(), sessions: 0, minutes: 0 };
    localStorage.setItem("retrodesk_stats", JSON.stringify(stats));
  }

  let todos = JSON.parse(localStorage.getItem("retrodesk_todos") || "null") || [
    { id: 1, text: "Lanjutin bab skripsi hari ini", done: false },
    { id: 2, text: "Cek balasan email payment gateway", done: false },
    { id: 3, text: "Review kerjaan klien", done: false }
  ];

  const todoListEl = document.getElementById("todoList");
  const todoInput = document.getElementById("todoInput");
  const todoCounter = document.getElementById("todoCounter");
  const statSessions = document.getElementById("statSessions");
  const statMinutes = document.getElementById("statMinutes");
  const statTasks = document.getElementById("statTasks");

  function renderStats() {
    const doneCount = todos.filter(t => t.done).length;
    statSessions.textContent = stats.sessions;
    statMinutes.textContent = `${stats.minutes} mnt`;
    statTasks.textContent = doneCount;
    todoCounter.textContent = `${doneCount} / ${todos.length}`;
  }

  function pushTodosToBridge() {
    fetch("http://127.0.0.1:8799/todos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ todos })
    }).catch(() => {});
  }

  function sortTodos() {
    todos.sort((a, b) => Number(Boolean(a.done)) - Number(Boolean(b.done)));
  }

  function pullTodosFromBridge() {
    fetch("http://127.0.0.1:8799/todos")
      .then(r => r.json())
      .then(data => {
        if (data.todos === null) {
          pushTodosToBridge();
          return;
        }
        if (Array.isArray(data.todos)) {
          const incoming = [...data.todos].sort((a, b) => Number(Boolean(a.done)) - Number(Boolean(b.done)));
          if (JSON.stringify(incoming) !== JSON.stringify(todos)) {
            todos = incoming;
            localStorage.setItem("retrodesk_todos", JSON.stringify(todos));
            renderTodos();
          }
        }
      })
      .catch(() => {});
  }

  function saveTodos() {
    sortTodos();
    localStorage.setItem("retrodesk_todos", JSON.stringify(todos));
    renderTodos();
    pushTodosToBridge();
  }

  function moveTodo(fromIdx, toIdx) {
    if (toIdx < 0 || toIdx >= todos.length || fromIdx === toIdx) return;
    const [moved] = todos.splice(fromIdx, 1);
    todos.splice(toIdx, 0, moved);
    saveTodos();
  }

  function renderTodos() {
    todoListEl.innerHTML = "";
    todos.forEach((item, idx) => {
      const row = document.createElement("div");
      row.className = `todo-item ${item.done ? "done" : ""}`;
      row.dataset.index = String(idx);
      row.innerHTML = `
        <span class="todo-drag" title="Geser untuk ubah urutan">⋮⋮</span>
        <div class="todo-check">${item.done ? "✓" : ""}</div>
        <div class="todo-text"></div>
        <div class="todo-actions">
          <button class="todo-move" data-dir="-1" title="Naik">↑</button>
          <button class="todo-move" data-dir="1" title="Turun">↓</button>
          <button class="todo-del" title="Hapus">✕</button>
        </div>
      `;
      row.querySelector(".todo-text").textContent = item.text;
      row.addEventListener("click", (e) => {
        if (e.target.closest(".todo-drag, .todo-actions")) return;
        item.done = !item.done;
        saveTodos();
      });
      row.querySelectorAll(".todo-move").forEach(btn => {
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          moveTodo(idx, idx + Number(btn.dataset.dir));
        });
      });
      row.querySelector(".todo-del").addEventListener("click", (e) => {
        e.stopPropagation();
        todos = todos.filter(t => t.id !== item.id);
        saveTodos();
      });

      const handle = row.querySelector(".todo-drag");
      handle.addEventListener("mousedown", (e) => {
        if (e.button !== 0) return;
        e.preventDefault();
        e.stopPropagation();
        let currentIdx = idx;
        row.classList.add("reordering");

        const onMove = (ev) => {
          const rows = Array.from(todoListEl.querySelectorAll(".todo-item"));
          for (let i = 0; i < rows.length; i++) {
            if (i === currentIdx) continue;
            const rect = rows[i].getBoundingClientRect();
            const mid = rect.top + rect.height / 2;
            if ((i < currentIdx && ev.clientY < mid) || (i > currentIdx && ev.clientY > mid)) {
              const [moved] = todos.splice(currentIdx, 1);
              todos.splice(i, 0, moved);
              if (i < currentIdx) todoListEl.insertBefore(row, rows[i]);
              else todoListEl.insertBefore(row, rows[i].nextSibling);
              currentIdx = i;
              break;
            }
          }
        };

        const onUp = () => {
          window.removeEventListener("mousemove", onMove);
          window.removeEventListener("mouseup", onUp);
          row.classList.remove("reordering");
          saveTodos();
        };

        window.addEventListener("mousemove", onMove);
        window.addEventListener("mouseup", onUp);
      });

      todoListEl.appendChild(row);
    });
    renderStats();
  }

  function addTodo() {
    const val = todoInput.value.trim();
    if (!val) return;
    todos.push({ id: Date.now(), text: val, done: false });
    todoInput.value = "";
    saveTodos();
  }

  document.getElementById("todoAddBtn").addEventListener("click", addTodo);
  todoInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") addTodo();
  });
  sortTodos();
  renderTodos();
  pullTodosFromBridge();
  setInterval(pullTodosFromBridge, 2000);

  /* ---------------- 4. CALENDAR & AGENDA ---------------- */
  const calMonthTitle = document.getElementById("calMonthTitle");
  const calGrid = document.getElementById("calGrid");
  const agendaBox = document.getElementById("agendaBox");

  function renderCalendar() {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    const today = now.getDate();

    calMonthTitle.textContent = `${MONTHS[month]} ${year}`;
    calGrid.innerHTML = "";

    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const events = Array.isArray(window.CALENDAR_EVENTS) ? window.CALENDAR_EVENTS : [];
    const eventDays = new Set(
      events
        .filter(ev => {
          const d = new Date(ev.start);
          return d.getFullYear() === year && d.getMonth() === month;
        })
        .map(ev => new Date(ev.start).getDate())
    );

    for (let i = 0; i < firstDay; i++) calGrid.appendChild(document.createElement("div"));

    for (let d = 1; d <= daysInMonth; d++) {
      const cell = document.createElement("div");
      cell.className = "cal-day";
      if (d === today) cell.classList.add("today");
      else if (eventDays.has(d)) cell.classList.add("has-event");
      cell.textContent = d;
      calGrid.appendChild(cell);
    }

    agendaBox.innerHTML = "";
    const upcoming = events
      .filter(ev => new Date(ev.start) >= new Date(year, month, today))
      .slice(0, 6);

    if (upcoming.length === 0) {
      agendaBox.innerHTML = `
        <div class="agenda-item">
          <div class="agenda-time">Belum ada agenda ter-sync</div>
          <div>Isi <b>scripts\\ical-url.txt</b> lalu jalankan <b>Sinkron-Sekarang.bat</b>.</div>
        </div>`;
      return;
    }

    upcoming.forEach(ev => {
      const d = new Date(ev.start);
      const label = ev.allDay
        ? `${d.getDate()} ${MONTHS[d.getMonth()]} • Seharian`
        : `${d.getDate()} ${MONTHS[d.getMonth()]} • ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
      const el = document.createElement("div");
      el.className = "agenda-item";
      el.innerHTML = `<div class="agenda-time">${label}</div><div></div>`;
      el.lastElementChild.textContent = ev.title || "(Tanpa judul)";
      agendaBox.appendChild(el);
    });
  }

  document.getElementById("calReloadBtn").addEventListener("click", () => {
    const s = document.createElement("script");
    s.src = `calendar-data.js?t=${Date.now()}`;
    s.onload = renderCalendar;
    document.body.appendChild(s);
  });
  renderCalendar();

  /* ---------------- 5. FREE-FLOATING MONOCHROME STICKY NOTES ---------------- */
  const stickyCanvas = document.getElementById("stickyCanvas");
  const STICKY_SHADES = ["#faf9f6", "#e8e6e0", "#d8d5ce", "#f2f0ea"];
  const vw = window.innerWidth;
  const vh = window.innerHeight - 52;
  let stickies = JSON.parse(localStorage.getItem("retrodesk_stickies_v3") || "null") || [
    { id: 1, text: "Jangan lupa istirahat & minum air!", x: Math.round(vw * 0.33), y: Math.round(vh * 0.50), color: "#faf9f6", rot: -2 },
    { id: 2, text: "Target skripsi minggu ini beres 1 sub-bab.", x: Math.round(vw * 0.45), y: Math.round(vh * 0.55), color: "#e8e6e0", rot: 1.5 }
  ];

  function saveStickies() {
    localStorage.setItem("retrodesk_stickies_v3", JSON.stringify(stickies));
  }

  function renderStickies() {
    stickyCanvas.innerHTML = "";
    stickies.forEach(note => {
      const el = document.createElement("div");
      el.className = "sticky-note";
      el.style.left = `${note.x}px`;
      el.style.top = `${note.y}px`;
      if (note.w) el.style.width = `${note.w}px`;
      if (note.h) el.style.height = `${note.h}px`;
      el.style.background = note.color;
      el.style.transform = `rotate(${note.rot || 0}deg)`;
      el.innerHTML = `
        <div class="sticky-tape" title="Geser sticky note"></div>
        <button class="sticky-close" title="Hapus">✕</button>
        <textarea class="sticky-text" spellcheck="false" placeholder="tulis catatan..."></textarea>
        <div class="sticky-resize" title="Tarik untuk ubah ukuran">◢</div>
      `;
      const ta = el.querySelector(".sticky-text");
      ta.value = note.text;

      function autoFitSticky() {
        if (note.h) return;
        ta.style.height = "auto";
        const targetH = Math.min(220, Math.max(76, ta.scrollHeight));
        ta.style.height = `${targetH}px`;
      }
      requestAnimationFrame(autoFitSticky);

      ta.addEventListener("input", () => {
        note.text = ta.value;
        autoFitSticky();
        saveStickies();
      });
      el.querySelector(".sticky-close").addEventListener("click", () => {
        stickies = stickies.filter(s => s.id !== note.id);
        saveStickies();
        renderStickies();
      });

      const resizeHandle = el.querySelector(".sticky-resize");
      resizeHandle.addEventListener("mousedown", (e) => {
        if (e.button !== 0) return;
        e.preventDefault();
        e.stopPropagation();
        const startX = e.clientX;
        const startY = e.clientY;
        const startW = el.offsetWidth;
        const startH = el.offsetHeight;
        ta.style.height = "";

        const onMove = (ev) => {
          note.w = Math.min(360, Math.max(115, startW + (ev.clientX - startX)));
          note.h = Math.min(420, Math.max(96, startH + (ev.clientY - startY)));
          el.style.width = `${note.w}px`;
          el.style.height = `${note.h}px`;
        };
        const onUp = () => {
          window.removeEventListener("mousemove", onMove);
          window.removeEventListener("mouseup", onUp);
          saveStickies();
        };
        window.addEventListener("mousemove", onMove);
        window.addEventListener("mouseup", onUp);
      });

      const tape = el.querySelector(".sticky-tape");
      tape.addEventListener("mousedown", (e) => {
        const startX = e.clientX - note.x;
        const startY = e.clientY - note.y;
        const onMove = (ev) => {
          const maxX = window.innerWidth - el.offsetWidth - 16;
          const maxY = window.innerHeight - 64 - el.offsetHeight - 40;
          note.x = Math.min(maxX, Math.max(130, ev.clientX - startX));
          note.y = Math.min(maxY, Math.max(16, ev.clientY - startY));
          el.style.left = `${note.x}px`;
          el.style.top = `${note.y}px`;
        };
        const onUp = () => {
          window.removeEventListener("mousemove", onMove);
          window.removeEventListener("mouseup", onUp);
          saveStickies();
        };
        window.addEventListener("mousemove", onMove);
        window.addEventListener("mouseup", onUp);
      });

      stickyCanvas.appendChild(el);
    });
  }

  document.getElementById("addStickyBtn").addEventListener("click", () => {
    const w = window.innerWidth;
    const h = window.innerHeight - 52;
    stickies.push({
      id: Date.now(),
      text: "",
      x: Math.round(w * 0.34) + (stickies.length * 22) % Math.round(w * 0.14),
      y: Math.round(h * 0.48) + (stickies.length * 18) % Math.round(h * 0.16),
      color: STICKY_SHADES[stickies.length % STICKY_SHADES.length],
      rot: (stickies.length % 2 === 0 ? -1.8 : 1.6)
    });
    saveStickies();
    renderStickies();
  });
  renderStickies();

  /* ---------------- 6. POMODORO & SUPER SNOW ECLIPSE GECKO ---------------- */
  const MODES = {
    focus: { label: "FOKUS", seconds: 25 * 60 },
    short: { label: "REHAT", seconds: 5 * 60 },
    long: { label: "REHAT PANJANG", seconds: 15 * 60 }
  };
  let currentMode = "focus";
  let remaining = MODES.focus.seconds;
  let timerId = null;

  const pomoModeLabel = document.getElementById("pomoModeLabel");
  const pomoTime = document.getElementById("pomoTime");
  const pomoStartBtn = document.getElementById("pomoStartBtn");
  const pomoSessionBadge = document.getElementById("pomoSessionBadge");

  function playChime() {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(660, ctx.currentTime);
      osc.frequency.setValueAtTime(880, ctx.currentTime + 0.15);
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.6);
    } catch (_) {}
  }

  function renderPomo() {
    const m = Math.floor(remaining / 60);
    const s = remaining % 60;
    pomoTime.textContent = `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
    pomoModeLabel.textContent = MODES[currentMode].label;
    pomoSessionBadge.textContent = `Sesi #${stats.sessions + 1}`;
  }

  function setMode(mode) {
    clearInterval(timerId);
    timerId = null;
    pomoStartBtn.textContent = "Mulai";
    currentMode = mode;
    remaining = MODES[mode].seconds;
    document.querySelectorAll(".pomo-tab").forEach(btn => {
      btn.classList.toggle("active", btn.dataset.mode === mode);
    });
    renderPomo();
  }

  function finishSession() {
    clearInterval(timerId);
    timerId = null;
    pomoStartBtn.textContent = "Mulai";
    playChime();
    if (currentMode === "focus") {
      stats.sessions += 1;
      stats.minutes += 25;
      localStorage.setItem("retrodesk_stats", JSON.stringify(stats));
      renderStats();
      setMode(stats.sessions % 4 === 0 ? "long" : "short");
    } else {
      setMode("focus");
    }
  }

  pomoStartBtn.addEventListener("click", () => {
    if (timerId) {
      clearInterval(timerId);
      timerId = null;
      pomoStartBtn.textContent = "Lanjut";
    } else {
      pomoStartBtn.textContent = "Jeda";
      timerId = setInterval(() => {
        remaining -= 1;
        if (remaining <= 0) finishSession();
        else renderPomo();
      }, 1000);
    }
  });

  document.getElementById("pomoResetBtn").addEventListener("click", () => setMode(currentMode));
  document.getElementById("pomoSkipBtn").addEventListener("click", finishSession);
  document.querySelectorAll(".pomo-tab").forEach(btn => {
    btn.addEventListener("click", () => setMode(btn.dataset.mode));
  });
  renderPomo();

  // Leopard Gecko Super Snow Eclipse + Ciwa (Long-Hair B&W Cat) Ecosystem
  const pegboardWall = document.querySelector(".pegboard-wall");
  const geckoTrack = document.getElementById("geckoTrack");
  const geckoActor = document.getElementById("geckoActor");
  const geckoFlip = document.getElementById("geckoFlip");
  const geckoBubble = document.getElementById("geckoBubble");

  const catActor = document.getElementById("catActor");
  const catFlip = document.getElementById("catFlip");
  const catBubble = document.getElementById("catBubble");
  const catParticles = document.getElementById("catParticles");
  const catShelfPlank = document.getElementById("catShelfPlank");
  const catYarnBtn = document.getElementById("catYarnBtn");

  let geckoX = 60;
  let geckoDir = 1;
  let geckoPausedUntil = 0;
  let geckoBubbleUntil = 0;

  let catX = 0;
  let catY = 0;
  let catDir = -1; // 1 = facing right (SVG default), -1 = facing left
  let catState = "perch_idle";
  let catStateUntil = Date.now() + 3000;
  let catBubbleUntil = 0;
  let catTargetX = 0;
  let catInitialized = false;
  let nextChaseAllowedAt = Date.now() + 6000;
  let nextBottomTripAt = Date.now() + 7000;
  let nextPerchReturnAt = 0;
  let jumpData = null;

  function showGeckoBubble(text, duration = 1600) {
    geckoBubble.textContent = text;
    geckoBubble.classList.add("show");
    geckoBubbleUntil = Date.now() + duration;
  }

  function showCatBubble(text, duration = 2000) {
    catBubble.textContent = text;
    catBubble.classList.add("show");
    catBubbleUntil = Date.now() + duration;
  }

  function spawnCatParticles(symbols = ["♥", "🐾"]) {
    symbols.forEach((sym, idx) => {
      const el = document.createElement("span");
      el.className = "cat-particle";
      el.textContent = sym;
      el.style.left = `${(idx - 0.5) * 18}px`;
      catParticles.appendChild(el);
      setTimeout(() => el.remove(), 920);
    });
  }

  function getLayoutMetrics() {
    const wallRect = pegboardWall.getBoundingClientRect();
    const trackRect = geckoTrack.getBoundingClientRect();
    const plankRect = catShelfPlank.getBoundingClientRect();
    const catW = catActor.offsetWidth || 76;
    const catH = catActor.offsetHeight || 80;

    const perchSurfaceY = plankRect.top - wallRect.top - catH + 4;
    const perchMinX = plankRect.left - wallRect.left + 2;
    const perchMaxX = Math.max(perchMinX + 10, plankRect.right - wallRect.left - catW - 2);
    const cushionX = perchMinX + (perchMaxX - perchMinX) * 0.16;
    const yarnX = perchMaxX - 4;

    const bottomSurfaceY = trackRect.bottom - wallRect.top - catH + 4;
    const bottomMinX = trackRect.left - wallRect.left;
    const bottomMaxX = Math.max(bottomMinX + 40, trackRect.right - wallRect.left - catW);
    const geckoWallX = bottomMinX + geckoX;

    return {
      perchSurfaceY, perchMinX, perchMaxX, cushionX, yarnX,
      bottomSurfaceY, bottomMinX, bottomMaxX,
      trackMaxW: Math.max(80, geckoTrack.clientWidth - 96),
      geckoWallX
    };
  }

  function setCatClasses(classes) {
    catActor.className = "cat-actor" + (classes ? " " + classes : "");
  }

  function startCatJump(toSurface, targetX, targetY, label) {
    catState = toSurface === "bottom" ? "jumping_down" : "jumping_up";
    jumpData = {
      startX: catX,
      startY: catY,
      endX: targetX,
      endY: targetY,
      startTime: Date.now(),
      duration: 620,
      toSurface
    };
    catDir = targetX >= catX ? 1 : -1;
    setCatClasses("running");
    if (label) showCatBubble(label, 1200);
  }

  // Random natural blink for Ciwa
  setInterval(() => {
    if (
      catState !== "perch_sleep" &&
      catState !== "perch_groom" &&
      catState !== "bottom_groom" &&
      !catActor.classList.contains("happy")
    ) {
      catActor.classList.add("blinking");
      setTimeout(() => catActor.classList.remove("blinking"), 150);
    }
  }, 3800);

  // Main 50ms Pet Ecosystem Loop
  setInterval(() => {
    const now = Date.now();
    const m = getLayoutMetrics();

    if (!catInitialized) {
      catX = m.cushionX;
      catY = m.perchSurfaceY;
      catTargetX = m.cushionX;
      catInitialized = true;
    }

    if (geckoBubbleUntil && now > geckoBubbleUntil && geckoBubble.textContent !== "zZz... 🦎") {
      geckoBubble.classList.remove("show");
      geckoBubbleUntil = 0;
    }
    if (catBubbleUntil && now > catBubbleUntil && catBubble.textContent !== "zZz... 🐾") {
      catBubble.classList.remove("show");
      catBubbleUntil = 0;
    }

    const isFocusRunning = Boolean(timerId && currentMode === "focus");

    // 1) Focus Mode: both pets nap peacefully
    if (isFocusRunning) {
      geckoActor.classList.remove("walking", "fleeing");
      geckoBubble.textContent = "zZz... 🦎";
      geckoBubble.classList.add("show");

      if (catState !== "perch_sleep" && catState !== "jumping_up") {
        if (Math.abs(catY - m.perchSurfaceY) > 12) {
          startCatJump("perch", m.cushionX, m.perchSurfaceY, "tidur dulu~");
        } else {
          catState = "perch_sleep";
          catX = m.cushionX;
          catY = m.perchSurfaceY;
          setCatClasses("sleeping");
          catBubble.textContent = "zZz... 🐾";
          catBubble.classList.add("show");
        }
      }
      catActor.style.left = `${catX}px`;
      catActor.style.top = `${catY}px`;
      catFlip.style.transform = catDir === -1 ? "scaleX(-1)" : "scaleX(1)";
      return;
    }

    if (geckoBubble.textContent === "zZz... 🦎") geckoBubble.classList.remove("show");
    if (catBubble.textContent === "zZz... 🐾" && catState !== "perch_sleep") {
      catBubble.classList.remove("show");
    }

    // 2) Update Super Snow Eclipse Gecko
    const isBeingChased = catState === "chasing";
    const distToGecko = Math.abs(catX - m.geckoWallX);
    const onSameShelf = Math.abs(catY - m.bottomSurfaceY) < 16;

    if (isBeingChased && onSameShelf) {
      geckoPausedUntil = 0;
      geckoActor.classList.remove("walking");
      geckoActor.classList.add("fleeing");
      geckoDir = m.geckoWallX >= catX ? 1 : -1;
      geckoX += geckoDir * 4.6;
      if (geckoX >= m.trackMaxW) {
        geckoX = m.trackMaxW;
        geckoDir = -1;
        showGeckoBubble("nyaris!! 🦎", 1000);
      } else if (geckoX <= 12) {
        geckoX = 12;
        geckoDir = 1;
        showGeckoBubble("kaburrr!", 1000);
      }
    } else if (now < geckoPausedUntil) {
      geckoActor.classList.remove("walking", "fleeing");
    } else {
      geckoActor.classList.remove("fleeing");
      geckoActor.classList.add("walking");
      geckoX += geckoDir * 1.45;
      if (geckoX >= m.trackMaxW) {
        geckoX = m.trackMaxW;
        geckoDir = -1;
        geckoPausedUntil = now + 1200;
      } else if (geckoX <= 12) {
        geckoX = 12;
        geckoDir = 1;
        geckoPausedUntil = now + 1200;
      }
    }
    geckoActor.style.left = `${geckoX}px`;
    geckoFlip.style.transform = geckoDir === -1 ? "scaleX(-1)" : "scaleX(1)";

    // 3) Update Ciwa State Machine
    if ((catState === "jumping_down" || catState === "jumping_up") && jumpData) {
      const t = Math.min(1, (now - jumpData.startTime) / jumpData.duration);
      catX = jumpData.startX + (jumpData.endX - jumpData.startX) * t;
      catY = jumpData.startY + (jumpData.endY - jumpData.startY) * t - Math.sin(t * Math.PI) * 54;
      if (t >= 1) {
        catX = jumpData.endX;
        catY = jumpData.endY;
        if (jumpData.toSurface === "bottom") {
          catState = "bottom_roam";
          catTargetX = m.bottomMinX + Math.random() * (m.bottomMaxX - m.bottomMinX) * 0.7;
          catStateUntil = now + 4500;
          nextPerchReturnAt = now + 18000 + Math.random() * 8000;
        } else {
          catState = "perch_idle";
          catTargetX = m.cushionX;
          catStateUntil = now + 3500;
          nextBottomTripAt = now + 13000 + Math.random() * 8000;
        }
        jumpData = null;
      }
    } else if (catState === "perch_idle" || catState === "perch_play" || catState === "perch_groom" || catState === "perch_sleep") {
      catY = m.perchSurfaceY;
      if (Math.abs(catX - catTargetX) > 3) {
        catDir = catTargetX > catX ? 1 : -1;
        catX += catDir * 2.1;
        setCatClasses("walking");
      } else {
        catX = catTargetX;
        if (catState === "perch_sleep") {
          setCatClasses("sleeping");
          catDir = -1;
        } else if (catState === "perch_groom") {
          setCatClasses("grooming");
        } else if (catState === "perch_play") {
          setCatClasses("happy");
        } else {
          setCatClasses("");
        }

        if (now > catStateUntil) {
          if (now > nextBottomTripAt) {
            const dropX = Math.max(m.bottomMinX + 40, m.bottomMaxX - 30);
            startCatJump("bottom", dropX, m.bottomSurfaceY, "hap! 🐾");
          } else {
            const roll = Math.random();
            if (roll < 0.30) {
              catState = "perch_play";
              catTargetX = m.yarnX;
              catStateUntil = now + 3400;
              catYarnBtn.classList.remove("bouncing");
              void catYarnBtn.offsetWidth;
              catYarnBtn.classList.add("bouncing");
              showCatBubble("*tap tap* bola!", 1800);
            } else if (roll < 0.56) {
              catState = "perch_groom";
              catTargetX = m.cushionX;
              catStateUntil = now + 3600;
              showCatBubble("*jilat jilat*~", 1800);
            } else if (roll < 0.78) {
              catState = "perch_sleep";
              catTargetX = m.cushionX;
              catStateUntil = now + 5000;
              showCatBubble("zZz... 🐾", 2500);
            } else {
              catState = "perch_idle";
              catTargetX = m.perchMinX + Math.random() * (m.perchMaxX - m.perchMinX);
              catStateUntil = now + 3200;
              const perchLines = ["♪ fokus fm ♪", "pantau cicak...", "aman bos~", "*purrrr*"];
              showCatBubble(perchLines[Math.floor(Math.random() * perchLines.length)], 1800);
            }
          }
        }
      }
    } else if (catState === "bottom_roam" || catState === "bottom_groom") {
      catY = m.bottomSurfaceY;
      // Check if Ciwa spots Super Snow Eclipse!
      if (now > nextChaseAllowedAt && distToGecko < 250) {
        catState = "stalking";
        catDir = m.geckoWallX >= catX ? 1 : -1;
        catStateUntil = now + 1100;
        setCatClasses("stalking");
        showCatBubble("o_o ada cicak?!", 1100);
      } else if (catState === "bottom_groom") {
        setCatClasses("grooming");
        if (now > catStateUntil) {
          catState = "bottom_roam";
          catTargetX = m.bottomMinX + 20 + Math.random() * (m.bottomMaxX - m.bottomMinX - 40);
          catStateUntil = now + 3500 + Math.random() * 2000;
        }
      } else if (Math.abs(catX - catTargetX) > 4) {
        catDir = catTargetX > catX ? 1 : -1;
        catX += catDir * 2.2;
        setCatClasses("walking");
      } else {
        setCatClasses("");
        if (now > catStateUntil) {
          if (now > nextPerchReturnAt) {
            catState = "returning_to_jump";
            catTargetX = m.bottomMaxX - 15;
          } else {
            // Pick a fun spot or groom along the bottom shelf
            const spotRoll = Math.random();
            if (spotRoll < 0.25) {
              catState = "bottom_groom";
              catStateUntil = now + 3400;
              showCatBubble("*jilat jilat*~", 1800);
            } else if (spotRoll < 0.5) {
              catTargetX = m.bottomMaxX - 18;
              showCatBubble("isi jurnal bre!", 1800);
              catStateUntil = now + 3500 + Math.random() * 2000;
            } else if (spotRoll < 0.78) {
              catTargetX = m.bottomMinX + (m.bottomMaxX - m.bottomMinX) * 0.42;
              showCatBubble("semangat kerja!", 1800);
              catStateUntil = now + 3500 + Math.random() * 2000;
            } else {
              catTargetX = m.bottomMinX + 20 + Math.random() * (m.bottomMaxX - m.bottomMinX - 40);
              catStateUntil = now + 3500 + Math.random() * 2000;
            }
          }
        }
      }
    } else if (catState === "returning_to_jump") {
      catY = m.bottomSurfaceY;
      if (Math.abs(catX - catTargetX) > 6) {
        catDir = catTargetX > catX ? 1 : -1;
        catX += catDir * 2.6;
        setCatClasses("walking");
      } else {
        startCatJump("perch", m.cushionX, m.perchSurfaceY, "naik ah~");
      }
    } else if (catState === "stalking") {
      catY = m.bottomSurfaceY;
      catDir = m.geckoWallX >= catX ? 1 : -1;
      setCatClasses("stalking");
      if (now > catStateUntil) {
        catState = "chasing";
        catStateUntil = now + 3800 + Math.random() * 1400;
        showCatBubble("tangkap!! 🐾", 1400);
        showGeckoBubble("kaburrr!! 🦎", 1400);
      }
    } else if (catState === "chasing") {
      catY = m.bottomSurfaceY;
      setCatClasses("running");
      const targetGeckoX = Math.max(m.bottomMinX, Math.min(m.bottomMaxX, m.geckoWallX));
      if (Math.abs(targetGeckoX - catX) > 10) {
        catDir = targetGeckoX > catX ? 1 : -1;
        catX += catDir * 5.2;
      }
      if (now > catStateUntil) {
        catState = "bottom_roam";
        nextChaseAllowedAt = now + 11000;
        catStateUntil = now + 2600;
        catTargetX = catX;
        setCatClasses("happy");
        showCatBubble("hehe seru~", 1600);
        showGeckoBubble("*mlem* aman!", 1600);
        geckoPausedUntil = now + 1400;
      }
    }

    catActor.style.left = `${catX}px`;
    catActor.style.top = `${catY}px`;
    catFlip.style.transform = catDir === -1 ? "scaleX(-1)" : "scaleX(1)";
  }, 50);

  const GECKO_LINES = ["*mlem* ♥", "super snow!", "eclipse eyes ●_●", "semangat skripsi!"];
  let geckoLineIdx = 0;
  geckoActor.addEventListener("click", () => {
    showGeckoBubble(GECKO_LINES[geckoLineIdx % GECKO_LINES.length], 1600);
    geckoLineIdx += 1;
    geckoPausedUntil = Date.now() + 1400;
  });

  const CAT_LINES = [
    "meooow~ ♥",
    "*purrrrr* enak",
    "elus lagi dong!",
    "mana wet food?",
    "ciwa sayang yafi~",
    "ekor cicaknya lucu!"
  ];
  let catLineIdx = 0;
  catActor.addEventListener("click", () => {
    showCatBubble(CAT_LINES[catLineIdx % CAT_LINES.length], 2000);
    catLineIdx += 1;
    spawnCatParticles(["♥", "🐾"]);
    catActor.classList.add("happy");
    setTimeout(() => catActor.classList.remove("happy"), 1200);
    if (catState === "perch_sleep") {
      catState = "perch_idle";
      catStateUntil = Date.now() + 3000;
    }
  });

  catYarnBtn.addEventListener("click", () => {
    const m = getLayoutMetrics();
    catYarnBtn.classList.remove("bouncing");
    void catYarnBtn.offsetWidth;
    catYarnBtn.classList.add("bouncing");
    if (Math.abs(catY - m.perchSurfaceY) > 14) {
      startCatJump("perch", m.yarnX, m.perchSurfaceY, "bola benang! 🧶");
    } else {
      catState = "perch_play";
      catTargetX = m.yarnX;
      catStateUntil = Date.now() + 3400;
      showCatBubble("*tap tap* bola!", 1800);
    }
  });

  /* ---------------- 7. DAILY JOURNAL MODAL ---------------- */
  const journalModal = document.getElementById("journalModal");
  const journalDateLabel = document.getElementById("journalDateLabel");
  const journalStreakBadge = document.getElementById("journalStreakBadge");
  const journalBody = document.getElementById("journalBody");
  const journalWordCount = document.getElementById("journalWordCount");
  const g1 = document.getElementById("gratitude1");
  const g2 = document.getElementById("gratitude2");
  const g3 = document.getElementById("gratitude3");

  let journals = JSON.parse(localStorage.getItem("retrodesk_journals") || "{}");
  const k = todayKey();
  if (!journals[k]) {
    journals[k] = { mood: "🙂", g1: "", g2: "", g3: "", body: "" };
  }

  function updateJournalUI() {
    const entry = journals[k];
    const now = new Date();
    journalDateLabel.textContent = `${DAYS[now.getDay()]}, ${now.getDate()} ${MONTHS[now.getMonth()]}`;
    journalStreakBadge.textContent = `Tercatat: ${Object.keys(journals).length} hari`;
    g1.value = entry.g1 || "";
    g2.value = entry.g2 || "";
    g3.value = entry.g3 || "";
    journalBody.value = entry.body || "";
    document.querySelectorAll(".mood-btn").forEach(b => {
      b.classList.toggle("active", b.dataset.mood === entry.mood);
    });
    const words = (entry.body || "").trim().split(/\s+/).filter(Boolean).length;
    journalWordCount.textContent = `${words} kata`;
  }

  function saveJournal() {
    journals[k].g1 = g1.value;
    journals[k].g2 = g2.value;
    journals[k].g3 = g3.value;
    journals[k].body = journalBody.value;
    localStorage.setItem("retrodesk_journals", JSON.stringify(journals));
    const words = journalBody.value.trim().split(/\s+/).filter(Boolean).length;
    journalWordCount.textContent = `${words} kata`;
  }

  document.querySelectorAll(".mood-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      journals[k].mood = btn.dataset.mood;
      saveJournal();
      updateJournalUI();
    });
  });

  [g1, g2, g3, journalBody].forEach(el => el.addEventListener("input", saveJournal));

  document.getElementById("openJournalBtn").addEventListener("click", () => {
    updateJournalUI();
    journalModal.classList.add("open");
  });
  document.getElementById("closeJournalBtn").addEventListener("click", () => {
    journalModal.classList.remove("open");
  });
  journalModal.addEventListener("click", (e) => {
    if (e.target === journalModal) journalModal.classList.remove("open");
  });

  document.getElementById("exportJournalBtn").addEventListener("click", () => {
    const entry = journals[k];
    const md = `# Jurnal ${k}\n\n- **Mood:** ${entry.mood}\n\n## 3 Hal yang Disyukuri\n1. ${entry.g1}\n2. ${entry.g2}\n3. ${entry.g3}\n\n## Cerita Hari Ini\n${entry.body}\n`;
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `jurnal-${k}.md`;
    a.click();
    URL.revokeObjectURL(a.href);
  });

  /* ---------------- 9. THEME SWITCHER (SAGE <-> MONOKROM) & BACKUP ---------------- */
  const themeToggleBtn = document.getElementById("themeToggleBtn");
  let currentTheme = localStorage.getItem("retrodesk_theme") || "sage";

  function applyTheme() {
    if (currentTheme === "sage") {
      document.documentElement.setAttribute("data-theme", "sage");
      themeToggleBtn.textContent = "Tema: Sage";
    } else {
      document.documentElement.removeAttribute("data-theme");
      themeToggleBtn.textContent = "Tema: Mono";
    }
  }
  applyTheme();

  themeToggleBtn.addEventListener("click", () => {
    currentTheme = currentTheme === "sage" ? "mono" : "sage";
    localStorage.setItem("retrodesk_theme", currentTheme);
    applyTheme();
  });

  const BACKUP_KEYS = [
    "retrodesk_todos",
    "retrodesk_stickies_v3",
    "retrodesk_journals",
    "retrodesk_stats",
    "retrodesk_photo_mono",
    "retrodesk_theme"
  ];

  document.getElementById("backupBtn").addEventListener("click", () => {
    const payload = { exportedAt: new Date().toISOString(), data: {} };
    BACKUP_KEYS.forEach((key) => {
      const val = localStorage.getItem(key);
      if (val !== null) payload.data[key] = val;
    });
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `retrodesk-backup-${todayKey()}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  });

  const restoreFileInput = document.getElementById("restoreFileInput");
  document.getElementById("restoreBtn").addEventListener("click", () => {
    restoreFileInput.click();
  });
  restoreFileInput.addEventListener("change", (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || "{}"));
        const data = parsed.data || parsed;
        BACKUP_KEYS.forEach((key) => {
          if (typeof data[key] === "string") localStorage.setItem(key, data[key]);
        });
        location.reload();
      } catch {
        alert("File backup JSON tidak valid.");
      }
    };
    reader.readAsText(file);
    restoreFileInput.value = "";
  });

  /* ---------------- 10. LIVELY DRAG-TO-SCROLL & SCROLL BUTTONS ---------------- */
  function enableDragScroll(el) {
    if (!el) return;
    let isDown = false;
    let startY = 0;
    let startScroll = 0;
    let didDrag = false;

    el.addEventListener("mousedown", (e) => {
      if (e.button !== 0 || e.target.closest("button, input, textarea, .todo-drag")) return;
      isDown = true;
      didDrag = false;
      startY = e.clientY;
      startScroll = el.scrollTop;
    });

    window.addEventListener("mousemove", (e) => {
      if (!isDown) return;
      const dy = e.clientY - startY;
      if (Math.abs(dy) > 6) {
        didDrag = true;
        el.classList.add("dragging");
      }
      if (didDrag) el.scrollTop = startScroll - dy;
    });

    window.addEventListener("mouseup", () => {
      if (!isDown) return;
      isDown = false;
      el.classList.remove("dragging");
      if (didDrag) {
        const suppress = (ev) => { ev.stopPropagation(); ev.preventDefault(); };
        el.addEventListener("click", suppress, { capture: true, once: true });
        setTimeout(() => el.removeEventListener("click", suppress, true), 50);
      }
    });
  }

  enableDragScroll(todoListEl);
  enableDragScroll(agendaBox);

  document.getElementById("todoScrollUp").addEventListener("click", () => {
    todoListEl.scrollBy({ top: -90, behavior: "smooth" });
  });
  document.getElementById("todoScrollDown").addEventListener("click", () => {
    todoListEl.scrollBy({ top: 90, behavior: "smooth" });
  });
})();
