import { CHARACTERS, CONFIG, GEAR_SLOTS, MAPS } from '../data/catalog.js';
import { getGearMods, mulberry32 } from '../core/storage.js';

export const GRID_CELL = 96;

export function pushBounded(arr, item, maxLen) {
  if (arr.length >= maxLen) arr[0] = item;
  else arr.push(item);
}

export function buildEnemyGrid(enemies, boss) {
  const grid = new Map();
  const add = (e) => {
    const k = `${(e.x / GRID_CELL) | 0},${(e.y / GRID_CELL) | 0}`;
    let a = grid.get(k);
    if (!a) {
      a = [];
      grid.set(k, a);
    }
    a.push(e);
  };
  for (const e of enemies) if (e.hp > 0) add(e);
  if (boss && boss.hp > 0) add(boss);
  return grid;
}

export function forEachEnemyNear(grid, x, y, r, fn) {
  for (let cy = ((y - r) / GRID_CELL) | 0; cy <= ((y + r) / GRID_CELL) | 0; cy++) {
    for (let cx = ((x - r) / GRID_CELL) | 0; cx <= ((x + r) / GRID_CELL) | 0; cx++) {
      const a = grid.get(`${cx},${cy}`);
      if (a) for (const e of a) if (fn(e) === true) return;
    }
  }
}

export function getNoiseStage(n, t) {
  if (n < 25) return { id: 'quiet',  label: t('noise_quiet'),  color: '#7d7052', spawnMult: 1.00, lootMult: 1.00 };
  if (n < 55) return { id: 'rustle', label: t('noise_rustle'), color: '#a87b3e', spawnMult: 1.18, lootMult: 1.18 };
  if (n < 85) return { id: 'roar',   label: t('noise_roar'),   color: '#b85a28', spawnMult: 1.35, lootMult: 1.40 };
  return { id: 'riot', label: t('noise_riot'), color: '#9c362a', spawnMult: 1.55, lootMult: 1.80 };
}

export function generateObstacles(rng, count, layout = 'pillars') {
  const obs = [];
  const cx = CONFIG.worldW / 2;
  const cy = CONFIG.worldH / 2;
  const safe = CONFIG.obstacleStartSafe;
  for (let a = 0; obs.length < count && a < 800; a++) {
    const k = rng();
    let w = 50;
    let h = 50;
    if (layout === 'pipes') {
      w = k < 0.55 ? 160 : 46;
      h = k < 0.55 ? 26 : 120;
    } else if (layout === 'lanes') {
      w = k < 0.7 ? 38 : 96;
      h = k < 0.7 ? 38 : 28;
    } else {
      w = k < 0.35 ? 50 : k < 0.6 ? 40 : k < 0.82 ? 120 : 80;
      h = k < 0.35 ? 50 : k < 0.6 ? 60 : k < 0.82 ? 24 : 46;
    }
    const x = 90 + rng() * (CONFIG.worldW - 180 - w);
    const y = 90 + rng() * (CONFIG.worldH - 180 - h);
    if (x + w > cx - safe && x < cx + safe && y + h > cy - safe && y < cy + safe) continue;
    if (obs.some((o) => x < o.x + o.w + 48 && x + w + 48 > o.x && y < o.y + o.h + 48 && y + h + 48 > o.y)) continue;
    obs.push({ x, y, w, h, kind: layout });
  }
  return obs;
}

export function resolveCircleAABB(ent, o) {
  const cx = Math.max(o.x, Math.min(ent.x, o.x + o.w));
  const cy = Math.max(o.y, Math.min(ent.y, o.y + o.h));
  const dx = ent.x - cx;
  const dy = ent.y - cy;
  const d2 = dx * dx + dy * dy;
  const r = ent.radius;
  if (d2 >= r * r) return;
  if (d2 > 1e-4) {
    const d = Math.sqrt(d2);
    ent.x += (dx / d) * (r - d);
    ent.y += (dy / d) * (r - d);
  }
}

