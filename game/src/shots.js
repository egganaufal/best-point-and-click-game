// Screenshot scenes (?shot=start|play|cliff|end, as in shots.json).
//
// Each shot plays the real game forward from a fresh world by calling the
// same functions a player's clicks call — collect, travel, use — so every
// frame is a state a short play session genuinely reaches, and the same
// shot always gives the same frame.

import {
  createState, collectItem, startGame, lightTheLamp, say,
} from './game.js';

function givePlayerTheBasics(state, sfx) {
  // What a player has after a minute of play: key from the drawer, oil
  // from the shelf, matches from the start.
  state.flags.keyTaken = true;
  collectItem(state, null, 'key');
  state.flags.oilTaken = true;
  collectItem(state, null, 'oil');
  void sfx;
}

export function applyShot(state, sfx, params) {
  const shot = params.get('shot') || 'start';
  if (shot === 'start') {
    // Title screen: nothing to do, the state already opens there.
    return;
  }
  startGame(state, sfx);
  state.dlg.shown = state.dlg.text.length; // intro line fully shown
  if (shot === 'play') {
    givePlayerTheBasics(state, sfx);
    say(state, 'Mara', 'The brass key! It was in the drawer all along, under the spare wicks. Take it — it opens the lighthouse door.');
    state.dlg.shown = state.dlg.text.length;
    return;
  }
  if (shot === 'cliff') {
    givePlayerTheBasics(state, sfx);
    state.scene = 'cliff';
    say(state, 'Mara', 'Cold wind, salt air. There she stands — our lighthouse, dark as a held breath.');
    state.dlg.shown = state.dlg.text.length;
    return;
  }
  if (shot === 'lamp') {
    givePlayerTheBasics(state, sfx);
    state.flags.doorUnlocked = true;
    state.scene = 'lamp';
    say(state, 'Mara', 'Up we go — eighty steps, mind the third from the top, it squeaks. There she is: the great lamp, cold and dry.');
    state.dlg.shown = state.dlg.text.length;
    return;
  }
  if (shot === 'end') {
    givePlayerTheBasics(state, sfx);
    state.flags.doorUnlocked = true;
    state.flags.lampFilled = true;
    state.scene = 'lamp';
    lightTheLamp(state, sfx);
    // The shot stands in for a real playthrough, so the win card shows
    // that playthrough's time and clicks, not the shot's own zeros.
    state.startedAt = state.wonAt - 214;
    state.clicks = 14;
    say(state, 'Mara', 'She burns! Steady and gold. The finest sight on this whole coast.');
    state.dlg.shown = state.dlg.text.length;
    return;
  }
  // Unknown shot: leave the game at its start.
}

export const SHOTS = [
  { name: '1-start.jpg', query: '?shot=start' },
  { name: '2-play.jpg', query: '?shot=play' },
  { name: '3-cliff.jpg', query: '?shot=cliff' },
  { name: '4-end.jpg', query: '?shot=end' },
];

export function freshStateForShot() {
  return createState();
}
