// Drawing helpers shared by the vinyl-disc style: inicio/ (the design picker)
// and 404/ (the broken record). Each page composes these pieces its own way.
window.Disco = {
  /**
   * Splits a label into letters of uneven size and tilt, Persona 5 menu style.
   * Deterministic, so it doesn't change between reloads.
   * @param {string} label Text to split.
   * @returns {string} Letters' HTML.
   */
  ribbonText(label) {
    const chars = [...label.toUpperCase()];
    const letters = chars.map((c, i) => (c === " " ? -1 : i)).filter((i) => i > 0);
    const inverted = letters[Math.floor(letters.length * 0.6)];
    return chars
      .map((c, i) => {
        if (c === " ") return `<i class="sp"></i>`;
        const size = i === 0 ? "big" : (i * 7) % 3 === 0 ? "sm" : "";
        const rot = (((i * 37) % 11) - 5) * 1.2;
        const inner = i === inverted ? `<span>${c}</span>` : c;
        return `<b class="${size}${i === inverted ? " inv" : ""}" style="--rot:${rot}deg">${inner}</b>`;
      })
      .join("");
  },

  /**
   * Record surface in a -100..100 viewBox: rim, grooves and the smooth bands
   * between tracks (without those bands the disc reads as a CD).
   * @param {number} desde Radius where the grooves start (the label covers the rest).
   * @returns {string[]} SVG elements, in paint order.
   */
  surcos(desde) {
    const parts = [
      `<circle r="99.5" fill="#0c0c0d" stroke="#3b3b3d" stroke-width=".5"/>`,
      `<circle r="97.6" fill="none" stroke="#18181a" stroke-width="2.4"/>`,
    ];
    const gaps = [50, 64, 79];
    for (let r = desde; r <= 95.5; r += 0.85) {
      if (gaps.some((g) => Math.abs(r - g) < 1.1)) continue;
      const tone = Math.round(r * 13) % 3 === 0 ? "#222224" : "#171719";
      parts.push(`<circle r="${r.toFixed(2)}" fill="none" stroke="${tone}" stroke-width=".38"/>`);
    }
    gaps.forEach((g) => parts.push(`<circle r="${g}" fill="none" stroke="#050506" stroke-width="1.6"/>`));
    return parts;
  },

  /**
   * Background rings around the disc, out to `reach`. They fade outwards so the
   * screen edge stays clean; the dashed ones are what shows that they spin.
   * @param {object} o
   * @param {number} o.r Disc radius in px.
   * @param {number} o.reach Distance to cover (usually to the farthest corner).
   * @param {number} o.primero First ring, as a multiple of r.
   * @param {number} o.separacion Base gap between rings, as a multiple of r.
   * @param {(k: number) => string} [o.color] "r,g,b" of ring k.
   * @returns {string[]} SVG circles.
   */
  anillos({ r, reach, primero, separacion, color = (k) => (k % 4 === 1 ? "124,200,255" : "244,244,242") }) {
    const rings = [];
    for (let k = 0, rr = r * primero; rr < reach; k++, rr += r * (separacion + k * 0.05)) {
      const alpha = Math.max(0.03, 0.16 - k * 0.018).toFixed(3);
      const dash = k % 3 === 0 ? "" : `stroke-dasharray="${(rr * (k % 2 ? 0.9 : 0.25)).toFixed(1)} ${(rr * 0.12).toFixed(1)}"`;
      rings.push(`<circle r="${rr.toFixed(1)}" fill="none" stroke="rgba(${color(k)},${alpha})" stroke-width="${k % 4 === 1 ? 1.2 : 0.7}" ${dash}/>`);
    }
    return rings;
  },
};
