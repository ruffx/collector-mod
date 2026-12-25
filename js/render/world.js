import { CONFIG } from '../data/catalog.js';
import { mulberry32 } from '../core/storage.js';
import { getSprite } from './sprites.js';

const groundCache = Object.create(null);
let elevatorScroll = 0;

export function getGroundForMap(mapCfg) {
  if (groundCache[mapCfg.id]) return groundCache[mapCfg.id];
  const gc = document.createElement('canvas');
  gc.width = CONFIG.worldW;
  gc.height = CONFIG.worldH;
  const g = gc.getContext('2d');
  g.imageSmoothingEnabled = false;
  const rng = mulberry32(mapCfg.id === 'boiler' ? 0xB011E8 : mapCfg.id === 'tunnel' ? 0x70BEE1 : 0xC0FFEE);
  const mp = mapCfg.palette;
  g.fillStyle = mp.floor1;
  g.fillRect(0, 0, CONFIG.worldW, CONFIG.worldH);
  for (let i = 0; i < 75; i++) {
    g.fillStyle = rng() < 0.5 ? mp.floor0 : mp.floor2;
    g.fillRect((rng() * CONFIG.worldW) | 0, (rng() * CONFIG.worldH) | 0, (60 + rng() * 320) | 0, (60 + rng() * 320) | 0);
  }
  for (let i = 0; i < 12; i++) {
    const cx = rng() * CONFIG.worldW;
    const cy = rng() * CONFIG.worldH;
    const rad = 120 + rng() * 200;
    const r2 = rad * rad;
    for (let y = cy - rad; y <= cy + rad; y += 20) {
      for (let x = cx - rad; x <= cx + rad; x += 20) {
        if ((x + 10 - cx) ** 2 + (y + 10 - cy) ** 2 < r2 * (0.85 + rng() * 0.3)) {
          const r = rng();
          g.fillStyle = r < 0.33 ? mp.patch0 : r < 0.66 ? mp.patch1 : mp.patch2;
          g.fillRect(x | 0, y | 0, 20, 20);
        }
      }
    }
  }
  for (let i = 0; i < 3200; i++) {
    g.fillStyle = rng() < 0.5 ? mp.floor0 : mp.floor2;
    g.fillRect((rng() * CONFIG.worldW) | 0, (rng() * CONFIG.worldH) | 0, 3, 3);
  }
  return (groundCache[mapCfg.id] = gc);
}

export function renderElevatorBackground(ectx, ew, eh, dt, previewTime) {
  elevatorScroll = (elevatorScroll + dt * 56) % 96;
  ectx.fillStyle = '#090807';
  ectx.fillRect(0, 0, ew, eh);
  const shaftW = Math.max(96, Math.floor(ew * 0.42));
  const shaftX = Math.floor((ew - shaftW) / 2);
  ectx.fillStyle = '#12100d';
  ectx.fillRect(shaftX, 0, shaftW, eh);
  for (let y = -96; y < eh + 96; y += 24) {
    const yy = Math.floor(y - elevatorScroll);
    ectx.fillStyle = '#1a1612';
    ectx.fillRect(shaftX, yy, shaftW, 2);
    ectx.fillStyle = '#2b231a';
    ectx.fillRect(shaftX - 6, yy, 6, 4);
    ectx.fillRect(shaftX + shaftW, yy, 6, 4);
  }
  const cabW = Math.max(58, Math.floor(shaftW * 0.56));
  const cabH = Math.max(76, Math.floor(eh * 0.62));
  const cabX = Math.floor((ew - cabW) / 2);
  const cabY = Math.floor((eh - cabH) / 2 + Math.sin(previewTime * 2.2) * 1.5);
  ectx.fillStyle = '#211d17';
  ectx.fillRect(cabX - 3, cabY - 4, cabW + 6, cabH + 8);
  ectx.fillStyle = '#181410';
  ectx.fillRect(cabX, cabY, cabW, cabH);
  const cx = Math.floor(cabX + cabW / 2);
  const feetY = cabY + cabH - 6;
  ectx.fillStyle = '#070605';
  ectx.fillRect(cx - 10, feetY - 44, 20, 44);
  ectx.fillStyle = '#362d22';
  ectx.fillRect(cabX, cabY, 8, cabH);
  ectx.fillRect(cabX + cabW - 8, cabY, 8, cabH);
}

