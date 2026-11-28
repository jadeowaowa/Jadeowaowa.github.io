(() => {
  const windows = Array.from(document.querySelectorAll(".window"));
  const taskList = document.getElementById("task-list");
  const startBtn = document.getElementById("start-btn");
  const startMenu = document.getElementById("start-menu");
  const startWinList = document.getElementById("start-window-list");
  const clockEl = document.getElementById("tray-clock");

  let topZ = 20;

  function isMobile() {
    return window.innerWidth <= 860;
  }

  function focusWindow(win) {
    windows.forEach((w) => w.classList.remove("active"));
    if (win && !win.classList.contains("minimized") && !win.classList.contains("closed")) {
      topZ += 1;
      win.style.zIndex = String(topZ);
      win.classList.add("active");
    }
    renderTaskbar();
  }

  function focusTopVisible() {
    const visible = windows
      .filter((w) => !w.classList.contains("minimized") && !w.classList.contains("closed"))
      .sort((a, b) => (parseInt(b.style.zIndex || "0", 10) - parseInt(a.style.zIndex || "0", 10)));
    focusWindow(visible[0] || null);
  }

  function minimizeWindow(win) {
    win.classList.remove("maximized", "active");
    win.classList.add("minimized");
    focusTopVisible();
  }

  function restoreWindow(win) {
    win.classList.remove("minimized", "closed");
    focusWindow(win);
  }

  function toggleMaximize(win) {
    win.classList.remove("minimized", "closed");
    win.classList.toggle("maximized");
    focusWindow(win);
  }

  function closeWindow(win) {
    win.classList.remove("maximized", "active");
    win.classList.add("closed");
    focusTopVisible();
  }

  function resetDesktop() {
    windows.forEach((w) => {
      w.classList.remove("minimized", "closed", "maximized");
      w.dataset.tx = "0";
      w.dataset.ty = "0";
      w.style.transform = "";
      w.style.zIndex = "";
    });
    focusWindow(windows[0]);
    closeStartMenu();
  }

  function renderTaskbar() {
    taskList.innerHTML = "";
    windows.forEach((win) => {
      if (win.classList.contains("closed")) return;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "task-tab";
      if (win.classList.contains("active")) btn.classList.add("active");
      if (win.classList.contains("minimized")) btn.classList.add("minimized");
      btn.textContent = `${win.dataset.icon || ""} ${win.dataset.title || "Window"}`.trim();
      btn.addEventListener("click", () => {
        if (win.classList.contains("minimized")) {
          restoreWindow(win);
        } else if (win.classList.contains("active")) {
          minimizeWindow(win);
        } else {
          focusWindow(win);
        }
      });
      taskList.appendChild(btn);
    });
  }

  function renderStartWindows() {
    startWinList.innerHTML = "";
    windows.forEach((win) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "start-item";
      btn.textContent = `${win.dataset.icon || ""} ${win.dataset.title || "Window"}`.trim();
      btn.addEventListener("click", () => {
        restoreWindow(win);
        closeStartMenu();
      });
      startWinList.appendChild(btn);
    });
  }

  function closeStartMenu() {
    startMenu.hidden = true;
    startBtn.setAttribute("aria-expanded", "false");
  }

  function toggleStartMenu() {
    const opening = startMenu.hidden;
    startMenu.hidden = !opening;
    startBtn.setAttribute("aria-expanded", String(opening));
  }

  // Wire up each window: focus, controls, and smooth pointer dragging
  windows.forEach((win) => {
    win.addEventListener("pointerdown", () => {
      if (!win.classList.contains("active")) focusWindow(win);
    });

    const titlebar = win.querySelector(".titlebar");
    titlebar.addEventListener("dblclick", (e) => {
      if (e.target.closest(".win-controls")) return;
      toggleMaximize(win);
    });

    win.querySelectorAll(".ctrl").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const action = btn.dataset.action;
        if (action === "minimize") minimizeWindow(win);
        else if (action === "maximize") toggleMaximize(win);
        else if (action === "close") closeWindow(win);
      });
    });

    titlebar.addEventListener("pointerdown", (e) => {
      if (isMobile() || e.button !== 0) return;
      if (e.target.closest(".win-controls")) return;
      if (win.classList.contains("maximized")) return;

      focusWindow(win);
      win.classList.add("dragging");

      const startX = e.clientX;
      const startY = e.clientY;
      const origX = parseFloat(win.dataset.tx || "0");
      const origY = parseFloat(win.dataset.ty || "0");
      const startRect = win.getBoundingClientRect();

      const minDy = -startRect.top + 4;
      const maxDy = (window.innerHeight - 78) - startRect.top;

      let curX = origX;
      let curY = origY;

      function onMove(ev) {
        const dx = ev.clientX - startX;
        const dy = Math.max(minDy, Math.min(maxDy, ev.clientY - startY));
        curX = origX + dx;
        curY = origY + dy;
        win.style.transform = `translate3d(${curX}px, ${curY}px, 0)`;
      }

      function onUp() {
        win.classList.remove("dragging");
        win.dataset.tx = String(curX);
        win.dataset.ty = String(curY);
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
      }

      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
    });
  });

  // Start menu & shortcut actions
  startBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    toggleStartMenu();
  });

  document.addEventListener("click", (e) => {
    if (!startMenu.hidden && !startMenu.contains(e.target) && e.target !== startBtn) {
      closeStartMenu();
    }
  });

  document.getElementById("start-reset-btn").addEventListener("click", resetDesktop);
  document.getElementById("desk-reset-btn").addEventListener("click", resetDesktop);
  document.getElementById("start-min-all-btn").addEventListener("click", () => {
    windows.forEach((w) => {
      w.classList.remove("maximized", "active");
      w.classList.add("minimized");
    });
    renderTaskbar();
    closeStartMenu();
  });

  // Live tray clock
  function updateClock() {
    const now = new Date();
    clockEl.textContent = now.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  }
  updateClock();
  setInterval(updateClock, 15000);

  renderStartWindows();
  renderTaskbar();
})();