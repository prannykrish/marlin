// Renders the PoolProof droplet (assets/images/logo.svg) into every icon
// asset app.json references. Run after changing the logo: node scripts/gen-icons.js
const sharp = require('sharp');
const fs = require('fs');

const TEAL = '#0E5B6A';
const PAPER = '#FAFAF8';

// The droplet mark, in a 100x100 viewBox (matches the source logo.svg).
const droplet = (fill, stroke) =>
  `<path d="M50 20 C61 37 69 48 69 59 A19 19 0 1 1 31 59 C31 48 39 37 50 20 Z" fill="${fill}"/>` +
  `<path d="M42 58 A10 10 0 0 1 50 50" fill="none" stroke="${stroke}" stroke-width="3" stroke-linecap="round"/>`;

const svg = (inner, bg) =>
  Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">` +
    (bg ? `<rect width="100" height="100" fill="${bg}"/>` : '') +
    inner +
    `</svg>`
  );

// Adaptive-icon safe zone: keep the mark inside the middle ~60%.
const centered = (inner, scale = 0.62) => {
  const off = (1 - scale) * 50;
  return `<g transform="translate(${off},${off}) scale(${scale})">${inner}</g>`;
};

async function out(name, buf, px) {
  await sharp(buf).resize(px, px).png().toFile(`assets/images/${name}`);
  console.log(`${name} (${px}px)`);
}

(async () => {
  // Main app icon: teal square, full-size droplet.
  await out('icon.png', svg(droplet(PAPER, TEAL), TEAL), 1024);
  // Splash: droplet on transparent (splash background color is teal).
  await out('splash-icon.png', svg(droplet(PAPER, TEAL)), 512);
  // Android adaptive set (kept in sync even though demos are iOS-first).
  await out('android-icon-foreground.png', svg(centered(droplet(PAPER, TEAL))), 1024);
  await out('android-icon-background.png', svg('', TEAL), 1024);
  await out('android-icon-monochrome.png', svg(centered(droplet('#FFFFFF', 'none'))), 1024);
  await out('favicon.png', svg(droplet(PAPER, TEAL), TEAL), 48);
  // Teal mark on transparent — for headers on light/paper backgrounds.
  await out('logo-mark.png', svg(droplet(TEAL, PAPER)), 256);
  console.log('done');
})().catch((e) => { console.error(e); process.exit(1); });