export function createPlayer(gameState, mapCfg) {
  const u = gameState.meta.upgrades;
  const ch = CHARACTERS[gameState.meta.settings.selectedChar] || CHARACTERS.sub;
  const gear = {};
  let bonusCons = 0;
  for (const sl of GEAR_SLOTS) {
    const uid = gameState.meta.stash.equipped[sl.id];
    const inst = uid ? (gameState.meta.stash.inventory.find((x) => x.uid === uid) || null) : null;
    gear[sl.id] = inst;
    if (inst?.grantCons) bonusCons += inst.grantCons;
  }
  const p = {
    x: CONFIG.worldW / 2,
    y: CONFIG.worldH / 2,
    hp: 100,
    maxHp: 100,
    speed: CONFIG.playerSpeed * (1 + u.speed * 0.07) * ch.stats.speedMult * Math.max(0.75, 1 - u.hp * 0.025 - u.armor * 0.02),
    radius: CONFIG.playerRadius,
    dmgMult: (1 + u.paint * 0.12) * ch.stats.dmgMult * Math.max(0.70, 1 - u.dash * 0.02 - u.coin * 0.025),
    rateMult: ch.stats.fireRateMult * Math.max(0.75, 1 - u.crit * 0.025),
    areaMult: 1.0,
    critChance: Math.min(0.55, u.crit * 0.05),
    critMult: 2.0,
    regenPerSec: 0,
    damageReduction: Math.min(0.45, u.armor * 0.05) - u.magnet * 0.02,
    coinMult: (1 + u.coin * 0.10) * mapCfg.coinMult,
    magnetRadius: 88 + u.magnet * 26,
    dashCooldownMax: CONFIG.dashCooldown * Math.max(0.45, 1 - 0.09 * u.dash),
    stealthMode: false,
    holdFire: false,
    facing: 1,
    aimDir: { x: 1, y: 0 },
    bob: 0,
    shootTimer: 0,
    hurtTimer: 0,
    invulnTimer: 0,
    shieldTimer: 0,
    dashActive: 0,
    dashCooldown: 0,
    dashDir: { x: 1, y: 0 },
    kills: 0,
    level: 1,
    xp: 0,
    xpNext: CONFIG.xpBaseNext || 38,
    charId: ch.id,
    resource: 20,
    resourceMax: ch.resource.max,
    activeCooldown: 0,
    smokes: 2 + bonusCons,
    decoys: 2 + bonusCons,
    perks: Object.create(null),
    modules: {
      spray:   { lvl: 1, max: 5, evo: false, name: { ru: 'Баллончик', en: 'Spray Can' } },
      subwave: { lvl: 0, max: 5, evo: false, name: { ru: 'Бас-волна', en: 'Sub Wave' } },
      chain:   { lvl: 0, max: 5, evo: false, name: { ru: 'Трос-разряд', en: 'Arc Cable' } },
      acid:    { lvl: 0, max: 5, evo: false, name: { ru: 'Кислот-лужа', en: 'Acid Pool' } },
    },
    synergy: { pressure: 0 },
    gear,
  };
  const gm = getGearMods(p);
  p.maxHp = Math.max(40, (CONFIG.playerBaseHP + u.hp * 22) * ch.stats.hpMult * gm.hpMult * Math.max(0.65, 1 - u.paint * 0.03));
  p.hp = p.maxHp;
  return p;
}
export function gainResource(p, amt) {
  const mult = (getGearMods(p).resMult || 1) * (p.charId === 'sub' && p.perks.sub_gain ? 1.35 : 1);
  p.resource = Math.min(p.resourceMax, Math.max(0, p.resource + amt * mult));
}

export function damagePlayer(p, amt, audio) {
  if (p.invulnTimer > 0 || p.hurtTimer > 0) return;
  const shieldMult = p.shieldTimer > 0 ? 0.35 : 1;
  const perkArm = p.perks.rust_plate ? 0.12 : 0;
  const arm = Math.max(-0.3, Math.min(0.75, p.damageReduction + getGearMods(p).armorAdd + perkArm));
  p.hp -= amt * (1 - arm) * shieldMult;
  p.hurtTimer = 0.45;
  p.invulnTimer = Math.max(p.invulnTimer, 0.28);
  if (p.charId === 'rust') gainResource(p, 16);
  audio.playFX('hurt');
}

export function findNearestTarget(run, x, y, maxDist) {
  let best = null;
  let bestD2 = maxDist * maxDist;
  for (const e of run.enemies) {
    if (e.hp <= 0) continue;
    const d2 = (e.x - x) ** 2 + (e.y - y) ** 2;
    if (d2 < bestD2) { bestD2 = d2; best = e; }
  }
  if (run.boss && run.boss.hp > 0) {
    const d2 = (run.boss.x - x) ** 2 + (run.boss.y - y) ** 2;
    if (d2 < bestD2) best = run.boss;
  }
  return best;
}

