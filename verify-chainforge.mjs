// Verify CHAINFORGE in a real headless Chromium + take its screenshots.
// Usage: node verify-chainforge.mjs
// Screenshots come from the deterministic ?shot= staging pages (real renders
// of this game's own code); gameplay checks drive the real inputs.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require('/opt/hatch/skills/spaces/ts-runtime/dist/node_modules/playwright-core');

const ROOT = '/home/hatch/workspace/makefun/chainforge';
const OUT = join(ROOT, 'screenshots');
mkdirSync(OUT, { recursive: true });

const BASE = 'file:///home/hatch/workspace/makefun/chainforge/game/index.html';

const checks = [];
function check(name, ok, detail) {
  checks.push({ name, ok: !!ok, detail: detail ?? '' });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  [${detail}]` : ''}`);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await chromium.launch({
  executablePath: '/opt/meta-chromium/chrome',
  args: [
    '--no-sandbox',
    '--disable-dev-shm-usage',
    '--autoplay-policy=no-user-gesture-required',
    '--allow-file-access-from-files',
    '--hatch-webgl-allowed-domains-file=/var/lib/hatch-browser/rootfs-base/usr/share/hatch/chromium/webgl-allowed-domains.txt',
    '--hatch-webgl-allowed-domains-sha256=8097045f0459c96c4cdc76e3a1af4e0f43f640b4b59c43d6db35e3641c0264c6',
  ],
});

