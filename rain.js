(() => {
  const canvas = document.getElementById("rain-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d", { alpha: false });

  const KATAKANA = "ï½±ï½²ï½³ï½´ï½µï½¶ï½·ï½¸ï½¹ï½ºï½»ï½¼ï½½ï½¾ï½¿ï¾€ï¾ï¾‚ï¾ƒï¾„ï¾…ï¾†ï¾‡ï¾ˆï¾‰ï¾Šï¾‹ï¾Œï¾ï¾Žï¾ï¾ï¾‘ï¾’ï¾“ï¾”ï¾•ï¾–ï¾—ï¾˜ï¾™ï¾šï¾›ï¾œï¾";
  const SYMBOLS  = "0123456789:=*+-<>|Â¦";
  const KANJI    = "é›»è„³ç¶²é›¶å£±å¼å‚é–€æ ¸éµå½±å¤¢é¡å®™æ©Ÿæ§‹è¨¼å‰µå¾‹è¨˜éŒ²é­‚å…‰é—‡é¾æ˜Ÿ";

  const THEMES = {
    green: {
      bg: "#02090c",
      head: "#ebfff5",
      glow: "rgba(64, 255, 145, 0.9)",
      rgb: [32, 238, 112],
      farRgb: [14, 130, 72]
    },
    blue: {
      bg: "#020814",
      head: "#edf8ff",
      glow: "rgba(90, 200, 255, 0.9)",
      rgb: [56, 178, 255],
      farRgb: [22, 92, 185]
    }
  };

  let theme = "blue";
  let paused = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let streams = [];
  let width = 0;
  let height = 0;
  let dpr = 1;
  let lastFrame = 0;
  const FRAME_MS = 42;

  function randomGlyph() {
    const r = Math.random();
    if (r < 0.11) {
      return { ch: KANJI[Math.floor(Math.random() * KANJI.length)], mirror: false };
    }
    if (r < 0.34) {
      return { ch: SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)], mirror: false };
    }
    return { ch: KATAKANA[Math.floor(Math.random() * KATAKANA.length)], mirror: true };
  }

  function makeStream(colIndex, fontSize, isFar, randomStart) {
    const len = isFar
      ? 9 + Math.floor(Math.random() * 12)
      : 12 + Math.floor(Math.random() * 18);
    const chars = [];
    for (let i = 0; i < len; i++) chars.push(randomGlyph());

    const rows = Math.ceil(height / fontSize) + len + 6;
    const startRow = randomStart
      ? Math.floor(Math.random() * rows) - len
      : -Math.floor(Math.random() * 24) - 2;

    return {
      x: colIndex * fontSize + fontSize * 0.5,
      y: startRow,
      speed: isFar ? 0.22 + Math.random() * 0.24 : 0.42 + Math.random() * 0.52,
      fontSize,
      isFar,
      len,
      chars,
      acc: 0
    };
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    streams = [];
    const farSize = 14;
    const nearSize = width < 768 ? 16 : 19;

    const farCols = Math.ceil(width / farSize);
    for (let c = 0; c < farCols; c++) {
      if (Math.random() < 0.55) streams.push(makeStream(c, farSize, true, true));
    }

    const nearCols = Math.ceil(width / nearSize);
    for (let c = 0; c < nearCols; c++) {
      if (Math.random() < 0.78) streams.push(makeStream(c, nearSize, false, true));
    }

    drawFrame(false);
  }

  function drawChar(glyph, x, y) {
    if (glyph.mirror) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(-1, 1);
      ctx.fillText(glyph.ch, 0, 0);
      ctx.restore();
    } else {
      ctx.fillText(glyph.ch, x, y);
    }
  }

  function drawFrame(advance = true) {
    const pal = THEMES[theme] || THEMES.green;
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, width, height);
    ctx.textAlign = "center";
    ctx.textBaseline = "top";

    for (let sIdx = 0; sIdx < streams.length; sIdx++) {
      const s = streams[sIdx];
      const fs = s.fontSize;

      if (advance) {
        s.acc += s.speed;
        while (s.acc >= 1) {
          s.acc -= 1;
          s.y += 1;
          s.chars.pop();
          s.chars.unshift(randomGlyph());
        }
        if (Math.random() < 0.25) {
          const idx = Math.floor(Math.random() * s.chars.length);
          s.chars[idx] = randomGlyph();
        }
        if ((s.y - s.len) * fs > height + fs * 2) {
          streams[sIdx] = makeStream(Math.floor(s.x / fs), fs, s.isFar, false);
          continue;
        }
      }

      ctx.font = `${s.isFar ? "" : "bold "}${fs}px Consolas, "MS Gothic", "Yu Gothic", monospace`;
      const [r, g, b] = s.isFar ? pal.farRgb : pal.rgb;

      for (let i = s.len - 1; i >= 0; i--) {
        const py = (s.y - i) * fs;
        if (py < -fs || py > height) continue;

        if (i === 0 && !s.isFar) {
          ctx.shadowColor = pal.glow;
          ctx.shadowBlur = 10;
          ctx.fillStyle = pal.head;
          drawChar(s.chars[i], s.x, py);
          ctx.shadowBlur = 0;
        } else {
          const t = 1 - i / s.len;
          const alpha = s.isFar ? t * 0.42 : Math.pow(t, 1.35) * 0.88;
          ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(2)})`;
          drawChar(s.chars[i], s.x, py);
        }
      }
    }
  }

  function loop(ts) {
    if (!paused && !document.hidden && ts - lastFrame >= FRAME_MS) {
      lastFrame = ts;
      drawFrame(true);
    }
    requestAnimationFrame(loop);
  }

  window.DigitalRain = {
    setTheme(next) {
      if (THEMES[next]) {
        theme = next;
        drawFrame(false);
        return true;
      }
      return false;
    },
    toggle() {
      paused = !paused;
      if (!paused) drawFrame(true);
      return !paused;
    },
    status() {
      return { theme, running: !paused };
    }
  };

  window.addEventListener("resize", resize);
  resize();
  requestAnimationFrame(loop);
})();