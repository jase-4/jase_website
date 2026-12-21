import {
  animateDither, animateFrames, animateText, cancelMotionWithin, clearOverlay,
  numberSetting, reducedMotion, setting, timeSetting
} from "./motion.js";
import { createHybridTexture, drawHybridTexture } from "./hybrid-texture.js";
import { mountProjectRowTexture } from "./project-row-texture.js";
import { applyFootageLook, duringSignalTransition, footageLook } from "./footage-look.js";

import { mountHeaderTelemetry } from "./header-telemetry.js";

const telemetry = document.querySelector("[data-header-telemetry]");
if (telemetry) mountHeaderTelemetry(telemetry);

const menu = document.querySelector(".menu-toggle");
const nav = document.querySelector(".site-nav");
const mobile = matchMedia("(max-width: 640px)");

if (menu && nav) {
  const setMenu = (open) => {
    menu.setAttribute("aria-expanded", String(open));
    nav.classList.toggle("is-open", open);
  };
  menu.closest(".site-header").classList.add("enhanced-menu");
  menu.hidden = false;
  const updateMenu = () => {
    menu.hidden = !mobile.matches;
    setMenu(false);
  };
  updateMenu();
  mobile.addEventListener("change", updateMenu);
  menu.addEventListener("click", () => setMenu(menu.getAttribute("aria-expanded") === "false"));
  menu.closest(".site-header").addEventListener("keydown", (event) => {
    if (event.key === "Escape" && nav.classList.contains("is-open")) {
      setMenu(false);
      menu.focus();
    }
  });
}

const saveData = navigator.connection?.saveData === true;

function annotationEffect(note) {
  const text = note.querySelector(".annotation-text");
  animateText(text, note.dataset.annotationMotion, timeSetting("--annotation-effect-duration", note));
}

const annotationStates = new Map();

function resetAnnotation(note, animate = false) {
  const state = annotationStates.get(note);
  if (state) {
    clearOverlay(state.text);
    state.text.textContent = state.phrases[0];
    state.index = 0;
    state.since = null;
  }
  if (animate) annotationEffect(note);
}

for (const note of document.querySelectorAll("[data-annotation-phrases]")) {
  const text = note.querySelector(".annotation-text");
  const phrases = [text.textContent, ...JSON.parse(note.dataset.annotationPhrases)]
    .map((phrase) => phrase.trim()).filter(Boolean);
  if (phrases.length < 2) continue;
  annotationStates.set(note, { text, phrases, index: 0, since: null, visible: false });
}

if (annotationStates.size) {
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      const state = annotationStates.get(entry.target);
      state.visible = entry.isIntersecting && entry.intersectionRatio >= .6;
      if (!state.visible) state.since = null;
    }
  }, { threshold: .6 });
  annotationStates.forEach((_, note) => observer.observe(note));

  setInterval(() => {
    const now = performance.now();
    for (const [note, state] of annotationStates) {
      const media = note.closest(".demo-media, .hero");
      const video = media?.querySelector(".hero-media:not([aria-hidden='true']) video, .demo-media video");
      if (reducedMotion.matches || document.hidden || !state.visible || note.closest("[hidden], [inert]") || (media && (!video || video.paused))) {
        state.since = null;
        continue;
      }
      // One pass per selection or demo playback keeps the final phrase readable.
      if (state.index >= state.phrases.length - 1) continue;
      state.since ??= now;
      const hold = Number(note.dataset.annotationHold) || timeSetting("--annotation-hold", note);
      if (now - state.since < hold) continue;
      state.since = now;
      clearOverlay(state.text);
      state.text.textContent = state.phrases[++state.index];
      annotationEffect(note);
    }
  }, 250);
  for (const video of document.querySelectorAll(".demo-media video")) {
    video.addEventListener("ended", () => {
      const note = video.parentElement.querySelector(".media-annotation");
      if (note) resetAnnotation(note);
    });
  }
}

