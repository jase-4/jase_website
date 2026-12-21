import { animateDither, reducedMotion } from "./motion.js";
import { applyFootageLook, duringSignalTransition, footageLook } from "./footage-look.js";

const percentageFields = ["saturation", "brightness", "scanlineOpacity", "noiseOpacity", "distortionStrength"];
const phone = matchMedia("(max-width: 640px)");

export function createFootageComparison(lab, form, status) {
  const comparison = lab.querySelector("[data-grade-comparison]");
  const controls = lab.querySelector("[data-grade-controls]");
  const shared = JSON.parse(comparison.dataset.footageLook);
  const panes = [...comparison.querySelectorAll(".footage-look")].map((element) => ({
    element,
    poster: element.querySelector("img"),
    video: element.querySelector("video")
  }));
  const sample = () => form.elements.gradeClip.selectedOptions[0];
  let sequence = 0;
  let generation = 0;
  let stopTimer;
  let reveal;
  let cancelSignal;

  function stop() {
    generation++;
    clearTimeout(stopTimer);
    reveal?.cancel();
    cancelSignal?.();
    for (const pane of panes) pane.video.pause();
  }

  function options() {
    return footageLook(shared, {
      grade: form.elements.gradeEnabled.checked,
      texture: form.elements.textureEnabled.checked,
      distortion: form.elements.distortionEnabled.checked,
      distortionDuration: form.elements.distortionDuration.valueAsNumber,
      ...Object.fromEntries(percentageFields.map((name) => [name, form.elements[name].valueAsNumber / 100]))
    });
  }

  function update() {
    const look = options();
    for (const name of percentageFields) {
      const percent = Math.round(look[name] * 1000) / 10;
      controls.querySelector(`[data-grade-value="${name}"]`).value = `${percent}%`;
    }
    controls.querySelector('[data-grade-value="distortionDuration"]').value = `${look.distortionDuration} ms`;
    applyFootageLook(panes[1].element, look);
  }

  function showPosters() {
    stop();
    const clip = sample();
    const { dataset } = clip;
    const poster = phone.matches && dataset.mobilePoster ? dataset.mobilePoster : dataset.poster;
    const position = phone.matches && dataset.mobilePosition ? dataset.mobilePosition : dataset.position;
    comparison.style.setProperty("--lab-clip-position", position);
    for (const pane of panes) {
      pane.poster.src = poster;
      pane.poster.alt = clip.textContent.trim();
      pane.video.hidden = true;
    }
  }

  function reset() {
    const look = footageLook(shared, JSON.parse(sample().dataset.footageLook));
    form.elements.gradeEnabled.checked = look.grade;
    form.elements.textureEnabled.checked = look.texture;
    form.elements.distortionEnabled.checked = look.distortion;
    form.elements.distortionDuration.value = look.distortionDuration;
    for (const name of percentageFields) form.elements[name].value = Math.round(look[name] * 1000) / 10;
    showPosters();
    update();
  }

  function activate(enabled) {
    comparison.hidden = !enabled;
    controls.hidden = !enabled;
    if (!enabled) stop();
  }

  async function replay(duration) {
    showPosters();
    if (reducedMotion.matches) {
      status.textContent = "Reduced motion. Comparing the two stills.";
      return;
    }
    const token = generation;
    const { dataset } = sample();
    const url = phone.matches && dataset.mobileVideo ? dataset.mobileVideo : dataset.video;
    status.textContent = "Preparing both views…";
    const prepare = Promise.all(panes.map(({ video }) => {
      if (video.getAttribute("src") !== url) video.src = url;
      else if (video.readyState) video.currentTime = 0;
      return video.play().then(() => true, () => false);
    }));
    const ready = await Promise.race([prepare, new Promise((resolve) => setTimeout(() => resolve([]), 1500))]);
    if (generation !== token) return;
    for (const [index, pane] of panes.entries()) {
      pane.video.hidden = !ready[index];
      if (!ready[index]) pane.video.pause();
    }
    reveal = animateDither(panes[1].video.hidden ? panes[1].poster : panes[1].video, duration);
    cancelSignal = duringSignalTransition(panes[1].element, options(), duration, ++sequence, { force: true });
    status.textContent = ready.every(Boolean) && ready.length ? "Comparing the same clip in both views." : "Comparing with stills where playback is unavailable.";
    stopTimer = setTimeout(() => {
      stop();
      status.textContent = "Ready to replay.";
    }, duration);
  }

  phone.addEventListener("change", () => {
    if (!comparison.hidden) showPosters();
  });

  return { activate, reset, update, replay, stop };
}
