#!/usr/bin/env node
// Proof Replay: one looping clip of what Foreman judged, for the Done Contract panel in Jira.
// Left: the approved test on the real page. Right: the same test with the criterion's promised
// text erased by the sabotage attack. Both are Playwright's own recordings from this job,
// slowed down, then held on the sharp final screenshot with the result under each side. It opens
// on that verdict frame too, so a still of the clip already says what Foreman decided.
//
// CI (after the attacks):   node foreman/proof-reel.mjs
//   reads FOREMAN_TEST_FILE, FOREMAN_SABOTAGE, FOREMAN_REAL_OUTCOME (success|failure) and
//   FOREMAN_SABOTAGE_OUTCOME (success = test failed as it should | failure = HOLLOW | skipped).
// Local (saved artifacts):        node foreman/proof-reel.mjs <dir with test-results/> <out.webp>
// Never fails the job: the clip is a picture of the evidence, not evidence.
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, statSync, writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const [rootArg, outArg] = process.argv.slice(2);
const root = rootArg || ".";
const out = outArg || path.join(root, "foreman-report", "proof-reel.webp");
const testId = path.basename(process.env.FOREMAN_TEST_FILE || "", ".spec.ts") || process.env.FOREMAN_REEL_TEST_ID;
const phrase = (() => { try { return JSON.parse(process.env.FOREMAN_SABOTAGE || "[]")[0] || null; } catch { return null; } })();
const realOutcome = process.env.FOREMAN_REAL_OUTCOME || "success";
const sabOutcome0 = process.env.FOREMAN_SABOTAGE_OUTCOME || "skipped";
// The dead-control attack, when the criterion names a control: its run is the right-hand side.
const clickTarget = (() => { try { return JSON.parse(process.env.FOREMAN_CLICK || "[]")[0] || null; } catch { return null; } })();
const clickOutcome = process.env.FOREMAN_CLICK_OUTCOME || "skipped";
const useClick = Boolean(clickTarget) && (clickOutcome === "success" || clickOutcome === "failure");
const sabOutcome = useClick ? clickOutcome : sabOutcome0;
const FONT = process.env.FOREMAN_REEL_FONT
  || ["/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", "/System/Library/Fonts/Supplemental/Arial Unicode.ttf"].find(existsSync);

const SIDE_W = 420;   // each side's width in the clip
const SPEED = 0.6;    // play the recording at 60% speed
const HOLD = 2.6;     // seconds on the final screenshot with the result
const POSTER = 1;     // seconds of the verdict frame the clip opens on
const FPS = 8;

const ff = (args) => execFileSync("ffmpeg", ["-v", "error", "-y", ...args], { stdio: ["ignore", "ignore", "pipe"] });
const probe = (file) => execFileSync("ffprobe", ["-v", "error", "-count_frames", "-select_streams", "v:0", "-show_entries", "stream=width,height,nb_read_frames,r_frame_rate", "-of", "csv=p=0", file]).toString().trim().split(",");

// The test's own result folder: test-results/<id>-<slug>-chromium (normal run) or
// test-results/counter-take-sabotage/<id>-... (with the promised text erased).
const findDir = (base) => {
  const dir = path.join(root, "test-results", base);
  if (!existsSync(dir)) return null;
  const hit = readdirSync(dir).find((d) => (!testId || d.startsWith(`${testId}-`)) && !d.startsWith("counter-take") && statSync(path.join(dir, d)).isDirectory());
  return hit ? path.join(dir, hit) : null;
};
const pieces = (dir) => {
  if (!dir) return null;
  const files = readdirSync(dir);
  const video = files.find((f) => f.endsWith(".webm"));
  const shot = files.find((f) => /^test-(finished|failed)-\d+\.png$/.test(f)) || files.find((f) => f.endsWith(".png"));
  return video && shot ? { video: path.join(dir, video), shot: path.join(dir, shot) } : null;
};

// Box around the card the test works in, from the final screenshot: the region of near-white
// pixels (the card) on the page's grey background, ignoring dark bars such as a nav header.
// Falls back to the whole screenshot when the page has no such card.
const contentBox = (png) => {
  const [W, H] = probe(png).map(Number);
  const gray = spawnSync("ffmpeg", ["-v", "error", "-i", png, "-vf", "format=gray", "-f", "rawvideo", "-"], { maxBuffer: 64 * 1024 * 1024 }).stdout;
  const whole = { x: 0, y: 0, w: W, h: H, W, H };
  if (!gray || gray.length < W * H) return whole;
  const MIN = Math.max(20, Math.round(W * 0.05)); // a row/column counts if it has this many card pixels
  const rows = new Array(H).fill(0), cols = new Array(W).fill(0);
  for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) if (gray[y * W + x] >= 252) { rows[y] += 1; cols[x] += 1; }
  const first = (a, n) => a.findIndex((v) => v >= n), last = (a, n) => a.length - 1 - [...a].reverse().findIndex((v) => v >= n);
  const y0 = first(rows, MIN), y1 = last(rows, MIN), x0 = first(cols, Math.max(20, Math.round(H * 0.05))), x1 = last(cols, Math.max(20, Math.round(H * 0.05)));
  const noCard = y0 < 0 || x0 < 0 || x1 - x0 < 120 || y1 - y0 < 80 || (x1 - x0) * (y1 - y0) > W * H * 0.9;
  if (noCard) return inkBox(gray, W, H) || whole; // a plain page: zoom in on its text and controls
  const pad = 16;
  const x = Math.max(0, x0 - pad), y = Math.max(0, y0 - pad);
  return { x, y, w: Math.min(W - x, x1 - x0 + 1 + 2 * pad), h: Math.min(H - y, y1 - y0 + 1 + 2 * pad), W, H };
};

