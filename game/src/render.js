// Chainforge rendering: every pixel on screen is plain DOM + CSS, so the
// rules, the chain and the feedback stay readable in a small screenshot.
import { CONFIG } from './config.js';
import { letterValue } from './scoring.js';

const $ = (id) => document.getElementById(id);

function fmtTime(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export function renderAll(game) {
  renderHud(game);
  renderRack(game);
  renderSpell(game);
  renderChain(game);
  renderStats(game);
  renderNext(game);
  renderFeedback(game);
}

export function renderHud(game) {
  $('score').textContent = String(game.score);
  $('roundLabel').textContent = `ROUND ${Math.min(game.roundIndex + 1, CONFIG.rounds)} / ${CONFIG.rounds}`;
  const t = $('timeLabel');
  t.textContent = fmtTime(game.timeLeft);
  t.classList.toggle('low', game.timeLeft <= 10 && game.state === 'playing');
  $('timerfill').style.width = `${Math.max(0, (game.timeLeft / CONFIG.roundSeconds) * 100)}%`;
}

export function renderRack(game) {
  const rack = $('rack');
  rack.innerHTML = '';
  const used = {};
  for (const ch of game.spell) used[ch] = (used[ch] ?? 0) + 1;
  const avail = {};
  for (const ch of game.rackLetters) avail[ch] = (avail[ch] ?? 0) + 1;
  game.rackLetters.split('').forEach((letter) => {
    const tile = document.createElement('div');
    tile.className = 'tile';
    tile.dataset.letter = letter;
    const spent = used[letter] ?? 0;
    const total = avail[letter];
    // One tile per rack letter: a duplicated letter shows how many are left.
    if (spent >= total) tile.classList.add('used');
    if (game.requiredLetter && letter === game.requiredLetter && spent < total) {
      tile.classList.add('required');
    }
    tile.innerHTML = `<span class="l">${letter}</span><span class="v">${letterValue(letter)} pt${letterValue(letter) > 1 ? 's' : ''}${total > 1 ? ` &times;${total - spent}` : ''}</span>`;
    rack.appendChild(tile);
  });
}

export function renderSpell(game) {
  const spell = $('spell');
  spell.innerHTML = '';
  if (game.spell.length === 0) {
    spell.innerHTML = '<span class="hint">Type letters or click the tiles below</span>';
    return;
  }
  game.spell.forEach((letter, i) => {
    const chip = document.createElement('div');
    chip.className = 'chip';
    chip.dataset.index = String(i);
    chip.title = 'Click to remove';
    chip.innerHTML = `<span class="l">${letter}</span><span class="v">${letterValue(letter)}</span>`;
    spell.appendChild(chip);
  });
}

export function renderChain(game) {
  const box = $('chain');
  box.innerHTML = '';
  if (game.chain.length === 0) {
    box.innerHTML = '<div class="chainempty">No links yet. Forge your first word — any starting letter goes.</div>';
    return;
  }
  game.chain.forEach((link, i) => {
    if (link.break) {
      const br = document.createElement('div');
      br.className = 'chainbreak';
      br.textContent = '— CHAIN BROKEN —';
      box.appendChild(br);
      return;
    }
    const prevWord = game.chain.slice(0, i).reverse().find((l) => !l.break);
    if (prevWord) {
      const weld = document.createElement('div');
      weld.className = 'weld';
      weld.innerHTML = `<span class="dot">&#9679;</span> ${prevWord.word[prevWord.word.length - 1]} &rarr; ${link.word[0]} <span class="dot">&#9679;</span>`;
      box.appendChild(weld);
    }
    const row = document.createElement('div');
    row.className = `chainword${link.grand ? ' grand' : ''}`;
    row.innerHTML = `<span class="w">${link.word}</span><span class="mult">x${link.multiplier}</span><span class="pts">+${link.points}</span>`;
    box.appendChild(row);
  });
  box.scrollTop = box.scrollHeight;
}

export function renderStats(game) {
  $('statCombo').textContent = `x${Math.min(game.chainLength + 1, CONFIG.maxComboMultiplier)}`;
  $('statWords').textContent = String(game.totalWords);
  $('statBest').textContent = game.bestWord ? `${game.bestWord.word} +${game.bestWord.points}` : '—';
  $('statChain').textContent = String(game.longestChain);
  $('statGrand').textContent = String(game.grandCount);
  $('muteBtn').textContent = game.audio.muted ? 'SOUND: OFF (M)' : 'SOUND: ON (M)';
  $('breakBtn').disabled = game.chainLength === 0;
}

export function renderNext(game) {
  $('nextLetter').textContent = game.requiredLetter ?? 'ANY';
}

export function renderFeedback(game) {
  const fb = $('feedback');
  fb.textContent = game.feedback.text;
  fb.className = game.feedback.kind;
  if (game.feedback.kind === 'bad') {
    fb.classList.remove('shake');
    void fb.offsetWidth;
    fb.classList.add('shake');
  }
}

export function floatPoints(text, grand) {
  const layer = $('floatLayer');
  const spell = $('spell').getBoundingClientRect();
  const app = $('app').getBoundingClientRect();
  const el = document.createElement('div');
  el.className = `floatpts${grand ? ' grand' : ''}`;
  el.textContent = text;
  // Rise inside the spell slot, never over the NEXT badge or the timer bar.
  el.style.left = `${spell.left - app.left + spell.width / 2 - 60}px`;
  el.style.top = `${spell.top - app.top + 12}px`;
  layer.appendChild(el);
  setTimeout(() => el.remove(), 1200);
}

export function grandFlash(word) {
  const flash = $('grandFlash');
  flash.classList.remove('on');
  void flash.offsetWidth;
  flash.classList.add('on');
  // The banner names the word; the feedback line below already states the
  // full points, so the banner carries no second number to disagree with.
  $('grandSub').textContent = `${word} — all 7 tiles in one word!`;
  const banner = $('grandBanner');
  banner.classList.remove('on');
  void banner.offsetWidth;
  banner.classList.add('on');
}

export function showScreen(game, name) {
  $('titleScreen').classList.toggle('hidden', name !== 'title');
  $('resultsScreen').classList.toggle('hidden', name !== 'results');
  // A floating score must never linger over another screen.
  if (name !== 'playing') document.querySelectorAll('.floatpts').forEach((el) => el.remove());
  if (name === 'results') renderResults(game);
}

export function renderResults(game) {
  const rows = $('resultRows');
  rows.innerHTML = '';
  game.roundScores.forEach((round, i) => {
    const row = document.createElement('div');
    row.className = 'rrow';
    const chainText = round.chain.length > 0
      ? round.chain.map((w) => w.word).join(' <span class="arrow">&rarr;</span> ')
      : '<span style="color:var(--ink-dim)">no words forged</span>';
    row.innerHTML = `<span class="rn">ROUND ${i + 1}</span><span class="rc">${chainText}</span>${round.grand > 0 ? `<span class="gf">GRAND x${round.grand}</span>` : ''}<span class="rs">${round.score} pts</span>`;
    rows.appendChild(row);
  });
  $('totalScore').textContent = String(game.score);
  $('totalWords').textContent = String(game.totalWords);
  $('totalBest').textContent = game.bestWord ? game.bestWord.word : '—';
  $('totalChain').textContent = String(game.longestChain);
  $('scoreBreakdown').textContent =
    `Word points ${game.baseSum}  +  combo bonus ${game.comboBonusSum}  +  Grand Forge ${game.grandCount} x ${CONFIG.grandForgeBonus}  =  ${game.score}`;
  const best = Number(localStorage.getItem('chainforge-best') ?? 0);
  $('resultsBest').textContent = best > 0 ? `Best total on this machine: ${best}` : '';
}