const hero = document.querySelector("[data-montage]");
if (hero) {
  const controls = hero.querySelector(".montage-controls");
  const buttons = [...hero.querySelectorAll("[data-clip]")];
  const sharedLook = JSON.parse(hero.dataset.footageLook || "{}");
  const looks = buttons.map((button) => footageLook(sharedLook, JSON.parse(button.dataset.footageLook || "{}")));
  let signalSequence = 0;
  const annotations = [...hero.querySelectorAll("[data-clip-annotation]")];
  const label = hero.querySelector("[data-clip-label]");
  const play = hero.querySelector("[data-play]");
  const building = hero.querySelector("[data-building]");
  const buildingDisplay = building?.querySelector(".building-display");
  const interests = JSON.parse(building?.dataset.building || "[]");
  const initialLayer = hero.querySelector(".hero-media");
  const spareLayer = initialLayer.cloneNode(true);
  spareLayer.hidden = true;
  spareLayer.setAttribute("aria-hidden", "true");
  initialLayer.after(spareLayer);

  const layers = [initialLayer, spareLayer].map((element) => ({
    element,
    video: element.querySelector("video"),
    poster: element.querySelector("img"),
    mobilePoster: element.querySelector("source")
  }));
  let active = layers[0];
  let pending = null;
  let endDither = null;
  let attempt = 0;
  let index = 0;
  let requested = 0;
  let interestIndex = 0;
  let paused = reducedMotion.matches || saveData;
  let playbackBlocked = false;
  let visible = true;
  applyFootageLook(active.element, looks[0]);

  const canPlay = () => !paused && !playbackBlocked && visible && !document.hidden;

  function syncControl() {
    play.setAttribute("aria-label", paused ? "Play homepage motion" : "Pause homepage motion");
    play.firstElementChild.textContent = paused ? "▶" : "Ⅱ";
  }

  function stopLayer(layer) {
    layer.video.pause();
    layer.video.classList.remove("is-visible");
    if (layer.video.hasAttribute("src")) {
      layer.video.removeAttribute("src");
      layer.video.load();
    }
    layer.element.hidden = true;
    layer.element.setAttribute("aria-hidden", "true");
  }

  async function startVideo(layer, clip) {
    if (!canPlay()) return false;
    const source = mobile.matches && clip.mobileVideo ? clip.mobileVideo : clip.video;
    if (!source) return false;
    if (layer.video.getAttribute("src") !== source) {
      layer.video.classList.remove("is-visible");
      layer.video.src = source;
    }
    try {
      await layer.video.play();
      return true;
    } catch (error) {
      if (error.name !== "AbortError" && layer === active && canPlay()) {
        playbackBlocked = true;
      }
      return false;
    }
  }

  function setFraming(layer, clip) {
    const positions = {
      position: clip.position,
      "position-mobile": clip.mobilePosition || clip.position,
      focal: clip.focal || clip.position,
      "focal-mobile": clip.mobileFocal || clip.mobilePosition || clip.focal || clip.position,
      zoom: clip.zoom,
      "zoom-mobile": clip.mobileZoom,
      "frame-width": clip.frameWidth,
      "edge-feather": clip.edgeFeather
    };
    for (const [name, value] of Object.entries(positions)) layer.element.style.setProperty(`--media-${name}`, value);
    layer.mobilePoster.srcset = clip.mobilePoster || clip.poster;
    layer.poster.src = clip.poster;
    layer.poster.alt = clip.alt;
  }

  function transitionLength(position) {
    const override = buttons[position].dataset.transitionDuration;
    return override === undefined
      ? timeSetting("--motion-montage-text")
      : Math.max(0, Number(override) || 0);
  }

  function advanceAt(position, video) {
    const duration = video.duration;
    if (!Number.isFinite(duration) || duration <= 0) return 0;
    if (reducedMotion.matches) return duration;
    const tail = timeSetting("--motion-media-wait") / 1000;
    const lastStart = Math.max(duration * .25, duration - tail);
    const requestedDuration = Number(buttons[position].dataset.playbackDuration);
    return requestedDuration > 0 ? Math.min(lastStart, requestedDuration) : lastStart;
  }

  function updateProgress(video, position) {
    const limit = advanceAt(position, video);
    const fraction = limit > 0 ? Math.min(1, video.currentTime / limit) : 0;
    controls.style.setProperty("--clip-progress", `${fraction * 100}%`);
  }

  function updateCaption() {
    clearOverlay(label);
    label.textContent = buttons[index].getAttribute("aria-label");
    const duration = visible ? transitionLength(index) : 0;
    let currentNote;
    for (const note of annotations) {
      note.hidden = Number(note.dataset.clipAnnotation) !== index;
      if (note.hidden) cancelMotionWithin(note);
      else {
        currentNote = note;
        resetAnnotation(note);
      }
    }
    buttons.forEach((button, position) => button.setAttribute("aria-pressed", String(position === index)));
    updateProgress(active.video, index);

    // Both effects start in the same frame as the cut and leave the text readable.
    animateText(label, "scramble", duration);
    if (currentNote) {
      animateText(currentNote.querySelector(".annotation-text"), currentNote.dataset.annotationMotion, duration);
    }
  }

  async function select(next, { manual = false } = {}) {
    const nextIndex = (next + buttons.length) % buttons.length;
    requested = nextIndex;
    const currentAttempt = ++attempt;
    endDither?.();
    if (pending) stopLayer(pending);
    pending = null;
    if (manual) playbackBlocked = false;
    if (nextIndex === index) {
      if (manual || active.video.ended) startVideo(active, buttons[index].dataset);
      return;
    }
    if (reducedMotion.matches) {
      paused = true;
      active.video.pause();
      syncControl();
    }

    const incoming = layers.find((layer) => layer !== active);
    const clip = buttons[nextIndex].dataset;
    pending = incoming;
    setFraming(incoming, clip);
    applyFootageLook(incoming.element, looks[nextIndex]);
    const posterReady = incoming.poster.decode().then(() => true, () => false);
    const playing = startVideo(incoming, clip);
    const videoReady = await Promise.race([
      playing,
      new Promise((resolve) => setTimeout(() => resolve(false), timeSetting("--motion-media-wait")))
    ]);
    const ready = videoReady || await posterReady;
    if (currentAttempt !== attempt) return;
    if (!ready) {
      stopLayer(incoming);
      pending = null;
      requested = index;
      playbackBlocked = true;
      return;
    }

    const previous = active;
    active = incoming;
    pending = null;
    active.element.hidden = false;
    active.element.removeAttribute("aria-hidden");
    index = nextIndex;
    active.element.style.zIndex = "1";
    previous.element.setAttribute("aria-hidden", "true");
    const incomingLayer = active;
    const duration = transitionLength(index);
    const transition = visible ? animateDither(active.element, duration) : null;
    const cancelSignal = transition && looks[index].distortion
      ? duringSignalTransition(active.element, looks[index], duration, ++signalSequence)
      : () => {};
    const finish = () => {
      if (endDither !== finish) return;
      endDither = null;
      transition?.cancel();
      cancelSignal();
      stopLayer(previous);
      incomingLayer.element.style.removeProperty("z-index");
    };
    endDither = finish;
    if (transition) transition.finished.then(finish, finish);
    else finish();
    updateCaption();
    if (canPlay() && active.video.paused) startVideo(active, clip);
  }

  for (const layer of layers) {
    layer.video.addEventListener("playing", () => {
      if ((layer === pending || layer === active) && canPlay()) layer.video.classList.add("is-visible");
      else layer.video.pause();
    });
    layer.video.addEventListener("timeupdate", () => {
      const video = layer.video;
      if (layer !== active) return;
      updateProgress(video, index);
      if (buttons.length < 2 || pending || !canPlay() || reducedMotion.matches) return;
      const limit = advanceAt(index, video);
      if (limit > 0 && video.currentTime >= limit) select(index + 1);
    });
    layer.video.addEventListener("ended", () => {
      if (layer !== active || pending || !canPlay()) return;
      if (reducedMotion.matches) {
        paused = true;
        syncControl();
      } else if (buttons.length < 2) syncPlayback();
      else select(index + 1);
    });
    layer.video.addEventListener("error", () => layer.video.classList.remove("is-visible"));
  }

  buttons.forEach((button, position) => button.addEventListener("click", () => select(position, { manual: true })));
  hero.querySelector("[data-previous]").addEventListener("click", () => select(requested - 1, { manual: true }));
  hero.querySelector("[data-next]").addEventListener("click", () => select(requested + 1, { manual: true }));

  function syncPlayback() {
    if (!canPlay()) layers.forEach((layer) => layer.video.pause());
    else startVideo(active, buttons[index].dataset);
  }

  play.addEventListener("click", () => {
    paused = !paused;
    if (!paused) playbackBlocked = false;
    syncControl();
    syncPlayback();
  });

  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    syncPlayback();
  });
  observer.observe(hero);
  document.addEventListener("visibilitychange", syncPlayback);
  mobile.addEventListener("change", () => syncPlayback());
  reducedMotion.addEventListener("change", (event) => {
    if (!event.matches) return;
    paused = true;
    endDither?.();
    if (buildingDisplay) {
      clearOverlay(buildingDisplay);
      interestIndex = 0;
      buildingDisplay.textContent = interests[0];
    }
    syncControl();
    syncPlayback();
  });

  function scheduleInterest(hold = timeSetting("--motion-title-hold")) {
    if (hold <= 0 || interests.length < 2) return;
    setTimeout(() => {
      if (paused || !visible || document.hidden || reducedMotion.matches) {
        scheduleInterest();
        return;
      }
      interestIndex = (interestIndex + 1) % interests.length;
      const duration = timeSetting("--motion-title-scramble");
      clearOverlay(buildingDisplay);
      buildingDisplay.textContent = interests[interestIndex];
      animateText(buildingDisplay, "scramble", duration, { accentScramble: true });
      scheduleInterest(timeSetting("--motion-title-hold") + duration);
    }, hold);
  }
  scheduleInterest();

  controls.hidden = false;
  syncControl();
  syncPlayback();
}

