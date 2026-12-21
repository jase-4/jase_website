import { animateText, clearOverlay, reducedMotion, timeSetting } from "./motion.js";
import { createHybridTexture, drawHybridTexture } from "./hybrid-texture.js";
import { createFootageComparison } from "./footage-playground.js";

const lab = document.querySelector("[data-motion-lab]");
const stage = lab.querySelector("[data-stage]");
const canvas = stage.querySelector("canvas");
const ctx = canvas.getContext("2d");
const type = stage.querySelector(".lab-demo-type");
const rows = stage.querySelector(".lab-hover-study");
const textureSurface = stage.querySelector("[data-texture-surface]");
const form = lab.querySelector("[data-controls]");
const status = lab.querySelector("[data-status]");
const description = lab.querySelector("[data-description]");
const footage = createFootageComparison(lab, form, status);
const prefersStatic = () => reducedMotion.matches || document.hidden;

const studies = {
  dither: ["Pixel dither reveal", "Signature study", "An ordered grid exposes the lettering in place. The type holds its position through the reveal.", 1600, 90, 2],
  halftone: ["Halftone text reveal", "Signature study", "Print-like dots expand inside the glyphs before resolving into solid type.", 1600, 70, 2],
  decode: ["Symbol decode", "Signature study", "Symbols occupy fixed character positions and resolve in a varied order without shifting the line.", 1500, 60, 5],
  analog: ["Analog line distortion", "Signature study", "Several horizontal strips drift out of registration, then settle. The palette stays monochrome and brass.", 1500, 45, 5],
  symbols: ["Technical symbol handoff", "Signature study", "A pose command hands off across three labeled positions for the UART link, STM32 controller, and PWM output.", 1760, 62, 5],
  image: ["Image transition", "Signature study", "Ordered cells or expanding halftone dots replace one portfolio image with another. There is no opacity fade.", 1600, 86, 2],
  video: ["Video transition", "Signature study", "The same spatial mask switches between two muted clips. Both clips stop after the transition.", 1680, 86, 2],
  hybrid: ["Hybrid pixel and glyph texture", "Everyday feedback", "Hover over the surface or select it to assemble a new variation. The clustered pixels, glyphs, and fragments hold when the motion ends.", 1780, 0, 4],
  look: ["Montage grade and signal texture", "Footage treatment", "Compare the same source at left and the display treatment at right. Replay includes the brief transition patch when enabled.", 1920, 0, 4],
  "hybrid-row": ["Hybrid texture on project rows", "Everyday feedback", "Hover over a row or focus its link to assemble the texture. It holds while the row is active. Replay previews the first row.", 620, 0, 3],
  hover: ["Dithered project rows", "Everyday feedback", "Hover, focus, or press a row to test a faint texture inside the existing selection state. Replay pulses the first row once.", 1500, 35, 3],
  edge: ["Digital edge corruption", "Everyday feedback", "A few short sections of a divider move out of alignment and settle back into the original rule.", 1500, 35, 4],
  scramble: ["Character scrambling", "Existing signature", "The current implementation resolves substituted characters into the intended text.", 1560, 48, 5],
};
const existing = new Set(["scramble"]);
const cellEffects = new Set(["dither", "halftone", "image", "video", "hover", "hybrid", "hybrid-row"]);
const textureEffects = new Set(["hybrid", "hybrid-row"]);
const mediaEffects = new Set(["image", "video"]);
const canonicalText = "SIGNAL ACQUIRED";
const symbols = ["+", "×", "·", "#", "=", "/", ":", "0", "1", "A", "F"];
const bayer = [
  0, 48, 12, 60, 3, 51, 15, 63, 32, 16, 44, 28, 35, 19, 47, 31,
  8, 56, 4, 52, 11, 59, 7, 55, 40, 24, 36, 20, 43, 27, 39, 23,
  2, 50, 14, 62, 1, 49, 13, 61, 34, 18, 46, 30, 33, 17, 45, 29,
  10, 58, 6, 54, 9, 57, 5, 53, 42, 26, 38, 22, 41, 25, 37, 21
];
const buffer = document.createElement("canvas");
const ink = buffer.getContext("2d");
const tile = document.createElement("canvas");
const tileInk = tile.getContext("2d");
const posters = [new Image(), new Image()];
const videos = [];
const defaultMotion = new Map();
let frameRequest = 0;
let stopTimer = 0;
let activeFrame = null;
let mediaSide = 0;
let videoRun = null;
let textureVariation = 0;
let textureCache = null;
let previousTexture = null;
let hybridRow = null;
let hoveredRow = null;
let focusedRow = null;
const rowSamples = [...rows.querySelectorAll("li")];

