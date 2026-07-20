// Builds portfolio / App Store screenshots (1290×2796, the 6.7" slot) from raw
// captures in assets/shots/: deep teal canvas, Georgia serif headline (the
// app's display face), the app framed with a soft shadow and hairline edge.
//
// Drop raw iPhone screenshots into assets/shots/ with the names in SHOTS,
// then run: node scripts/make-store-shots.mjs   → assets/store/
import { createCanvas, GlobalFonts } from '@napi-rs/canvas';
import sharp from 'sharp';
import { existsSync, mkdirSync } from 'node:fs';

const SRC = 'assets/shots';
const OUT = 'assets/store';
mkdirSync(OUT, { recursive: true });

const W = 1290;
const H = 2796;
const CANVAS = '#0E5B6A'; // PoolProof teal
const INK = '#FAFAF8';    // paper
const SECONDARY = '#B7D6DD';
const EDGE = 'rgba(255,255,255,0.22)';

GlobalFonts.registerFromPath('C:/Windows/Fonts/georgiab.ttf', 'GeorgiaBold');
GlobalFonts.registerFromPath('C:/Windows/Fonts/georgia.ttf', 'Georgia');
const measurer = createCanvas(10, 10).getContext('2d');

/** Render one line of text to a tightly-cropped PNG buffer, shrinking to fit maxWidth. */
function renderLine(text, family, size, color, maxWidth) {
  measurer.font = `${size}px ${family}`;
  let m = measurer.measureText(text);
  if (maxWidth && m.width > maxWidth) {
    size = Math.floor(size * (maxWidth / m.width));
    measurer.font = `${size}px ${family}`;
    m = measurer.measureText(text);
  }
  const asc = Math.ceil(m.actualBoundingBoxAscent);
  const desc = Math.ceil(m.actualBoundingBoxDescent);
  const width = Math.ceil(m.width) + 4;
  const height = asc + desc + 2;
  const c = createCanvas(width, height);
  const ctx = c.getContext('2d');
  ctx.font = `${size}px ${family}`;
  ctx.fillStyle = color;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(text, 2, asc + 1);
  return { buf: c.toBuffer('image/png'), width, height };
}

const SHOTS = [
  {
    file: '01-route.png',
    out: '01-route.png',
    headline: ['The day,', 'in order.'],
    sub: 'Gate codes, dog warnings, and every stop where it should be.',
  },
  {
    file: '02-job.png',
    out: '02-job.png',
    headline: ['Built for', 'wet gloves.'],
    sub: 'Big targets, photo first, nothing to type in a backyard in July.',
  },
  {
    file: '03-report.png',
    out: '03-report.png',
    headline: ['The report', 'writes itself.'],
    sub: 'Tap Finish and a photo report lands in the customer’s inbox.',
  },
  {
    file: '04-board.png',
    out: '04-board.png',
    headline: ['The whole day,', 'one glance.'],
    sub: 'Every truck, every stop, every flag. Live from the field.',
  },
  {
    file: '05-quote.png',
    out: '05-quote.png',
    headline: ['Flags become', 'quotes.'],
    sub: 'Spotted in the field, priced and emailed before it’s forgotten.',
  },
  {
    file: '06-customer.png',
    out: '06-customer.png',
    headline: ['Customers just', 'get a link.'],
    sub: 'Live tracking and booking from a text. Nothing to install.',
  },
];

const roundedMask = (w, h, r) =>
  Buffer.from(`<svg width="${w}" height="${h}"><rect width="${w}" height="${h}" rx="${r}" ry="${r}" fill="#fff"/></svg>`);
const borderSvg = (w, h, r) =>
  Buffer.from(
    `<svg width="${w}" height="${h}"><rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="${r}" ry="${r}" fill="none" stroke="${EDGE}" stroke-width="2"/></svg>`,
  );

