import { animateText, reducedMotion, timeSetting } from "./motion.js";

export function mountHeaderTelemetry(header) {
  const desktop = matchMedia("(min-width: 961px)");
  const localZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const makeClock = (timeZone, seconds) => new Intl.DateTimeFormat("en-US", {
    hour: "2-digit", minute: "2-digit", second: seconds ? "2-digit" : undefined,
    hourCycle: "h23", timeZone, timeZoneName: seconds ? "short" : undefined
  });
  const clocks = [
    {
      time: header.querySelector("[data-fort-worth]"),
      label: header.querySelector("[data-fort-worth-zone]"),
      desktop: makeClock("America/Chicago", true),
      compact: makeClock("America/Chicago", false)
    },
    {
      time: header.querySelector("[data-local-time]"),
      label: header.querySelector("[data-local-zone]"),
      desktop: makeClock(localZone, true)
    }
  ];
  if (localZone) clocks[1].label.title = localZone.replaceAll("_", " ");
  header.querySelector(".telemetry-clocks").hidden = false;

  let clockTimer;
  function updateClocks() {
    const now = new Date();
    for (const clock of clocks) {
      const formatter = desktop.matches ? clock.desktop : clock.compact;
      if (!formatter) continue;

      const parts = formatter.formatToParts(now);
      const abbreviation = parts.find(({ type }) => type === "timeZoneName")?.value || "";
      const digits = parts.filter(({ type }) => type !== "timeZoneName").map(({ value }) => value).join("").trim();
      clock.time.dateTime = now.toISOString();
      if (clock.time.textContent !== digits) clock.time.textContent = digits;
      if (clock.label.textContent !== abbreviation) clock.label.textContent = abbreviation;
    }
    const interval = desktop.matches ? 1000 : 60000;
    clockTimer = setTimeout(updateClocks, interval - now.getTime() % interval);
  }

  const activity = header.querySelector("[data-header-activity]");
  if (activity) mountDevelopmentTicker(header, activity);

  function syncVisibility() {
    header.toggleAttribute("data-telemetry-idle", document.hidden);
    clearTimeout(clockTimer);
    if (!document.hidden) updateClocks();
  }

  desktop.addEventListener("change", syncVisibility);
  document.addEventListener("visibilitychange", syncVisibility);
  syncVisibility();
}

function mountDevelopmentTicker(header, activity) {
  const entries = JSON.parse(activity.dataset.headerActivity);
  const pause = activity.querySelector("button");
  const message = activity.querySelector(".telemetry-message");
  const viewport = message.querySelector(".telemetry-window");
  const fields = [...viewport.children];
  const narrow = matchMedia("(max-width: 360px)");
  const beforeScroll = 1750;
  const afterScroll = 1700;
  const pixelsPerSecond = 28;
  const fadeWidth = 10;
  let index = 0;
  let paused = false;
  let resolving = false;
  let readout;
  let geometry;

  function syncPlayback() {
    if (!readout || readout.playState === "finished") return;
    if (paused || document.hidden || narrow.matches || message.matches(":hover, :focus-within")) {
      readout.pause();
    } else {
      readout.play();
    }
  }

  function startReadout() {
    if (resolving) return;
    const field = fields.find((item) => item.getClientRects().length);
    if (!field || !viewport.clientWidth) return;
    const overflow = Math.max(0, field.getBoundingClientRect().width - viewport.clientWidth);
    const staticMode = reducedMotion.matches;
    const nextGeometry = [index, field, overflow, staticMode];
    if (geometry?.every((value, position) => value === nextGeometry[position])) return;
    geometry = nextGeometry;

    readout?.cancel();
    viewport.scrollLeft = 0;
    message.toggleAttribute("data-ticker-overflow", overflow > 1);
    if (staticMode && overflow > 1) {
      viewport.tabIndex = 0;
      viewport.setAttribute("aria-label", "Development update, scroll horizontally to read");
    } else {
      viewport.removeAttribute("tabindex");
      viewport.removeAttribute("aria-label");
    }

    const distance = !staticMode && overflow > 1 ? overflow + fadeWidth : 0;
    const scrollDuration = distance / pixelsPerSecond * 1000;
    const duration = distance
      ? beforeScroll + scrollDuration + afterScroll
      : timeSetting("--telemetry-activity-hold", header);
    const frames = distance ? [
      { transform: "translateX(0)", offset: 0 },
      { transform: "translateX(0)", offset: beforeScroll / duration },
      { transform: `translateX(-${distance}px)`, offset: (beforeScroll + scrollDuration) / duration },
      { transform: `translateX(-${distance}px)`, offset: 1 }
    ] : [{ transform: "none" }, { transform: "none" }];

    readout = field.animate(frames, { duration, easing: "linear", fill: "forwards" });
    if (entries.length > 1) readout.onfinish = advance;
    syncPlayback();
  }

  async function advance() {
    resolving = true;
    readout.cancel();
    readout = null;
    index = (index + 1) % entries.length;
    const { text, short, url } = entries[index];
    message.title = text;
    if (url) message.setAttribute("href", url);
    else message.removeAttribute("href");
    fields[0].textContent = text;
    fields[1].textContent = short;
    const field = fields.find((item) => item.getClientRects().length);
    if (field) {
      const effect = animateText(field, index % 2 ? "scramble" : "dither", timeSetting("--motion-prominent"));
      if (effect) await effect.finished.catch(() => {});
    }
    resolving = false;
    startReadout();
  }

  if (!viewport.animate) return;
  if (pause) {
    pause.hidden = false;
    pause.addEventListener("click", () => {
      paused = !paused;
      const action = paused ? "Resume development updates" : "Pause development updates";
      pause.setAttribute("aria-label", action);
      pause.title = action;
      header.toggleAttribute("data-telemetry-paused", paused);
      syncPlayback();
    });
  }

  for (const event of ["pointerenter", "pointerleave", "focusin", "focusout"]) {
    message.addEventListener(event, () => requestAnimationFrame(syncPlayback));
  }
  for (const preference of [narrow, reducedMotion]) {
    preference.addEventListener("change", () => {
      startReadout();
      syncPlayback();
    });
  }
  document.addEventListener("visibilitychange", syncPlayback);
  if ("ResizeObserver" in window) {
    const observer = new ResizeObserver(startReadout);
    observer.observe(viewport);
    fields.forEach((field) => observer.observe(field));
  } else {
    window.addEventListener("resize", startReadout);
  }
  startReadout();
}
