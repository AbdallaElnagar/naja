#!/usr/bin/env node
/**
 * Keeps the bundled sounds small. Every recording ships twice in the APK —
 * once as Android res/raw (the notification channel sound) and once under
 * public/audio (in-app/web preview) — so an oversized master costs double.
 *
 * Run after adding or replacing a sound:  node scripts/compress-audio.mjs
 * (needs ffmpeg/ffprobe). Adhan voices become mono 32 kHz MP3 VBR q5
 * (~48 kbps average, full length); short tones q4. A file that is already
 * mono 32 kHz at a low bitrate is left untouched, so re-running never
 * re-encodes (and degrades) an already-compressed file. Both copies are
 * written from the same encode, byte-identical.
 */
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

// public/audio name -> android res/raw name (see lib/notification-sounds.ts)
const PAIRS = [
  ['adhan-adam-synagda', 'adhan'], ['adhan-makkah', 'adhan_makkah'],
  ['adhan-madinah', 'adhan_madinah'], ['adhan-tobar', 'adhan_tobar'],
  ['adhan-jazi', 'adhan_jazi'], ['adhan-aaqib', 'adhan_aaqib'],
  ['tone-subhanallah', 'tone_subhanallah'], ['tone-takbir', 'tone_takbir'],
  ['melody-dawn', 'melody_dawn'], ['melody-breeze', 'melody_breeze'],
  ['melody-hijaz', 'melody_hijaz'], ['melody-oud', 'melody_oud'],
  ['melody-piano', 'melody_piano'], ['melody-evening', 'melody_evening'],
  ['tone-bell', 'azkar'], ['tone-gong', 'wird'],
  ['tone-koshi', 'sleep'], ['tone-tuning', 'general'],
];

function probe(file) {
  const out = execFileSync('ffprobe', [
    '-v', 'error', '-select_streams', 'a:0',
    '-show_entries', 'stream=channels,sample_rate',
    '-show_entries', 'format=duration,size,bit_rate', '-of', 'json', file,
  ], { encoding: 'utf8' });
  const parsed = JSON.parse(out);
  return { ...parsed.format, ...parsed.streams[0] };
}

const scratch = mkdtempSync(path.join(tmpdir(), 'naja-audio-'));
for (const [pub, raw] of PAIRS) {
  const src = path.join('public', 'audio', `${pub}.mp3`);
  const before = probe(src);
  const alreadySmall =
    Number(before.channels) === 1 &&
    Number(before.sample_rate) <= 32000 &&
    Number(before.bit_rate) <= (pub.startsWith('adhan-') ? 60000 : 85000);
  if (alreadySmall) {
    console.log(`${pub}: already compressed, skipped`);
    continue;
  }
  const tmp = path.join(scratch, `${pub}.mp3`);
  execFileSync('ffmpeg', [
    '-v', 'error', '-y', '-i', src, '-vn', '-ac', '1', '-ar', '32000',
    '-codec:a', 'libmp3lame', '-q:a', pub.startsWith('adhan-') ? '5' : '4',
    '-map_metadata', '-1', tmp,
  ]);
  const after = probe(tmp);
  if (Math.abs(Number(after.duration) - Number(before.duration)) > 0.15) {
    throw new Error(`${pub}: duration changed ${before.duration} -> ${after.duration}, not written`);
  }
  copyFileSync(tmp, src);
  copyFileSync(tmp, path.join('android/app/src/main/res/raw', `${raw}.mp3`));
  console.log(`${pub}: ${Math.round(before.size / 1024)}K -> ${Math.round(after.size / 1024)}K (both copies)`);
}