// soft drop shadow so the phone lifts off the teal
async function shadow(w, h, r) {
  const pad = 110;
  const drop = 30;
  const rect = Buffer.from(
    `<svg width="${w + pad * 2}" height="${h + pad * 2 + drop}"><rect x="${pad}" y="${pad + drop}" width="${w}" height="${h}" rx="${r}" fill="rgba(4,26,31,0.75)"/></svg>`,
  );
  return { buf: await sharp(rect).blur(42).png().toBuffer(), pad };
}

async function build(shot) {
  const srcPath = `${SRC}/${shot.file}`;
  if (!existsSync(srcPath)) {
    console.log(`  SKIP ${shot.file} (not found in ${SRC}/)`);
    return;
  }
  const meta = await sharp(srcPath).metadata();

  // text block
  const hl = shot.headline.map((t) => renderLine(t, 'GeorgiaBold', 104, INK, W - 130));
  const sub = renderLine(shot.sub, 'Georgia', 41, SECONDARY, W - 140);
  const HL_GAP = 14;
  const SUB_GAP = 44;

  const layout = [];
  let y = 150;
  for (const l of hl) {
    layout.push({ input: l.buf, left: Math.round((W - l.width) / 2), top: y });
    y += l.height + HL_GAP;
  }
  y += SUB_GAP - HL_GAP;
  layout.push({ input: sub.buf, left: Math.round((W - sub.width) / 2), top: y });
  y += sub.height;

  // the device: full screenshot (status bar kept) inside a dark bezel with a
  // dynamic island, so it reads as a real phone rather than a floating UI
  const topArea = y + 150;
  const maxH = H - topArea - 110;
  // solve the scale so screen + bezel fit both the width and height budgets
  const bezelRatio = 0.035; // bezel thickness as a share of screen width
  const scale = Math.min(
    880 / meta.width,
    maxH / (meta.height + 2 * bezelRatio * meta.width)
  );
  const w = Math.round(meta.width * scale);
  const h = Math.round(meta.height * scale);
  const bez = Math.round(w * bezelRatio);
  const rScreen = Math.round(w * 0.072);
  const frameW = w + bez * 2;
  const frameH = h + bez * 2;
  const rFrame = rScreen + bez;

  const screenshot = await sharp(srcPath)
    .resize(w, h)
    .composite([{ input: roundedMask(w, h, rScreen), blend: 'dest-in' }])
    .png()
    .toBuffer();

  // dynamic island: a pill over the empty middle of the status bar
  const islW = Math.round(w * 0.30);
  const islH = Math.round(w * 0.092);
  const island = Buffer.from(
    `<svg width="${islW}" height="${islH}"><rect width="${islW}" height="${islH}" rx="${islH / 2}" fill="#0B0D0D"/></svg>`
  );

  const frame = await sharp({
    create: { width: frameW, height: frameH, channels: 4, background: '#111414' },
  })
    .composite([
      { input: roundedMask(frameW, frameH, rFrame), blend: 'dest-in' },
      { input: screenshot, left: bez, top: bez },
      { input: island, left: Math.round((frameW - islW) / 2), top: bez + Math.round(w * 0.028) },
      { input: borderSvg(frameW, frameH, rFrame), blend: 'over' },
    ])
    .png()
    .toBuffer();

  const { buf: shadowBuf, pad } = await shadow(frameW, frameH, rFrame);
  const left = Math.round((W - frameW) / 2);
  const top = topArea;

  await sharp({ create: { width: W, height: H, channels: 4, background: CANVAS } })
    .composite([
      { input: shadowBuf, left: left - pad, top: top - pad },
      { input: frame, left, top },
      ...layout,
    ])
    .flatten({ background: CANVAS })
    .png()
    .toFile(`${OUT}/${shot.out}`);

  console.log(`  ${shot.out}  (${frameW}x${frameH} device)`);
}

console.log('PoolProof portfolio shots');
for (const shot of SHOTS) await build(shot);
console.log('done →', OUT);
