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
const storageKey = "portfolio:development-palette";
const selector = document.createElement("aside");
selector.className = "development-palette";
selector.setAttribute("aria-label", "Development palette playground");
selector.innerHTML = `
  <button type="button" data-previous aria-label="Previous palette">‹</button>
  <select aria-label="Development palette"></select>
  <button type="button" data-next aria-label="Next palette">›</button>
  <span class="palette-swatches"></span>
  <button type="button" data-reset aria-label="Reset to original theme">Reset</button>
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

function readPreference() {
  try {
    return localStorage.getItem(storageKey);
  } catch {
    return null;
  }
}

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
    if (palette === originalTheme) localStorage.removeItem(storageKey);
    else localStorage.setItem(storageKey, palette.id);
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
applyPalette(readPreference(), false);
document.body.append(selector);
