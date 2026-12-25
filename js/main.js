import { CONFIG, MAPS } from './data/catalog.js';
import { applySavedMeta, defaultMeta, getGearMods, loadMeta, mulberry32, removeMetaSave, saveMeta } from './core/storage.js';
import { createAudioEngine } from './core/audio.js';
import {
  buildEnemyGrid,
  createRunState,
  damagePlayer,
  findNearestTarget,
  forEachEnemyNear,
  gainResource,
  getNoiseStage,
  pushBounded,
  resolveCircleAABB,
  spawnEnemy,
  triggerActiveSkill,
  updateBoss,
} from './gameplay/combat.js';
import { renderElevatorBackground, renderWorld } from './render/world.js';
import { createScreenController } from './ui/screens.js';

const audio = createAudioEngine();
const visualRng = mulberry32((Date.now() ^ 0x9E3779B9) >>> 0);

const gameState = {
  mode: 'menu',
  meta: defaultMeta(),
  run: null,
  lastSummary: null,
  selectedStashUid: null,
  activeSettingsTab: 'controls',
};
applySavedMeta(gameState.meta, loadMeta());

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const elElevCanvas = document.getElementById('elevator-canvas');
const ectx = elElevCanvas.getContext('2d');
const elMenuVignette = document.getElementById('menu-vignette');
const elTransitionFade = document.getElementById('transition-fade');
const elTransitionLabel = document.getElementById('transition-label');

let W = 0;
let H = 0;
let dismissRotateHint = false;
let autoFullscreenDone = false;
let showMapOverlay = false;
let previewTime = 0;

function isMobileViewport() {
  const isPhone = gameState.meta?.settings?.controlMode === 'phone';
  const hasTouch = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
  return isPhone || (hasTouch && Math.min(window.screen.width || window.innerWidth, window.screen.height || window.innerHeight) <= 900);
}

function isPortraitNow() {
  return screen.orientation?.type ? screen.orientation.type.startsWith('portrait') : window.innerHeight > window.innerWidth;
}

function resize() {
  const rot = isMobileViewport() && isPortraitNow() && !dismissRotateHint;
  document.documentElement.classList.toggle('force-landscape-lock', rot);
  const elRotHint = document.getElementById('rotate-hint');
  if (elRotHint) elRotHint.classList.toggle('show', rot);
  const rect = document.body.getBoundingClientRect();
  W = canvas.width = Math.max(1, Math.round(rot ? rect.height : window.innerWidth));
  H = canvas.height = Math.max(1, Math.round(rot ? rect.width : window.innerHeight));
  ctx.imageSmoothingEnabled = false;
  elElevCanvas.width = Math.max(160, Math.floor(W / 3));
  elElevCanvas.height = Math.max(120, Math.floor(H / 3));
  ectx.imageSmoothingEnabled = false;
}
window.addEventListener('resize', resize);
resize();

function isFullscreen() {
  return !!(document.fullscreenElement || document.webkitFullscreenElement);
}

async function enterLandscapeFullscreen() {
  try {
    if (!isFullscreen()) {
      const d = document.documentElement;
      if (d.requestFullscreen) await d.requestFullscreen({ navigationUI: 'hide' });
      else if (d.webkitRequestFullscreen) await d.webkitRequestFullscreen();
    }
    if (screen.orientation?.lock) await screen.orientation.lock('landscape');
  } catch (e) {}
  setTimeout(resize, 120);
}

window.addEventListener('pointerdown', () => {
  if (!autoFullscreenDone && isMobileViewport()) {
    autoFullscreenDone = true;
    enterLandscapeFullscreen();
  }
}, { passive: true });
document.getElementById('btn-touch-fs').addEventListener('pointerdown', (e) => {
  e.preventDefault();
  if (isFullscreen()) document.exitFullscreen?.();
  else enterLandscapeFullscreen();
});
document.getElementById('btn-fs-landscape').addEventListener('click', () => { enterLandscapeFullscreen(); dismissRotateHint = true; resize(); });
document.getElementById('btn-rotate-dismiss').addEventListener('click', () => { dismissRotateHint = true; resize(); });
const joy = { active: false, pointerId: null, startX: 0, startY: 0, nx: 0, ny: 0 };
const elTouch = document.getElementById('touch-controls');
const elJoyZone = document.getElementById('joystick-zone');
const elJoyBase = document.getElementById('joystick-base');
const elJoyKnob = document.getElementById('joystick-knob');
const elBtnDash = document.getElementById('btn-dash');
const elBtnSkill = document.getElementById('btn-touch-skill');
const elBtnStealth = document.getElementById('btn-touch-stealth');

