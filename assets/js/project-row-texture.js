import { createHybridTexture, drawHybridTexture } from "./hybrid-texture.js";
import { numberSetting, reducedMotion, setting, timeSetting } from "./motion.js";

export function mountProjectRowTexture(list) {
  const rows = [...list.children];
  const canvas = document.createElement("canvas");
  canvas.className = "project-row-texture";
  canvas.setAttribute("aria-hidden", "true");
  const context = canvas.getContext("2d");
  if (!context) return;
  let hovered, focused, pressed, active;
  let frame = 0;
  let variation = 0;

  function paint(texture, colors, progress, opacity) {
    context.clearRect(0, 0, canvas.width, canvas.height);
    drawHybridTexture(context, texture, progress, opacity, colors);
    const mask = context.createLinearGradient(0, 0, canvas.width, 0);
    mask.addColorStop(0, "#0005");
    mask.addColorStop(.54, "#0008");
    mask.addColorStop(1, "#000c");
    context.globalCompositeOperation = "destination-in";
    context.fillStyle = mask;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.globalCompositeOperation = "source-over";
  }

  function render(row, animate) {
    cancelAnimationFrame(frame);
    if (!row || document.hidden) {
      canvas.remove();
      return;
    }
    const colors = {
      accent: setting("--row-grain-light", row),
      muted: setting("--row-grain-dark", row),
      text: setting("--row-grain-mid", row)
    };
    canvas.width = row.clientWidth;
    canvas.height = row.clientHeight;
    if (!canvas.width || !canvas.height) return;
    const texture = createHybridTexture(canvas.width, canvas.height, {
      cell: Math.max(1, numberSetting("--row-grain-cell", row)),
      glyphRatio: numberSetting("--row-grain-glyph-ratio", row),
      density: numberSetting("--row-grain-density", row),
      clustering: numberSetting("--row-grain-clustering", row)
    }, variation);
    const duration = animate && !reducedMotion.matches ? timeSetting("--row-grain-duration", row) : 0;
    const opacity = numberSetting("--row-grain-opacity", row);
    row.prepend(canvas);
    if (!duration) {
      paint(texture, colors, 1, opacity);
      return;
    }
    const start = performance.now();
    const step = (now) => {
      const progress = Math.min(1, (now - start) / duration);
      paint(texture, colors, progress, opacity);
      if (progress < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
  }

  function sync() {
    const next = pressed || focused || hovered || rows.find((row) => row.classList.contains("is-current"));
    if (next === active) return;
    active = next;
    variation++;
    render(active, true);
  }

  for (const row of rows) {
    row.addEventListener("pointerenter", (event) => {
      if (event.pointerType !== "mouse") return;
      hovered = row;
      sync();
    });
    row.addEventListener("pointerleave", () => {
      if (hovered !== row) return;
      hovered = null;
      sync();
    });
    row.addEventListener("focusin", (event) => {
      if (!event.target.matches(":focus-visible")) return;
      focused = row;
      sync();
    });
    row.addEventListener("focusout", () => {
      if (focused !== row) return;
      focused = null;
      sync();
    });
    row.addEventListener("pointerdown", (event) => {
      if (event.pointerType === "mouse") return;
      pressed = row;
      sync();
    });
  }

  function release() {
    if (!pressed) return;
    pressed = null;
    sync();
  }

  window.addEventListener("pointerup", release);
  window.addEventListener("pointercancel", release);
  reducedMotion.addEventListener("change", () => render(active, false));
  document.addEventListener("visibilitychange", () => render(active, false));
  new ResizeObserver(() => {
    if (active && (canvas.width !== active.clientWidth || canvas.height !== active.clientHeight)) render(active, false);
  }).observe(list);
  const selection = new MutationObserver(sync);
  rows.forEach((row) => selection.observe(row, { attributes: true, attributeFilter: ["class"] }));
  sync();
}