const projectBrowser = document.querySelector("[data-project-browser]");
if (projectBrowser) {
  const rows = [...projectBrowser.querySelectorAll("[data-project-row]")];
  const panels = [...projectBrowser.querySelectorAll("[data-preview-panel]")];
  const supportsHover = matchMedia("(hover: hover) and (pointer: fine) and (width > 840px)");
  let active = panels.find((panel) => !panel.hidden);
  let outgoing = null;
  let mediaTransition = null;
  let leaveTimer;

  function stopVideo(panel) {
    const video = panel.querySelector("video");
    video?.pause();
    video?.classList.remove("is-visible");
  }

  function finishOutgoing() {
    mediaTransition?.cancel();
    mediaTransition = null;
    if (!outgoing) return;
    stopVideo(outgoing);
    outgoing.hidden = true;
    outgoing.classList.remove("is-outgoing");
    outgoing.inert = false;
    outgoing = null;
  }

  function animatePreview(panel) {
    const heading = panel.querySelector("h2");
    animateText(heading, "dither", timeSetting("--motion-prominent"));
    const note = panel.querySelector(".media-annotation");
    if (note) resetAnnotation(note, true);
    const support = panel.querySelectorAll(".preview-copy p, .preview-copy a");
    support.forEach((element, position) => {
      animateFrames(element, [
        { transform: "translateY(var(--motion-reveal-distance))" },
        { transform: "none" }
      ], { duration: timeSetting("--motion-supporting"), delay: position * timeSetting("--motion-stagger") });
    });
  }

  function show(row, play) {
    clearTimeout(leaveTimer);
    const panel = panels.find((item) => item.dataset.previewPanel === row.dataset.projectRow);
    if (panel !== active) {
      finishOutgoing();
      cancelMotionWithin(active);
      outgoing = active;
      outgoing.inert = true;
      outgoing.classList.add("is-outgoing");
      panel.hidden = false;
      active = panel;

      const media = panel.querySelector(".preview-media");
      // Keep borrowed footage and its label together. Dither only real media.
      if (media && !panel.hasAttribute("data-placeholder") && !outgoing.hasAttribute("data-placeholder")) {
        mediaTransition = animateDither(media, timeSetting("--motion-dither-media"));
      }
      if (!mediaTransition) finishOutgoing();
      else {
        const animation = mediaTransition;
        animation.finished.then(() => {
          if (mediaTransition === animation) finishOutgoing();
        }).catch(() => {});
      }
      animatePreview(panel);
      rows.forEach((item) => {
        item.classList.toggle("is-current", item === row);
        item.querySelector("button").setAttribute("aria-pressed", String(item === row));
      });
    }

    const video = panel.querySelector("video");
    if (play && video && !reducedMotion.matches && !saveData) {
      if (!video.getAttribute("src")) video.src = video.dataset.src;
      video.play().catch(() => video.classList.remove("is-visible"));
    }
  }

  for (const panel of panels) {
    const video = panel.querySelector("video");
    if (!video) continue;
    video.addEventListener("playing", () => {
      if (panel === active) video.classList.add("is-visible");
      else if (panel !== outgoing) video.pause();
    });
    video.addEventListener("ended", () => video.classList.remove("is-visible"));
  }

  for (const row of rows) {
    const button = row.querySelector("button");
    button.hidden = false;
    row.addEventListener("pointerenter", (event) => {
      if (supportsHover.matches && event.pointerType === "mouse") show(row, true);
    });
    row.addEventListener("pointerleave", () => {
      clearTimeout(leaveTimer);
      if (supportsHover.matches) {
        const current = active;
        leaveTimer = setTimeout(() => {
          if (current === active) stopVideo(current);
        }, timeSetting("--motion-preview-grace"));
      }
    });
    row.querySelector("a").addEventListener("focus", () => show(row, false));
    button.addEventListener("click", () => {
      show(row, false);
      const heading = active.querySelector("h2");
      heading.tabIndex = -1;
      heading.focus();
    });
  }

  function stopAllPreviews() {
    finishOutgoing();
    stopVideo(active);
  }

  reducedMotion.addEventListener("change", stopAllPreviews);
  supportsHover.addEventListener("change", stopAllPreviews);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stopAllPreviews();
  });
}