function values() {
  return {
    effect: form.elements.effect.value,
    duration: Math.max(Number(form.elements.duration.min), form.elements.duration.valueAsNumber),
    strength: form.elements.strength.valueAsNumber / 100,
    cell: form.elements.cell.valueAsNumber,
    pattern: form.elements.pattern.value,
    glyphRatio: form.elements.glyphRatio.valueAsNumber / 100,
    density: form.elements.density.valueAsNumber / 100,
    clustering: form.elements.clustering.valueAsNumber / 100,
    opacity: form.elements.opacity.valueAsNumber / 100
  };
}

function palette() {
  const style = getComputedStyle(document.documentElement);
  return Object.fromEntries(["recessed", "text", "accent", "muted", "line", "surface"].map(
    (name) => [name, style.getPropertyValue(`--${name}`).trim()]
  ));
}

function resize() {
  const rect = stage.getBoundingClientRect();
  canvas.width = buffer.width = Math.round(rect.width);
  canvas.height = buffer.height = Math.round(rect.height);
  drawResting();
}

function fontSize(context, text) {
  let size = Math.min(76, Math.max(24, canvas.width * .1));
  context.font = `700 ${size}px "Chakra Petch", sans-serif`;
  const width = context.measureText(text).width;
  if (width > canvas.width * .84) size *= canvas.width * .84 / width;
  context.font = `700 ${size}px "Chakra Petch", sans-serif`;
  return size;
}

function drawTitle(context, color, text = canonicalText) {
  fontSize(context, text);
  context.fillStyle = color;
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(text, canvas.width / 2, canvas.height / 2);
}

function clear(context) {
  context.clearRect(0, 0, canvas.width, canvas.height);
}

function renderPattern(progress, options, pattern) {
  const cell = options.cell;
  const span = 8 * cell;
  if (tile.width !== span) tile.width = tile.height = span;
  tileInk.clearRect(0, 0, span, span);
  tileInk.fillStyle = "#fff";
  const variation = Math.max(.06, options.strength);
  for (let position = 0; position < bayer.length; position++) {
    const level = (bayer[position] + .5) / bayer.length;
    const threshold = .5 + (level - .5) * variation;
    const x = position % 8 * cell;
    const y = Math.floor(position / 8) * cell;
    if (pattern === "halftone") {
      const growth = Math.max(0, Math.min(1, progress * 1.5 - threshold * .5));
      if (!growth) continue;
      tileInk.beginPath();
      tileInk.arc(x + cell / 2, y + cell / 2, cell * .72 * growth, 0, Math.PI * 2);
      tileInk.fill();
      // Repeat the edge dots so the pattern tile has no seams.
      for (const dx of [-span, 0, span]) {
        for (const dy of [-span, 0, span]) {
          if (!dx && !dy) continue;
          if ((dx === -span && x < span - cell) || (dx === span && x > 0)
              || (dy === -span && y < span - cell) || (dy === span && y > 0)) continue;
          tileInk.beginPath();
          tileInk.arc(x + cell / 2 + dx, y + cell / 2 + dy, cell * .72 * growth, 0, Math.PI * 2);
          tileInk.fill();
        }
      }
    } else if (progress >= threshold) {
      tileInk.fillRect(x, y, cell, cell);
    }
  }
  ink.globalCompositeOperation = "destination-in";
  ink.fillStyle = ink.createPattern(tile, "repeat");
  ink.fillRect(0, 0, canvas.width, canvas.height);
  ink.globalCompositeOperation = "source-over";
}

