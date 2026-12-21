import { animateText, clearOverlay, timeSetting } from "./motion.js";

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
  const entries = activity ? JSON.parse(activity.dataset.headerActivity) : [];
  const pause = activity?.querySelector("button");
  const message = activity?.querySelector(".telemetry-message");
  const narrow = matchMedia("(max-width: 360px)");
  let index = 0;
  let activityTimer;
  let paused = false;

  function scheduleActivity() {
    clearTimeout(activityTimer);
    if (!pause || paused || document.hidden || narrow.matches ||
        message.matches(":hover, :focus-within")) return;

    activityTimer = setTimeout(() => {
      index = (index + 1) % entries.length;
      const { text, short, url } = entries[index];
      if (url) message.setAttribute("href", url);
      else message.removeAttribute("href");
      for (const [selector, value] of [[".telemetry-long", text], [".telemetry-short", short]]) {
        const field = message.querySelector(selector);
        clearOverlay(field);
        field.textContent = value;
        animateText(field, index % 2 ? "scramble" : "dither", timeSetting("--motion-prominent"));
      }
      scheduleActivity();
    }, timeSetting("--telemetry-activity-hold", header));
  }

  if (pause) {
    pause.hidden = false;
    pause.addEventListener("click", () => {
      paused = !paused;
      const action = paused ? "Resume development updates" : "Pause development updates";
      pause.setAttribute("aria-label", action);
      pause.title = action;
      header.toggleAttribute("data-telemetry-paused", paused);
      scheduleActivity();
    });
    for (const event of ["pointerenter", "pointerleave", "focusin", "focusout"]) {
      message.addEventListener(event, () => requestAnimationFrame(scheduleActivity));
    }
    narrow.addEventListener("change", scheduleActivity);
  }

  function syncVisibility() {
    header.toggleAttribute("data-telemetry-idle", document.hidden);
    clearTimeout(clockTimer);
    if (!document.hidden) updateClocks();
    else for (const field of message?.children || []) clearOverlay(field);
    scheduleActivity();
  }

  desktop.addEventListener("change", syncVisibility);
  document.addEventListener("visibilitychange", syncVisibility);
  syncVisibility();
}
