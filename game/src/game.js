// The Last Light — game state, items, hotspots and the puzzle chain.
//
// The story: Mara keeps the lighthouse on a rock off the coast. Tonight the
// great lamp has gone out, a ship is due before dawn, and the lamp drinks oil
// before it wakes. The player helps Mara: find the brass key and the oil can
// in her cottage, unlock the lighthouse, fill the lamp, strike a match.
//
// Puzzle chain (every step solvable from clues in the game):
//   cottage drawer -> brass key | cottage shelf -> oil can | cottage note -> clue
//   cottage door -> cliff | lighthouse door + brass key -> unlocked -> lamp room
//   lamp + oil can -> lamp filled | lamp (filled) + matches -> LIGHT -> win
// The fireplace is optional flavour: matches light it and Mara warms up.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const SCENE_H = 556; // scene painting ends; dialogue bar + inventory below

export const ITEMS = {
  matches: { id: 'matches', name: 'Matches', desc: 'A box of long matches. Mara never leaves home without them.' },
  key: { id: 'key', name: 'Brass key', desc: 'Heavy, warm brass. It fits the lighthouse door, Mara says.' },
  oil: { id: 'oil', name: 'Oil can', desc: 'Lamp oil, sloshing gently. The great lamp drinks this.' },
};

export function createState() {
  return {
    screen: 'title', // 'title' | 'play' | 'win'
    scene: 'cottage', // 'cottage' | 'cliff' | 'lamp'
    inv: [ITEMS.matches],
    selected: null, // id of the inventory item held, or null
    flags: {
      keyTaken: false, oilTaken: false, noteRead: false, fireLit: false,
      doorUnlocked: false, lampFilled: false, lampLit: false,
    },
    dlg: { speaker: '', text: '', shown: 0 },
    clicks: 0,
    startedAt: 0,
    wonAt: 0,
    t: 0, // seconds since load (drives flicker, waves, beam)
    hover: null, // hotspot id under the mouse
    hoverInv: null, // inventory item id under the mouse
    mouse: { x: -1, y: -1 },
    muted: false,
    shake: 0, // lamp-lighting celebration shake, seconds left
  };
}

export function hasItem(state, id) {
  return state.inv.some((it) => it.id === id);
}

export function collectItem(state, sfx, id) {
  if (hasItem(state, id)) return false;
  state.inv.push(ITEMS[id]);
  if (sfx) sfx.pickup();
  return true;
}

export function say(state, speaker, text) {
  state.dlg = { speaker, text, shown: 0 };
}

export function dialogueDone(state) {
  return state.dlg.shown >= state.dlg.text.length;
}

export function advanceDialogue(state) {
  state.dlg.shown = state.dlg.text.length;
}

export function inventorySlots(state) {
  // Six slots in the strip; the first slots hold the items.
  const slots = [];
  for (let i = 0; i < 6; i += 1) {
    slots.push({
      x: 36 + i * 84, y: 648, w: 72, h: 60,
      item: state.inv[i] || null,
    });
  }
  return slots;
}

// ---- hotspots: what can be clicked in each scene ---------------------------

function spot(id, x, y, w, h, label, kind) {
  return { id, x, y, w, h, label, kind: kind || 'rect' };
}

export function hotspotsFor(state) {
  if (state.screen !== 'play') return [];
  if (state.scene === 'cottage') {
    return [
      spot('drawer', 240, 380, 150, 96, 'Old drawer'),
      spot('shelf', 868, 168, 168, 92, 'Shelf — oil can'),
      spot('note', 556, 396, 96, 56, 'Torn note'),
      spot('fireplace', 56, 292, 158, 188, 'Cold fireplace'),
      spot('mara', 428, 228, 116, 252, 'Mara, the keeper'),
      spot('door-out', 1076, 208, 128, 272, 'Door to the cliff'),
    ];
  }
  if (state.scene === 'cliff') {
    return [
      spot('tower', 618, 64, 240, 300, 'The lighthouse'),
      spot('lighthouse-door', 694, 330, 116, 176, 'Lighthouse door'),
      spot('gull', 216, 118, 84, 64, 'A gull', 'circle'),
      spot('rocks', 56, 424, 232, 84, 'The rocks below'),
      spot('path-back', 1064, 428, 140, 84, 'Path back to the cottage'),
    ];
  }
  return [
    spot('lamp', 548, 168, 184, 220, 'The great lamp'),
    spot('lens', 884, 168, 196, 208, 'Fresnel lens'),
    spot('logbook', 172, 420, 152, 72, "Keeper's logbook"),
    spot('lamp-window', 1004, 108, 192, 196, 'Window — the sea'),
    spot('stairs-down', 56, 428, 148, 84, 'Stairs down'),
  ];
}