let failures = 0;
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errors = [];
  const failedReqs = [];
  const externalReqs = [];
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('requestfailed', (r) => failedReqs.push(r.url()));
  page.on('request', (r) => {
    if (!r.url().startsWith('file://')) externalReqs.push(r.url());
  });

  await page.goto(BASE, { waitUntil: 'load' });
  await sleep(600);
  const hasCF = await page.evaluate(() => !!window.CF && !!window.CF.audio);
  check('page loads, CF hook present', hasCF);
  check('title state', (await page.evaluate(() => window.CF.state)) === 'title');
  check('title screen visible', await page.evaluate(() => !document.getElementById('titleScreen').classList.contains('hidden')));

  // Start the game with the keyboard, then type a word.
  await page.keyboard.press('Enter');
  await sleep(300);
  check('playing after Enter', (await page.evaluate(() => window.CF.state)) === 'playing');
  const rack1 = await page.evaluate(() => window.CF.rackLetters);
  check('rack is 7 letters', rack1.length === 7, rack1);

  // Type a bad word first: too short.
  await page.keyboard.type('AT');
  await page.keyboard.press('Enter');
  await sleep(150);
  let fb = await page.evaluate(() => window.CF.feedback);
  check('short word rejected with reason', fb.kind === 'bad' && /3\+/.test(fb.text), fb.text);
  check('combo kept after reject', await page.evaluate(() => window.CF.chainLength) === 0);
  await page.keyboard.press('Escape');

  // Use the staged rack instead: force AELNRST and play the known chain.
  await page.evaluate(() => {
    window.CF.debugSetRack('AELNRST');
    window.CF.debugFreeze();
  });

  // A formable non-word is refused (no required letter yet, so the word check fires).
  await page.keyboard.type('ASN');
  await page.keyboard.press('Enter');
  await sleep(150);
  fb = await page.evaluate(() => window.CF.feedback);
  check('non-word refused', fb.kind === 'bad' && /not a word/i.test(fb.text), fb.text);
  await page.keyboard.press('Escape');

  await page.keyboard.type('ALERT');
  await page.keyboard.press('Enter');
  await sleep(200);
  let g = await page.evaluate(() => ({ score: window.CF.score, chain: window.CF.chainLength, req: window.CF.requiredLetter, state: window.CF.state }));
  check('ALERT forged, score 15, next must start with T', g.score === 15 && g.chain === 1 && g.req === 'T', JSON.stringify(g));

  // Wrong start letter is refused and the chain survives.
  await page.keyboard.type('RAN');
  await page.keyboard.press('Enter');
  await sleep(150);
  fb = await page.evaluate(() => window.CF.feedback);
  check('wrong start letter refused', fb.kind === 'bad' && /must start with T/i.test(fb.text), fb.text);
  check('chain survives refusal', (await page.evaluate(() => window.CF.chainLength)) === 1);
  await page.keyboard.press('Escape');

  // Click tiles to spell TALE, then submit by clicking FORGE.
  for (const letter of 'TALE') {
    await page.click(`#rack [data-letter="${letter}"]`);
    await sleep(60);
  }
  await page.click('#submitBtn');
  await sleep(200);
  g = await page.evaluate(() => ({ score: window.CF.score, chain: window.CF.chainLength, req: window.CF.requiredLetter }));
  check('TALE forged by clicking tiles, score 15+18=33', g.score === 33 && g.chain === 2 && g.req === 'E', JSON.stringify(g));

  // Continue the chain to five links, then a repeat is refused.
  await page.keyboard.type('EAR');
  await page.keyboard.press('Enter');
  await sleep(150);
  await page.keyboard.type('RAN');
  await page.keyboard.press('Enter');
  await sleep(150);
  g = await page.evaluate(() => ({ score: window.CF.score, chain: window.CF.chainLength }));
  check('EAR + RAN forged, score 33+9+12=54', g.score === 54 && g.chain === 4, JSON.stringify(g));
  await page.keyboard.type('NAT');
  await page.keyboard.press('Enter');
  await sleep(150);
  g = await page.evaluate(() => ({ score: window.CF.score, chain: window.CF.chainLength, req: window.CF.requiredLetter }));
  check('NAT forged, score 54+15=69, next must start with T', g.score === 69 && g.chain === 5 && g.req === 'T', JSON.stringify(g));
  await page.keyboard.type('TALE');
  await page.keyboard.press('Enter');
  await sleep(150);
  fb = await page.evaluate(() => window.CF.feedback);
  check('repeat word refused', fb.kind === 'bad' && /already used/i.test(fb.text), fb.text);
  await page.keyboard.press('Escape');

  // BREAK resets the chain and frees the first letter.
  await page.keyboard.press('b');
  await sleep(150);
  g = await page.evaluate(() => ({ chain: window.CF.chainLength, req: window.CF.requiredLetter }));
  check('BREAK resets chain and frees the letter', g.chain === 0 && g.req === null, JSON.stringify(g));
  // After a break, any start letter goes again.
  await page.keyboard.type('SAT');
  await page.keyboard.press('Enter');
  await sleep(150);
  g = await page.evaluate(() => ({ score: window.CF.score, chain: window.CF.chainLength }));
  check('SAT forged after break, score 69+3=72', g.score === 72 && g.chain === 1, JSON.stringify(g));

  // Grand Forge: break the chain for real, then chain into RENTALS.
  await page.keyboard.press('b');
  await sleep(150);
  await page.evaluate(() => { window.CF.debugSetRack('AELNRST'); });
  for (const w of ['ALERT', 'TALE', 'EAR']) {
    await page.keyboard.type(w);
    await page.keyboard.press('Enter');
    await sleep(120);
  }
  const beforeGrand = await page.evaluate(() => window.CF.score);
  await page.keyboard.type('RENTALS');
  await page.keyboard.press('Enter');
  await sleep(300);
  g = await page.evaluate(() => ({ score: window.CF.score, grand: window.CF.grandCount, best: window.CF.bestWord }));
  // RENTALS: base 7 + 20 length = 27, x4 = 108, +50 = 158.
  check('Grand Forge RENTALS +158', g.score === beforeGrand + 158 && g.grand === 1, `before=${beforeGrand} after=${g.score} grand=${g.grand} best=${JSON.stringify(g.best)}`);

  // Mute toggles.
  await page.keyboard.press('m');
  await sleep(100);
  check('mute toggles', await page.evaluate(() => window.CF.audio.muted) === true);
  await page.keyboard.press('m');

  // Timer end: force the clock to 0.3s and let the round roll over.
  await page.evaluate(() => { window.CF.debugSetTime(0.3); window.CF.startTimer(); });
  await sleep(1200);
  const round2 = await page.evaluate(() => ({ round: window.CF.roundIndex, state: window.CF.state, rounds: window.CF.roundScores.length }));
  check('round rolls over at 0:00', round2.round === 1 && round2.state === 'playing' && round2.rounds === 1, JSON.stringify(round2));

  // Fast-forward the last two rounds to the results screen.
  await page.evaluate(() => {
    window.CF.debugFreeze();
    window.CF.endRound();
    window.CF.debugFreeze();
    window.CF.endRound();
    window.CF.debugFreeze();
  });
  await sleep(300);
  const res = await page.evaluate(() => ({ state: window.CF.state, total: window.CF.score, rows: document.querySelectorAll('#resultRows .rrow').length, shown: !document.getElementById('resultsScreen').classList.contains('hidden') }));
  check('results screen after round 3', res.state === 'results' && res.rows === 3 && res.shown, JSON.stringify(res));
  const totals = await page.evaluate(() => {
    const rows = [...document.querySelectorAll('#resultRows .rrow .rs')].map((e) => parseInt(e.textContent, 10));
    const total = Number(document.getElementById('totalScore').textContent);
    return { rows, total, sum: rows.reduce((a, b) => a + b, 0) };
  });
  check('results total equals sum of round scores', totals.total === totals.sum, JSON.stringify(totals));
  const breakdown = await page.evaluate(() => document.getElementById('scoreBreakdown').textContent);
  const bd = await page.evaluate(() => ({ base: window.CF.baseSum, combo: window.CF.comboBonusSum, grand: window.CF.grandCount, score: window.CF.score }));
  check('breakdown adds up', bd.base + bd.combo + bd.grand * 50 === bd.score && /Word points \d+/.test(breakdown), `${breakdown} [${JSON.stringify(bd)}]`);

  // Play again from results.
  await page.keyboard.press('Enter');
  await sleep(300);
  check('play again restarts', (await page.evaluate(() => window.CF.state)) === 'playing' && (await page.evaluate(() => window.CF.score)) === 0);

  // ---- screenshots from the staged pages ----
  const shots = [
    ['1-cover.jpg', '?shot=cover&seed=1', 500],
    ['2-forge.jpg', '?shot=forge&seed=1', 450],
    ['3-grand.jpg', '?shot=grand&seed=1', 450],
    ['4-results.jpg', '?shot=end&seed=1', 700],
  ];
  for (const [name, query, wait] of shots) {
    const p2 = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    p2.on('pageerror', (e) => errors.push(`shot ${name}: ${String(e)}`));
    p2.on('console', (m) => { if (m.type() === 'error') errors.push(`shot ${name}: ${m.text()}`); });
    await p2.goto(BASE + query, { waitUntil: 'load' });
    await sleep(wait);
    await p2.screenshot({ path: join(OUT, name), type: 'jpeg', quality: 82 });
    await p2.close();
    console.log(`SHOT  ${name}`);
  }

  check('0 console/page errors', errors.length === 0, errors.slice(0, 3).join(' | '));
  check('0 failed requests', failedReqs.length === 0, failedReqs.slice(0, 3).join(' | '));
  check('0 external requests', externalReqs.length === 0, externalReqs.slice(0, 3).join(' | '));

  failures = checks.filter((c) => !c.ok).length;
  console.log(`\n${checks.length - failures}/${checks.length} checks passed`);
} finally {
  await browser.close();
}
process.exit(failures === 0 ? 0 : 1);
