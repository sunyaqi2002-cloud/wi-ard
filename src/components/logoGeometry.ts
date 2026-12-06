import LOGO from './logo.json';

const w = LOGO.wand;
const at = (t: number) => ({ x: w.x1 + (w.x2 - w.x1) * t, y: w.y1 + (w.y2 - w.y1) * t });

/** Wand pieces: the part under the S's bottom curve, the part over its spine and top curve, and the separate tip. */
export const WAND = {
  under: { a: at(0), b: at(w.split) },
  over: { a: at(w.split), b: at(w.bodyEnd) },
  tip: { a: at(w.tipStart), b: at(1) },
  gap: w.width + 2 * w.halo,
};