export function spawnEnemy(run, elite, visualRng, t) {
  if (run.enemies.length >= CONFIG.maxEnemies) return;
  const rng = run.rngWaves;
  const st = getNoiseStage(run.noise, t);
  const mc = run.mapCfg;
  const r = rng();
  let cls = 'runner';
  if (mc.id === 'boiler') {
    cls = r < 0.42 ? 'bruiser' : r < 0.68 ? 'spitter' : r < 0.86 ? 'screamer' : 'runner';
  } else if (mc.id === 'tunnel') {
    cls = r < 0.45 ? 'runner' : r < 0.72 ? 'screamer' : r < 0.90 ? 'spitter' : 'bruiser';
  } else {
    cls = (st.id === 'riot' || st.id === 'roar')
      ? (r < 0.2 ? 'screamer' : r < 0.44 ? 'spitter' : r < 0.72 ? 'bruiser' : 'runner')
      : (run.time > 20 && r < 0.25 ? 'spitter' : run.time > 12 && r < 0.5 ? 'bruiser' : 'runner');
  }
  const s = CONFIG.enemyStats[cls];
  const ang = rng() * Math.PI * 2;
  const dist = CONFIG.spawnRingInner + rng() * (CONFIG.spawnRingOuter - CONFIG.spawnRingInner);
  const hp = s.hp * (0.92 + rng() * 0.32) * Math.pow(1.24, run.time / 60) * (elite ? 2.25 : 1) * mc.hpMult;
  run.enemies.push({
    x: Math.max(30, Math.min(CONFIG.worldW - 30, run.player.x + Math.cos(ang) * dist)),
    y: Math.max(30, Math.min(CONFIG.worldH - 30, run.player.y + Math.sin(ang) * dist)),
    cls, hp, maxHp: hp,
    speed: s.speed * mc.speedMult * (elite ? 1.15 : 1),
    dmg: s.dmg * (elite ? 1.5 : 1),
    xp: Math.round(s.xp * (elite ? 2.25 : 1)),
    coinChance: elite ? 1 : s.coinChance,
    coinVal: s.coinVal * (elite ? 2.5 : 1),
    radius: s.radius * (elite ? 1.25 : 1),
    wobble: visualRng() * 6.28,
    hurtTimer: 0,
    slowed: 0,
  });
}
export function updateBoss(run, dt, audio, onBossDefeated) {
  if (!run.boss && run.time >= run.nextBossTime) {
    const type = run.mapCfg.bossOrder[run.bossCount % run.mapCfg.bossOrder.length];
    const ang = run.rngWaves() * 6.28;
    const hp = CONFIG.bossBaseHP * Math.pow(CONFIG.bossHPGrowth, run.bossCount) * run.mapCfg.hpMult;
    run.boss = {
      type,
      x: Math.max(60, Math.min(CONFIG.worldW - 60, run.player.x + Math.cos(ang) * 560)),
      y: Math.max(60, Math.min(CONFIG.worldH - 60, run.player.y + Math.sin(ang) * 560)),
      hp, maxHp: hp,
      speed: (type === 'under_shadow' ? 78 : type === 'welder_tank' ? 46 : 58) * run.mapCfg.speedMult,
      radius: type === 'welder_tank' ? 34 : 28,
      dmg: type === 'welder_tank' ? 30 : 24,
      coin: CONFIG.bossCoinBase * Math.pow(CONFIG.bossCoinGrowth, run.bossCount) * run.mapCfg.coinMult,
      hurtTimer: 0,
      wobble: 0,
      shootCd: 2.2,
      chargeTimer: 0,
    };
    run.bossCount++;
    run.nextBossTime = run.time + 85;
  }
  const b = run.boss;
  if (!b) return;
  const p = run.player;
  const dx = p.x - b.x;
  const dy = p.y - b.y;
  const d = Math.hypot(dx, dy) || 1;
  if (b.hurtTimer > 0) b.hurtTimer -= dt;
  b.wobble += dt * 3;
  const spdMult = b.chargeTimer > 0 ? 2.5 : 1;
  if (b.chargeTimer > 0) b.chargeTimer -= dt;
  b.x += (dx / d) * b.speed * spdMult * dt;
  b.y += (dy / d) * b.speed * spdMult * dt;
  for (const o of run.obstacles) resolveCircleAABB(b, o);
  if (d < p.radius + b.radius) damagePlayer(p, b.dmg, audio);
  b.shootCd -= dt;
  if (b.shootCd <= 0 && d < 540) {
    if (b.type === 'under_shadow') {
      b.shootCd = 2.6;
      b.chargeTimer = 0.65;
    } else if (b.type === 'welder_tank') {
      b.shootCd = 2.9;
      pushBounded(run.acidPools, { x: b.x, y: b.y, radius: 66, life: 4.5, maxLife: 4.5, dps: 12 }, CONFIG.maxAcidPools);
      for (let i = 0; i < 6; i++) {
        if (run.enemyProjectiles.length >= CONFIG.maxEnemyProjectiles) break;
        const a = Math.atan2(dy, dx) + (i - 2.5) * 0.22;
        run.enemyProjectiles.push({ x: b.x, y: b.y, vx: Math.cos(a) * CONFIG.bossProjectileSpeed, vy: Math.sin(a) * CONFIG.bossProjectileSpeed, life: 2.2, damage: CONFIG.bossProjectileDmg });
      }
    } else {
      b.shootCd = CONFIG.bossSprayCooldown;
      for (let i = 0; i < 8; i++) {
        if (run.enemyProjectiles.length >= CONFIG.maxEnemyProjectiles) break;
        const a = (i / 8) * Math.PI * 2;
        run.enemyProjectiles.push({ x: b.x, y: b.y, vx: Math.cos(a) * CONFIG.bossProjectileSpeed, vy: Math.sin(a) * CONFIG.bossProjectileSpeed, life: 2.4, damage: CONFIG.bossProjectileDmg });
      }
    }
  }
  if (b.hp <= 0) {
    run.coins += Math.round(b.coin * p.coinMult);
    p.kills += 10;
    run.bossesKilled++;
    if (p.charId === 'tag') gainResource(p, 35);
    pushBounded(run.pickups, { x: b.x, y: b.y, kind: 'coin', value: Math.round(b.coin * 0.4), bob: 0, magnetized: false }, CONFIG.maxPickups);
    run.boss = null;
    run.pendingBossRoulette = true;
    onBossDefeated();
  }
}