export function hotspotAt(state, x, y) {
  const list = hotspotsFor(state);
  for (const h of list) {
    if (h.kind === 'circle') {
      const cx = h.x + h.w / 2, cy = h.y + h.h / 2, r = h.w / 2;
      if ((x - cx) * (x - cx) + (y - cy) * (y - cy) <= r * r) return h;
    } else if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) {
      return h;
    }
  }
  return null;
}

// ---- the puzzle: using an inventory item on a hotspot ----------------------

function useItemOn(state, sfx, itemId, hotId) {
  const f = state.flags;
  if (hotId === 'lighthouse-door' && itemId === 'key') {
    if (f.doorUnlocked) { say(state, 'Mara', 'Already unlocked. In we go — mind the stairs.'); return true; }
    f.doorUnlocked = true;
    sfx.unlock();
    say(state, 'Mara', 'There — the brass key turns like it remembers the way. The door is open.');
    return true;
  }
  if (hotId === 'lamp' && itemId === 'oil') {
    if (f.lampLit) { say(state, 'Mara', 'She burns bright already. No more oil needed.'); return true; }
    if (f.lampFilled) { say(state, 'Mara', 'The lamp is already full. Now it needs a spark.'); return true; }
    f.lampFilled = true;
    sfx.pickup();
    say(state, 'Mara', 'Oil glugs into the reservoir. Full to the brim — now strike a match.');
    return true;
  }
  if (hotId === 'lamp' && itemId === 'matches') {
    if (f.lampLit) { say(state, 'Mara', 'She burns bright already.'); return true; }
    if (!f.lampFilled) {
      sfx.error();
      say(state, 'Mara', 'No — the reservoir is dry as bone. A match alone only makes a sad little puff. Fill her with oil first.');
      return true;
    }
    lightTheLamp(state, sfx);
    return true;
  }
  if (hotId === 'fireplace' && itemId === 'matches') {
    if (f.fireLit) { say(state, 'Mara', 'The fire is already crackling nicely.'); return true; }
    f.fireLit = true;
    sfx.success();
    say(state, 'Mara', 'Ah — warmth! The cottage sighs. Thank you. Now, the lamp still waits.');
    return true;
  }
  const noFit = {
    drawer: 'The drawer has no lock worth a key — it just sticks.',
    shelf: 'Nothing here needs that.',
    note: 'The note is already read. It only says what it says.',
    mara: 'Mara smiles. "Save that for the lamp, I think."',
    'door-out': 'That stays shut for now — no need to use it there.',
    tower: 'The tower is stone and iron. It needs no help from that.',
    gull: 'The gull eyes it, unimpressed, and keeps its fish.',
    rocks: 'Down there is only sea and stone.',
    'path-back': 'The path is just a path.',
    lens: 'Careful! The lens is glass and prisms — hands off with that.',
    logbook: 'The logbook is for reading, not for that.',
    'lamp-window': 'The sea does not need it.',
    'stairs-down': 'The stairs are only stairs.',
  };
  sfx.error();
  say(state, 'Mara', noFit[hotId] || 'That does not work here.');
  return true;
}

// ---- clicking a hotspot with empty hands -----------------------------------

