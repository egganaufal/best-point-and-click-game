// The Last Light — canvas painting. Every pixel is drawn in code: layered
// gradients, seeded stars, wooden planks, stone, glass and lamplight. No
// images are loaded, so the game plays fully offline from its own files.

import { VIEW_W, VIEW_H, SCENE_H, ITEMS, hotspotsFor, inventorySlots, dialogueDone } from './game.js';
import { mulberry32, range } from './rng.js';

const stars = (() => {
  const rand = mulberry32(20261206);
  const list = [];
  for (let i = 0; i < 130; i += 1) {
    list.push({ x: range(rand, 0, VIEW_W), y: range(rand, 0, 330), r: range(rand, 0.6, 2.1), tw: range(rand, 0, Math.PI * 2) });
  }
  return list;
})();

const waves = (() => {
  const rand = mulberry32(77);
  const list = [];
  for (let i = 0; i < 26; i += 1) {
    list.push({ x: range(rand, 0, VIEW_W), y: range(rand, 430, 540), len: range(rand, 40, 130), sp: range(rand, 0.2, 0.7) });
  }
  return list;
})();

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function sky(ctx, t, top, bottom) {
  const g = ctx.createLinearGradient(0, 0, 0, bottom);
  g.addColorStop(0, '#070a1e');
  g.addColorStop(0.55, '#141d42');
  g.addColorStop(1, '#2c3d6e');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, bottom);
  for (const s of stars) {
    const a = 0.45 + 0.4 * Math.sin(t * 1.4 + s.tw);
    ctx.globalAlpha = a;
    ctx.fillStyle = '#e8ecff';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Moon with a soft halo.
  const mg = ctx.createRadialGradient(1080, 92, 8, 1080, 92, 90);
  mg.addColorStop(0, 'rgba(245,238,218,0.85)');
  mg.addColorStop(0.35, 'rgba(245,238,218,0.28)');
  mg.addColorStop(1, 'rgba(245,238,218,0)');
  ctx.fillStyle = mg;
  ctx.fillRect(980, 0, 200, 190);
  ctx.fillStyle = '#f5eeda';
  ctx.beginPath();
  ctx.arc(1080, 92, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ddd2ae';
  ctx.beginPath();
  ctx.arc(1068, 82, 7, 0, Math.PI * 2);
  ctx.arc(1092, 100, 5, 0, Math.PI * 2);
  ctx.arc(1084, 74, 4, 0, Math.PI * 2);
  ctx.fill();
  void top;
}

function sea(ctx, t, yTop, yBottom) {
  const g = ctx.createLinearGradient(0, yTop, 0, yBottom);
  g.addColorStop(0, '#1d3a63');
  g.addColorStop(1, '#0a1830');
  ctx.fillStyle = g;
  ctx.fillRect(0, yTop, VIEW_W, yBottom - yTop);
  ctx.strokeStyle = 'rgba(120,160,220,0.35)';
  ctx.lineWidth = 2;
  for (const w of waves) {
    const x = (w.x + t * 12 * w.sp) % (VIEW_W + 140) - 70;
    ctx.beginPath();
    ctx.moveTo(x, w.y);
    ctx.quadraticCurveTo(x + w.len / 2, w.y - 6, x + w.len, w.y);
    ctx.stroke();
  }
  // Moon road on the water.
  ctx.fillStyle = 'rgba(245,238,218,0.10)';
  for (let i = 0; i < 7; i += 1) {
    const wob = Math.sin(t + i) * 8;
    ctx.fillRect(1020 + wob, yTop + 14 + i * 14, 120 - i * 10, 5);
  }
}

function lighthouseTower(ctx, x, baseY, h, lit, t) {
  const wTop = 64, wBot = 96;
  // Tower body with red/white bands.
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x - wBot / 2, baseY);
  ctx.lineTo(x - wTop / 2, baseY - h);
  ctx.lineTo(x + wTop / 2, baseY - h);
  ctx.lineTo(x + wBot / 2, baseY);
  ctx.closePath();
  ctx.clip();
  const bands = ['#e8e0d0', '#b3402e', '#e8e0d0', '#b3402e', '#e8e0d0'];
  const bh = h / bands.length;
  bands.forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.fillRect(x - wBot, baseY - h + i * bh, wBot * 2, bh + 1);
  });
  ctx.restore();
  // Gallery + lamp room.
  ctx.fillStyle = '#2a2118';
  ctx.fillRect(x - 52, baseY - h - 26, 104, 12);
  ctx.fillStyle = '#3a2f22';
  ctx.fillRect(x - 40, baseY - h - 78, 80, 54);
  const lampGlow = ctx.createRadialGradient(x, baseY - h - 52, 4, x, baseY - h - 52, 60);
  lampGlow.addColorStop(0, lit ? 'rgba(255,214,110,0.95)' : 'rgba(120,130,150,0.25)');
  lampGlow.addColorStop(1, 'rgba(255,214,110,0)');
  ctx.fillStyle = lampGlow;
  ctx.fillRect(x - 70, baseY - h - 120, 140, 140);
  ctx.fillStyle = lit ? '#ffe9a8' : '#5a6470';
  ctx.beginPath();
  ctx.arc(x, baseY - h - 52, 16, 0, Math.PI * 2);
  ctx.fill();
  // Roof.
  ctx.fillStyle = '#1d1712';
  ctx.beginPath();
  ctx.moveTo(x - 46, baseY - h - 78);
  ctx.lineTo(x, baseY - h - 108);
  ctx.lineTo(x + 46, baseY - h - 78);
  ctx.closePath();
  ctx.fill();
  // Rotating beam when lit.
  if (lit) {
    const ang = -0.5 + 0.45 * Math.sin(t * 0.9);
    ctx.save();
    ctx.translate(x, baseY - h - 52);
    ctx.rotate(ang);
    const beam = ctx.createLinearGradient(0, 0, 560, 0);
    beam.addColorStop(0, 'rgba(255,220,130,0.55)');
    beam.addColorStop(1, 'rgba(255,220,130,0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(0, -12);
    ctx.lineTo(560, -64);
    ctx.lineTo(560, 64);
    ctx.lineTo(0, 12);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

function drawMara(ctx, x, y, s, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  const sway = Math.sin(t * 1.2) * 2;
  // Cloak.
  ctx.fillStyle = '#2e6f6a';
  ctx.beginPath();
  ctx.moveTo(-26, 96);
  ctx.quadraticCurveTo(-30 + sway, 10, -14, -18);
  ctx.lineTo(14, -18);
  ctx.quadraticCurveTo(30 + sway, 10, 26, 96);
  ctx.quadraticCurveTo(0, 104, -26, 96);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#265c57';
  ctx.beginPath();
  ctx.moveTo(-26, 96);
  ctx.quadraticCurveTo(0, 104, 26, 96);
  ctx.lineTo(22, 82);
  ctx.quadraticCurveTo(0, 88, -22, 82);
  ctx.closePath();
  ctx.fill();
  // Hood + face.
  ctx.fillStyle = '#2e6f6a';
  ctx.beginPath();
  ctx.arc(0, -30, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8b98d';
  ctx.beginPath();
  ctx.arc(0, -28, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3a2a1a';
  ctx.beginPath();
  ctx.arc(-4, -30, 1.8, 0, Math.PI * 2);
  ctx.arc(5, -30, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#3a2a1a';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(0, -24, 4, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  // Grey braid.
  ctx.strokeStyle = '#cfc8bd';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(12, -34);
  ctx.quadraticCurveTo(20, -10, 16, 14);
  ctx.stroke();
  // Little lantern in her hand.
  ctx.fillStyle = '#c9a227';
  ctx.fillRect(24, 34, 16, 20);
  ctx.fillStyle = '#ffe9a8';
  ctx.fillRect(27, 38, 10, 12);
  ctx.strokeStyle = '#8a6d1d';
  ctx.lineWidth = 2;
  ctx.strokeRect(24, 34, 16, 20);
  ctx.beginPath();
  ctx.arc(32, 34, 6, Math.PI, 0);
  ctx.stroke();
  ctx.restore();
}

function hotspotGlow(ctx, state, t) {
  if (state.screen !== 'play') return;
  const pulse = 0.55 + 0.35 * Math.sin(t * 3);
  for (const h of hotspotsFor(state)) {
    const isHover = state.hover === h.id;
    const cx = h.x + h.w / 2, cy = h.y + h.h / 2;
    ctx.save();
    // Quiet at rest (a soft hint the spot is usable), full outline on hover.
    ctx.globalAlpha = isHover ? 0.95 : pulse * 0.35;
    ctx.fillStyle = '#ffd97a';
    ctx.strokeStyle = '#ffd97a';
    ctx.lineWidth = isHover ? 3 : 2;
    if (h.kind === 'circle') {
      ctx.beginPath();
      ctx.arc(cx, cy, h.w / 2 + (isHover ? 8 : 4), 0, Math.PI * 2);
      ctx.stroke();
    } else {
      roundRect(ctx, h.x - 4, h.y - 4, h.w + 8, h.h + 8, 10);
      ctx.stroke();
    }
    // Sparkle dot.
    ctx.globalAlpha = isHover ? 1 : pulse;
    ctx.beginPath();
    ctx.arc(cx, cy - h.h / 2 - 6, isHover ? 6 : 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    if (isHover) {
      ctx.save();
      ctx.font = '600 17px Georgia, serif';
      const w = ctx.measureText(h.label).width + 22;
      const lx = Math.min(Math.max(8, cx - w / 2), VIEW_W - w - 8);
      const ly = Math.max(8, h.y - 34);
      ctx.fillStyle = 'rgba(10,12,28,0.88)';
      roundRect(ctx, lx, ly, w, 26, 8);
      ctx.fill();
      ctx.fillStyle = '#ffe9a8';
      ctx.fillText(h.label, lx + 11, ly + 18);
      ctx.restore();
    }
  }
}

function drawItemIcon(ctx, id, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  if (id === 'matches') {
    ctx.fillStyle = '#a33327';
    roundRect(ctx, 0, 0, 34, 24, 3);
    ctx.fill();
    ctx.fillStyle = '#f3e6c8';
    ctx.font = 'bold 9px Georgia, serif';
    ctx.fillText('MATCH', 4, 15);
    ctx.strokeStyle = '#e8b98d';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(38, 6);
    ctx.lineTo(50, 6);
    ctx.moveTo(38, 13);
    ctx.lineTo(50, 13);
    ctx.stroke();
    ctx.fillStyle = '#c0392b';
    ctx.beginPath();
    ctx.arc(52, 6, 3, 0, Math.PI * 2);
    ctx.arc(52, 13, 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'key') {
    ctx.strokeStyle = '#d9a441';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(12, 12, 9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(20, 14);
    ctx.lineTo(46, 14);
    ctx.moveTo(40, 14);
    ctx.lineTo(40, 22);
    ctx.moveTo(47, 14);
    ctx.lineTo(47, 22);
    ctx.stroke();
  } else if (id === 'oil') {
    ctx.fillStyle = '#7a6a3f';
    roundRect(ctx, 4, 10, 34, 30, 5);
    ctx.fill();
    ctx.fillStyle = '#c9a227';
    ctx.fillRect(28, 2, 8, 10);
    ctx.beginPath();
    ctx.moveTo(36, 6);
    ctx.lineTo(50, 14);
    ctx.lineTo(36, 18);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f3e6c8';
    ctx.font = 'bold 10px Georgia, serif';
    ctx.fillText('OIL', 12, 30);
  }
  ctx.restore();
}

function drawInventory(ctx, state) {
  ctx.fillStyle = '#141021';
  ctx.fillRect(0, 640, VIEW_W, 80);
  ctx.fillStyle = '#2c2440';
  ctx.fillRect(0, 640, VIEW_W, 3);
  ctx.fillStyle = '#cbb98a';
  ctx.font = '600 15px Georgia, serif';
  ctx.fillText('Satchel', 560, 668);
  const slots = inventorySlots(state);
  for (const slot of slots) {
    const isSel = slot.item && state.selected === slot.item.id;
    const isHov = slot.item && state.hoverInv === slot.item.id;
    ctx.fillStyle = isSel ? '#4a3a1a' : '#241d33';
    roundRect(ctx, slot.x, slot.y, slot.w, slot.h, 8);
    ctx.fill();
    ctx.strokeStyle = isSel ? '#ffd97a' : isHov ? '#c9a227' : '#4a3f66';
    ctx.lineWidth = isSel ? 3 : 2;
    roundRect(ctx, slot.x, slot.y, slot.w, slot.h, 8);
    ctx.stroke();
    if (slot.item) drawItemIcon(ctx, slot.item.id, slot.x + 10, slot.y + 18, 1);
  }
  // Hint line on the right of the strip.
  ctx.fillStyle = '#9a8fc0';
  ctx.font = '15px Georgia, serif';
  const hint = state.selected
    ? `Holding ${ITEMS[state.selected].name} — click something in the scene to use it.`
    : 'Click an object to pick it up, then click it again to hold it and use it.';
  ctx.fillText(hint, 560, 700);
}

function drawDialogue(ctx, state) {
  const barY = SCENE_H, barH = 84;
  ctx.fillStyle = 'rgba(12,10,22,0.92)';
  ctx.fillRect(0, barY, VIEW_W, barH);
  ctx.fillStyle = '#2c2440';
  ctx.fillRect(0, barY, VIEW_W, 2);
  const text = state.dlg.text;
  if (!text) {
    ctx.fillStyle = '#9a8fc0';
    ctx.font = 'italic 16px Georgia, serif';
    ctx.fillText('Click on something that glows — the world will answer.', 36, barY + 34);
    return;
  }
  const shown = text.slice(0, Math.floor(state.dlg.shown));
  if (state.dlg.speaker) {
    ctx.fillStyle = '#ffd97a';
    ctx.font = '700 16px Georgia, serif';
    ctx.fillText(state.dlg.speaker, 36, barY + 26);
  }
  ctx.fillStyle = '#f3e6c8';
  ctx.font = '18px Georgia, serif';
  wrapText(ctx, shown, 36, barY + (state.dlg.speaker ? 52 : 38), VIEW_W - 72, 24);
  if (!dialogueDone(state)) {
    ctx.fillStyle = '#ffd97a';
    ctx.font = '14px Georgia, serif';
    ctx.fillText('▸', VIEW_W - 40, barY + barH - 12);
  }
}

function wrapText(ctx, text, x, y, maxW, lh) {
  const words = text.split(' ');
  let line = '';
  let yy = y;
  for (const w of words) {
    const test = line ? line + ' ' + w : w;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, yy);
      line = w;
      yy += lh;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, x, yy);
}

function drawMute(ctx, state) {
  ctx.fillStyle = 'rgba(10,12,28,0.8)';
  roundRect(ctx, 1216, 12, 40, 40, 8);
  ctx.fill();
  ctx.strokeStyle = '#c9a227';
  ctx.lineWidth = 2;
  roundRect(ctx, 1216, 12, 40, 40, 8);
  ctx.stroke();
  ctx.fillStyle = '#ffe9a8';
  ctx.font = '20px Georgia, serif';
  ctx.fillText(state.muted ? '✕' : '♪', 1229, 40);
}

// ---- scenes ----------------------------------------------------------------

function drawCottage(ctx, state, t) {
  const f = state.flags;
  // Walls + floor.
  const wg = ctx.createLinearGradient(0, 0, 0, SCENE_H);
  wg.addColorStop(0, '#5a3d24');
  wg.addColorStop(1, '#3d2817');
  ctx.fillStyle = wg;
  ctx.fillRect(0, 0, VIEW_W, SCENE_H);
  ctx.fillStyle = '#4a3018';
  for (let x = 0; x < VIEW_W; x += 96) ctx.fillRect(x, 0, 3, SCENE_H);
  ctx.fillStyle = '#6b4a2f';
  ctx.fillRect(0, 470, VIEW_W, 86);
  ctx.fillStyle = '#54371f';
  for (let x = 0; x < VIEW_W; x += 128) ctx.fillRect(x, 470, 2, 86);
  // Window with the night outside.
  ctx.fillStyle = '#1d1712';
  roundRect(ctx, 300, 90, 220, 180, 8);
  ctx.fill();
  ctx.fillStyle = '#0e1a3a';
  ctx.fillRect(312, 102, 196, 156);
  ctx.fillStyle = '#f5eeda';
  ctx.beginPath();
  ctx.arc(460, 140, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8ecff';
  for (let i = 0; i < 12; i += 1) {
    ctx.beginPath();
    ctx.arc(322 + ((i * 37) % 176), 112 + ((i * 53) % 130), 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = '#1d1712';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(410, 102);
  ctx.lineTo(410, 258);
  ctx.moveTo(312, 180);
  ctx.lineTo(508, 180);
  ctx.stroke();
  // Fireplace.
  ctx.fillStyle = '#6e6a66';
  roundRect(ctx, 56, 292, 158, 188, 6);
  ctx.fill();
  ctx.fillStyle = '#241a12';
  roundRect(ctx, 84, 340, 102, 140, 6);
  ctx.fill();
  if (f.fireLit) {
    const fl = 0.8 + 0.2 * Math.sin(t * 9);
    const fg = ctx.createRadialGradient(135, 440, 6, 135, 440, 70);
    fg.addColorStop(0, `rgba(255,180,80,${0.9 * fl})`);
    fg.addColorStop(1, 'rgba(255,120,30,0)');
    ctx.fillStyle = fg;
    ctx.fillRect(60, 360, 150, 120);
    ctx.fillStyle = '#ff9d3c';
    ctx.beginPath();
    ctx.moveTo(135, 470);
    ctx.quadraticCurveTo(105, 420, 135, 380 + Math.sin(t * 7) * 4);
    ctx.quadraticCurveTo(165, 420, 135, 470);
    ctx.fill();
    ctx.fillStyle = '#ffd97a';
    ctx.beginPath();
    ctx.moveTo(135, 470);
    ctx.quadraticCurveTo(118, 435, 135, 405);
    ctx.quadraticCurveTo(152, 435, 135, 470);
    ctx.fill();
  } else {
    ctx.fillStyle = '#3a3230';
    ctx.beginPath();
    ctx.arc(135, 452, 26, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#8a7f78';
  ctx.fillRect(48, 280, 174, 16);
  // Table with the torn note.
  ctx.fillStyle = '#7a5230';
  ctx.fillRect(540, 430, 180, 14);
  ctx.fillStyle = '#5a3a20';
  ctx.fillRect(556, 444, 12, 40);
  ctx.fillRect(692, 444, 12, 40);
  ctx.fillStyle = f.noteRead ? '#e8dcc0' : '#f3e6c8';
  ctx.save();
  ctx.translate(600, 416);
  ctx.rotate(-0.06);
  ctx.fillRect(-34, -14, 68, 28);
  ctx.strokeStyle = '#8a7a5a';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-26, -4);
  ctx.lineTo(26, -4);
  ctx.moveTo(-26, 5);
  ctx.lineTo(18, 5);
  ctx.stroke();
  ctx.restore();
  // Drawer (old, brass handles), clear of the fireplace.
  ctx.fillStyle = '#6b4423';
  roundRect(ctx, 240, 380, 150, 96, 6);
  ctx.fill();
  ctx.strokeStyle = '#4a3018';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(240, 428);
  ctx.lineTo(390, 428);
  ctx.stroke();
  ctx.fillStyle = '#c9a227';
  ctx.beginPath();
  ctx.arc(315, 404, 7, 0, Math.PI * 2);
  ctx.arc(315, 452, 7, 0, Math.PI * 2);
  ctx.fill();
  if (!f.keyTaken) {
    ctx.fillStyle = 'rgba(255,217,122,0.9)';
    ctx.font = '11px Georgia, serif';
    ctx.fillText('something glints…', 258, 374);
  }
  // Shelf with the oil can.
  ctx.fillStyle = '#7a5230';
  ctx.fillRect(868, 252, 168, 12);
  ctx.fillStyle = '#5a3a20';
  ctx.fillRect(880, 264, 10, 26);
  ctx.fillRect(1014, 264, 10, 26);
  if (!f.oilTaken) drawItemIcon(ctx, 'oil', 920, 200, 1.15);
  else {
    ctx.fillStyle = '#8a7a5a';
    ctx.font = 'italic 13px Georgia, serif';
    ctx.fillText('an empty ring of dust', 896, 236);
  }
  // Door to the cliff.
  ctx.fillStyle = '#4a3018';
  roundRect(ctx, 1076, 208, 128, 272, 8);
  ctx.fill();
  ctx.fillStyle = '#5d3d22';
  roundRect(ctx, 1088, 220, 104, 248, 6);
  ctx.fill();
  ctx.fillStyle = '#c9a227';
  ctx.beginPath();
  ctx.arc(1176, 348, 7, 0, Math.PI * 2);
  ctx.fill();
  // Warm lamp glow when the fire is lit.
  if (f.fireLit) {
    const warm = ctx.createRadialGradient(640, 300, 40, 640, 300, 520);
    warm.addColorStop(0, 'rgba(255,170,80,0.10)');
    warm.addColorStop(1, 'rgba(255,170,80,0)');
    ctx.fillStyle = warm;
    ctx.fillRect(0, 0, VIEW_W, SCENE_H);
  }
  drawMara(ctx, 486, 384, 1, t);
  // Scene caption.
  ctx.fillStyle = 'rgba(10,12,28,0.75)';
  roundRect(ctx, 16, 14, 250, 30, 8);
  ctx.fill();
  ctx.fillStyle = '#e8dcc0';
  ctx.font = '600 16px Georgia, serif';
  ctx.fillText('Mara’s cottage — night', 28, 34);
}

function drawCliff(ctx, state, t) {
  sky(ctx, t, 0, 400);
  sea(ctx, t, 400, SCENE_H);
  // Distant ship with a tiny light, waiting on the dark.
  ctx.fillStyle = '#0a0f22';
  ctx.beginPath();
  ctx.moveTo(120, 428);
  ctx.lineTo(200, 428);
  ctx.lineTo(190, 414);
  ctx.lineTo(130, 414);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,220,130,0.9)';
  ctx.beginPath();
  ctx.arc(160, 406, 3.5, 0, Math.PI * 2);
  ctx.fill();
  // Cliff ground.
  ctx.fillStyle = '#3a3340';
  ctx.beginPath();
  ctx.moveTo(0, SCENE_H);
  ctx.lineTo(0, 470);
  ctx.quadraticCurveTo(300, 440, 560, 470);
  ctx.quadraticCurveTo(900, 500, 1280, 460);
  ctx.lineTo(1280, SCENE_H);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#4a4450';
  ctx.beginPath();
  ctx.moveTo(0, 500);
  ctx.quadraticCurveTo(320, 480, 640, 505);
  ctx.quadraticCurveTo(960, 525, 1280, 495);
  ctx.lineTo(1280, SCENE_H);
  ctx.lineTo(0, SCENE_H);
  ctx.closePath();
  ctx.fill();
  // The lighthouse on its rock.
  ctx.fillStyle = '#2c2833';
  ctx.beginPath();
  ctx.moveTo(600, 520);
  ctx.lineTo(640, 380);
  ctx.lineTo(820, 380);
  ctx.lineTo(860, 520);
  ctx.closePath();
  ctx.fill();
  lighthouseTower(ctx, 730, 396, 300, state.flags.lampLit, t);
  // Lighthouse door.
  const f = state.flags;
  ctx.fillStyle = '#2a1c10';
  roundRect(ctx, 694, 330, 116, 176, 8);
  ctx.fill();
  ctx.fillStyle = f.doorUnlocked ? '#5d3d22' : '#3d2817';
  roundRect(ctx, 702, 338, 100, 168, 6);
  ctx.fill();
  ctx.fillStyle = '#c9a227';
  ctx.beginPath();
  ctx.arc(782, 424, 6, 0, Math.PI * 2);
  ctx.fill();
  if (f.doorUnlocked) {
    ctx.fillStyle = '#ffd97a';
    ctx.font = '12px Georgia, serif';
    ctx.fillText('open', 730, 326);
  }
  // Gull bobbing on the wind.
  const gy = 150 + Math.sin(t * 2) * 8;
  ctx.strokeStyle = '#e8ecff';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(216, gy);
  ctx.quadraticCurveTo(232, gy - 12, 248, gy);
  ctx.quadraticCurveTo(264, gy - 12, 280, gy);
  ctx.stroke();
  ctx.fillStyle = '#e8ecff';
  ctx.beginPath();
  ctx.arc(248, gy + 2, 5, 0, Math.PI * 2);
  ctx.fill();
  // Path back to the cottage (left, low).
  ctx.fillStyle = '#6b5a44';
  ctx.beginPath();
  ctx.moveTo(1064, 512);
  ctx.lineTo(1204, 512);
  ctx.lineTo(1190, 470);
  ctx.lineTo(1078, 470);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#e8dcc0';
  ctx.font = '600 16px Georgia, serif';
  ctx.fillStyle = 'rgba(10,12,28,0.75)';
  roundRect(ctx, 16, 14, 250, 30, 8);
  ctx.fill();
  ctx.fillStyle = '#e8dcc0';
  ctx.fillText('The cliff — Mara’s Rock', 28, 34);
  // Small Mara figure walking beside the tower.
  drawMara(ctx, 580, 430, 0.62, t);
}

function drawLampRoom(ctx, state, t) {
  const f = state.flags;
  const lit = f.lampLit;
  // Round room walls.
  const wg = ctx.createLinearGradient(0, 0, 0, SCENE_H);
  wg.addColorStop(0, lit ? '#7a5a34' : '#3a3230');
  wg.addColorStop(1, lit ? '#4a3418' : '#241f1e');
  ctx.fillStyle = wg;
  ctx.fillRect(0, 0, VIEW_W, SCENE_H);
  ctx.fillStyle = lit ? '#6b4a2f' : '#33291f';
  ctx.fillRect(0, 470, VIEW_W, 86);
  // Big windows showing the night sea.
  for (const wx of [1004, 76]) {
    ctx.fillStyle = '#1d1712';
    roundRect(ctx, wx, 108, 192, 196, 8);
    ctx.fill();
    ctx.fillStyle = '#0e1a3a';
    ctx.fillRect(wx + 10, 118, 172, 176);
    ctx.fillStyle = '#f5eeda';
    ctx.beginPath();
    ctx.arc(wx + 140, 150, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1d3a63';
    ctx.fillRect(wx + 10, 240, 172, 54);
    ctx.strokeStyle = 'rgba(120,160,220,0.4)';
    ctx.beginPath();
    ctx.moveTo(wx + 20, 258);
    ctx.quadraticCurveTo(wx + 90, 250, wx + 160, 258);
    ctx.stroke();
  }
  // The great lamp on its pedestal.
  ctx.fillStyle = '#2a2118';
  ctx.fillRect(600, 380, 80, 100);
  ctx.fillStyle = '#3a2f22';
  ctx.fillRect(580, 372, 120, 16);
  const glow = ctx.createRadialGradient(640, 280, 10, 640, 280, lit ? 260 : 90);
  glow.addColorStop(0, lit ? 'rgba(255,214,110,0.9)' : 'rgba(140,150,170,0.18)');
  glow.addColorStop(1, 'rgba(255,214,110,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(380, 20, 520, 520);
  ctx.strokeStyle = '#c9a227';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(640, 280, 72, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = lit ? '#ffe9a8' : '#4a5560';
  ctx.beginPath();
  ctx.arc(640, 280, 44, 0, Math.PI * 2);
  ctx.fill();
  if (lit) {
    ctx.fillStyle = '#fff6d8';
    ctx.beginPath();
    ctx.arc(640, 280, 22 + Math.sin(t * 6) * 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (f.lampFilled) {
    ctx.fillStyle = '#8a7a3a';
    ctx.font = 'italic 13px Georgia, serif';
    ctx.fillText('full of oil — waiting for a spark', 548, 392);
  } else {
    ctx.fillStyle = '#9a8fc0';
    ctx.font = 'italic 13px Georgia, serif';
    ctx.fillText('dry as bone', 596, 392);
  }
  // Fresnel lens prisms.
  ctx.save();
  ctx.translate(982, 272);
  for (let i = -3; i <= 3; i += 1) {
    ctx.fillStyle = i % 2 ? 'rgba(180,200,240,0.35)' : 'rgba(220,230,255,0.5)';
    ctx.beginPath();
    ctx.moveTo(i * 26, -70);
    ctx.lineTo(i * 26 + 18, 0);
    ctx.lineTo(i * 26, 70);
    ctx.lineTo(i * 26 - 18, 0);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  // Logbook on its stand.
  ctx.fillStyle = '#5a3a20';
  ctx.fillRect(172, 470, 152, 12);
  ctx.fillStyle = '#3d2817';
  ctx.fillRect(240, 482, 10, 30);
  ctx.fillStyle = '#f3e6c8';
  ctx.save();
  ctx.translate(248, 448);
  ctx.rotate(-0.04);
  ctx.fillRect(-52, -20, 104, 40);
  ctx.strokeStyle = '#8a7a5a';
  ctx.beginPath();
  ctx.moveTo(-44, -6);
  ctx.lineTo(44, -6);
  ctx.moveTo(-44, 6);
  ctx.lineTo(30, 6);
  ctx.stroke();
  ctx.restore();
  // Stairs down.
  ctx.fillStyle = '#6b4a2f';
  for (let i = 0; i < 4; i += 1) {
    ctx.fillRect(56 + i * 8, 512 - i * 16, 120 - i * 16, 14);
  }
  ctx.fillStyle = 'rgba(10,12,28,0.75)';
  roundRect(ctx, 16, 14, 250, 30, 8);
  ctx.fill();
  ctx.fillStyle = '#e8dcc0';
  ctx.font = '600 16px Georgia, serif';
  ctx.fillText('The lamp room — eighty steps up', 28, 34);
}

function drawTitle(ctx, state, t) {
  sky(ctx, t, 0, 430);
  sea(ctx, t, 430, SCENE_H);
  lighthouseTower(ctx, 960, 470, 330, false, t);
  ctx.fillStyle = '#2c2833';
  ctx.beginPath();
  ctx.moveTo(840, 520);
  ctx.lineTo(880, 400);
  ctx.lineTo(1040, 400);
  ctx.lineTo(1080, 520);
  ctx.closePath();
  ctx.fill();
  drawMara(ctx, 300, 420, 1.15, t);
  // Title card.
  ctx.fillStyle = 'rgba(7,10,24,0.72)';
  roundRect(ctx, 90, 84, 620, 250, 14);
  ctx.fill();
  ctx.strokeStyle = '#c9a227';
  ctx.lineWidth = 2;
  roundRect(ctx, 90, 84, 620, 250, 14);
  ctx.stroke();
  ctx.fillStyle = '#ffe9a8';
  ctx.font = '700 58px Georgia, serif';
  ctx.fillText('The Last Light', 120, 160);
  ctx.fillStyle = '#f3e6c8';
  ctx.font = 'italic 21px Georgia, serif';
  ctx.fillText('A point-and-click tale of Mara’s Rock', 120, 200);
  ctx.font = '17px Georgia, serif';
  ctx.fillText('The great lamp is out. A ship is due before dawn.', 120, 244);
  ctx.fillText('Find the key, fetch the oil, wake the light.', 120, 272);
  const blink = 0.6 + 0.4 * Math.sin(t * 3);
  ctx.globalAlpha = blink;
  ctx.fillStyle = '#ffd97a';
  ctx.font = '700 22px Georgia, serif';
  ctx.fillText('— Click anywhere to begin —', 120, 316);
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#9a8fc0';
  ctx.font = '15px Georgia, serif';
  ctx.fillText('How to play: click glowing things. Pick up objects, hold one, then click the world to use it.', 120, 540);
}

function drawWin(ctx, state, t) {
  const shakeX = state.shake > 0 ? (Math.random() - 0.5) * 6 * state.shake : 0;
  ctx.save();
  ctx.translate(shakeX, 0);
  // Bright lamp room, beam sweeping the sea.
  drawLampRoom(ctx, { ...state, flags: { ...state.flags, lampLit: true } }, t);
  ctx.restore();
  ctx.fillStyle = 'rgba(7,10,24,0.66)';
  roundRect(ctx, 240, 110, 800, 300, 16);
  ctx.fill();
  ctx.strokeStyle = '#ffd97a';
  ctx.lineWidth = 3;
  roundRect(ctx, 240, 110, 800, 300, 16);
  ctx.stroke();
  ctx.fillStyle = '#ffe9a8';
  ctx.font = '700 54px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('The light is back!', 640, 200);
  ctx.fillStyle = '#f3e6c8';
  ctx.font = '20px Georgia, serif';
  ctx.fillText('The beam sweeps the black water — and out there,', 640, 250);
  ctx.fillText('a ship turns toward home.', 640, 280);
  const secs = Math.round(state.wonAt - state.startedAt);
  const mins = Math.floor(secs / 60);
  ctx.font = '17px Georgia, serif';
  ctx.fillStyle = '#cbb98a';
  ctx.fillText(`Solved in ${mins > 0 ? `${mins}m ` : ''}${secs % 60}s · ${state.clicks} clicks`, 640, 330);
  const blink = 0.6 + 0.4 * Math.sin(t * 3);
  ctx.globalAlpha = blink;
  ctx.fillStyle = '#ffd97a';
  ctx.font = '700 20px Georgia, serif';
  ctx.fillText('— Click anywhere to play again —', 640, 380);
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
}

// ---- frame -----------------------------------------------------------------

export function render(ctx, state) {
  const t = state.t;
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#070a18';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  if (state.screen === 'title') {
    drawTitle(ctx, state, t);
  } else if (state.screen === 'win') {
    drawWin(ctx, state, t);
  } else if (state.scene === 'cottage') {
    drawCottage(ctx, state, t);
  } else if (state.scene === 'cliff') {
    drawCliff(ctx, state, t);
  } else {
    drawLampRoom(ctx, state, t);
  }
  if (state.screen !== 'title') {
    hotspotGlow(ctx, state, t);
    drawDialogue(ctx, state);
    drawInventory(ctx, state);
  }
  drawMute(ctx, state);
  // Cursor: pointer over something usable.
  const canvas = ctx.canvas;
  if (canvas) {
    canvas.style.cursor = state.hover || state.hoverInv ? 'pointer' : 'default';
  }
}
