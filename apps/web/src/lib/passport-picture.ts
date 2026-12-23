import type { Page, Symbol as Sign } from "tesseract.js";
import { readPassport, type PassportDetails } from "@/lib/passport";

/*
 * Reads the two machine-readable lines from a picture of a passport, in the browser: the picture
 * stays on the device. The lines are found as the lowest two rows printed across the whole page,
 * straightened, brought to the size the reader knows, evened out, and read. The reader's program
 * and its English data are this app's own files; nothing comes from another site.
 */

/** Widths in points: the picture while looking for the lines, and one sign of a line when read. */
const SEARCH_WIDTH = 900;
const SIGN_WIDTH = 24;
const SIGNS = 44;

interface Grey {
  points: Uint8ClampedArray;
  width: number;
  height: number;
}
type Span = [from: number, to: number];

function blank(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("no canvas");
  return { canvas, context };
}

function greyOf(canvas: HTMLCanvasElement): Grey {
  const { width, height } = canvas;
  const { data } = canvas.getContext("2d")!.getImageData(0, 0, width, height);
  const points = new Uint8ClampedArray(width * height);
  for (let i = 0; i < points.length; i++)
    points[i] = 0.3 * data[4 * i] + 0.59 * data[4 * i + 1] + 0.11 * data[4 * i + 2];
  return { points, width, height };
}

/** The picture at a width, turned by an angle about its middle. */
function drawn(picture: ImageBitmap, width: number, angle = 0) {
  const scale = width / picture.width;
  const height = Math.max(1, Math.round(picture.height * scale));
  const { canvas, context } = blank(width, height);
  context.imageSmoothingQuality = "high";
  context.fillStyle = "#fff";
  context.fillRect(0, 0, width, height);
  context.translate(width / 2, height / 2);
  context.rotate(angle);
  context.scale(scale, scale);
  context.drawImage(picture, -picture.width / 2, -picture.height / 2);
  return canvas;
}

/** How sharply light turns to dark from left to right at each point: rows of print are full of it. */
function edgesOf({ points, width, height }: Grey) {
  const edges = new Float32Array(width * height);
  for (let y = 1; y < height - 1; y++)
    for (let x = 2; x < width - 2; x++) {
      const i = y * width + x;
      const left = points[i - 1] + points[i - 2] + points[i - 1 - width] + points[i - 1 + width];
      const right = points[i + 1] + points[i + 2] + points[i + 1 - width] + points[i + 1 + width];
      edges[i] = Math.abs(left - right) / 4;
    }
  return edges;
}

/** The angle, in radians within 8 degrees, at which the rows of print stand out the most. */
function slant(grey: Grey) {
  const { width, height } = grey;
  const edges = edgesOf(grey);
  let best = { sharpness: -1, degrees: 0 };
  for (let degrees = -8; degrees <= 8; degrees += 0.5) {
    const slope = Math.tan((degrees * Math.PI) / 180);
    const rows = new Float32Array(height);
    for (let y = 1; y < height - 1; y++)
      for (let x = 2; x < width - 2; x += 2) {
        const edge = edges[y * width + x];
        if (edge < 14) continue;
        const row = Math.round(y - (x - width / 2) * slope);
        if (row >= 0 && row < height) rows[row] += edge;
      }
    let sharpness = 0;
    for (let y = 1; y < height; y++) sharpness += (rows[y] - rows[y - 1]) ** 2;
    if (sharpness > best.sharpness) best = { sharpness, degrees };
  }
  return (best.degrees * Math.PI) / 180;
}

/** The rows printed nearly all the way across, from the top down. */
function fullRows(grey: Grey): Span[] {
  const { width, height } = grey;
  const edges = edgesOf(grey);
  const blocks = 48;
  const block = width / blocks;
  const least = Math.max(12, (edges.reduce((sum, edge) => sum + edge, 0) / edges.length) * 1.8);

  const filled = new Float32Array(height);
  for (let y = 2; y < height - 2; y++)
    for (let b = 0; b < blocks; b++) {
      let count = 0;
      for (let x = Math.floor(b * block); x < Math.floor((b + 1) * block); x++)
        for (let near = -2; near <= 2; near++) if (edges[(y + near) * width + x] > least) count++;
      if (count > block * 5 * 0.12) filled[y] += 1 / blocks;
    }

  const enough = Math.max(0.5, Math.max(...filled) * 0.72);
  const rows: Span[] = [];
  let from = -1;
  for (let y = 0; y <= height; y++) {
    if (y < height && filled[y] >= enough) {
      if (from < 0) from = y;
    } else if (from >= 0) {
      if (y - from >= 4) rows.push([from, y]);
      from = -1;
    }
  }
  return rows;
}

