#!/usr/bin/env node
/** Android launcher icons and splash, drawn from the site's own mark. */
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const res = path.join(root, 'android/app/src/main/res');
const source = path.join(root, 'public/icons/icon-512.png');
const BG = '#0C1A15';

const DENSITIES = [
  ['mdpi', 48, 108],
  ['hdpi', 72, 162],
  ['xhdpi', 96, 216],
  ['xxhdpi', 144, 324],
  ['xxxhdpi', 192, 432],
];

const run = (args) => execFileSync('/opt/instinct/media/bin/convert', args, { stdio: 'pipe' });

for (const [density, legacy, adaptive] of DENSITIES) {
  const dir = path.join(res, `mipmap-${density}`);
  mkdirSync(dir, { recursive: true });

  // Classic square icon.
  run([source, '-resize', `${legacy}x${legacy}`, path.join(dir, 'ic_launcher.png')]);

  // Round icon: same art, circular mask.
  const mask = path.join('/tmp', `mask-${legacy}.png`);
  run(['-size', `${legacy}x${legacy}`, 'xc:none', '-fill', 'white', '-draw', `circle ${legacy / 2},${legacy / 2} ${legacy / 2},0`, mask]);
  run([path.join(dir, 'ic_launcher.png'), mask, '-alpha', 'off', '-compose', 'CopyOpacity', '-composite', path.join(dir, 'ic_launcher_round.png')]);

  // Adaptive foreground: transparent canvas, mark inside the 66% safe zone.
  const inner = Math.round(adaptive * 0.66);
  const fg = path.join('/tmp', `fg-${adaptive}.png`);
  run([source, '-resize', `${inner}x${inner}`, '-background', 'none', '-gravity', 'center', '-extent', `${adaptive}x${adaptive}`, fg]);
  run([fg, path.join(dir, 'ic_launcher_foreground.png')]);
}

// Adaptive background colour and the splash, both the same dark green.
mkdirSync(path.join(res, 'values'), { recursive: true });
writeFileSync(
  path.join(res, 'values/ic_launcher_background.xml'),
  `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n  <color name="ic_launcher_background">${BG}</color>\n</resources>\n`,
);

for (const dir of ['drawable', 'drawable-port-mdpi', 'drawable-port-hdpi', 'drawable-port-xhdpi', 'drawable-port-xxhdpi', 'drawable-port-xxxhdpi', 'drawable-land-mdpi', 'drawable-land-hdpi', 'drawable-land-xhdpi', 'drawable-land-xxhdpi', 'drawable-land-xxxhdpi']) {
  const target = path.join(res, dir, 'splash.png');
  try {
    readFileSync(target);
  } catch {
    continue;
  }
  const size = dir.includes('xxxhdpi') ? 1440 : dir.includes('xxhdpi') ? 1080 : dir.includes('xhdpi') ? 720 : dir.includes('hdpi') ? 480 : 320;
  run(['-size', `${size}x${size}`, `xc:${BG}`, source, '-resize', `${Math.round(size * 0.32)}x${Math.round(size * 0.32)}`, '-gravity', 'center', '-composite', target]);
}

console.log('android icons written');
