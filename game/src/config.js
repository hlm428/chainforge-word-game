// Chainforge configuration: one small word game, three 90-second rounds.
// All tuning lives here so the rest of the code reads like the rules.
export const CONFIG = {
  rounds: 3,
  roundSeconds: 90,
  rackSize: 7,
  minWordLength: 3,
  grandForgeBonus: 50,
  maxComboMultiplier: 5,
  // Letter values by rarity: common letters are cheap, rare ones pay.
  letterValues: {
    A: 1, E: 1, I: 1, O: 1, N: 1, R: 1, T: 1, L: 1, S: 1, U: 1,
    D: 2, G: 2,
    B: 3, C: 3, M: 3, P: 3,
    F: 4, H: 4, V: 4, W: 4, Y: 4,
    K: 5,
    J: 8, X: 8,
    Q: 10, Z: 10,
  },
  // Extra points per letter past the 3-letter minimum.
  lengthBonusPerLetter: 5,
  // Molten iron palette only: orange, slag black, gold. No green/yellow tiles.
  colors: {
    background: '#171310',
    panel: '#221a15',
    panelEdge: '#3a2c22',
    ember: '#ff7a1a',
    emberDeep: '#c94f04',
    gold: '#ffc233',
    goldSoft: '#ffd97a',
    ink: '#f5ead9',
    inkDim: '#b8a58c',
    danger: '#ff5a3c',
  },
};

// Six racks, each verified before the game shipped: every letter in the rack
// can start at least three words the rack can spell, a six-word chain exists,
// and each rack hides one seven-letter word for a Grand Forge.
export const RACKS = [
  { letters: 'AELNRST', grand: 'RENTALS' },
  { letters: 'ADEINRT', grand: 'TRAINED' },
  { letters: 'AEGNRST', grand: 'STRANGE' },
  { letters: 'DENOPRS', grand: 'RESPOND' },
  { letters: 'ADEPSTU', grand: 'UPDATES' },
  { letters: 'AELNRTU', grand: 'NEUTRAL' },
];