export function renderWorld(ctx, W, H, gameState, showMapOverlay) {
  ctx.fillStyle = '#0c0b09';
  ctx.fillRect(0, 0, W, H);
  const run = gameState.run;
  if (!run) return;
  const p = run.player;
  const camX = Math.round(run.camera.x - W / 2);
  const camY = Math.round(run.camera.y - H / 2);

  ctx.save();
  ctx.translate(-camX, -camY);
  ctx.drawImage(getGroundForMap(run.mapCfg), 0, 0);
  for (const sp of run.splats) { ctx.fillStyle = sp.color; ctx.globalAlpha = 0.45; ctx.fillRect(sp.x - 4, sp.y - 4, 8, 8); }
  for (const ap of run.acidPools) { ctx.fillStyle = 'rgba(123, 168, 66, 0.34)'; ctx.beginPath(); ctx.arc(ap.x, ap.y, ap.radius, 0, Math.PI * 2); ctx.fill(); }
  ctx.globalAlpha = 1;
  for (const o of run.obstacles) { ctx.fillStyle = '#332e24'; ctx.fillRect(o.x, o.y, o.w, o.h); ctx.fillStyle = '#9c7338'; ctx.fillRect(o.x + 2, o.y + 2, o.w - 4, 3); }
  for (const pk of run.pickups) { ctx.fillStyle = '#c88a32'; ctx.fillRect(pk.x - 4, pk.y - 4 + Math.sin(pk.bob) * 2, 8, 8); }
  for (const d of run.decoys) { ctx.fillStyle = '#d4a159'; ctx.beginPath(); ctx.arc(d.x, d.y, 7, 0, Math.PI * 2); ctx.fill(); }
  for (const e of run.enemies) {
    const spr = getSprite(`enemy_${e.cls}${e.x < p.x ? '_R' : '_L'}${e.hurtTimer > 0 ? '_w' : ''}`);
    ctx.drawImage(spr, Math.round(e.x - spr.width / 2), Math.round(e.y - spr.height / 2 + Math.sin(e.wobble) * 1.5));
  }
  if (run.boss) {
    const spr = getSprite(`boss_${run.boss.type}${run.boss.hurtTimer > 0 ? '_w' : ''}`);
    ctx.drawImage(spr, Math.round(run.boss.x - spr.width / 2), Math.round(run.boss.y - spr.height / 2 + Math.sin(run.boss.wobble) * 2));
  }
  const hSpr = getSprite(`hero_${p.charId}${p.facing >= 0 ? '_R' : '_L'}`);
  ctx.drawImage(hSpr, Math.round(p.x - hSpr.width / 2), Math.round(p.y - hSpr.height / 2 + Math.sin(p.bob) * 2));
  for (const pr of run.playerProjectiles) { ctx.fillStyle = pr.color; ctx.fillRect(pr.x - 3, pr.y - 3, 6, 6); }
  for (const ep of run.enemyProjectiles) { ctx.fillStyle = '#d45b3b'; ctx.beginPath(); ctx.arc(ep.x, ep.y, 5, 0, Math.PI * 2); ctx.fill(); }
  for (const s of run.smokes) { ctx.fillStyle = 'rgba(154,163,157,0.32)'; ctx.beginPath(); ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2); ctx.fill(); }
  for (const ef of run.effects) { ctx.strokeStyle = ef.color || '#a87b3e'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(ef.x, ef.y, ef.radius, 0, Math.PI * 2); ctx.stroke(); }
  ctx.restore();

  if (showMapOverlay) {
    const s = Math.min(W, H) * 0.64;
    const x0 = (W - s) / 2;
    const y0 = (H - s) / 2;
    const sc = s / CONFIG.worldW;
    ctx.fillStyle = 'rgba(10,9,8,0.9)';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#5c4226';
    ctx.strokeRect(x0, y0, s, s);
    ctx.fillStyle = '#332e24';
    for (const o of run.obstacles) ctx.fillRect(x0 + o.x * sc, y0 + o.y * sc, Math.max(2, o.w * sc), Math.max(2, o.h * sc));
    ctx.fillStyle = '#9c362a';
    for (const e of run.enemies) ctx.fillRect(x0 + e.x * sc - 1.5, y0 + e.y * sc - 1.5, 3, 3);
    if (run.boss) { ctx.fillStyle = '#d49b35'; ctx.beginPath(); ctx.arc(x0 + run.boss.x * sc, y0 + run.boss.y * sc, 5, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#ece5d0';
    ctx.beginPath();
    ctx.arc(x0 + p.x * sc, y0 + p.y * sc, 4, 0, Math.PI * 2);
    ctx.fill();
  }
}
