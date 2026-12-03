// Chainforge scoring: letter values, length bonus, chain combo, Grand Forge.
import { CONFIG } from './config.js';

export function letterValue(letter) {
  return CONFIG.letterValues[letter] ?? 1;
}

// Base points of a word before the combo multiplier: rare letters pay more,
// and every letter past the 3-letter minimum adds a flat bonus.
export function wordBasePoints(word) {
  let sum = 0;
  for (const ch of word) sum += letterValue(ch);
  sum += CONFIG.lengthBonusPerLetter * Math.max(0, word.length - CONFIG.minWordLength);
  return sum;
}

// A word that uses every tile on the rack is a Grand Forge.
export function isGrandForge(word, rackLetters) {
  if (word.length !== rackLetters.length) return false;
  const need = {};
  for (const ch of rackLetters) need[ch] = (need[ch] ?? 0) + 1;
  for (const ch of word) {
    if (!need[ch]) return false;
    need[ch] -= 1;
  }
  return true;
}

// Points for one forged word. multiplier is the chain position (1st word x1,
// 2nd x2, ... up to the cap). Grand Forge adds a flat bonus on top.
export function scoreWord(word, rackLetters, chainLength) {
  const grand = isGrandForge(word, rackLetters);
  const multiplier = Math.min(chainLength, CONFIG.maxComboMultiplier);
  const base = wordBasePoints(word);
  const points = base * multiplier + (grand ? CONFIG.grandForgeBonus : 0);
  return { points, base, multiplier, grand };
}