/** Where a row's print begins and ends: its longest stretch without a wide gap. */
function printed(grey: Grey, [top, bottom]: Span): Span {
  const { width } = grey;
  const edges = edgesOf(grey);
  const step = 9;
  const inked: boolean[] = [];
  for (let x = 0; x < width; x += step) {
    let columns = 0;
    for (let at = x; at < Math.min(width, x + step); at++) {
      let sharp = 0;
      for (let y = top; y < bottom; y++) if (edges[y * width + at] > 25) sharp++;
      if (sharp >= (bottom - top) * 0.25) columns++;
    }
    inked.push(columns >= 2);
  }

  let best: Span = [0, 0];
  let from = -1;
  let gap = 0;
  for (let i = 0; i <= inked.length; i++) {
    if (inked[i]) {
      if (from < 0) from = i;
      gap = 0;
    } else if (from >= 0 && (++gap > 3 || i === inked.length)) {
      if (i - gap - from > best[1] - best[0]) best = [from, i - gap + 1];
      from = -1;
      gap = 0;
    }
  }
  return [best[0] * step, Math.min(width, best[1] * step)];
}

/** The two lines alone, level, at the reader's size; null when the picture has no such rows. */
function linesIn(picture: ImageBitmap) {
  const angle = -slant(greyOf(drawn(picture, SEARCH_WIDTH)));
  const level = greyOf(drawn(picture, SEARCH_WIDTH, angle));
  const rows = fullRows(level);
  const last = rows.at(-1);
  if (!last) return null;

  const tall = last[1] - last[0];
  const above = rows.at(-2);
  let top = last[0] - tall * 2.6;
  if (above && last[0] - above[1] < tall * 2.5) top = Math.min(top, above[0] - tall * 0.6);
  const bottom = last[1] + tall * 0.7;

  const [left, right] = printed(level, last);
  const span = right - left > SEARCH_WIDTH * 0.4 ? right - left : SEARCH_WIDTH * 0.9;
  const margin = (span / SIGNS) * 1.5;
  const scale = Math.min(4, (SIGN_WIDTH * SIGNS) / span);
  const page = drawn(picture, Math.round(SEARCH_WIDTH * scale), angle);

  const x = Math.max(0, Math.floor((left - margin) * scale));
  const y = Math.max(0, Math.floor(top * scale));
  const { canvas, context } = blank(
    Math.min(page.width, Math.floor((right + margin) * scale)) - x,
    Math.min(page.height, Math.floor(bottom * scale)) - y,
  );
  context.drawImage(page, -x, -y);
  return canvas;
}

/** The same picture without its light and shade: each point against the average around it. */
function evened(canvas: HTMLCanvasElement) {
  const { points, width, height } = greyOf(canvas);
  const reach = 24;
  // Sums of everything above and to the left, so that any average takes four look-ups.
  const sums = new Float64Array((width + 1) * (height + 1));
  const sum = (x: number, y: number) => sums[y * (width + 1) + x];
  for (let y = 0; y < height; y++) {
    let row = 0;
    for (let x = 0; x < width; x++) {
      row += points[y * width + x];
      sums[(y + 1) * (width + 1) + x + 1] = sum(x + 1, y) + row;
    }
  }

  const result = blank(width, height);
  const image = result.context.createImageData(width, height);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const [x0, x1] = [Math.max(0, x - reach), Math.min(width, x + reach)];
      const [y0, y1] = [Math.max(0, y - reach), Math.min(height, y + reach)];
      const total = sum(x1, y1) - sum(x1, y0) - sum(x0, y1) + sum(x0, y0);
      const average = total / ((x1 - x0) * (y1 - y0));
      const at = 4 * (y * width + x);
      image.data[at] =
        image.data[at + 1] =
        image.data[at + 2] =
          (255 * (points[y * width + x] / average - 0.35)) / 0.6;
      image.data[at + 3] = 255;
    }
  result.context.putImageData(image, 0, 0);
  return result.canvas;
}

/**
 * Whether the sign in a box is the empty place `<`: its ink meets the left side only half-way up,
 * and none stands on the right at that height, as it would in K, L, C or E.
 */
function isWedge({ points, width }: Grey, [left, right]: Span, [top, bottom]: Span) {
  let dark = 255;
  let light = 0;
  for (let y = top; y < bottom; y++)
    for (let x = left; x < right; x++) {
      const point = points[y * width + x];
      dark = Math.min(dark, point);
      light = Math.max(light, point);
    }
  if (light - dark < 50) return false;

  const ink = (x: number, y: number) => points[y * width + x] < (dark + light) / 2;
  const starts: Span[] = [];
  let end = -1;
  for (let y = top; y < bottom; y++) {
    let start = -1;
    for (let x = left; x < right; x++)
      if (ink(x, y)) {
        if (start < 0) start = x;
        end = Math.max(end, x);
      }
    if (start >= 0) starts.push([y, start]);
  }
  if (!starts.length) return false;
  const start = Math.min(...starts.map(([, x]) => x));
  const first = starts[0][0];
  const wide = end - start;
  const tall = starts[starts.length - 1][0] - first;
  if (wide < 5 || tall < 6) return false;

  const atLeft = starts.filter(([, x]) => x <= start + wide * 0.3).map(([y]) => (y - first) / tall);
  let atRight = 0;
  for (let y = Math.round(first + tall * 0.42); y <= first + tall * 0.58; y++)
    for (let x = Math.round(start + wide * 0.6); x <= end; x++) if (ink(x, y)) atRight++;
  return (
    atLeft.every((height) => height >= 0.2 && height <= 0.8) &&
    atLeft.length <= tall * 0.55 &&
    atRight <= wide * 0.4
  );
}