function updateTouch() {
  const show = gameState.mode === 'playing' && !showMapOverlay && gameState.meta.settings.controlMode === 'phone';
  elTouch.classList.toggle('hidden', !show);
  if (!show) {
    joy.active = false;
    elJoyBase.classList.add('hidden');
    elJoyKnob.style.transform = '';
  }
}

let screens;

function setMode(mode) {
  gameState.mode = mode;
  const inHub = ['menu', 'char', 'settings', 'records', 'upgrades', 'summary', 'stash'].includes(mode);
  elElevCanvas.style.display = inHub ? 'block' : 'none';
  elMenuVignette.style.display = inHub ? 'block' : 'none';
  screens.syncModeScreens(mode, inHub);
  if (inHub) showMapOverlay = false;
  updateTouch();
  audio.setContext(
    mode === 'playing' || mode === 'paused' || mode === 'levelup' || mode === 'roulette' ? 'battle' : 'menu',
    mode === 'paused' || mode === 'levelup' || mode === 'roulette',
  );
}

function updateDashButton() {
  const run = gameState.run;
  if (!run) { elBtnDash.disabled = true; elBtnDash.style.setProperty('--cd', 0); return; }
  const p = run.player;
  const maxCd = Math.max(0.05, p.dashCooldownMax * getGearMods(p).dashCdMult);
  elBtnDash.style.setProperty('--cd', Math.max(0, Math.min(1, p.dashCooldown / maxCd)));
  elBtnDash.disabled = p.dashCooldown > 0 || p.dashActive > 0;
}

function refreshHUD() {
  const run = gameState.run;
  if (!run) return;
  screens.updateHUD(getNoiseStage(run.noise, screens.t), updateDashButton);
}

function startRun() {
  const run = createRunState(gameState);
  gameState.run = run;
  elBtnStealth.classList.remove('active-mode');
  showMapOverlay = false;
  document.getElementById('seedval').textContent = run.seed;
  screens.setMenuMessage('');
  refreshHUD();
  setMode('playing');
}

function endRun(reason, openSummary) {
  const run = gameState.run;
  if (run) {
    gameState.meta.currency += run.coins;
    gameState.meta.totalCoinsEarned += run.coins;
    gameState.meta.totalKills += run.player.kills;
    gameState.meta.totalBosses += run.bossesKilled;
    gameState.meta.runsPlayed++;
    gameState.meta.bestTime = Math.max(gameState.meta.bestTime, Math.floor(run.time));
    gameState.meta.bestLevel = Math.max(gameState.meta.bestLevel, run.player.level);
    saveMeta(gameState.meta);
    gameState.lastSummary = {
      reason: reason || screens.t('summary_title'),
      time: run.time,
      level: run.player.level,
      kills: run.player.kills,
      bosses: run.bossesKilled,
      coins: run.coins,
      mapName: screens.loc(run.mapCfg.name),
    };
  }
  gameState.run = null;
  screens.resetRouletteState();
  screens.updateMenuMeta();
  if (openSummary && gameState.lastSummary) {
    screens.renderSummaryScreen();
    setMode('summary');
  } else {
    screens.setMenuMessage(reason || '');
    setMode('menu');
  }
}

const transition = { active: false, phase: 'idle', t: 0 };
function beginStartTransition() {
  if (gameState.meta.settings.controlMode === 'phone') enterLandscapeFullscreen();
  if (transition.active) return;
  audio.playFX('click');
  transition.active = true;
  transition.phase = 'fadeout';
  transition.t = 0;
  elTransitionFade.classList.add('active');
  elTransitionLabel.textContent = '';
}