function revealText(progress, options, colors) {
  drawTitle(ctx, colors.surface);
  clear(ink);
  drawTitle(ink, colors.text);
  if (progress < 1) renderPattern(progress, options, options.effect);
  ctx.drawImage(buffer, 0, 0);
}

function decodeText(progress, options, colors) {
  const size = fontSize(ctx, canonicalText);
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  const left = (canvas.width - ctx.measureText(canonicalText).width) / 2;
  const tick = Math.floor(progress * 20);
  let current = "";
  for (const [index, character] of [...canonicalText].entries()) {
    const threshold = (.2 + ((index * 13) % 17) / 17 * .69) * options.strength;
    const x = left + ctx.measureText(current).width;
    const resolved = character === " " || progress >= threshold;
    if (resolved) {
      ctx.fillStyle = colors.text;
      ctx.fillText(character, x, canvas.height / 2);
    } else {
      ctx.fillStyle = colors.accent;
      ctx.fillText(symbols[(index * 3 + tick) % symbols.length], x, canvas.height / 2, size * .7);
    }
    current += character;
  }
}

function analogText(progress, options, colors) {
  clear(ink);
  const size = fontSize(ink, canonicalText);
  drawTitle(ink, colors.text);
  if (progress >= 1) {
    ctx.drawImage(buffer, 0, 0);
    return;
  }
  const envelope = Math.sin(Math.PI * Math.min(progress * 1.12, 1));
  const shift = Math.min(24, size * .38) * options.strength * envelope;
  const top = Math.floor(canvas.height / 2 - size * .63);
  const band = Math.ceil(size * 1.5 / 7);
  for (let index = 0; index < 7; index++) {
    const y = top + index * band;
    const drift = index % 3 === 0 ? 0 : Math.sin(index * 1.8 + progress * 3.2) * shift;
    ctx.drawImage(buffer, 0, y, canvas.width, band, drift, y, canvas.width, band);
  }
  ctx.fillStyle = colors.line;
  for (let index = 0; index < 3; index++) {
    ctx.fillRect(canvas.width * .12, top + index * band * 1.7 + shift, canvas.width * .76, 1);
  }
}

function technicalSymbols(progress, options, colors) {
  drawTitle(ctx, colors.text, progress < .48 ? "POSE COMMAND" : "SERVO CONTROL");
  const size = Math.max(12, Math.min(18, canvas.width * .029));
  const stages = [
    { before: "HOST", mark: "[›]", after: "UART" },
    { before: "DECODE", mark: "+/−", after: "STM32" },
    { before: "DRIVE", mark: "×·×", after: "PWM" }
  ];
  const y = canvas.height * .7;
  ctx.font = `${size}px ui-monospace, monospace`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (const [index, stage] of stages.entries()) {
    const position = canvas.width * (.23 + index * .27);
    const start = .19 + index * .14;
    const end = start + .19 + options.strength * .14;
    const between = start <= progress && progress < end && options.strength > 0;
    ctx.fillStyle = between ? colors.accent : colors.muted;
    ctx.fillText(between ? stage.mark : progress >= (options.strength > 0 ? end : .48) ? stage.after : stage.before, position, y);
    if (between) ctx.fillRect(position - size * .7, y + size, size * 1.4, 1);
  }
}