/**
 * The lines again, sign by sign. The print has a fixed pitch, so each sign is put in its own place,
 * and a place the reader left out or took for one of the letters `<` resembles is looked at again.
 * A place it left out that is not empty reads as `?`: a sign stands there, and nobody knows which.
 */
function placedText(page: Page, canvas: HTMLCanvasElement) {
  const grey = greyOf(canvas);
  const lines = (page.blocks ?? []).flatMap((block) => block.paragraphs.flatMap((p) => p.lines));
  return lines
    .flatMap((line) => {
      const signs = line.words
        .flatMap((word) => word.symbols)
        .filter((sign) => /[A-Z0-9<]/.test(sign.text));
      if (signs.length < 28) return [];
      const middle = ({ bbox }: Sign) => (bbox.x0 + bbox.x1) / 2;
      const middles = signs.map(middle);
      const gaps = middles
        .slice(1)
        .map((x, i) => x - middles[i])
        .filter((gap) => gap > 10)
        .sort((a, b) => a - b);
      const usual = gaps[gaps.length >> 1];
      const near = gaps.filter((gap) => Math.abs(gap / usual - 1) < 0.18);
      const about = near.reduce((sum, gap) => sum + gap, 0) / near.length;

      // The pitch, and where it starts, that bring the signs closest to whole places.
      let best = { fit: -1, pitch: about, start: 0 };
      for (let pitch = about * 0.985; pitch <= about * 1.015; pitch += 0.02) {
        let [cos, sin] = [0, 0];
        for (const x of middles) {
          cos += Math.cos((2 * Math.PI * x) / pitch);
          sin += Math.sin((2 * Math.PI * x) / pitch);
        }
        const fit = Math.hypot(cos, sin);
        if (fit > best.fit)
          best = { fit, pitch, start: (Math.atan2(sin, cos) / (2 * Math.PI)) * pitch };
      }

      const { pitch, start } = best;
      const place = (sign: Sign) => Math.round((middle(sign) - start) / pitch);
      const off = (sign: Sign) => Math.abs(middle(sign) - start - place(sign) * pitch);
      const places = signs.map(place);
      let text = "";
      for (let at = Math.min(...places); at <= Math.max(...places); at++) {
        const here = signs.filter((_, i) => places[i] === at).sort((a, b) => off(a) - off(b));
        const box: Span = [
          Math.round(start + (at - 0.5) * pitch),
          Math.round(start + (at + 0.5) * pitch),
        ];
        const empty =
          here.every((sign) => /[KLCSEX<]/.test(sign.text)) &&
          isWedge(grey, box, [line.bbox.y0, line.bbox.y1]);
        text += empty ? "<" : (here[0]?.text ?? "?");
      }
      return [text];
    })
    .join("\n");
}

/** What the reader's own files are called once built; the last is packed, and unpacked by the reader. */
const PROGRAM = new URL("tesseract.js/dist/worker.min.js", import.meta.url).href;
const CORE = new URL("tesseract.js-core/tesseract-core-simd-lstm.wasm.js", import.meta.url).href;
const ENGLISH = new URL(
  "@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz",
  import.meta.url,
).href;

/** The details in a picture of a passport, or null when its lines cannot be read or do not check out. */
export async function readPassportPicture(file: Blob): Promise<PassportDetails | null> {
  const picture = await createImageBitmap(file);
  const lines = linesIn(picture);
  picture.close();
  if (!lines) return null;
  const canvas = evened(lines);

  const { createWorker, OEM, PSM } = await import("tesseract.js");
  const reader = await createWorker("eng", OEM.LSTM_ONLY, {
    workerPath: PROGRAM,
    workerBlobURL: false,
    corePath: CORE,
    // The reader adds "/eng.traineddata.gz" to this; after the # that is no part of the address.
    langPath: `${ENGLISH}#`,
    cacheMethod: "none",
  });
  try {
    await reader.setParameters({
      tessedit_char_whitelist: "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789<",
      tessedit_pageseg_mode: PSM.SINGLE_BLOCK,
      user_defined_dpi: "300",
    });
    const { data } = await reader.recognize(canvas, {}, { text: true, blocks: true });
    return readPassport(data.text, placedText(data, canvas));
  } finally {
    await reader.terminate();
  }
}
