const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const root = document.documentElement;

function setting(name, element = root) {
  return getComputedStyle(element).getPropertyValue(name).trim();
}

function numberSetting(name, element = root) {
  return Number.parseFloat(setting(name, element)) || 0;
}

function timeSetting(name, element = root) {
  const value = setting(name, element);
  return Math.max(0, (Number.parseFloat(value) || 0) * (value.endsWith("ms") ? 1 : 1000));
}

const running = new Map();

function animateFrames(element, frames, options) {
  if (reducedMotion.matches || document.hidden || !options.duration || !element.animate) return null;
  const animation = element.animate(frames, {
    easing: setting("--motion-easing"),
    ...options
  });
  running.set(animation, element);
  animation.finished.catch(() => {}).finally(() => running.delete(animation));
  return animation;
}

function cancelMotionWithin(container) {
  for (const [animation, element] of running) {
    if (container.contains(element)) animation.cancel();
  }
}

reducedMotion.addEventListener("change", (event) => {
  if (event.matches) cancelMotionWithin(root);
});

const bayer = [
  0, 48, 12, 60, 3, 51, 15, 63, 32, 16, 44, 28, 35, 19, 47, 31,
  8, 56, 4, 52, 11, 59, 7, 55, 40, 24, 36, 20, 43, 27, 39, 23,
  2, 50, 14, 62, 1, 49, 13, 61, 34, 18, 46, 30, 33, 17, 45, 29,
  10, 58, 6, 54, 9, 57, 5, 53, 42, 26, 38, 22, 41, 25, 37, 21
];
let ditherMasks;

function animateDither(element, duration) {
  if (reducedMotion.matches || document.hidden || !duration || !CSS.supports("mask-image", "url(about:blank)")) return null;
  ditherMasks ??= Array.from({ length: 17 }, (_, step) => {
    if (step === 16) return "linear-gradient(#fff, #fff)";
    const cells = bayer.map((level, index) =>
      level < step * 4 ? `M${index % 8} ${Math.floor(index / 8)}h1v1h-1z` : ""
    ).join("");
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8"><path fill="white" d="${cells}"/></svg>`;
    return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
  });
  const size = Math.max(1, numberSetting("--motion-dither-cell")) * 8;
  return animateFrames(element, ditherMasks.map((maskImage) => ({
    maskImage,
    maskSize: `${size}px ${size}px`,
    maskRepeat: "repeat"
  })), { duration, easing: "linear" });
}

const overlays = new WeakMap();

function clearOverlay(element) {
  overlays.get(element)?.();
}

function animateText(element, effect, duration, { accentScramble = false } = {}) {
  clearOverlay(element);
  if (!duration || reducedMotion.matches || document.hidden || !element.animate || element.getClientRects().length === 0) return;
  const content = element.textContent.trim();
  if (!content) return;

  if (effect === "fade" || effect === "slide") {
    animateFrames(element, [
      { opacity: .58, transform: effect === "slide" ? "translateY(var(--motion-reveal-distance))" : "none" },
      { opacity: 1, transform: "none" }
    ], { duration });
    return;
  }
  if (!["dither", "scramble", "handoff"].includes(effect)) return;

  const layer = document.createElement("span");
  layer.className = "motion-overlay";
  layer.setAttribute("aria-hidden", "true");
  layer.style.color = getComputedStyle(element).color;
  let timer;
  let animation;
  const clear = () => {
    clearInterval(timer);
    animation?.cancel();
    layer.remove();
    if (overlays.get(element) === clear) {
      element.classList.remove("motion-text", "motion-scrambling", "motion-dithering");
      element.style.removeProperty("--motion-base-ink");
      overlays.delete(element);
    }
  };

  overlays.set(element, clear);
  element.classList.add("motion-text");
  element.append(layer);

  if (effect === "dither") {
    // The ink below the mask stays visible throughout the reveal.
    element.style.setProperty("--motion-base-ink", layer.style.color);
    element.classList.add("motion-dithering");
    layer.textContent = content;
    animation = animateDither(layer, duration);
  } else {
    const alphabet = Array.from(setting("--motion-alphabet"));
    const handoff = Array.from(element.closest("[data-annotation-handoff]")?.dataset.annotationHandoff || "");
    const characters = Array.from(content);
    const fixedGlyphs = numberSetting("--motion-fixed-scramble", element)
      ? makeScrambleCells(layer, characters)
      : null;
    const share = Math.min(1, Math.max(0, numberSetting("--motion-scramble-share")));
    const variation = Math.min(1, Math.max(0, numberSetting("--motion-variation")));
    const resolveAt = characters.map((character) => /[\p{L}\p{N}]/u.test(character) && Math.random() < share
      ? duration * (.46 + (Math.random() - .5) * variation * .7)
      : 0);
    const accentPositions = new Set();
    if (accentScramble) {
      const changing = resolveAt.flatMap((time, index) => time > 0 ? [index] : []);
      for (const index of changing) {
        if (Math.random() < .46) accentPositions.add(index);
      }
      if (!accentPositions.size && changing.length) {
        accentPositions.add(changing[Math.floor(Math.random() * changing.length)]);
      }
    }
    const start = performance.now();
    const paint = () => {
      const elapsed = performance.now() - start;
      const glyphs = characters.map((character, index) => {
        if (elapsed >= resolveAt[index]) return character;
        if (handoff.length && elapsed < duration * .36) return handoff[index % handoff.length];
        return alphabet.length ? alphabet[Math.floor(Math.random() * alphabet.length)] : character;
      });
      if (fixedGlyphs) {
        for (const [index, glyph] of fixedGlyphs) {
          glyph.textContent = glyphs[index];
          glyph.classList.toggle("motion-scramble-accent", elapsed < resolveAt[index] && accentPositions.has(index));
        }
        return;
      }
      if (!accentScramble) {
        layer.textContent = glyphs.join("");
        return;
      }
      layer.replaceChildren(...glyphs.map((glyph, index) => {
        if (elapsed >= resolveAt[index] || !accentPositions.has(index)) return glyph;
        const accent = document.createElement("span");
        accent.className = "motion-scramble-accent";
        accent.textContent = glyph;
        return accent;
      }));
    };
    element.classList.add("motion-scrambling");
    paint();
    timer = setInterval(paint, Math.max(45, timeSetting("--motion-scramble-step")));
    animation = animateFrames(layer, [{ opacity: 1 }, { opacity: 1 }], { duration });
  }
  if (animation) animation.finished.then(clear, clear);
  else clear();
  return animation;
}

function makeScrambleCells(layer, characters) {
  const glyphs = new Map();
  let word;
  for (const [index, character] of characters.entries()) {
    if (/\s/u.test(character)) {
      layer.append(character);
      word = null;
      continue;
    }
    if (!word) {
      word = document.createElement("span");
      word.className = "motion-scramble-word";
      layer.append(word);
    }
    const cell = document.createElement("span");
    const measure = document.createElement("span");
    const glyph = document.createElement("span");
    cell.className = "motion-scramble-cell";
    measure.className = "motion-scramble-measure";
    glyph.className = "motion-scramble-glyph";
    measure.textContent = character;
    cell.append(measure, glyph);
    word.append(cell);
    glyphs.set(index, glyph);
  }
  return glyphs;
}

export { animateDither, animateFrames, animateText, cancelMotionWithin, clearOverlay, numberSetting, reducedMotion, setting, timeSetting };