const projectHeading = document.querySelector("[data-project-title-motion]");
if (projectHeading && !reducedMotion.matches) {
  requestAnimationFrame(() => animateText(projectHeading, "dither", timeSetting("--motion-prominent")));
}

for (const list of document.querySelectorAll("[data-row-texture]")) mountProjectRowTexture(list);

const homeName = document.querySelector("[data-home-name]");
if (homeName) {
  const revealName = () => animateText(homeName, "dither", timeSetting("--motion-prominent"));
  document.fonts.ready.then(() => requestAnimationFrame(revealName));
}

if ("IntersectionObserver" in window && document.body.classList.contains("home")) {
  const reveal = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      reveal.unobserve(target);
      if (reducedMotion.matches) continue;

      if (target.matches("[data-home-heading]")) {
        animateText(target, "dither", timeSetting("--motion-prominent"));
      } else {
        revealPortrait(target, timeSetting("--motion-portrait-reveal", target));
      }
    }
  }, { threshold: .16 });

  for (const element of document.querySelectorAll("[data-home-heading], [data-home-portrait]")) {
    reveal.observe(element);
  }
}

function revealPortrait(portrait, duration) {
  const dither = animateDither(portrait, duration);
  if (!dither) return;

  const canvas = document.createElement("canvas");
  canvas.className = "home-portrait-texture";
  canvas.setAttribute("aria-hidden", "true");
  portrait.append(canvas);
  canvas.width = canvas.clientWidth;
  canvas.height = canvas.clientHeight;
  const context = canvas.getContext("2d");
  if (!context) {
    canvas.remove();
    return;
  }

  const { width, height } = canvas;
  const leftEdge = width - portrait.clientWidth - 10;
  const texture = createHybridTexture(width, height, {
    cell: numberSetting("--row-grain-cell") || 3,
    glyphRatio: numberSetting("--row-grain-glyph-ratio"),
    density: numberSetting("--row-grain-density"),
    clustering: numberSetting("--row-grain-clustering")
  }, 2);
  // Taper the larger cluster into the open space left of the portrait.
  texture.marks = texture.marks.filter(({ x, y }) =>
    (x < leftEdge + 22 && y > height * .09 &&
      y < height * (.27 + .43 * Math.min(1, x / leftEdge))) ||
    (x > width - 38 && y > height * .61) ||
    (x > width * .72 && y > height - 24)
  );
  for (const mark of texture.marks) {
    if (mark.x < leftEdge) {
      mark.alpha *= .12 + .88 * Math.min(1, mark.x / (leftEdge * .8));
    }
  }

  const colors = {
    accent: setting("--accent"), muted: setting("--muted"), text: setting("--text")
  };
  drawHybridTexture(context, texture, 1, .92, colors);
  const settledOpacity = .26;
  const grain = animateFrames(canvas, [
    { opacity: 0 }, { opacity: 1, offset: .36 }, { opacity: settledOpacity }
  ], { duration });
  if (grain) {
    grain.finished.then(() => {
      for (const mark of texture.marks) {
        if (mark.x < leftEdge + 22) mark.alpha = Math.min(1, mark.alpha * 1.28);
      }
      context.clearRect(0, 0, width, height);
      drawHybridTexture(context, texture, 1, .92, colors);
      canvas.style.opacity = settledOpacity;
    }, () => canvas.remove());
  } else {
    canvas.remove();
  }
  reducedMotion.addEventListener("change", () => canvas.remove(), { once: true });
}