function updateTransition(dt) {
  if (!transition.active) return;
  transition.t += dt;
  if (transition.phase === 'fadeout') {
    const p = Math.min(1, transition.t / 0.65);
    elTransitionFade.style.opacity = String(p);
    audio.setFadeMultiplier(1 - p);
    if (p >= 1) { transition.phase = 'hold'; transition.t = 0; elTransitionLabel.textContent = screens.t('descend'); }
  } else if (transition.phase === 'hold') {
    if (transition.t >= 0.45) { startRun(); transition.phase = 'fadein'; transition.t = 0; elTransitionLabel.textContent = ''; }
  } else {
    const p = Math.min(1, transition.t / 0.55);
    elTransitionFade.style.opacity = String(1 - p);
    audio.setFadeMultiplier(p);
    if (p >= 1) {
      elTransitionFade.style.opacity = '0';
      elTransitionFade.classList.remove('active');
      audio.setFadeMultiplier(1);
      transition.active = false;
      transition.phase = 'idle';
    }
  }
}

function useSmoke() {
  const run = gameState.run;
  if (!run || gameState.mode !== 'playing' || run.player.smokes <= 0) return;
  run.player.smokes--;
  run.smokes.push({ x: run.player.x, y: run.player.y, radius: CONFIG.smokeRadius, life: CONFIG.smokeLife, maxLife: CONFIG.smokeLife });
  run.noise = Math.max(0, run.noise - 18);
  audio.playFX('smoke');
  refreshHUD();
}

function useDecoy() {
  const run = gameState.run;
  if (!run || gameState.mode !== 'playing' || run.player.decoys <= 0) return;
  const p = run.player;
  p.decoys--;
  run.decoys.push({
    x: Math.max(40, Math.min(CONFIG.worldW - 40, p.x + p.aimDir.x * 150)),
    y: Math.max(40, Math.min(CONFIG.worldH - 40, p.y + p.aimDir.y * 150)),
    life: CONFIG.decoyLife,
    maxLife: CONFIG.decoyLife,
  });
  audio.playFX('decoy');
  refreshHUD();
}

function triggerDash() {
  const run = gameState.run;
  if (!run || gameState.mode !== 'playing') return;
  const p = run.player;
  if (p.dashCooldown > 0 || p.dashActive > 0) return;
  p.dashActive = CONFIG.dashDuration;
  p.dashCooldown = p.dashCooldownMax * getGearMods(p).dashCdMult;
  p.invulnTimer = CONFIG.dashInvuln;
  p.dashDir = { ...p.aimDir };
  audio.playFX('dash');
}

elJoyZone.addEventListener('pointerdown', (e) => {
  if (gameState.mode !== 'playing' || showMapOverlay || joy.active) return;
  e.preventDefault();
  joy.active = true;
  joy.pointerId = e.pointerId;
  joy.startX = e.clientX;
  joy.startY = e.clientY;
  elJoyBase.style.left = `${e.clientX}px`;
  elJoyBase.style.top = `${e.clientY}px`;
  elJoyBase.classList.remove('hidden');
});
elJoyZone.addEventListener('pointermove', (e) => {
  if (!joy.active || e.pointerId !== joy.pointerId) return;
  const dx = e.clientX - joy.startX;
  const dy = e.clientY - joy.startY;
  const d = Math.hypot(dx, dy);
  const r = CONFIG.joystickMaxRadius;
  const nx = d > r ? dx / d * r : dx;
  const ny = d > r ? dy / d * r : dy;
  elJoyKnob.style.transform = `translate(${nx}px,${ny}px)`;
  joy.nx = nx / r;
  joy.ny = ny / r;
});
const endJoy = (e) => {
  if (joy.active && e.pointerId === joy.pointerId) {
    joy.active = false;
    joy.pointerId = null;
    joy.nx = joy.ny = 0;
    elJoyBase.classList.add('hidden');
    elJoyKnob.style.transform = '';
  }
};
elJoyZone.addEventListener('pointerup', endJoy);
elJoyZone.addEventListener('pointercancel', endJoy);

document.getElementById('btn-touch-smoke').addEventListener('pointerdown', (e) => { e.preventDefault(); useSmoke(); });
document.getElementById('btn-touch-decoy').addEventListener('pointerdown', (e) => { e.preventDefault(); useDecoy(); });
elBtnStealth.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  if (gameState.run) {
    gameState.run.player.stealthMode = !gameState.run.player.stealthMode;
    elBtnStealth.classList.toggle('active-mode', gameState.run.player.stealthMode);
  }
});
elBtnDash.addEventListener('pointerdown', (e) => { e.preventDefault(); triggerDash(); });
elBtnSkill.addEventListener('pointerdown', (e) => { e.preventDefault(); triggerActiveSkill(gameState, audio, refreshHUD); });
document.getElementById('btn-touch-pause').addEventListener('pointerdown', (e) => { e.preventDefault(); if (gameState.mode === 'playing') setMode('paused'); });
document.getElementById('btn-touch-map').addEventListener('pointerdown', (e) => { e.preventDefault(); if (gameState.mode === 'playing') { showMapOverlay = !showMapOverlay; updateTouch(); } });
canvas.addEventListener('pointerdown', () => { if (showMapOverlay) { showMapOverlay = false; updateTouch(); } });