function edgeCorruption(progress, options, colors) {
  const span = canvas.width * .75;
  const left = (canvas.width - span) / 2;
  const y = Math.round(canvas.height * .52);
  ctx.font = `700 ${Math.max(19, Math.min(31, canvas.width * .054))}px "Chakra Petch", sans-serif`;
  ctx.textAlign = "left";
  ctx.textBaseline = "bottom";
  ctx.fillStyle = colors.text;
  ctx.fillText("Selected work", left, y - 15);
  const top = Math.round(canvas.height * .27);
  const right = Math.round(left + span);
  ctx.fillStyle = colors.line;
  ctx.fillRect(left, y, span, 1);
  ctx.fillRect(left, top, span, 1);
  ctx.fillRect(right, top, 1, y - top);
  ctx.fillStyle = colors.accent;
  ctx.fillRect(left, y, Math.min(52, span * .18), 2);
  if (progress >= 1 || !options.strength) return;
  const shift = Math.sin(Math.PI * progress) * options.strength;
  for (let index = 0; index < 5; index++) {
    const x = left + span * (.23 + index * .145);
    const width = Math.max(3, shift * (index * 3 + 5));
    ctx.fillStyle = colors.recessed;
    ctx.fillRect(x, y - 1, width, 3);
    ctx.fillStyle = index % 3 === 0 ? colors.accent : colors.muted;
    ctx.fillRect(x, y + shift * (index % 2 ? 7 : -7), width, 1);
    if (index % 2 === 0) {
      ctx.fillStyle = colors.recessed;
      ctx.fillRect(x - 10, top - 1, width, 3);
      ctx.fillStyle = colors.muted;
      ctx.fillRect(x - 10, top - shift * 7, width, 1);
    }
  }
  const tear = Math.min(14, shift * 18);
  if (tear > 1) {
    const cut = top + (y - top) * .38;
    ctx.fillStyle = colors.recessed;
    ctx.fillRect(right - 1, cut, 3, tear);
    ctx.fillStyle = colors.muted;
    ctx.fillRect(right + tear * .4, cut, 1, tear);
  }
}

