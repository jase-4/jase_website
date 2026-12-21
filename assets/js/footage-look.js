import { reducedMotion } from "./motion.js";

function clamp(value, minimum, maximum, fallback) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.min(maximum, Math.max(minimum, number)) : fallback;
}

export function footageLook(defaults, overrides = {}) {
  const look = { ...defaults, ...overrides };
  return {
    grade: look.grade === true,
    saturation: clamp(look.saturation, .68, 1.05, .87),
    brightness: clamp(look.brightness, .86, 1.05, .93),
    texture: look.texture === true,
    scanlineOpacity: clamp(look.scanlineOpacity, 0, .065, .032),
    noiseOpacity: clamp(look.noiseOpacity, 0, .05, .022),
    distortion: look.distortion === true,
    distortionStrength: clamp(look.distortionStrength, 0, .012, .006),
    distortionEvery: Math.round(clamp(look.distortionEvery, 1, 12, 3)),
    distortionDuration: clamp(look.distortionDuration, 60, 220, 140)
  };
}

export function applyFootageLook(element, look) {
  element.toggleAttribute("data-footage-grade", look.grade);
  element.toggleAttribute("data-footage-texture", look.texture && Boolean(look.scanlineOpacity || look.noiseOpacity));
  element.style.setProperty("--footage-saturation", look.grade ? look.saturation : 1);
  element.style.setProperty("--footage-brightness", look.grade ? look.brightness : 1);
  element.style.setProperty("--footage-scanlines", look.texture ? look.scanlineOpacity : 0);
  element.style.setProperty("--footage-noise", look.texture ? look.noiseOpacity : 0);
}

let filterCount = 0;
const svgNamespace = "http://www.w3.org/2000/svg";

function svgElement(name, attributes) {
  const node = document.createElementNS(svgNamespace, name);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, String(value));
  return node;
}

function signalFilter(strength, sequence) {
  const root = svgElement("svg", { width: 0, height: 0, "aria-hidden": true, focusable: false, class: "footage-filter" });
  const id = `footage-signal-${++filterCount}`;
  const filter = svgElement("filter", {
    id, x: 0, y: 0, width: 1, height: 1, filterUnits: "objectBoundingBox",
    primitiveUnits: "objectBoundingBox", "color-interpolation-filters": "sRGB"
  });
  filter.append(
    svgElement("feOffset", {
      in: "SourceGraphic", dx: sequence % 2 ? strength : -strength, dy: 0, result: "shifted"
    }),
    svgElement("feComposite", {
      in: "shifted", in2: "SourceGraphic", operator: "in", x: .62,
      y: [.27, .53, .38][sequence % 3], width: .27, height: .018, result: "strip"
    })
  );
  const merge = svgElement("feMerge", {});
  merge.append(svgElement("feMergeNode", { in: "SourceGraphic" }), svgElement("feMergeNode", { in: "strip" }));
  filter.append(merge);
  root.append(filter);
  return { root, id };
}

export function duringSignalTransition(element, look, duration, sequence, { force = false } = {}) {
  if (!look.distortion || !look.distortionStrength || !duration || reducedMotion.matches
      || (!force && sequence % look.distortionEvery !== 0)) return () => {};

  let filter;
  let clearTimer;
  const cancel = () => {
    clearTimeout(startTimer);
    clearTimeout(clearTimer);
    if (filter) {
      element.style.removeProperty("--footage-signal-filter");
      filter.root.remove();
      filter = null;
    }
    reducedMotion.removeEventListener("change", cancelOnReduction);
    document.removeEventListener("visibilitychange", cancelWhenHidden);
  };
  const cancelOnReduction = (event) => { if (event.matches) cancel(); };
  const cancelWhenHidden = () => { if (document.hidden) cancel(); };

  const patchDuration = Math.min(look.distortionDuration, duration * .3);
  const startTimer = setTimeout(() => {
    if (reducedMotion.matches || document.hidden || !element.isConnected) {
      cancel();
      return;
    }
    filter = signalFilter(look.distortionStrength, sequence);
    document.body.append(filter.root);
    element.style.setProperty("--footage-signal-filter", `url("#${filter.id}")`);
    clearTimer = setTimeout(cancel, patchDuration);
  }, duration * .42);
  reducedMotion.addEventListener("change", cancelOnReduction);
  document.addEventListener("visibilitychange", cancelWhenHidden);
  return cancel;
}