const keys = Object.create(null);
window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  const was = !!keys[k];
  keys[k] = true;
  if (k === 'escape') {
    if (showMapOverlay) { showMapOverlay = false; updateTouch(); return; }
    if (gameState.mode === 'playing') setMode('paused');
    else if (gameState.mode === 'paused') setMode('playing');
    else if (['upgrades', 'char', 'settings', 'records', 'summary', 'stash'].includes(gameState.mode)) setMode('menu');
  }
  if (k === 'p' && (gameState.mode === 'playing' || gameState.mode === 'paused')) setMode(gameState.mode === 'playing' ? 'paused' : 'playing');
  if ((k === 'm' || k === 'tab') && gameState.mode === 'playing') { e.preventDefault(); showMapOverlay = !showMapOverlay; updateTouch(); }
  if (!was && gameState.mode === 'playing' && !showMapOverlay) {
    if (k === 'c' || k === 'с') { gameState.run.player.stealthMode = !gameState.run.player.stealthMode; elBtnStealth.classList.toggle('active-mode', gameState.run.player.stealthMode); }
    if (k === 'f' || k === 'а') gameState.run.player.holdFire = !gameState.run.player.holdFire;
    if (k === 'q' || k === 'й') useSmoke();
    if (k === 'e' || k === 'у') useDecoy();
    if (k === 'shift') triggerDash();
    if (k === ' ') { e.preventDefault(); triggerActiveSkill(gameState, audio, refreshHUD); }
  }
});
window.addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });

screens = createScreenController({
  gameState,
  audio,
  setMode,
  onStartRun: beginStartTransition,
  onEndRun: endRun,
  onUpdateTouch: updateTouch,
});
screens.bindEvents(() => {
  const prev = { ...gameState.meta.settings };
  removeMetaSave();
  gameState.meta = defaultMeta();
  gameState.meta.settings = prev;
});
function update(dt) {
  previewTime += dt;
  updateTransition(dt);
  const run = gameState.run;
  if (!run || gameState.mode !== 'playing' || showMapOverlay || transition.active) return;

  run.time += dt;
  const p = run.player;
  const st = getNoiseStage(run.noise, screens.t);
  const gm = getGearMods(p);

  for (const k of ['hurtTimer', 'invulnTimer', 'dashCooldown', 'activeCooldown', 'shootTimer']) if (p[k] > 0) p[k] -= dt;
  if (p.charId === 'tape') gainResource(p, dt * 3.5);
  run.smokes = run.smokes.filter((s) => (s.life -= dt) > 0);
  run.decoys = run.decoys.filter((d) => (d.life -= dt) > 0);
  run.effects = run.effects.filter((ef) => {
    ef.life -= dt;
    if (ef.type === 'ring') ef.radius = ef.maxRadius * (1 - Math.max(0, ef.life / ef.maxLife));
    return ef.life > 0;
  });

  let mx = (keys['d'] || keys['в'] || keys['arrowright'] ? 1 : 0) - (keys['a'] || keys['ф'] || keys['arrowleft'] ? 1 : 0) + (joy.active ? joy.nx : 0);
  let my = (keys['s'] || keys['ы'] || keys['arrowdown'] ? 1 : 0) - (keys['w'] || keys['ц'] || keys['arrowup'] ? 1 : 0) + (joy.active ? joy.ny : 0);
  const mLen = Math.hypot(mx, my);
  const moving = mLen > 0.08;
  if (moving) {
    mx /= mLen;
    my /= mLen;
    if (Math.abs(mx) > 0.05) p.facing = mx >= 0 ? 1 : -1;
    p.bob += dt * 10;
    if (p.charId === 'rush') gainResource(p, dt * 14);
  }
  if (p.dashActive > 0) {
    p.dashActive -= dt;
    p.x += p.dashDir.x * p.speed * CONFIG.dashSpeedMult * dt;
    p.y += p.dashDir.y * p.speed * CONFIG.dashSpeedMult * dt;
  } else if (moving) {
    p.x += mx * p.speed * gm.speedMult * (p.stealthMode ? CONFIG.playerStealthSpeedMult : 1) * dt;
    p.y += my * p.speed * gm.speedMult * (p.stealthMode ? CONFIG.playerStealthSpeedMult : 1) * dt;
  }
  p.x = Math.max(p.radius, Math.min(CONFIG.worldW - p.radius, p.x));
  p.y = Math.max(p.radius, Math.min(CONFIG.worldH - p.radius, p.y));
  for (const o of run.obstacles) resolveCircleAABB(p, o);

  const nearest = findNearestTarget(run, p.x, p.y, 440);
  if (nearest) {
    const d = Math.hypot(nearest.x - p.x, nearest.y - p.y) || 1;
    p.aimDir = { x: (nearest.x - p.x) / d, y: (nearest.y - p.y) / d };
  } else if (moving) {
    p.aimDir = { x: mx, y: my };
  }

  run.noiseQuietTimer += dt;
  if (run.noiseQuietTimer >= CONFIG.noiseQuietSecForDecay) run.noise = Math.max(0, run.noise - CONFIG.noiseDecayRate * dt);

  if (p.shootTimer <= 0 && (p.holdFire || (nearest && Math.hypot(nearest.x - p.x, nearest.y - p.y) <= (p.stealthMode ? 135 : CONFIG.sprayBaseRange + 95)))) {
    p.shootTimer = Math.max(0.11, CONFIG.sprayBaseRate - (p.modules.spray.lvl - 1) * 0.03) / (p.rateMult * gm.rateMult);
    const crit = run.rngCombat() < Math.min(0.9, p.critChance + gm.critAdd);
    const dmg = CONFIG.sprayBaseDmg * (1 + (p.modules.spray.lvl - 1) * 0.22 + (p.modules.spray.evo ? 0.35 : 0)) * p.dmgMult * gm.dmgMult * (crit ? 2 : 1);
    const baseAng = Math.atan2(p.aimDir.y, p.aimDir.x);
    const offsets = p.modules.spray.evo ? [-0.22, 0, 0.22] : [0];
    for (const off of offsets) {
      const ang = baseAng + off;
      pushBounded(run.playerProjectiles, {
        x: p.x + Math.cos(ang) * 26,
        y: p.y + Math.sin(ang) * 26,
        vx: Math.cos(ang) * CONFIG.sprayBaseSpeed,
        vy: Math.sin(ang) * CONFIG.sprayBaseSpeed,
        life: CONFIG.sprayBaseRange / CONFIG.sprayBaseSpeed,
        damage: dmg,
        color: crit ? '#d8d0ba' : CONFIG.sprayColors[p.modules.spray.lvl - 1] || '#a87b3e',
      }, CONFIG.maxProjectiles);
    }
    audio.playFX('shoot');
    run.noise = Math.min(100, run.noise + (p.stealthMode ? 0.8 : 2.1) * gm.noiseMult);
    run.noiseQuietTimer = 0;
  }

  p.synergy.pressure = (p.modules.subwave.lvl > 0 ? 1 : 0) + (p.modules.chain.lvl > 0 ? 1 : 0) + (p.modules.acid.lvl > 0 ? 1 : 0);
  if (p.modules.subwave.lvl > 0) {
    run.subwaveCd = (run.subwaveCd || 0) - dt;
    if (run.subwaveCd <= 0) {
      run.subwaveCd = Math.max(1.4, 3.2 - p.modules.subwave.lvl * 0.3);
      const R = (140 + p.modules.subwave.lvl * 18) * p.areaMult;
      const R2 = R * R;
      const dmg = (14 + p.modules.subwave.lvl * 6) * p.dmgMult * gm.dmgMult;
      for (const e of run.enemies) if (e.hp > 0 && (e.x - p.x) ** 2 + (e.y - p.y) ** 2 < R2) { e.hp -= dmg; e.hurtTimer = 0.1; e.slowed = 1.2; }
      if (run.boss && run.boss.hp > 0 && (run.boss.x - p.x) ** 2 + (run.boss.y - p.y) ** 2 < R2) { run.boss.hp -= dmg; run.boss.hurtTimer = 0.1; }
      pushBounded(run.effects, { type: 'ring', x: p.x, y: p.y, radius: 10, maxRadius: R, life: 0.32, maxLife: 0.32, color: '#6eb59e' }, CONFIG.maxEffects);
    }
  }
  if (p.modules.chain.lvl > 0) {
    run.chainCd = (run.chainCd || 0) - dt;
    if (run.chainCd <= 0 && nearest) {
      run.chainCd = Math.max(1.0, 2.4 - p.modules.chain.lvl * 0.25);
      let curr = nearest;
      let bounces = 2 + p.modules.chain.lvl;
      const hitSet = new Set();
      while (curr && bounces-- > 0) {
        hitSet.add(curr);
        curr.hp -= (12 + p.modules.chain.lvl * 5) * p.dmgMult * gm.dmgMult;
        curr.hurtTimer = 0.12;
        let next = null;
        let bestD2 = 160 * 160;
        for (const e of run.enemies) {
          if (e.hp > 0 && !hitSet.has(e)) {
            const d2 = (e.x - curr.x) ** 2 + (e.y - curr.y) ** 2;
            if (d2 < bestD2) { bestD2 = d2; next = e; }
          }
        }
        curr = next;
      }
    }
  }
  if (p.modules.acid.lvl > 0) {
    run.acidCd = (run.acidCd || 0) - dt;
    if (run.acidCd <= 0) {
      run.acidCd = Math.max(1.8, 3.8 - p.modules.acid.lvl * 0.35);
      const ax = nearest ? nearest.x : p.x + p.aimDir.x * 70;
      const ay = nearest ? nearest.y : p.y + p.aimDir.y * 70;
      pushBounded(run.acidPools, { x: ax, y: ay, radius: 36 + p.modules.acid.lvl * 6, life: 4.0, maxLife: 4.0, dps: (10 + p.modules.acid.lvl * 4) * p.dmgMult * gm.dmgMult }, CONFIG.maxAcidPools);
    }
  }
  for (let i = run.acidPools.length - 1; i >= 0; i--) {
    const ap = run.acidPools[i];
    ap.life -= dt;
    if (ap.life <= 0) { run.acidPools.splice(i, 1); continue; }
    const r2 = ap.radius * ap.radius;
    for (const e of run.enemies) if (e.hp > 0 && (e.x - ap.x) ** 2 + (e.y - ap.y) ** 2 <= r2) e.hp -= ap.dps * dt;
    if (run.boss && run.boss.hp > 0 && (run.boss.x - ap.x) ** 2 + (run.boss.y - ap.y) ** 2 <= r2) run.boss.hp -= ap.dps * dt;
  }

  run.spawnTimer -= dt;
  if (run.spawnTimer <= 0) {
    run.spawnTimer = Math.max(0.16, CONFIG.spawnBaseInterval / st.spawnMult);
    spawnEnemy(run, run.rngWaves() < 0.12, visualRng, screens.t);
  }

  const grid = buildEnemyGrid(run.enemies, run.boss);
  for (let i = run.playerProjectiles.length - 1; i >= 0; i--) {
    const pr = run.playerProjectiles[i];
    pr.x += pr.vx * dt;
    pr.y += pr.vy * dt;
    pr.life -= dt;
    let hit = pr.life <= 0;
    if (!hit) {
      forEachEnemyNear(grid, pr.x, pr.y, 28, (e) => {
        if (e.hp > 0 && (e.x - pr.x) ** 2 + (e.y - pr.y) ** 2 <= (e.radius + 10) ** 2) {
          e.hp -= pr.damage;
          e.hurtTimer = 0.09;
          if (p.charId === 'sub') gainResource(p, pr.damage * 0.55);
          pushBounded(run.splats, { x: pr.x, y: pr.y, color: pr.color, life: CONFIG.splatLife }, CONFIG.maxSplats);
          hit = true;
          return true;
        }
      });
    }
    if (hit) {
      const last = run.playerProjectiles.length - 1;
      if (i !== last) run.playerProjectiles[i] = run.playerProjectiles[last];
      run.playerProjectiles.pop();
    }
  }

  for (let i = run.enemyProjectiles.length - 1; i >= 0; i--) {
    const ep = run.enemyProjectiles[i];
    ep.x += ep.vx * dt;
    ep.y += ep.vy * dt;
    ep.life -= dt;
    if (ep.life <= 0) { run.enemyProjectiles.splice(i, 1); continue; }
    if ((ep.x - p.x) ** 2 + (ep.y - p.y) ** 2 <= (p.radius + 6) ** 2) {
      damagePlayer(p, ep.damage, audio);
      run.enemyProjectiles.splice(i, 1);
    }
  }

  const decoy = run.decoys[run.decoys.length - 1];
  for (let i = run.enemies.length - 1; i >= 0; i--) {
    const e = run.enemies[i];
    if (e.hp <= 0) {
      p.kills++;
      p.xp += e.xp * st.lootMult;
      if (p.charId === 'tag') gainResource(p, 10);
      while (p.xp >= p.xpNext) { p.xp -= p.xpNext; p.level++; p.xpNext = Math.round(p.xpNext * 1.28 + 12); run.pendingLevelUps++; }
      if (run.rngCombat() < e.coinChance) pushBounded(run.pickups, { x: e.x, y: e.y, kind: 'coin', value: e.coinVal, bob: 0, magnetized: false }, CONFIG.maxPickups);
      run.enemies.splice(i, 1);
      continue;
    }
    if (e.hurtTimer > 0) e.hurtTimer -= dt;
    if (e.slowed > 0) e.slowed -= dt;
    e.wobble += dt * 4;
    const tx = decoy && Math.hypot(decoy.x - e.x, decoy.y - e.y) <= CONFIG.decoyPullRadius ? decoy.x : p.x;
    const ty = decoy && Math.hypot(decoy.x - e.x, decoy.y - e.y) <= CONFIG.decoyPullRadius ? decoy.y : p.y;
    const d = Math.hypot(tx - e.x, ty - e.y) || 1;
    e.x += (tx - e.x) / d * e.speed * (e.slowed > 0 ? CONFIG.splatSlow : 1) * dt;
    e.y += (ty - e.y) / d * e.speed * (e.slowed > 0 ? CONFIG.splatSlow : 1) * dt;
    for (const o of run.obstacles) resolveCircleAABB(e, o);
    if (Math.hypot(p.x - e.x, p.y - e.y) < p.radius + e.radius) damagePlayer(p, e.dmg, audio);
  }

  for (let i = run.pickups.length - 1; i >= 0; i--) {
    const pk = run.pickups[i];
    pk.bob += dt * 5;
    const dx = p.x - pk.x;
    const dy = p.y - pk.y;
    const d2 = dx * dx + dy * dy;
    const magR = p.magnetRadius * gm.magnetMult;
    if (d2 < magR * magR) { const d = Math.sqrt(d2) || 1; pk.x += dx / d * 420 * dt; pk.y += dy / d * 420 * dt; }
    if (d2 <= (p.radius + 10) ** 2) {
      run.coins += Math.round(pk.value * p.coinMult * gm.coinMult * st.lootMult);
      if (p.charId === 'tape') gainResource(p, 16);
      audio.playFX('pickup');
      run.pickups.splice(i, 1);
    }
  }

  updateBoss(run, dt, audio, () => screens.openBossRouletteModal());
  if (run.pendingLevelUps > 0 && gameState.mode === 'playing' && !run.pendingBossRoulette) screens.openLevelUpModal(refreshHUD);
  if (p.hp <= 0) {
    const mapCfg = MAPS[gameState.meta.settings.selectedMap] || MAPS.collector;
    endRun(`${screens.t('breakdown_reason')} ${screens.loc(mapCfg.name)}`, true);
    return;
  }
  run.camera.x += (p.x - run.camera.x) * Math.min(1, dt * 8);
  run.camera.y += (p.y - run.camera.y) * Math.min(1, dt * 8);
  if ((run.hudTimer += dt) >= 0.08) { run.hudTimer = 0; refreshHUD(); }
}

let lastTime = performance.now();
function loop(now) {
  const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
  lastTime = now;
  update(dt);
  if (['menu', 'char', 'settings', 'records', 'upgrades', 'summary', 'stash'].includes(gameState.mode)) {
    renderElevatorBackground(ectx, elElevCanvas.width, elElevCanvas.height, dt, previewTime);
  } else {
    renderWorld(ctx, W, H, gameState, showMapOverlay);
  }
  requestAnimationFrame(loop);
}

screens.applyLanguage();
screens.renderControlToggle();
screens.updateMenuMeta();
setMode('menu');
requestAnimationFrame(loop);