function interact(state, sfx, hotId) {
  const f = state.flags;
  switch (hotId) {
    case 'drawer': {
      if (!f.keyTaken) {
        f.keyTaken = true;
        collectItem(state, sfx, 'key');
        say(state, 'Mara', 'The brass key! It was in the drawer all along, under the spare wicks. Take it — it opens the lighthouse door.');
      } else {
        say(state, 'Mara', 'Only spare wicks and dust in the drawer now.');
      }
      return;
    }
    case 'shelf': {
      if (!f.oilTaken) {
        f.oilTaken = true;
        collectItem(state, sfx, 'oil');
        say(state, 'Mara', 'The oil can — full, and heavy. The great lamp drinks this before she wakes.');
      } else {
        say(state, 'Mara', 'Empty shelf, except for a dead spider who kept excellent watch.');
      }
      return;
    }
    case 'note': {
      f.noteRead = true;
      say(state, 'Mara', 'My own handwriting: "Lamp out. Ship due before dawn. Fill her, then strike. — M." Short, because I was already running.');
      return;
    }
    case 'fireplace': {
      if (f.fireLit) say(state, 'Mara', 'The fire pops and crackles. The cottage feels like home again.');
      else say(state, 'Mara', 'Cold ashes. A match would wake it — but the lamp comes first. Or... the fire first? Your call.');
      return;
    }
    case 'mara': {
      if (f.lampLit) { say(state, 'Mara', 'Look at her burn! You did that. The ship will see us from miles out.'); return; }
      if (state.scene === 'cottage' && !f.keyTaken) { say(state, 'Mara', 'I am Mara, keeper of this light. The lamp is out and a ship is coming. Check the old drawer — I keep the brass key there.'); return; }
      if (!f.oilTaken) { say(state, 'Mara', 'Key in hand? Good. The oil can sits on the shelf by the window — the lamp drinks oil before she wakes.'); return; }
      if (!f.doorUnlocked) { say(state, 'Mara', 'Out the door, across the cliff, and the brass key opens the lighthouse. I will follow you up.'); return; }
      say(state, 'Mara', 'Up in the lamp room: pour the oil in, then strike a match. Steady hands, friend.');
      return;
    }
    case 'door-out': {
      state.scene = 'cliff';
      sfx.step();
      say(state, 'Mara', 'Cold wind, salt air. There she stands — our lighthouse, dark as a held breath.');
      return;
    }
    case 'tower': {
      say(state, 'Mara', 'Eighty feet of stone and iron, and every step of her stairs I know by heart. Her lamp is dark tonight — that is what we are here to fix.');
      return;
    }
    case 'lighthouse-door': {
      if (!f.doorUnlocked) {
        sfx.error();
        say(state, 'Mara', 'Locked tight, and the salt has swollen the wood. The brass key, remember? It lives in the cottage drawer.');
      } else {
        state.scene = 'lamp';
        sfx.step();
        say(state, 'Mara', 'Up we go — eighty steps, mind the third from the top, it squeaks. There she is: the great lamp, cold and dry.');
      }
      return;
    }
    case 'gull': {
      say(state, 'Gull', '"Kree! Kree!" It sounds suspiciously like it is laughing at us.');
      return;
    }
    case 'rocks': {
      say(state, 'Mara', 'The rocks below have ended more ships than storms have. That is why the light matters.');
      return;
    }
    case 'path-back': {
      state.scene = 'cottage';
      sfx.step();
      say(state, 'Mara', 'Back inside, out of the wind. The cottage smells of woodsmoke and old paper.');
      return;
    }
    case 'lamp': {
      if (f.lampLit) { say(state, 'Mara', 'She burns! Steady and gold. The finest sight on this whole coast.'); return; }
      if (f.lampFilled) say(state, 'Mara', 'Full of oil and waiting. One struck match and she wakes.');
      else say(state, 'Mara', 'The great lamp — cold, dark, and dry as bone. She needs oil first, then a spark.');
      return;
    }
    case 'lens': {
      say(state, 'Mara', 'The Fresnel lens — a thousand prisms catching one small flame and throwing it twenty miles. Beautiful, and heavier than it looks.');
      return;
    }
    case 'logbook': {
      say(state, 'Mara', 'The logbook, in my hand: "Nov 30 — gale. Dec 3 — the lamp coughed. Dec 6 — she went out. Ship due before dawn." Tonight is the night we fix it.');
      return;
    }
    case 'lamp-window': {
      say(state, 'Mara', 'From up here the sea is black glass. Somewhere out there, a ship is steering by stars and hoping we are awake.');
      return;
    }
    case 'stairs-down': {
      state.scene = 'cliff';
      sfx.step();
      say(state, 'Mara', 'Down the squeaky stairs, back into the wind.');
      return;
    }
    default:
      return;
  }
}