function cover(context, source) {
  const width = source?.videoWidth || source?.naturalWidth;
  const height = source?.videoHeight || source?.naturalHeight;
  if (!width || !height) return false;
  const scale = Math.max(canvas.width / width, canvas.height / height);
  const w = width * scale;
  const h = height * scale;
  context.drawImage(source, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
  return true;
}

function drawMedia(context, options, side) {
  const movie = videos[side];
  if (options.effect === "video" && movie?.readyState >= 2 && cover(context, movie)) return true;
  return cover(context, posters[side]);
}

function mediaTransition(progress, options, colors, from, to) {
  const old = drawMedia(ctx, options, from);
  clear(ink);
  const next = drawMedia(ink, options, to);
  if (next && progress > 0) {
    if (progress < 1) renderPattern(progress, options, options.pattern);
    ctx.drawImage(buffer, 0, 0);
  } else if (!old) {
    drawTitle(ctx, colors.text, "MEDIA LOADING");
  }
}

function currentTexture(options, width = canvas.width, height = canvas.height) {
  const key = [width, height, options.cell, options.glyphRatio, options.density, options.clustering, textureVariation].join("/");
  if (textureCache?.key !== key) {
    textureCache = {
      key,
      layout: createHybridTexture(width, height, options, textureVariation)
    };
  }
  return textureCache.layout;
}

function drawTexture(progress, options, colors) {
  if (previousTexture && progress < 1) {
    drawHybridTexture(ctx, previousTexture, 1, options.opacity * .42 * (1 - progress), colors);
  }
  drawHybridTexture(ctx, currentTexture(options), progress, options.opacity, colors);
}

function drawRowTexture(progress, options) {
  if (!hybridRow) return;
  const row = hybridRow.getBoundingClientRect();
  const field = canvas.getBoundingClientRect();
  const x = Math.round(row.left - field.left) + 2;
  const y = Math.round(row.top - field.top) + 1;
  const width = Math.round(row.width) - 2;
  const height = Math.round(row.height) - 1;
  if (width <= 0 || height <= 0) return;

  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.rect(0, 0, width, height);
  ctx.clip();
  const root = getComputedStyle(document.documentElement);
  const gold = { accent: root.getPropertyValue("--row-grain-light"), muted: root.getPropertyValue("--row-grain-dark"), text: root.getPropertyValue("--row-grain-mid") };
  drawHybridTexture(ctx, currentTexture(options, width, height), progress, options.opacity, gold);
  // Keep the main reading area quieter, with most of the detail toward the arrow.
  const mask = ctx.createLinearGradient(0, 0, width, 0);
  mask.addColorStop(0, "#0005");
  mask.addColorStop(.54, "#0008");
  mask.addColorStop(1, "#000c");
  ctx.globalCompositeOperation = "destination-in";
  ctx.fillStyle = mask;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();
}

function draw(progress, options, colors, from = mediaSide, to = mediaSide) {
  clear(ctx);
  if (!canvas.width || !canvas.height) return;
  if (mediaEffects.has(options.effect)) mediaTransition(progress, options, colors, from, to);
  else if (options.effect === "dither" || options.effect === "halftone") revealText(progress, options, colors);
  else if (options.effect === "decode") decodeText(progress, options, colors);
  else if (options.effect === "analog") analogText(progress, options, colors);
  else if (options.effect === "symbols") technicalSymbols(progress, options, colors);
  else if (options.effect === "edge") edgeCorruption(progress, options, colors);
  else if (options.effect === "hybrid") drawTexture(progress, options, colors);
  else if (options.effect === "hybrid-row") drawRowTexture(progress, options);
}

function drawResting() {
  if (activeFrame) {
    activeFrame();
    return;
  }
  const options = values();
  draw(1, options, palette());
}

function syncControls() {
  const options = values();
  const media = mediaEffects.has(options.effect);
  const baseline = existing.has(options.effect);
  const hover = options.effect === "hover";
  const hybrid = textureEffects.has(options.effect);
  const hybridRows = options.effect === "hybrid-row";
  const grade = options.effect === "look";
  const [name, category, summary] = studies[options.effect];

  lab.querySelector("#lab-effect-heading").textContent = name;
  lab.querySelector("[data-category]").textContent = category;
  description.textContent = summary;
  lab.querySelector("[data-stage-description]").textContent = media
    ? "Portfolio media from the robotic arm and OpenGL renderer projects."
    : hover || hybrid || grade ? "" : options.effect === "edge" ? "Selected work divider." : canonicalText;
  lab.querySelector("[data-duration]").value = `${options.duration} ms`;
  lab.querySelector("[data-strength]").value = `${Math.round(options.strength * 100)}%`;
  lab.querySelector("[data-cell]").value = `${options.cell} px`;
  lab.querySelector("[data-cell-control]").hidden = !cellEffects.has(options.effect);
  lab.querySelector("[data-pattern-control]").hidden = !media;
  lab.querySelector("[data-strength-control]").hidden = hybrid || grade;
  lab.querySelector("[data-texture-controls]").hidden = !hybrid;
  for (const [name, value] of Object.entries({
    "glyph-ratio": options.glyphRatio,
    "pixel-density": options.density,
    clustering: options.clustering,
    opacity: options.opacity
  })) {
    lab.querySelector(`[data-${name}]`).value = `${Math.round(value * 100)}%`;
  }
  canvas.hidden = baseline || hover || grade;
  footage.activate(grade);
  type.hidden = !baseline;
  rows.hidden = !hover && !hybridRows;
  rows.classList.toggle("lab-hybrid-rows", hybridRows);
  textureSurface.hidden = options.effect !== "hybrid";

  stage.style.setProperty("--lab-cell", `${options.cell}px`);
  stage.style.setProperty("--lab-strength", options.strength);
  stage.style.setProperty("--lab-duration", `${options.duration}ms`);
}

function restoreMotionTokens() {
  const root = document.documentElement;
  for (const [name, value] of defaultMotion) {
    if (value) root.style.setProperty(name, value);
    else root.style.removeProperty(name);
  }
  defaultMotion.clear();
}

function setMotionToken(name, value) {
  const root = document.documentElement;
  if (!defaultMotion.has(name)) defaultMotion.set(name, root.style.getPropertyValue(name));
  root.style.setProperty(name, value);
}

function stop() {
  cancelAnimationFrame(frameRequest);
  clearTimeout(stopTimer);
  activeFrame = null;
  footage.stop();
  previousTexture = null;
  videoRun = null;
  clearOverlay(type);
  restoreMotionTokens();
  rows.querySelector(".lab-replay-row")?.classList.remove("lab-replay-row");
  videos.forEach((video) => video.pause());
}

function setHybridRow(row) {
  hybridRow = row;
  rowSamples.forEach((sample) => sample.classList.toggle("is-current", sample === row));
}

function setDefaults() {
  const effect = form.elements.effect.value;
  const [, , , duration, strength, cell] = studies[effect];
  const hybridRows = effect === "hybrid-row";
  form.elements.duration.min = hybridRows ? 160 : 1500;
  form.elements.duration.max = hybridRows ? 1000 : 3200;
  form.elements.duration.value = duration;
  form.elements.strength.value = strength;
  form.elements.cell.value = cell;
  form.elements.pattern.value = "dither";
  form.elements.glyphRatio.value = hybridRows ? 46 : 22;
  form.elements.density.value = hybridRows ? 26 : 27;
  form.elements.clustering.value = hybridRows ? 78 : 74;
  form.elements.opacity.value = hybridRows ? 84 : 70;
  hoveredRow = focusedRow = null;
  setHybridRow(null);
  textureVariation = 0;
  textureCache = null;
  mediaSide = 0;
  status.textContent = "";
  if (effect === "look") footage.reset();
}

function prepareVideos() {
  if (!videos.length) {
    for (const url of [stage.dataset.firstVideo, stage.dataset.secondVideo]) {
      const video = document.createElement("video");
      video.muted = true;
      video.playsInline = true;
      video.preload = "auto";
      video.src = url;
      videos.push(video);
    }
  }
  return videos.map((video) => {
    if (video.readyState) video.currentTime = 0;
    return video.play().then(() => true, () => false);
  });
}

function replay({ scroll = true, fresh = false } = {}) {
  stop();
  if (scroll && matchMedia("(width <= 760px)").matches) {
    const rect = stage.getBoundingClientRect();
    if (rect.top < 0 || rect.bottom > window.innerHeight) {
      stage.scrollIntoView({ block: "start", behavior: "instant" });
    }
  }
  const options = values();
  if (options.effect === "look") {
    footage.replay(options.duration);
    return;
  }
  const colors = palette();
  const from = mediaSide;
  const to = mediaEffects.has(options.effect) ? 1 - from : from;
  if (options.effect === "hybrid") {
    previousTexture = fresh ? null : currentTexture(options);
    textureVariation++;
  } else if (options.effect === "hybrid-row") {
    setHybridRow(hybridRow || rowSamples[0]);
    textureVariation++;
  }

  if (prefersStatic()) {
    mediaSide = to;
    drawResting();
    status.textContent = "Reduced motion. Showing the settled frame.";
    return;
  }
  if (existing.has(options.effect)) {
    setMotionToken("--motion-scramble-share", options.strength);
    animateText(type, options.effect, options.duration);
    status.textContent = "Playing once.";
    stopTimer = setTimeout(() => { restoreMotionTokens(); status.textContent = "Ready to replay."; }, options.duration);
    return;
  }
  if (options.effect === "hover") {
    const row = rows.querySelector("li");
    // Start a fresh CSS animation even if Replay is pressed twice in quick succession.
    void row.getBoundingClientRect();
    row.classList.add("lab-replay-row");
    status.textContent = "Previewing the row texture.";
    stopTimer = setTimeout(() => {
      row.classList.remove("lab-replay-row");
      status.textContent = "Try hover, keyboard focus, or press.";
    }, options.duration);
    return;
  }

  if (options.effect === "video") {
    videoRun = true;
    prepareVideos().forEach((ready, index) => ready.then(() => {
      if (videoRun === null) videos[index].pause();
    }));
  }
  status.textContent = "Playing once.";
  const start = performance.now();
  const step = (now) => {
    const progress = Math.min(1, (now - start) / options.duration);
    draw(progress, options, colors, from, to);
    if (progress < 1) frameRequest = requestAnimationFrame(step);
    else {
      mediaSide = to;
      activeFrame = null;
      previousTexture = null;
      videoRun = null;
      videos.forEach((video) => video.pause());
      status.textContent = options.effect === "video" && videos.some((video) => video.readyState < 2)
        ? "Ready to replay. A poster stood in for footage while it loaded."
        : "Ready to replay.";
    }
  };
  activeFrame = () => draw(Math.min(1, (performance.now() - start) / options.duration), options, colors, from, to);
  frameRequest = requestAnimationFrame(step);
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  replay();
});
form.elements.effect.addEventListener("change", () => {
  stop();
  setDefaults();
  syncControls();
  if (values().effect === "hybrid" && !prefersStatic()) replay({ scroll: false, fresh: true });
  else drawResting();
});
textureSurface.addEventListener("pointerenter", (event) => {
  if (event.pointerType === "mouse" && !prefersStatic() && !activeFrame) replay({ scroll: false });
});
textureSurface.addEventListener("click", () => replay({ scroll: false }));
function showTextureRow(row) {
  if (values().effect !== "hybrid-row" || hybridRow === row) return;
  setHybridRow(row);
  if (row) replay({ scroll: false });
  else {
    stop();
    drawResting();
    status.textContent = "";
  }
}