export function triggerActiveSkill(gameState, audio, updateHUD) {
  const run = gameState.run;
  if (!run || gameState.mode !== 'playing') return;
  const p = run.player;
  const ch = CHARACTERS[p.charId];
  if (!ch || p.activeCooldown > 0 || p.resource < ch.active.cost) return;
  p.resource -= ch.active.cost;
  const cdMult = p.charId === 'sub' && p.perks.sub_cd ? 0.8 : 1;
  p.activeCooldown = ch.active.cooldown * getGearMods(p).skillCdMult * cdMult;
  audio.playFX('skill');

  if (p.charId === 'sub') {
    const R = 260 * p.areaMult;
    const R2 = R * R;
    const dmg = 38 * p.dmgMult * (p.perks.sub_reson ? 1.25 : 1);
    for (const e of run.enemies) if (e.hp > 0 && (e.x - p.x) ** 2 + (e.y - p.y) ** 2 < R2) { e.hp -= dmg; e.hurtTimer = 0.12; e.slowed = 2.4; }
    if (run.boss && (run.boss.x - p.x) ** 2 + (run.boss.y - p.y) ** 2 < R2) { run.boss.hp -= dmg * 1.45; run.boss.hurtTimer = 0.12; }
    pushBounded(run.effects, { type: 'ring', x: p.x, y: p.y, radius: 10, maxRadius: R, life: 0.45, maxLife: 0.45, color: ch.color }, CONFIG.maxEffects);
  } else if (p.charId === 'tag') {
    const R = 220 * p.areaMult;
    const R2 = R * R;
    for (const e of run.enemies) if (e.hp > 0 && (e.x - p.x) ** 2 + (e.y - p.y) ** 2 < R2) { e.hp -= 52 * p.dmgMult; e.hurtTimer = 0.12; pushBounded(run.splats, { x: e.x, y: e.y, color: ch.color, life: CONFIG.splatLife }, CONFIG.maxSplats); }
    if (run.boss && (run.boss.x - p.x) ** 2 + (run.boss.y - p.y) ** 2 < R2) { run.boss.hp -= 75 * p.dmgMult; run.boss.hurtTimer = 0.12; }
    pushBounded(run.effects, { type: 'ring', x: p.x, y: p.y, radius: 10, maxRadius: R, life: 0.35, maxLife: 0.35, color: ch.color }, CONFIG.maxEffects);
  } else if (p.charId === 'rush') {
    p.dashActive = 0.34;
    p.invulnTimer = 0.55;
    p.dashDir = { ...p.aimDir };
    const R2 = 165 ** 2;
    for (const e of run.enemies) if (e.hp > 0 && (e.x - p.x) ** 2 + (e.y - p.y) ** 2 < R2) { e.hp -= 44 * p.dmgMult; e.hurtTimer = 0.12; }
    pushBounded(run.effects, { type: 'ring', x: p.x, y: p.y, radius: 10, maxRadius: 165, life: 0.3, maxLife: 0.3, color: ch.color }, CONFIG.maxEffects);
  } else if (p.charId === 'tape') {
    p.smokes++;
    p.decoys++;
    run.decoys.push({ x: p.x + p.aimDir.x * 110, y: p.y + p.aimDir.y * 110, life: CONFIG.decoyLife, maxLife: CONFIG.decoyLife });
    pushBounded(run.effects, { type: 'ring', x: p.x, y: p.y, radius: 10, maxRadius: 190, life: 0.4, maxLife: 0.4, color: ch.color }, CONFIG.maxEffects);
  } else if (p.charId === 'volt') {
    const R = 290 * p.areaMult;
    const R2 = R * R;
    let hits = 0;
    for (const e of run.enemies) {
      if (e.hp <= 0 || hits >= 7) continue;
      if ((e.x - p.x) ** 2 + (e.y - p.y) ** 2 < R2) {
        e.hp -= 48 * p.dmgMult;
        e.hurtTimer = 0.18;
        e.slowed = 1.6;
        hits++;
      }
    }
    if (run.boss && (run.boss.x - p.x) ** 2 + (run.boss.y - p.y) ** 2 < R2) { run.boss.hp -= 72 * p.dmgMult; run.boss.hurtTimer = 0.18; }
    p.modules.chain.lvl = Math.min(p.modules.chain.max, p.modules.chain.lvl + 0);
    run.chainCd = 0;
    pushBounded(run.effects, { type: 'ring', x: p.x, y: p.y, radius: 10, maxRadius: R, life: 0.32, maxLife: 0.32, color: ch.color }, CONFIG.maxEffects);
  } else if (p.charId === 'rust') {
    const R = 230 * p.areaMult;
    const R2 = R * R;
    p.shieldTimer = 4.0;
    p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.14);
    for (const e of run.enemies) {
      if (e.hp <= 0) continue;
      const dx = e.x - p.x;
      const dy = e.y - p.y;
      const d2 = dx * dx + dy * dy;
      if (d2 < R2) {
        const d = Math.sqrt(d2) || 1;
        e.x += (dx / d) * 95;
        e.y += (dy / d) * 95;
        e.hp -= 36 * p.dmgMult;
        e.hurtTimer = 0.15;
      }
    }
    if (p.perks.rust_thorns) {
      for (const pk of run.pickups) { pk.x += (p.x - pk.x) * 0.65; pk.y += (p.y - pk.y) * 0.65; }
    }
    pushBounded(run.effects, { type: 'ring', x: p.x, y: p.y, radius: 10, maxRadius: R, life: 0.45, maxLife: 0.45, color: ch.color }, CONFIG.maxEffects);
  }
  updateHUD();
}
export function createRunState(gameState) {
  const mapCfg = MAPS[gameState.meta.settings.selectedMap] || MAPS.collector;
  const seed = (Date.now() ^ (Math.random() * 0xffffffff)) >>> 0;
  const player = createPlayer(gameState, mapCfg);
  return {
    seed,
    mapCfg,
    rngWorld: mulberry32(seed ^ 0xA1B2C3D4),
    rngWaves: mulberry32(seed ^ 0x13579BDF),
    rngCombat: mulberry32(seed ^ 0x2468ACE0),
    time: 0,
    coins: 0,
    noise: 0,
    noiseQuietTimer: 0,
    spawnTimer: 0.45,
    nextBossTime: 75,
    bossCount: 0,
    bossesKilled: 0,
    boss: null,
    player,
    obstacles: generateObstacles(mulberry32(seed ^ 0xA1B2C3D4), mapCfg.obstacleCount, mapCfg.layout || 'pillars'),
    enemies: [],
    playerProjectiles: [],
    enemyProjectiles: [],
    splats: [],
    acidPools: [],
    pickups: [],
    effects: [],
    smokes: [],
    decoys: [],
    pendingLevelUps: 0,
    pendingBossRoulette: false,
    hudTimer: 0,
    camera: { x: player.x, y: player.y },
  };
}
