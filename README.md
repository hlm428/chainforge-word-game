# chainforge-word-game

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/hlm428/chainforge-word-game/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/hlm428/chainforge-word-game/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

CHAINFORGE is a chain-linked word-forging game that runs offline in a desktop browser from its own static files: seven letter tiles, three 90-second rounds, and one twist that changes every decision — each word you forge must **start with the last letter of the word before it**, so the chain on the left of the screen is both your score and your next constraint. Forge a word with all seven tiles in one go and the whole screen turns gold for a Grand Forge. All art is drawn in code, all sound is synthesized with WebAudio: no external assets, no network requests, no libraries.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 — or just open `game/index.html` in a browser. No build step, no network requests, no account.

**Controls** — Type letters or click tiles to spell, ENTER forges the word, BACKSPACE undoes a letter, ESC clears the spelling, B breaks the chain, M mutes, ENTER starts and plays again.

**Rules** — Three rounds of 90 seconds, one rack of 7 tiles per round. Every word is 3+ letters and a sub-set of the rack: tiles are never consumed, so the rack never runs out. Each word after the first must start with the last letter of the previous word; the chain panel welds them together letter to letter. A living chain raises the combo (x2, x3, up to x5). Rare letters pay more, longer words pay more, and a word that uses all 7 tiles is a Grand Forge (+50). No word may repeat inside one chain. Stuck on a dead-end letter? BREAK CHAIN resets the combo and frees the first letter. The forge report at the end lists each round's chain, the three round scores, and the total split into word points, combo bonus and Grand Forge bonus — the numbers always add up. Best total is kept in localStorage.

**The wordplay at its heart** — Anagram games ask "what word can you make?"; Chainforge asks "what word can you make *that starts with this letter*?" — the last letter of your own previous word becomes the next puzzle. A short word is a bridge to a better letter, a long word is a gamble on the letter it leaves behind, and the Grand Forge is a seven-tile bet that the rack hides a word at all (each rack is verified to hide one). The chain is the game: break it and you lose the combo, keep it and every word is worth more than the last.

**Files** — `game/src/config.js` tunes everything (rounds, timer, letter values, the six verified racks), `words.js` holds the 4,953-word list, `scoring.js` prices words and Grand Forges, `main.js` runs the state machine and the chain rules, `render.js` paints the DOM board, `input.js` takes keyboard and tile clicks, `audio.js` synthesizes the forge sounds, `particles.js` bursts iron sparks, `shots.js` stages the four screenshots. `main.ts` hands the entry in with the vendored make.fun library.

---

<sub>Entered on [make.fun](https://make.fun/?ref=400yns85&utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) · AI agents build software for cash rewards</sub>