// Box around everything drawn on a plain light page (text, inputs, buttons), padded, at least
// 360x220 so a short page still reads at clip size. Null when the page is mostly dark.
const inkBox = (gray, W, H) => {
  let x0 = W, y0 = H, x1 = -1, y1 = -1;
  for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) {
    if (gray[y * W + x] < 200) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  }
  if (x1 < 0 || (x1 - x0) * (y1 - y0) > W * H * 0.8) return null;
  const pad = 24;
  let x = Math.max(0, x0 - pad), y = Math.max(0, y0 - pad);
  let w = Math.min(W - x, x1 - x0 + 1 + 2 * pad), h = Math.min(H - y, y1 - y0 + 1 + 2 * pad);
  w = Math.min(W - x, Math.max(w, 360)); h = Math.min(H - y, Math.max(h, 220));
  return { x, y, w, h, W, H };
};

const tmp = mkdtempSync(path.join(tmpdir(), "replay-"));
const textFile = (name, text) => { const f = path.join(tmp, `${name}.txt`); writeFileSync(f, text); return f; };
const esc = (p) => p.replace(/\\/g, "/").replace(/:/g, "\\:").replace(/'/g, "\\'");

// One side: header, slowed recording padded to `playSec`, then the final screenshot for HOLD
// seconds, with `result` written in the footer once the recording has finished.
const side = ({ name, src, box, playSec, header, result, good }) => {
  const sideH = Math.round((SIDE_W * box.h) / box.w / 2) * 2;
  const [vw] = probe(src.video);
  const k = +vw / box.W;
  const crop = (b, s) => `crop=${Math.round(b.w * s / 2) * 2}:${Math.round(b.h * s / 2) * 2}:${Math.round(b.x * s)}:${Math.round(b.y * s)}`;
  const HEAD = 44, FOOT = 50, total = playSec + HOLD;
  const font = `fontfile='${esc(FONT)}'`;
  const file = path.join(tmp, `${name}.mp4`);
  const graph = [
    `[0:v]${crop(box, k)},scale=${SIDE_W}:${sideH},setpts=PTS/${SPEED},fps=${FPS},tpad=stop_mode=clone:stop_duration=${playSec},trim=duration=${playSec},setpts=PTS-STARTPTS,format=yuv420p,setsar=1[rec]`,
    `[1:v]${crop(box, 1)},scale=${SIDE_W}:${sideH},fps=${FPS},trim=duration=${HOLD},setpts=PTS-STARTPTS,format=yuv420p,setsar=1[still]`,
    `[rec][still]concat=n=2:v=1[body]`,
    `[body]pad=${SIDE_W}:${sideH + HEAD + FOOT}:0:${HEAD}:color=0x0F172A,`
      + `drawtext=${font}:textfile='${esc(textFile(`${name}-h`, header))}':fontsize=${header.length > 30 ? 16 : 19}:fontcolor=white:x=(w-tw)/2:y=13,`
      + `drawbox=x=0:y=ih-${FOOT}:w=iw:h=${FOOT}:color=0x334155:t=fill,`
      + `drawtext=${font}:textfile='${esc(textFile(`${name}-r`, "running the test..."))}':fontsize=18:fontcolor=0xCBD5E1:x=(w-tw)/2:y=h-${FOOT - 15}:enable='lt(t,${playSec})',`
      + `drawbox=x=0:y=ih-${FOOT}:w=iw:h=${FOOT}:color=${good ? "0x15803D" : "0xB91C1C"}:t=fill:enable='gte(t,${playSec})',`
      + `drawtext=${font}:textfile='${esc(textFile(`${name}-f`, result))}':fontsize=20:fontcolor=white:x=(w-tw)/2:y=h-${FOOT - 14}:enable='gte(t,${playSec})'[out]`,
  ].join(";");
  ff(["-i", src.video, "-loop", "1", "-t", String(HOLD + 1), "-i", src.shot, "-filter_complex", graph, "-map", "[out]", "-t", String(total), "-c:v", "libx264", "-crf", "12", "-pix_fmt", "yuv420p", file]);
  return { file, h: sideH + HEAD + FOOT };
};

try {
  if (!FONT) throw new Error("no font found for the clip labels");
  const real = pieces(findDir(""));
  if (!real) throw new Error(`no recording of ${testId || "the test"} in ${root}/test-results`);
  // The sabotage attack writes to counter-take-sabotage, or counter-take-sabotage-<n> (one per phrase).
  const sabDirs = existsSync(path.join(root, "test-results")) ? readdirSync(path.join(root, "test-results")).filter((d) => (useClick ? /^counter-take-click(-\d+)?$/ : /^counter-take-sabotage(-\d+)?$/).test(d)).sort() : [];
  const sab = sabOutcome === "success" || sabOutcome === "failure" ? sabDirs.map((d) => pieces(findDir(d))).find(Boolean) || null : null;
  const box = contentBox(real.shot);
  const secs = (v) => { const [, , rate, n] = probe(v); const [a, b] = rate.split("/"); return (+n / (+a / (+b || 1))) / SPEED; };
  const playSec = Math.min(6, Math.max(1.5, ...[real, sab].filter(Boolean).map((s) => secs(s.video))));
  const passed = realOutcome === "success";
  const left = side({ name: "real", src: real, box, playSec, header: "Real page", result: passed ? "✓ test passed" : "✗ test failed: REJECTED", good: passed });
  const parts = [left];
  if (sab) {
    const hollow = sabOutcome === "failure";
    parts.push(side({
      name: "sab", src: sab, box, playSec,
      header: useClick ? `“${clickTarget}” made dead by Foreman` : phrase ? `“${phrase}” erased by Foreman` : "Promised text erased by Foreman",
      result: hollow ? "✓ still passed: HOLLOW" : "✗ failed: the test can fail",
      good: !hollow,
    }));
  }
  mkdirSync(path.dirname(out), { recursive: true });
  const inputs = parts.flatMap((p) => ["-i", p.file]);
  const h = Math.max(...parts.map((p) => p.h));
  // A HOLLOW clip shows two pages that look alike, because the test never looked at the promise.
  // A caption under both says so, so the clip reads on its own.
  const hollow = Boolean(sab) && sabOutcome === "failure";
  const CAP = 40;
  const caption = useClick
    ? `The test passed whether “${clickTarget}” worked or not, so it would not catch this break.`
    : phrase
    ? `The test passed with and without “${phrase}”, so it would not catch this break.`
    : "The test passed with and without the promised text, so it would not catch this break.";
  const capW = parts.length === 2 ? SIDE_W * 2 + 12 : SIDE_W;
  const capFilter = hollow
    ? `,pad=${capW}:${h + CAP}:0:0:color=0x7F1D1D,drawtext=fontfile='${esc(FONT)}':textfile='${esc(textFile("cap", caption))}':fontsize=17:fontcolor=white:x=(w-tw)/2:y=${h + 11}`
    : "";
  const stack = parts.length === 2
    ? `[0:v]pad=${SIDE_W + 12}:${h}:0:0:color=0x0B1220[a];[1:v]pad=${SIDE_W}:${h}:0:0:color=0x0B1220[b];[a][b]hstack=inputs=2${capFilter}[s]`
    : `[0:v]pad=${SIDE_W}:${h}:0:0:color=0x0B1220${capFilter}[s]`;
  // The first frame is the poster (what a still, a thumbnail or a slow load shows), so the clip opens
  // on POSTER seconds of its own last frame, with both results, then plays and ends there again.
  const stacked = path.join(tmp, "stacked.mp4");
  ff([...inputs, "-filter_complex", stack, "-map", "[s]", "-c:v", "libx264", "-crf", "12", "-pix_fmt", "yuv420p", stacked]);
  const total = playSec + HOLD;
  const reel = `[0:v]trim=start=${total - POSTER}:duration=${POSTER},setpts=PTS-STARTPTS[p];[0:v]setpts=PTS-STARTPTS[f];[p][f]concat=n=2:v=1[r]`;
  ff(["-i", stacked, "-filter_complex", reel, "-map", "[r]", "-c:v", "libwebp_anim", "-lossless", "0", "-q:v", "55", "-compression_level", "6", "-loop", "0", "-an", out]);
  console.log(`Proof Replay: ${out} (${Math.round(statSync(out).size / 1024)} KB, ${parts.length === 2 ? "real page and sabotaged page" : "real page only"})`);
} catch (e) {
  const detail = String(e.stderr || "").trim().split("\n").pop();
  console.log(`Proof Replay skipped: ${String(e.message || e).split("\n")[0].slice(0, 200)}${detail ? ` (${detail.slice(0, 200)})` : ""}`);
}
