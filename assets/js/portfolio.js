const menu = document.querySelector(".menu-toggle");
const nav = document.querySelector(".site-nav");
const mobile = matchMedia("(max-width: 640px)");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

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

const hero = document.querySelector("[data-montage]");
if (hero) {
  const controls = hero.querySelector(".montage-controls");
  const buttons = [...hero.querySelectorAll("[data-clip]")];
  const media = hero.querySelector(".hero-media");
  const video = hero.querySelector("video");
  const picture = hero.querySelector("picture");
  const poster = picture.querySelector("img");
  const mobilePoster = picture.querySelector("source");
  const label = hero.querySelector("[data-clip-label]");
  const annotations = hero.querySelectorAll("[data-clip-annotation]");
  const play = hero.querySelector("[data-play]");
  const role = hero.querySelector("[data-titles]");
  const roleDisplay = role.querySelector(".role-display");
  const titles = JSON.parse(role.dataset.titles);
  const saveData = navigator.connection?.saveData;
  let index = 0;
  let titleIndex = 0;
  let paused = reducedMotion.matches || saveData === true;
  let visible = true;

  const syncControl = () => {
    play.setAttribute("aria-label", paused ? "Play montage" : "Pause motion");
    play.firstElementChild.textContent = paused ? "▶" : "Ⅱ";
  };

  const startVideo = () => {
    if (paused || !visible || document.hidden) return;
    const clip = buttons[index].dataset;
    const source = mobile.matches && clip.mobileVideo ? clip.mobileVideo : clip.video;
    if (video.getAttribute("src") !== source) video.src = source;
    video.play().catch((error) => {
      if (error.name === "AbortError") return;
      video.classList.remove("is-visible");
      paused = true;
      syncControl();
    });
  };

  const select = (next) => {
    index = (next + buttons.length) % buttons.length;
    const active = buttons[index];
    const clip = active.dataset;
    controls.style.removeProperty("--clip-progress");
    video.pause();
    video.classList.remove("is-visible");
    media.style.setProperty("--media-position", clip.position);
    media.style.setProperty("--media-position-mobile", clip.mobilePosition || clip.position);
    media.style.setProperty("--media-focal", clip.focal || clip.position);
    media.style.setProperty("--media-focal-mobile", clip.mobileFocal || clip.mobilePosition || clip.focal || clip.position);
    media.style.setProperty("--media-zoom", clip.zoom);
    media.style.setProperty("--media-zoom-mobile", clip.mobileZoom);
    mobilePoster.srcset = clip.mobilePoster || clip.poster;
    poster.src = clip.poster;
    poster.alt = clip.alt;
    label.textContent = active.getAttribute("aria-label");
    for (const note of annotations) {
      note.hidden = Number(note.dataset.clipAnnotation) !== index;
    }
    buttons.forEach((button) => button.setAttribute("aria-pressed", String(button === active)));
    startVideo();
  };

  video.addEventListener("playing", () => video.classList.add("is-visible"));
  video.addEventListener("timeupdate", () => {
    if (video.paused || !Number.isFinite(video.duration) || video.duration <= 0) return;
    controls.style.setProperty("--clip-progress", `${(video.currentTime / video.duration) * 100}%`);
  });
  video.addEventListener("ended", () => select(index + 1));
  video.addEventListener("error", () => video.classList.remove("is-visible"));
  buttons.forEach((button, next) => button.addEventListener("click", () => select(next)));
  hero.querySelector("[data-previous]").addEventListener("click", () => select(index - 1));
  hero.querySelector("[data-next]").addEventListener("click", () => select(index + 1));
  play.addEventListener("click", () => {
    paused = !paused;
    syncControl();
    if (paused) video.pause();
    else startVideo();
  });

  const syncVisibility = () => {
    if (!visible || document.hidden) video.pause();
    else startVideo();
  };
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    syncVisibility();
  });
  observer.observe(hero);
  document.addEventListener("visibilitychange", syncVisibility);
  mobile.addEventListener("change", () => select(index));
  reducedMotion.addEventListener("change", (event) => {
    if (!event.matches) return;
    paused = true;
    roleDisplay.textContent = titles[0];
    syncControl();
    select(index);
  });

  roleDisplay.addEventListener("animationend", () => roleDisplay.classList.remove("is-changing"));

  setInterval(() => {
    if (paused || !visible || document.hidden || reducedMotion.matches) return;
    titleIndex = (titleIndex + 1) % titles.length;
    roleDisplay.textContent = titles[titleIndex];
    roleDisplay.classList.add("is-changing");
  }, 6200);

  controls.hidden = false;
  syncControl();
  startVideo();
}

const projectBrowser = document.querySelector("[data-project-browser]");
if (projectBrowser) {
  const rows = [...projectBrowser.querySelectorAll("[data-project-row]")];
  const panels = [...projectBrowser.querySelectorAll("[data-preview-panel]")];
  const supportsHover = matchMedia("(hover: hover) and (pointer: fine) and (width > 840px)");
  let active = panels.find((panel) => !panel.hidden);

  const stopPreview = () => {
    const video = active.querySelector("video");
    if (!video) return;
    video.pause();
    video.classList.remove("is-visible");
  };

  const show = (row, play) => {
    const panel = panels.find((item) => item.dataset.previewPanel === row.dataset.projectRow);
    if (panel !== active) {
      stopPreview();
      active.hidden = true;
      panel.hidden = false;
      active = panel;
      rows.forEach((item) => {
        item.classList.toggle("is-current", item === row);
        item.querySelector("button").setAttribute("aria-pressed", String(item === row));
      });
    }
    const video = panel.querySelector("video");
    if (play && video && !reducedMotion.matches && !navigator.connection?.saveData) {
      if (!video.getAttribute("src")) video.src = video.dataset.src;
      video.play().catch(() => video.classList.remove("is-visible"));
    }
  };

  for (const panel of panels) {
    const video = panel.querySelector("video");
    if (!video) continue;
    video.addEventListener("playing", () => {
      if (panel === active) video.classList.add("is-visible");
      else video.pause();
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
      if (supportsHover.matches) stopPreview();
    });
    row.querySelector("a").addEventListener("focus", () => show(row, false));
    button.addEventListener("click", () => {
      show(row, false);
      const heading = active.querySelector("h2");
      heading.tabIndex = -1;
      heading.focus();
    });
  }

  reducedMotion.addEventListener("change", stopPreview);
  supportsHover.addEventListener("change", stopPreview);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stopPreview();
  });
}
