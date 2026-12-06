// Chainforge screenshot staging: ?shot=start|play|forge|grand|end.
// Every staged frame is built by playing the real game (startGame, then
// debugForge through the same submitWord every player uses), then freezing
// the timer so the frame is stable. No fake DOM, no borrowed images.
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const game = window.CF;

function stageChain() {
  game.startGame();
  game.debugFreeze();
  game.debugSetRack('AELNRST');
  game.debugForge('ALERT');
  game.debugForge('TALE');
  game.debugForge('EAR');
  game.debugForge('RAN');
}

if (shot === 'cover') {
  // Cover: an 8-link chain ending in a Grand Forge — RENTALS lands for
  // +185 (x5) on a 374 total. The banner is hidden for this shot only
  // (body.shot-cover): the 7 RENTALS tiles are the hero, full-height and
  // unobstructed; the +185 feedback line stays as the single number badge.
  document.body.classList.add('shot-cover');
  game.startGame();
  game.debugFreeze();
  game.debugSetRack('AELNRST');
  game.debugForge('ALERT');
  game.debugForge('TALE');
  game.debugForge('EAR');
  game.debugForge('RAN');
  game.debugForge('NAT');
  game.debugForge('TALES');
  game.debugForge('STAR');
  game.debugForge('RENTALS');
  game.debugSetTime(38);
} else if (shot === 'play') {
  // Cover: a round in progress, four links in the chain, a word half-spelled.
  stageChain();
  game.addLetter('N');
  game.addLetter('A');
  game.debugSetTime(47);
} else if (shot === 'forge') {
  // The forge moment: a five-letter word lands for +80 (x5), sparks fly.
  game.startGame();
  game.debugFreeze();
  game.debugSetRack('AEGNRST');
  game.debugForge('AGE');
  game.debugForge('EAR');
  game.debugForge('RAN');
  game.debugForge('NAT');
  game.debugForge('TAG');
  game.debugForge('GATES');
  game.debugSetTime(41);
} else if (shot === 'grand') {
  // Grand Forge: a seven-tile word on a fresh rack, gold flash, banner.
  game.startGame();
  game.debugFreeze();
  game.debugSetRack('DENOPRS');
  game.debugForge('DEN');
  game.debugForge('NEO');
  game.debugForge('ONE');
  game.debugForge('END');
  game.debugForge('DER');
  game.debugForge('RESPOND');
  game.debugSetTime(38);
} else if (shot === 'end') {
  // The forge report: three rounds, totals that add up.
  game.startGame();
  game.debugFreeze();
  game.debugSetRack('AELNRST');
  game.debugForge('ALERT');
  game.debugForge('TALE');
  game.debugForge('EAR');
  game.debugForge('RAN');
  game.endRound();
  game.debugFreeze();
  game.debugSetRack('ADEINRT');
  game.debugForge('AID');
  game.debugForge('DAN');
  game.debugForge('NAT');
  game.debugForge('TAN');
  game.debugForge('NEAR');
  game.debugForge('RAID');
  game.endRound();
  game.debugFreeze();
  game.debugSetRack('AEGNRST');
  game.debugForge('AGE');
  game.debugForge('EAR');
  game.debugForge('RAN');
  game.debugForge('NAT');
  game.debugForge('TAG');
  game.debugForge('GAS');
  game.endRound();
  game.debugFreeze();
}