export function lightTheLamp(state, sfx) {
  state.flags.lampLit = true;
  state.flags.lampFilled = true;
  state.shake = 1.2;
  if (sfx) sfx.success();
  state.wonAt = state.t;
  state.screen = 'win';
}

export function startGame(state, sfx) {
  state.screen = 'play';
  state.scene = 'cottage';
  state.startedAt = state.t;
  state.clicks = 0;
  if (sfx) sfx.click();
  say(state, 'Mara', 'You came! The lamp is out and a ship is due before dawn. I keep matches in my pocket — check the old drawer for the brass key.');
}

export function restartGame(state) {
  const fresh = createState();
  fresh.t = state.t;
  Object.assign(state, fresh);
  state.screen = 'title';
}

// ---- top-level click handling ----------------------------------------------

export function handleClick(state, sfx, x, y) {
  state.clicks += 1;
  // Mute button, top right.
  if (x >= 1216 && x <= 1256 && y >= 12 && y <= 52) {
    state.muted = !state.muted;
    if (sfx) sfx.muted = state.muted;
    return;
  }
  if (state.screen === 'title') { startGame(state, sfx); return; }
  if (state.screen === 'win') { restartGame(state); return; }

  // Clicking the dialogue bar finishes the line instead of acting.
  if (y >= SCENE_H && y < 640) {
    if (!dialogueDone(state)) { advanceDialogue(state); return; }
  }

  // Inventory strip: pick up / put down an item.
  if (y >= 640) {
    for (const slot of inventorySlots(state)) {
      if (slot.item && x >= slot.x && x <= slot.x + slot.w && y >= slot.y && y <= slot.y + slot.h) {
        state.selected = state.selected === slot.item.id ? null : slot.item.id;
        if (sfx) sfx.click();
        if (state.selected) say(state, '', `Holding: ${slot.item.name} — ${slot.item.desc}`);
        return;
      }
    }
    state.selected = null;
    return;
  }

  const hot = hotspotAt(state, x, y);
  if (!hot) {
    if (state.selected) {
      state.selected = null;
      return;
    }
    return;
  }
  if (state.selected) {
    const used = state.selected;
    state.selected = null;
    useItemOn(state, sfx, used, hot.id);
  } else {
    interact(state, sfx, hot.id);
  }
}

export function handleMove(state, x, y) {
  state.mouse = { x, y };
  state.hover = null;
  state.hoverInv = null;
  if (state.screen !== 'play') return;
  if (y >= 640) {
    for (const slot of inventorySlots(state)) {
      if (slot.item && x >= slot.x && x <= slot.x + slot.w && y >= slot.y && y <= slot.y + slot.h) {
        state.hoverInv = slot.item.id;
      }
    }
    return;
  }
  const hot = hotspotAt(state, x, y);
  state.hover = hot ? hot.id : null;
}

export function update(state, dt) {
  state.t += dt;
  if (state.shake > 0) state.shake = Math.max(0, state.shake - dt);
  if (state.dlg.text && state.dlg.shown < state.dlg.text.length) {
    state.dlg.shown = Math.min(state.dlg.text.length, state.dlg.shown + dt * 46);
  }
}

export function elapsedSeconds(state) {
  if (state.screen === 'win' && state.wonAt > 0) return Math.max(0, state.wonAt - state.startedAt);
  return Math.max(0, state.t - state.startedAt);
}