for (const row of rowSamples) {
  row.addEventListener("pointerenter", (event) => {
    if (event.pointerType !== "mouse") return;
    hoveredRow = row;
    showTextureRow(row);
  });
  row.addEventListener("pointerleave", () => {
    if (hoveredRow !== row) return;
    hoveredRow = null;
    showTextureRow(focusedRow);
  });
  row.addEventListener("focusin", () => {
    focusedRow = row;
    showTextureRow(row);
  });
  row.addEventListener("focusout", () => {
    focusedRow = null;
    showTextureRow(hoveredRow);
  });
}

form.addEventListener("input", (event) => {
  if (event.target === form.elements.effect) return;
  if (values().effect === "look" && event.target.closest("[data-grade-controls]")) {
    if (event.target === form.elements.gradeClip) footage.reset();
    else footage.update();
    return;
  }
  stop();
  syncControls();
  drawResting();
  status.textContent = "";
});
form.querySelector("[data-reset]").addEventListener("click", () => {
  stop();
  setDefaults();
  syncControls();
  drawResting();
});

reducedMotion.addEventListener("change", () => {
  if (reducedMotion.matches) {
    stop();
    drawResting();
    status.textContent = "Reduced motion. Showing the settled frame.";
  }
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    stop();
    status.textContent = "";
  } else drawResting();
});

posters.forEach((poster, index) => {
  poster.addEventListener("load", drawResting);
  poster.src = [stage.dataset.firstPoster, stage.dataset.secondPoster][index];
});
new ResizeObserver(resize).observe(stage);
document.fonts?.ready.then(drawResting);
setDefaults();
syncControls();
resize();

const instrumentSelect = lab.querySelector("[data-instrument-select]");
const instrumentSample = lab.querySelector("[data-instrument-sample]");
instrumentSelect.value = document.documentElement.dataset.instrumentFont || "share-tech-mono";
instrumentSelect.addEventListener("change", () => {
  clearOverlay(instrumentSample);
  document.documentElement.dataset.instrumentFont = instrumentSelect.value;
  try {
    localStorage.setItem("portfolio-instrument-font", instrumentSelect.value);
  } catch {}
});
lab.querySelector("[data-instrument-replay]").addEventListener("click", () => {
  animateText(instrumentSample, "scramble", timeSetting("--motion-title-scramble"), { accentScramble: true });
});
