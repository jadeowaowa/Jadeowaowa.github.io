(() => {
  const windows = Array.from(document.querySelectorAll(".window"));
  const taskTabs = document.getElementById("task-tabs");
  const startBtn = document.getElementById("start-btn");
  const startMenu = document.getElementById("start-menu");
  const startApps = document.getElementById("start-apps");
  const ctxMenu = document.getElementById("ctx-menu");
  const clockEl = document.getElementById("tray-clock");
  const soundBtn = document.getElementById("tray-sound");

  let topZ = 30;

  // === Opt-In Web Audio Synth (Muted by Default) ===
  let soundOn = false;
  let audioCtx = null;

  function ensureAudio() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === "suspended") audioCtx.resume();
    return audioCtx;
  }

  function playTone(freq, dur = 0.05, type = "sine", vol = 0.04, delay = 0) {
    if (!soundOn) return;
    const ac = ensureAudio();
    if (!ac) return;
    const now = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(vol, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + dur + 0.01);
  }

  const sfx = {
    click()   { playTone(680, 0.04, "triangle", 0.032); },
    min()     { playTone(360, 0.06, "sine", 0.03); },
    open()    { playTone(520, 0.045, "sine", 0.03); playTone(740, 0.05, "sine", 0.028, 0.035); },
    approve() { playTone(523.25, 0.08, "triangle", 0.04, 0); playTone(659.25, 0.08, "triangle", 0.04, 0.07); playTone(783.99, 0.12, "triangle", 0.04, 0.14); },
    deny()    { playTone(185, 0.09, "sawtooth", 0.03, 0); playTone(145, 0.14, "sawtooth", 0.03, 0.1); }
  };

  function setSound(next) {
    soundOn = Boolean(next);
    soundBtn.setAttribute("aria-pressed", String(soundOn));
    soundBtn.textContent = soundOn ? "SFX: On" : "SFX: Off";
    if (soundOn) sfx.open();
  }

  function isMobile() {
    return window.innerWidth <= 960;
  }

  // === Tight, Balanced Widescreen Desktop Layout ===
  function layoutDesktop() {
    if (isMobile()) return;
    const W = window.innerWidth;
    const H = window.innerHeight - 40;
    const rail = 106;
    const availW = W - rail - 24;

    const sys = document.getElementById("win-sys");
    const exp = document.getElementById("win-explorer");
    const cmd = document.getElementById("win-cmd");
    const magi = document.getElementById("win-magi");

    const maxCluster = Math.min(availW, 1280);
    const sysW = Math.min(525, Math.max(430, Math.floor(maxCluster * 0.41)));
    const expW = Math.min(710, Math.max(540, Math.floor(maxCluster * 0.56)));
    const cmdW = sysW;
    const magiW = Math.min(460, Math.max(390, Math.floor(maxCluster * 0.37)));

    sys.style.width = `${sysW}px`;
    exp.style.width = `${expW}px`;
    cmd.style.width = `${cmdW}px`;
    magi.style.width = `${magiW}px`;

    sys.style.height = "";
    exp.style.height = "";
    cmd.style.height = "";
    magi.style.height = "";

    const topGap = 24;
    const clusterW = sysW + expW + topGap;
    const ox = rail + Math.max(0, Math.floor((availW - clusterW) * 0.48));

    const sysH = sys.offsetHeight || 340;
    const expH = exp.offsetHeight || 425;
    const cmdH = cmd.offsetHeight || 295;
    const magiH = magi.offsetHeight || 255;

    const totalH = Math.max(sysH + cmdH, expH + magiH) + 22;
    const topY = Math.max(16, Math.floor((H - totalH) * 0.42));

    const sysX = ox;
    const sysY = topY;
    const expX = Math.min(W - expW - 16, ox + sysW + topGap);
    const expY = topY + 12;

    const cmdX = ox;
    const cmdY = Math.min(H - cmdH - 14, sysY + sysH + 20);

    const magiX = Math.min(W - magiW - 18, Math.max(cmdX + cmdW + 24, expX + 44));
    const magiY = Math.min(H - magiH - 14, expY + expH + 18);

    place(sys, sysX, sysY);
    place(exp, expX, expY);
    place(cmd, cmdX, cmdY);
    place(magi, magiX, magiY);
  }

  function place(win, x, y) {
    win.style.left = `${Math.max(10, Math.round(x))}px`;
    win.style.top = `${Math.max(8, Math.round(y))}px`;
  }

  // === Window Manager ===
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
    const vis = windows
      .filter((w) => !w.classList.contains("minimized") && !w.classList.contains("closed"))
      .sort((a, b) => parseInt(b.style.zIndex || "0", 10) - parseInt(a.style.zIndex || "0", 10));
    focusWindow(vis[0] || null);
  }

  function openWindow(win) {
    if (!win) return;
    const wasHidden = win.classList.contains("minimized") || win.classList.contains("closed");
    win.classList.remove("minimized", "closed");
    focusWindow(win);
    if (wasHidden) sfx.open();
  }

  function minimizeWindow(win) {
    win.classList.remove("maximized", "active");
    win.classList.add("minimized");
    sfx.min();
    focusTopVisible();
  }

  function closeWindow(win) {
    win.classList.remove("maximized", "active");
    win.classList.add("closed");
    sfx.min();
    focusTopVisible();
  }

  function toggleMaximize(win) {
    win.classList.remove("minimized", "closed");
    win.classList.toggle("maximized");
    sfx.click();
    focusWindow(win);
  }

  function resetDesktop() {
    windows.forEach((w) => w.classList.remove("minimized", "closed", "maximized", "resized"));
    layoutDesktop();
    focusWindow(document.getElementById("win-explorer"));
    closeMenus();
    sfx.open();
  }

  function renderTaskbar() {
    taskTabs.innerHTML = "";
    windows.forEach((win) => {
      if (win.classList.contains("closed")) return;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "task-tab";
      if (win.classList.contains("active")) btn.classList.add("active");
      if (win.classList.contains("minimized")) btn.classList.add("minimized");
      btn.textContent = win.dataset.short || win.dataset.title;
      btn.addEventListener("click", () => {
        if (win.classList.contains("minimized")) openWindow(win);
        else if (win.classList.contains("active")) minimizeWindow(win);
        else { focusWindow(win); sfx.click(); }
      });
      taskTabs.appendChild(btn);
    });
  }

  function renderStartApps() {
    startApps.innerHTML = "";
    windows.forEach((win) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "start-link";
      btn.textContent = win.dataset.short || win.dataset.title;
      btn.addEventListener("click", () => {
        openWindow(win);
        closeMenus();
      });
      startApps.appendChild(btn);
    });
  }

  function closeMenus() {
    startMenu.hidden = true;
    startBtn.setAttribute("aria-expanded", "false");
    ctxMenu.hidden = true;
  }

  // Dragging, Resizing, and Controls
  windows.forEach((win) => {
    win.addEventListener("pointerdown", () => {
      if (!win.classList.contains("active")) focusWindow(win);
    });

    const tb = win.querySelector(".titlebar");
    tb.addEventListener("dblclick", (e) => {
      if (e.target.closest(".win-controls")) return;
      toggleMaximize(win);
    });

    win.querySelectorAll(".ctrl").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const act = btn.dataset.action;
        if (act === "minimize") minimizeWindow(win);
        else if (act === "maximize") toggleMaximize(win);
        else if (act === "close") closeWindow(win);
      });
    });

    tb.addEventListener("pointerdown", (e) => {
      if (isMobile() || e.button !== 0) return;
      if (e.target.closest(".win-controls")) return;
      if (win.classList.contains("maximized")) return;

      closeMenus();
      focusWindow(win);
      win.classList.add("dragging");

      const rect = win.getBoundingClientRect();
      const offsetX = e.clientX - rect.left;
      const offsetY = e.clientY - rect.top;

      function onMove(ev) {
        const maxLeft = window.innerWidth - 90;
        const maxTop = window.innerHeight - 74;
        const nextLeft = Math.max(-rect.width + 120, Math.min(maxLeft, ev.clientX - offsetX));
        const nextTop = Math.max(4, Math.min(maxTop, ev.clientY - offsetY));
        win.style.left = `${nextLeft}px`;
        win.style.top = `${nextTop}px`;
      }

      function onUp() {
        win.classList.remove("dragging");
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
      }

      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
    });

    const grip = win.querySelector(".resize-grip");
    if (grip) {
      grip.addEventListener("pointerdown", (e) => {
        if (isMobile() || e.button !== 0 || win.classList.contains("maximized")) return;
        e.stopPropagation();
        closeMenus();
        focusWindow(win);
        win.classList.add("resizing", "resized");

        const rect = win.getBoundingClientRect();
        const startX = e.clientX;
        const startY = e.clientY;
        const minW = parseInt(win.dataset.minW || "360", 10);
        const minH = parseInt(win.dataset.minH || "220", 10);

        function onMove(ev) {
          const maxW = window.innerWidth - rect.left - 8;
          const maxH = window.innerHeight - 40 - rect.top - 8;
          const nextW = Math.max(minW, Math.min(maxW, rect.width + (ev.clientX - startX)));
          const nextH = Math.max(minH, Math.min(maxH, rect.height + (ev.clientY - startY)));
          win.style.width = `${Math.round(nextW)}px`;
          win.style.height = `${Math.round(nextH)}px`;
        }

        function onUp() {
          win.classList.remove("resizing");
          window.removeEventListener("pointermove", onMove);
          window.removeEventListener("pointerup", onUp);
        }

        window.addEventListener("pointermove", onMove);
        window.addEventListener("pointerup", onUp);
      });
    }
  });

  document.querySelectorAll("[data-open]").forEach((el) => {
    el.addEventListener("click", () => {
      openWindow(document.getElementById(el.dataset.open));
    });
  });

  // === Right-Click Desktop Context Menu ===
  document.addEventListener("contextmenu", (e) => {
    if (isMobile()) return;
    if (e.target.closest(".window, .taskbar, .start-menu, .ctx-menu, .desk-icon")) return;
    e.preventDefault();
    closeMenus();

    if (window.DigitalRain) {
      const st = window.DigitalRain.status();
      document.getElementById("ctx-rain-theme").textContent =
        st.theme === "blue" ? "Rain: Switch to Green" : "Rain: Switch to Blue";
      document.getElementById("ctx-rain-pause").textContent =
        st.running ? "Pause Digital Rain" : "Resume Digital Rain";
    }
    document.getElementById("ctx-sound").textContent =
      soundOn ? "SFX: Mute Sound" : "SFX: Enable Sound";

    ctxMenu.hidden = false;
    const mw = ctxMenu.offsetWidth || 200;
    const mh = ctxMenu.offsetHeight || 210;
    const x = Math.min(e.clientX, window.innerWidth - mw - 8);
    const y = Math.min(e.clientY, window.innerHeight - 40 - mh - 8);
    ctxMenu.style.left = `${Math.max(8, x)}px`;
    ctxMenu.style.top = `${Math.max(8, y)}px`;
  });

  ctxMenu.addEventListener("click", (e) => {
    const item = e.target.closest("[data-ctx]");
    if (!item) return;
    const action = item.dataset.ctx;
    if (action === "cmd") {
      openWindow(document.getElementById("win-cmd"));
      document.getElementById("cmd-input").focus();
    } else if (action === "projects") {
      openWindow(document.getElementById("win-explorer"));
    } else if (action === "rain-theme" && window.DigitalRain) {
      const cur = window.DigitalRain.status().theme;
      window.DigitalRain.setTheme(cur === "blue" ? "green" : "blue");
      sfx.click();
    } else if (action === "rain-pause" && window.DigitalRain) {
      window.DigitalRain.toggle();
      sfx.click();
    } else if (action === "sound") {
      setSound(!soundOn);
    } else if (action === "reset") {
      resetDesktop();
    }
    closeMenus();
  });

  // === APP 1: System Properties Tabs ===
  const tabs = document.querySelectorAll(".xp-tab");
  const panels = document.querySelectorAll(".tab-panel");
  tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      tabs.forEach((t) => {
        t.classList.remove("active");
        t.setAttribute("aria-selected", "false");
      });
      panels.forEach((p) => p.classList.remove("active"));
      tab.classList.add("active");
      tab.setAttribute("aria-selected", "true");
      document.getElementById(tab.dataset.tab).classList.add("active");
      sfx.click();
    });
  });

  // === APP 2: C:\Projects Explorer ===
  const PROJECTS = {
    scarlett: {
      path: "C:\\Users\\Jade\\Projects\\scarlett-layer",
      title: "Scarlett Layer",
      stack: "C++  •  Rust  •  Direct3D 12  •  Windows",
      url: "https://github.com/jadeowaowa/scarlett-layer",
      body: [
        "Xbox Scarlett to Windows Direct3D 12 compatibility layer focused on translating console graphics API calls and lifting RDNA2 shaders onto desktop GPUs.",
        "Built custom D3D12 device and command-queue shims alongside an RDNA2 shader translation pipeline."
      ]
    },
    magi: {
      path: "C:\\Users\\Jade\\Projects\\sc-magi-01",
      title: "S.C. MAGI-01 (In Development)",
      stack: "Rust  •  Local LLM (Qwen3.5)  •  Ed25519  •  SHA-256",
      url: "",
      body: [
        "Local-first advisory quorum engine built in Rust that gates sensitive system commands before execution.",
        "Three cores (Melchior, Balthasar, Casper) combine deterministic policy rules with local Qwen3.5 inference, Ed25519 cryptographic voting, a SHA-256 hash-chained audit ledger, and a human enactment gate."
      ]
    },
    readme: {
      path: "C:\\Users\\Jade\\Projects\\README.txt",
      title: "README.txt",
      stack: "Falls Church, VA  •  Open-source bounties & systems roles",
      url: "https://github.com/jadeowaowa",
      body: [
        "I build low-level Windows tooling, graphics translation layers, and Rust utilities. Also studying Paralegal Studies at Northern Virginia Community College.",
        "Tip: Right-click the rain background for desktop options, drag any window corner to resize, or hit Tab inside cmd.exe for command autocomplete."
      ]
    }
  };

  const explorerAddr = document.getElementById("explorer-addr");
  const explorerGo = document.getElementById("explorer-go");
  const explorerPreview = document.getElementById("explorer-preview");
  const explorerStatus = document.getElementById("explorer-status");

  function selectProject(key, playSound = false) {
    const p = PROJECTS[key] || PROJECTS.scarlett;
    document.querySelectorAll(".file-row").forEach((r) => {
      r.classList.toggle("selected", r.dataset.selectProj === key);
    });
    explorerAddr.textContent = p.path;
    if (p.url) {
      explorerGo.href = p.url;
      explorerGo.classList.remove("disabled");
    } else {
      explorerGo.removeAttribute("href");
      explorerGo.classList.add("disabled");
    }

    const linkBtn = p.url
      ? `<a class="glass-btn primary" href="${p.url}" target="_blank" rel="noopener">Open on GitHub ↗</a>`
      : `<button class="glass-btn primary" type="button" id="preview-open-magi">Open Live MAGI-01 Widget</button>`;

    explorerPreview.innerHTML = `
      <h3>${p.title}</h3>
      <div class="preview-stack">${p.stack}</div>
      ${p.body.map((t) => `<p>${t}</p>`).join("")}
      <div class="preview-actions">${linkBtn}</div>
    `;

    const magiTrigger = document.getElementById("preview-open-magi");
    if (magiTrigger) {
      magiTrigger.addEventListener("click", () => openWindow(document.getElementById("win-magi")));
    }
    explorerStatus.textContent = `Selected: ${p.title}`;
    if (playSound) sfx.click();
  }

  document.querySelectorAll("[data-select-proj]").forEach((btn) => {
    btn.addEventListener("click", () => {
      selectProject(btn.dataset.selectProj, true);
      openWindow(document.getElementById("win-explorer"));
    });
  });

  // === APP 3: Working cmd.exe + Tab Autocomplete ===
  const cmdScreen = document.getElementById("cmd-screen");
  const cmdOutput = document.getElementById("cmd-output");
  const cmdForm = document.getElementById("cmd-form");
  const cmdInput = document.getElementById("cmd-input");
  const CMD_LIST = [
    "help", "whoami", "dir", "ls", "scarlett", "magi",
    "exp", "edu", "contact", "resume", "quorum",
    "rain blue", "rain green", "rain pause",
    "sound on", "sound off", "reset", "cls", "clear"
  ];
  const history = [];
  let histIdx = -1;

  function printCmd(text, cls = "") {
    const div = document.createElement("div");
    div.className = `cmd-line ${cls}`.trim();
    div.textContent = text;
    cmdOutput.appendChild(div);
    cmdScreen.scrollTop = cmdScreen.scrollHeight;
  }

  function bootCmd() {
    cmdOutput.innerHTML = "";
    printCmd("JadeOS [Version 5.1.2600 // Royale Glass]", "dim");
    printCmd("Type 'help' (Tab autocompletes).\n", "dim");
    printCmd("C:\\Users\\Jade> whoami", "hi");
    printCmd("jade arnett — systems dev (rust, c++, python, d3d12)");
    printCmd("paralegal @ nova | falls church, va | github.com/jadeowaowa\n", "dim");
  }

  function commonPrefix(list) {
    if (!list.length) return "";
    let prefix = list[0];
    for (let i = 1; i < list.length; i++) {
      while (!list[i].startsWith(prefix)) prefix = prefix.slice(0, -1);
    }
    return prefix;
  }

  function runCmd(raw) {
    const trimmed = raw.trim();
    printCmd(`C:\\Users\\Jade> ${trimmed}`, "hi");
    if (!trimmed) return;

    history.unshift(trimmed);
    histIdx = -1;
    const cmd = trimmed.toLowerCase();

    if (cmd === "help") {
      printCmd("Commands: whoami, dir, scarlett, magi, exp, edu, contact, resume, quorum,");
      printCmd("          rain [blue|green|pause], sound [on|off], reset, cls");
    } else if (cmd === "whoami") {
      printCmd("Jade Arnett — Rust / C++ / Python / Direct3D 12 developer.");
      printCmd("Paralegal Studies @ Northern Virginia Community College (Falls Church, VA).");
    } else if (cmd === "dir" || cmd === "ls") {
      printCmd(" <DIR>  scarlett-layer    github.com/jadeowaowa/scarlett-layer");
      printCmd(" <DIR>  sc-magi-01        local rust quorum engine (in progress)");
      printCmd(" <FILE> README.txt");
    } else if (cmd === "scarlett") {
      selectProject("scarlett");
      openWindow(document.getElementById("win-explorer"));
      printCmd("Opened scarlett-layer in C:\\Projects.", "ok");
    } else if (cmd === "magi") {
      selectProject("magi");
      openWindow(document.getElementById("win-magi"));
      printCmd("Focused S.C. MAGI-01 monitor.", "ok");
    } else if (cmd === "exp") {
      printCmd("2025–2026 Computer Sales Expert @ BDS Connected Solutions (Qualcomm)");
      printCmd("2026      Receptionist @ Woofgang Bakery");
      printCmd("2024–2025 Head Cashier / Cashier @ Lowe's Companies, Inc.");
      printCmd("2022–2023 Teen Court Advocate @ Fayette County District Courts");
    } else if (cmd === "edu") {
      printCmd("Northern Virginia Community College — A.A.S. Legal Assistant / Paralegal (2026–2028)");
      printCmd("Certs: Windows 11 Essentials (2026), Gaming Essentials, M365 Essentials");
    } else if (cmd === "contact") {
      printCmd("Email:    jademichellearnett@gmail.com");
      printCmd("GitHub:   https://github.com/jadeowaowa");
      printCmd("LinkedIn: https://www.linkedin.com/in/jadearnett");
    } else if (cmd === "resume") {
      window.open("resume.pdf", "_blank", "noopener");
      printCmd("Opening resume.pdf in a new tab...", "ok");
    } else if (cmd === "quorum") {
      openWindow(document.getElementById("win-magi"));
      triggerQuorum();
      printCmd("Dispatched test proposal to S.C. MAGI-01.", "ok");
    } else if (cmd.startsWith("rain")) {
      const arg = cmd.split(/\s+/)[1] || "";
      if (!window.DigitalRain) {
        printCmd("Rain module unavailable.", "err");
      } else if (arg === "green" || arg === "blue") {
        window.DigitalRain.setTheme(arg);
        printCmd(`Digital rain theme set to ${arg}.`, "ok");
      } else if (arg === "pause" || arg === "toggle" || arg === "play") {
        const on = window.DigitalRain.toggle();
        printCmd(`Digital rain ${on ? "resumed" : "paused"}.`, "ok");
      } else {
        printCmd("Usage: rain blue | rain green | rain pause", "dim");
      }
    } else if (cmd.startsWith("sound")) {
      const arg = cmd.split(/\s+/)[1] || "";
      if (arg === "on") setSound(true);
      else if (arg === "off") setSound(false);
      else setSound(!soundOn);
      printCmd(`Interface SFX ${soundOn ? "enabled" : "muted"}.`, "ok");
    } else if (cmd === "reset") {
      resetDesktop();
      printCmd("Window layout reset.", "ok");
    } else if (cmd === "cls" || cmd === "clear") {
      cmdOutput.innerHTML = "";
    } else {
      printCmd(`'${trimmed}' is not recognized. Type 'help' for a list of commands.`, "err");
    }
  }

  cmdScreen.addEventListener("click", () => cmdInput.focus());
  cmdForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const val = cmdInput.value;
    cmdInput.value = "";
    runCmd(val);
  });

  cmdInput.addEventListener("keydown", (e) => {
    if (e.key === "Tab") {
      e.preventDefault();
      const val = cmdInput.value.toLowerCase().trimStart();
      if (!val) return;
      const matches = CMD_LIST.filter((c) => c.startsWith(val));
      if (matches.length === 1) {
        cmdInput.value = matches[0];
        sfx.click();
      } else if (matches.length > 1) {
        const cp = commonPrefix(matches);
        if (cp.length > val.length) cmdInput.value = cp;
        else printCmd(matches.join("   "), "dim");
      }
    } else if (e.key === "ArrowUp" && history.length) {
      e.preventDefault();
      histIdx = Math.min(history.length - 1, histIdx + 1);
      cmdInput.value = history[histIdx];
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      histIdx = Math.max(-1, histIdx - 1);
      cmdInput.value = histIdx === -1 ? "" : history[histIdx];
    }
  });

  // === APP 4: S.C. MAGI-01 Live Quorum Simulation ===
  let blockNum = 42;
  let quorumBusy = false;
  const magiRunBtn = document.getElementById("magi-run");
  const magiSelect = document.getElementById("magi-select");
  const magiLog = document.getElementById("magi-log");
  const magiSeq = document.getElementById("magi-seq");
  const nodeEls = [
    document.getElementById("node-melchior"),
    document.getElementById("node-balthasar"),
    document.getElementById("node-casper")
  ];

  function fakeHex(len) {
    const chars = "0123456789abcdef";
    let out = "";
    for (let i = 0; i < len; i++) out += chars[Math.floor(Math.random() * 16)];
    return out;
  }

  function triggerQuorum() {
    if (quorumBusy) return;
    quorumBusy = true;
    magiRunBtn.disabled = true;

    const mode = magiSelect.value;
    const danger = mode === "danger";
    const cmdText = magiSelect.options[magiSelect.selectedIndex].text;

    magiLog.textContent = `Evaluating "${cmdText}" across 3 nodes...`;
    nodeEls.forEach((n) => {
      n.className = "magi-node voting";
      n.querySelector(".node-vote").textContent = "VOTING...";
    });

    const delays = [220, 480, 740];
    nodeEls.forEach((n, idx) => {
      setTimeout(() => {
        n.className = `magi-node ${danger ? "reject" : "approve"}`;
        n.querySelector(".node-vote").textContent = danger ? "DENY" : "APPROVE";
        sfx.click();
      }, delays[idx]);
    });

    setTimeout(() => {
      blockNum += 1;
      magiSeq.textContent = `BLOCK #${String(blockNum).padStart(4, "0")}`;
      const sig = fakeHex(12);
      if (danger) {
        magiLog.textContent = `CONSENSUS 0/3 — BLOCKED BY POLICY GATE. sha256:${sig}...`;
        sfx.deny();
      } else {
        magiLog.textContent = `CONSENSUS 3/3 — SIGNED (ed25519:${sig}...). Ready for human gate.`;
        sfx.approve();
      }
      quorumBusy = false;
      magiRunBtn.disabled = false;
    }, 820);
  }

  magiRunBtn.addEventListener("click", triggerQuorum);

  // Start menu, tray & global shortcuts
  startBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    ctxMenu.hidden = true;
    const open = startMenu.hidden;
    startMenu.hidden = !open;
    startBtn.setAttribute("aria-expanded", String(open));
    sfx.click();
  });

  document.addEventListener("click", (e) => {
    if (!startMenu.hidden && !startMenu.contains(e.target) && e.target !== startBtn) {
      startMenu.hidden = true;
      startBtn.setAttribute("aria-expanded", "false");
    }
    if (!ctxMenu.hidden && !ctxMenu.contains(e.target)) {
      ctxMenu.hidden = true;
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeMenus();
  });

  const rainToggleBtn = document.getElementById("btn-rain-toggle");
  if (rainToggleBtn && window.DigitalRain) {
    rainToggleBtn.addEventListener("click", () => {
      const cur = window.DigitalRain.status().theme;
      window.DigitalRain.setTheme(cur === "blue" ? "green" : "blue");
      sfx.click();
      closeMenus();
    });
  }

  soundBtn.addEventListener("click", () => setSound(!soundOn));
  document.getElementById("btn-reset").addEventListener("click", resetDesktop);
  document.getElementById("tray-reset").addEventListener("click", resetDesktop);
  document.getElementById("btn-min-all").addEventListener("click", () => {
    windows.forEach((w) => {
      w.classList.remove("maximized", "active");
      w.classList.add("minimized");
    });
    sfx.min();
    renderTaskbar();
    closeMenus();
  });

  function updateClock() {
    clockEl.textContent = new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  }
  updateClock();
  setInterval(updateClock, 15000);

  selectProject("scarlett");
  bootCmd();
  renderStartApps();
  layoutDesktop();
  focusWindow(document.getElementById("win-explorer"));

  window.addEventListener("resize", () => {
    if (!isMobile()) {
      windows.forEach((w) => {
        if (!w.style.left) layoutDesktop();
      });
    }
  });
})();