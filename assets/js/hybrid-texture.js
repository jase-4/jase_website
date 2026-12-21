const glyphs = ["+", "×", "·", ":", "=", "/", "[", "]", "0", "1", "┼", "⌖"];
const fieldSeed = 0xa17ea621;

function randomGenerator(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
}

export function createHybridTexture(width, height, { cell, glyphRatio, density, clustering }, variation) {
  const structure = randomGenerator(fieldSeed);
  const detail = randomGenerator(fieldSeed + variation * 701);
  const columns = Math.floor(width / cell);
  const rows = Math.floor(height / cell);
  const scale = Math.min(1, 4900 / Math.max(1, columns * rows * density));
  const reverse = variation % 3 === 2;
  const masses = Array.from({ length: 7 }, () => ({
    x: .07 + structure() * .86,
    y: .05 + structure() * .9,
    width: .06 + structure() * .19,
    height: .045 + structure() * .16,
    angle: (structure() - .5) * 1.5,
    weight: .55 + structure() * .45
  })).map(({ angle, ...mass }) => ({
    ...mass,
    cosine: Math.cos(angle),
    sine: Math.sin(angle)
  }));
  const marks = [];

  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const x = column / Math.max(1, columns - 1);
      const y = row / Math.max(1, rows - 1);
      let concentration = 0;
      for (const mass of masses) {
        const dx = x - mass.x;
        const dy = y - mass.y;
        const longitudinal = (dx * mass.cosine + dy * mass.sine) / mass.width;
        const lateral = (dy * mass.cosine - dx * mass.sine) / mass.height;
        concentration += mass.weight * Math.max(0, 1 - longitudinal ** 2 - lateral ** 2) ** 2;
      }
      const chance = Math.min(1, density * scale * (1 - clustering + clustering * (.12 + concentration * 2.5)));
      const placement = structure();
      const offset = detail();
      // The large clusters stay recognizable. Only a small fraction of cells change eligibility.
      if (placement * .94 + offset * .06 > chance || marks.length >= 4900) continue;

      const style = detail() < .32 ? detail : randomGenerator(fieldSeed + row * 8191 + column * 137);
      const glyph = style() < glyphRatio;
      const fragment = !glyph && style() < .023;
      const size = glyph ? Math.max(7, cell + 2 + Math.floor(style() * 5)) : cell * (style() < .11 ? 2 : 1);
      const direction = detail() < .5 ? -1 : 1;
      marks.push({
        x: column * cell,
        y: row * cell,
        symbol: glyph ? glyphs[Math.floor(style() * glyphs.length)] : null,
        size,
        width: fragment ? cell * (2 + Math.floor(style() * 4)) : size,
        height: fragment ? cell * (style() < .28 ? 2 : 1) : size,
        tone: style() < .17 ? "accent" : style() < .56 ? "muted" : "text",
        alpha: (.17 + style() ** 2 * .83) * (fragment ? .84 : 1),
        start: .025 + (reverse ? 1 - x : x) * .29 + detail() * .48 - Math.min(.025, concentration * .025),
        travel: direction * (detail() < .23 ? 2 : 1)
      });
    }
  }
  return { marks, cell };
}

export function drawHybridTexture(context, texture, progress, opacity, colors) {
  const { marks, cell } = texture;
  context.textAlign = "left";
  context.textBaseline = "top";
  let fontSize = 0;
  for (const mark of marks) {
    const assembly = progress >= 1 ? 1 : (progress - mark.start) / .22;
    if (assembly <= 0) continue;
    const settled = Math.min(1, assembly);
    const step = Math.ceil((1 - settled) * Math.abs(mark.travel)) * Math.sign(mark.travel);
    const x = mark.x + step * cell;
    context.globalAlpha = mark.alpha * opacity * settled;
    context.fillStyle = colors[mark.tone];
    if (mark.symbol) {
      if (fontSize !== mark.size) {
        fontSize = mark.size;
        context.font = `${fontSize}px ui-monospace, monospace`;
      }
      context.fillText(mark.symbol, x, mark.y);
    } else {
      context.fillRect(x, mark.y, mark.width, mark.height);
    }
  }
  context.globalAlpha = 1;
}
