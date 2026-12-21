const storageKey = "portfolio:palette-lab-session";
const url = new URL(location.href);
let savedPalette = null;
try {
  savedPalette = sessionStorage.getItem(storageKey);
} catch {
  // The link still works if the browser blocks session storage.
}

if (url.searchParams.get("palette") === "lab" || savedPalette !== null) {
  mountPlayground();
}

function mountPlayground() {
  const root = document.documentElement;
  const original = getComputedStyle(root);
  const roles = ["dominant", "secondary", "accent"];
  const originalTheme = {
    id: "original",
    name: "Original theme",
    dominant: original.getPropertyValue("--ink").trim(),
    secondary: original.getPropertyValue("--surface").trim(),
    accent: original.getPropertyValue("--accent").trim()
  };
  const presets = [originalTheme, ...JSON.parse(document.querySelector("#development-palette-data").textContent)];
  const selector = document.createElement("aside");
  selector.className = "development-palette";
  selector.setAttribute("aria-label", "Development palette playground");
  selector.innerHTML = `
    <button type="button" data-previous aria-label="Previous palette">‹</button>
    <select aria-label="Development palette"></select>
    <button type="button" data-next aria-label="Next palette">›</button>
    <span class="palette-swatches"></span>
    <button type="button" data-reset aria-label="Reset to original theme">Reset</button>
    <button type="button" data-exit aria-label="Exit palette playground">×</button>
    <span class="sr-only" aria-live="polite"></span>
  `;

  const select = selector.querySelector("select");
  for (const { name, id } of presets) select.add(new Option(name, id));
  const swatches = roles.map(() => {
    const swatch = document.createElement("span");
    swatch.setAttribute("role", "img");
    selector.querySelector(".palette-swatches").append(swatch);
    return swatch;
  });

  function applyPalette(id, announce = true) {
    const palette = presets.find((preset) => preset.id === id) || originalTheme;
    if (palette === originalTheme) delete root.dataset.previewPalette;
    else root.dataset.previewPalette = palette.id;
    select.value = palette.id;

    roles.forEach((role, index) => {
      const color = palette[role];
      const token = `--palette-${role}`;
      if (palette === originalTheme) root.style.removeProperty(token);
      else root.style.setProperty(token, color);
      const swatch = swatches[index];
      const label = `${role}: ${color.toUpperCase()}`;
      swatch.style.setProperty("--swatch", color);
      swatch.title = label;
      swatch.setAttribute("aria-label", label);
    });
    try {
      sessionStorage.setItem(storageKey, palette.id);
    } catch {
      // Browsing modes that block storage still allow instant palette changes.
    }
    if (announce) selector.querySelector("[aria-live]").textContent = `${palette.name} palette applied`;
  }

  function step(direction) {
    const index = presets.findIndex(({ id }) => id === select.value);
    applyPalette(presets[(index + direction + presets.length) % presets.length].id);
  }

  select.addEventListener("change", () => applyPalette(select.value));
  selector.querySelector("[data-previous]").addEventListener("click", () => step(-1));
  selector.querySelector("[data-next]").addEventListener("click", () => step(1));
  selector.querySelector("[data-reset]").addEventListener("click", () => applyPalette(originalTheme.id));
  function exitPlayground() {
    applyPalette(originalTheme.id, false);
    try {
      sessionStorage.removeItem(storageKey);
    } catch {
      // The current page can still return to the original theme.
    }
    url.searchParams.delete("palette");
    history.replaceState(history.state, "", url);
    const wasFocused = selector.contains(document.activeElement);
    selector.remove();
    if (wasFocused) document.querySelector(".wordmark")?.focus({ preventScroll: true });
  }

  selector.querySelector("[data-exit]").addEventListener("click", exitPlayground);
  selector.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && event.target !== select) exitPlayground();
  });
  applyPalette(savedPalette, false);
  document.body.append(selector);
}
