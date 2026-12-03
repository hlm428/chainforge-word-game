// Chainforge main: the state machine, the chain rules and the round flow.
// Title -> three 90-second rounds -> forge report. Every rule the player sees
// is enforced here, and every number on screen comes from these fields.
import { CONFIG, RACKS } from './config.js';
import { isWord } from './words.js';
import { scoreWord } from './scoring.js';
import { ForgeAudio } from './audio.js';
import { Sparks } from './particles.js';
import { attachInput } from './input.js';
import {
  renderAll, renderHud, renderRack, renderSpell, renderChain, renderStats,
  renderNext, renderFeedback, floatPoints, grandFlash, showScreen,
} from './render.js';

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class ChainforgeGame {
  constructor() {
    this.state = 'title';
    this.audio = new ForgeAudio();
    this.sparks = new Sparks(document.getElementById('fx'));
    const params = new URLSearchParams(location.search);
    const seed = Number(params.get('seed') ?? (Date.now() % 100000));
    const rand = mulberry32(seed);
    const order = [...RACKS.keys()];
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    this.rackOrder = order.slice(0, CONFIG.rounds);
    this.timerId = null;
    this.resetTotals();
    this.roundIndex = 0;
    this.rackLetters = RACKS[this.rackOrder[0]].letters;
    this.spell = [];
    this.chain = [];
    this.usedWords = new Set();
    this.requiredLetter = null;
    this.roundScoreTotal = 0;
    this.timeLeft = CONFIG.roundSeconds;
    this.feedback = { kind: '', text: '' };
    const best = Number(localStorage.getItem('chainforge-best') ?? 0);
    document.getElementById('titleBest').textContent =
      best > 0 ? `Best total on this machine: ${best}` : 'No forged totals yet — the anvil is waiting.';
    attachInput(this);
    renderAll(this);
    showScreen(this, 'title');
  }

  resetTotals() {
    this.score = 0;
    this.baseSum = 0;
    this.comboBonusSum = 0;
    this.totalWords = 0;
    this.bestWord = null;
    this.longestChain = 0;
    this.grandCount = 0;
    this.roundScores = [];
  }

  get chainLength() {
    // Words since the last break (or the round start).
    let n = 0;
    for (let i = this.chain.length - 1; i >= 0; i--) {
      if (this.chain[i].break) break;
      n++;
    }
    return n;
  }

  // Round score is an accumulator, not derived from the chain array, so the
  // results always add up even after a BREAK clears the chain display.
  get roundScore() {
    return this.roundScoreTotal;
  }

  startGame() {
    this.stopTimer();
    this.resetTotals();
    this.roundIndex = 0;
    this.startRound(0);
    this.state = 'playing';
    showScreen(this, 'playing');
    this.startTimer();
    renderAll(this);
  }

  startRound(i) {
    this.roundIndex = i;
    this.rackLetters = RACKS[this.rackOrder[i]].letters;
    this.spell = [];
    this.chain = [];
    this.usedWords = new Set();
    this.requiredLetter = null;
    this.roundScoreTotal = 0;
    this.timeLeft = CONFIG.roundSeconds;
    this.feedback = {
      kind: 'good',
      text: i === 0
        ? 'Forge your first word — any starting letter goes.'
        : `Round ${i + 1} — fresh rack, fresh chain. Any starting letter goes.`,
    };
    renderAll(this);
  }

  startTimer() {
    this.stopTimer();
    let last = performance.now();
    this.timerId = setInterval(() => {
      const now = performance.now();
      this.timeLeft -= (now - last) / 1000;
      last = now;
      if (this.timeLeft <= 0) {
        this.timeLeft = 0;
        this.endRound();
      } else {
        renderHud(this);
      }
    }, 200);
  }

  stopTimer() {
    if (this.timerId !== null) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  endRound() {
    this.stopTimer();
    this.roundScores.push({
      score: this.roundScore,
      chain: this.chain.filter((l) => !l.break).map((l) => ({ word: l.word })),
      grand: this.chain.filter((l) => l.grand).length,
    });
    if (this.roundIndex + 1 < CONFIG.rounds) {
      this.startRound(this.roundIndex + 1);
      this.startTimer();
    } else {
      this.state = 'results';
      this.timeLeft = 0;
      const best = Number(localStorage.getItem('chainforge-best') ?? 0);
      if (this.score > best) localStorage.setItem('chainforge-best', String(this.score));
      showScreen(this, 'results');
      renderAll(this);
    }
  }

  // ---- spelling ----

  rackCounts() {
    const counts = {};
    for (const ch of this.rackLetters) counts[ch] = (counts[ch] ?? 0) + 1;
    return counts;
  }

  canAdd(letter) {
    const counts = this.rackCounts();
    const used = this.spell.filter((c) => c === letter).length;
    return used < (counts[letter] ?? 0);
  }

  addLetter(letter) {
    if (this.state !== 'playing') return;
    this.audio.ensure();
    if (!this.canAdd(letter)) return;
    this.spell.push(letter);
    renderSpell(this);
    renderRack(this);
  }

  removeLast() {
    if (this.state !== 'playing') return;
    this.spell.pop();
    renderSpell(this);
    renderRack(this);
  }

  removeAt(index) {
    if (this.state !== 'playing') return;
    this.spell.splice(index, 1);
    renderSpell(this);
    renderRack(this);
  }

  clearSpell() {
    if (this.state !== 'playing') return;
    this.spell = [];
    renderSpell(this);
    renderRack(this);
  }

  // ---- the chain rules ----

  submitWord() {
    if (this.state !== 'playing') return;
    const word = this.spell.join('');
    const fail = (text) => {
      this.feedback = { kind: 'bad', text };
      this.audio.thud();
      renderFeedback(this);
    };
    if (word.length < CONFIG.minWordLength) return fail('Need 3+ letters.');
    const counts = this.rackCounts();
    const need = {};
    for (const ch of word) {
      need[ch] = (need[ch] ?? 0) + 1;
      if (need[ch] > (counts[ch] ?? 0)) return fail('Those letters are not on the rack.');
    }
    if (this.requiredLetter && word[0] !== this.requiredLetter) {
      return fail(`Must start with ${this.requiredLetter}.`);
    }
    if (this.usedWords.has(word)) return fail('Already used in this chain.');
    if (!isWord(word.toLowerCase())) return fail('Not a word.');
    const chainLength = this.chainLength + 1;
    const { points, base, multiplier, grand } = scoreWord(word, this.rackLetters, chainLength);
    this.chain.push({ word, points, multiplier, grand });
    this.usedWords.add(word);
    this.requiredLetter = word[word.length - 1];
    this.score += points;
    this.roundScoreTotal += points;
    this.baseSum += base;
    this.comboBonusSum += base * (multiplier - 1);
    this.totalWords += 1;
    if (grand) this.grandCount += 1;
    if (chainLength > this.longestChain) this.longestChain = chainLength;
    if (!this.bestWord || points > this.bestWord.points) this.bestWord = { word, points };
    this.spell = [];
    this.feedback = {
      kind: 'good',
      text: grand
        ? `GRAND FORGE! ${word} uses all 7 tiles — +${points} points!`
        : `Forged! ${word} +${points} (x${multiplier}) — next word must start with ${this.requiredLetter}.`,
    };
    this.audio.clang(620 + Math.min(chainLength, 5) * 60);
    if (chainLength > 1) setTimeout(() => this.audio.clink(), 90);
    if (grand) this.audio.fanfare();
    const rack = document.getElementById('rack').getBoundingClientRect();
    this.sparks.burst(rack.left + rack.width / 2, rack.top + 10, grand ? 90 : 36, grand);
    // A Grand Forge already shows its points on the banner; a second popup
    // would only fight it. Ordinary forges float their points instead.
    // A Grand Forge also clears any earlier float still hanging around.
    if (grand) document.querySelectorAll('.floatpts').forEach((el) => el.remove());
    else floatPoints(`+${points}  x${multiplier}`, grand);
    if (grand) grandFlash(word);
    renderAll(this);
  }

  breakChain() {
    if (this.state !== 'playing') return;
    if (this.chainLength === 0) return;
    this.chain.push({ break: true });
    this.usedWords = new Set();
    this.requiredLetter = null;
    this.spell = [];
    this.feedback = { kind: 'good', text: 'Chain broken — combo reset, next word can start with any letter.' };
    this.audio.thud();
    renderAll(this);
  }

  toggleMute() {
    this.audio.ensure();
    const muted = this.audio.toggleMute();
    this.feedback = { kind: '', text: muted ? 'Sound off.' : 'Sound on.' };
    renderAll(this);
  }

  // ---- staging helpers for screenshots and tests: same code paths as play ----
  // Forge a word exactly as a player would: type it, then submit.
  debugForge(word) {
    this.spell = [];
    for (const ch of word) this.addLetter(ch);
    this.submitWord();
  }

  debugSetRack(letters) {
    this.rackLetters = letters;
    this.spell = [];
    renderRack(this);
    renderSpell(this);
    renderNext(this);
  }

  debugSetTime(seconds) {
    this.timeLeft = seconds;
    renderHud(this);
  }

  debugFreeze() {
    this.stopTimer();
  }
}

// Boot the game and expose it for screenshots and tests.
const game = new ChainforgeGame();
window.CF = game;
