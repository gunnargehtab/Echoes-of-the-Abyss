/**
 * Cuts each of run.sh's screen recordings to its hold and re-encodes it (a stream copy
 * would start at the keyframe before), and writes the cut's first and last frames, whose
 * HUD clock is checked against the ticks in the clip's JSON.
 *
 *   node docs/screenshots/issue-1683/gpu-clips/cut.mjs [tag ...]
 *
 * The cut is refused if any frame lacks the HUD's upper rule, the magenta line at y 51 the
 * game draws from edge to edge, or the lower panels' blue in the taskbar's 40 rows: another
 * window was over it, and a clip here is public. A
 * reload has no HUD for its first seconds, so H-reload is read by eye on sheet.png, one
 * frame every half second.
 *
 * Reads .dev-loop/1683clips (or OUT) and writes the MP4 and JSON beside this file.
 */
import { execFile } from 'node:child_process';
import { copyFileSync, existsSync, readFileSync, readdirSync, unlinkSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const run = promisify(execFile);
const ROOT = process.env.OUT ?? '.dev-loop/1683clips';
const HERE = dirname(fileURLToPath(import.meta.url));
const FFMPEG = process.env.FFMPEG ?? 'ffmpeg';
const only = process.argv.slice(2);

/** Start and length of the cut, in seconds of the recording. */
const span = (j, startMs) => {
  // The module's screenS counts from the drive's start; the recorder started later.
  const lag = j.screen ? (startMs - j.screen.startedMs) / 1000 : 0;
  if (j.marks) {
    const lead = j.holdMs / 1000;
    const at = (j.marks.moveStartWall - startMs) / 1000 - lead;
    return [at, 2 * lead + j.moveSeconds];
  }
  if (j.held) return [j.held.from.screenS - lag, 12];
  if (j.reload) {
    return [j.reload.from.screenS - lag - 2, j.reload.to.screenS - j.reload.from.screenS + 2];
  }
  return [j.hold.from.screenS - lag, j.hold.to.screenS - j.hold.from.screenS];
};

const tags = only.length > 0 ? only : readdirSync(ROOT).filter((t) => t.startsWith('gpu-clip-'));
for (const tag of tags) {
  const dir = join(ROOT, tag);
  if (!existsSync(join(dir, `${tag}.json`))) {
    console.log(`${tag}: no JSON, skipped`);
    continue;
  }
  const j = JSON.parse(readFileSync(join(dir, `${tag}.json`), 'utf8'));
  const startMs = Number(/^(\d{16})\./m.exec(readFileSync(join(dir, 'ffmpeg.log'), 'utf8'))[1]) / 1000;
  const [from, seconds] = span(j, startMs);
  const out = join(HERE, `${tag}.mp4`);
  await run(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-y', '-ss', from.toFixed(2),
    '-i', join(dir, 'screen.mkv'), '-t', seconds.toFixed(2), '-c:v', 'libx264', '-preset', 'slow',
    '-crf', '16', '-pix_fmt', 'yuv420p', '-r', '60', '-movflags', '+faststart', '-an', out]);
  for (const [name, at] of [['first', 0], ['last', seconds - 0.1]]) {
    await run(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-y', '-ss', at.toFixed(2),
      '-i', out, '-frames:v', '1', join(dir, `cut-${name}.png`)]);
  }
  await run(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-y', '-i', out, '-vf',
    'fps=2,scale=480:-1,tile=5x8', '-frames:v', '1', join(dir, 'sheet.png')]);
  // Two RGB pixels a frame, the means of the rule's row and of the taskbar's rows.
  const { stdout } = await run(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-i', out, '-vf',
    'format=rgb24,split[a][b];[a]crop=1900:1:10:51,scale=1:1:flags=area[x];' +
      '[b]crop=1900:36:10:1042,scale=1:1:flags=area[y];[x][y]hstack',
    '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], { encoding: 'buffer' });
  let bare = 0;
  for (let i = 0; i < stdout.length; i += 6) {
    // The game reads 94, 54, 90 and 15, 27, 41; a taskbar over it 43, 45, 48.
    const [r, g, b, r2, , b2] = stdout.subarray(i, i + 6);
    if (!(r - g > 25 && b - g > 20 && b2 - r2 > 18)) bare += 1;
  }
  const frames = stdout.length / 6;
  if (bare > 0 && !j.reload) {
    unlinkSync(out);
    console.log(`${tag}: REFUSED, ${bare} of ${frames} frames without the HUD`);
    continue;
  }
  copyFileSync(join(dir, `${tag}.json`), join(HERE, `${tag}.json`));
  console.log(`${tag}: ${from.toFixed(2)} s + ${seconds.toFixed(2)} s, ${frames} frames, ${bare} without the HUD`);
}
