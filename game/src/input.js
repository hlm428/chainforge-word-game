// Chainforge input: typing and clicking tiles do the same thing. The rack is
// a hand of seven tiles; each typed letter must still be on the rack.
export function attachInput(game) {
  const onKey = (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const state = game.state;
    if (state === 'title' || state === 'results') {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        game.startGame();
      }
      return;
    }
    if (state !== 'playing') return;
    if (/^[a-zA-Z]$/.test(e.key)) {
      const letter = e.key.toUpperCase();
      // A letter on the rack is always typed. B and M double as hotkeys, but
      // only when that letter is not on the rack (none of the six racks holds
      // B or M); the BREAK and SOUND buttons always work.
      if (game.canAdd(letter)) game.addLetter(letter);
      else if (letter === 'B') game.breakChain();
      else if (letter === 'M') game.toggleMute();
    } else if (e.key === 'Backspace') {
      game.removeLast();
    } else if (e.key === 'Enter') {
      game.submitWord();
    } else if (e.key === 'Escape') {
      game.clearSpell();
    }
  };
  document.addEventListener('keydown', onKey);

  // Tile clicks: the rack and the spell slot are real buttons.
  document.getElementById('rack').addEventListener('click', (e) => {
    const tile = e.target.closest('[data-letter]');
    if (!tile || game.state !== 'playing') return;
    game.addLetter(tile.dataset.letter);
  });
  document.getElementById('spell').addEventListener('click', (e) => {
    const chip = e.target.closest('[data-index]');
    if (!chip || game.state !== 'playing') return;
    game.removeAt(Number(chip.dataset.index));
  });
  document.getElementById('submitBtn').addEventListener('click', () => game.submitWord());
  document.getElementById('clearBtn').addEventListener('click', () => game.clearSpell());
  document.getElementById('breakBtn').addEventListener('click', () => game.breakChain());
  document.getElementById('muteBtn').addEventListener('click', () => game.toggleMute());
  document.getElementById('startBtn').addEventListener('click', () => game.startGame());
  document.getElementById('againBtn').addEventListener('click', () => game.startGame());
}
