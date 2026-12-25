import { CONFIG, GEAR_CATALOG, GEAR_SLOTS, RARITY_BY_ID, RARITY_DEFS } from '../data/catalog.js';

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function getRarityById(id) {
  return RARITY_BY_ID[id] || RARITY_DEFS[0];
}

export function rollGearInstance(def, rngFn) {
  const r = getRarityById(def.rarityId);
  const rnd = rngFn || Math.random;
  const tRoll = rnd();
  const buffVal = +(r.buffMin + (r.buffMax - r.buffMin) * tRoll).toFixed(3);
  const debuffVal = +(r.debuffMax - (r.debuffMax - r.debuffMin) * tRoll).toFixed(3);
  const mods = {};
  const applyKey = (k, v, isDebuff) => {
    if (k === 'dmg')    mods.dmgMult    = (mods.dmgMult || 1) + (isDebuff ? -v : v);
    if (k === 'hp')     mods.hpMult     = (mods.hpMult || 1) + (isDebuff ? -v : v);
    if (k === 'speed')  mods.speedMult  = (mods.speedMult || 1) + (isDebuff ? -v : v);
    if (k === 'rate')   mods.rateMult   = (mods.rateMult || 1) + (isDebuff ? -v : v);
    if (k === 'crit')   mods.critAdd    = (mods.critAdd || 0) + (isDebuff ? -v : v);
    if (k === 'armor')  mods.armorAdd   = (mods.armorAdd || 0) + (isDebuff ? -v : v);
    if (k === 'noise')  mods.noiseMult  = (mods.noiseMult || 1) + (isDebuff ? v : -v);
    if (k === 'coin')   mods.coinMult   = (mods.coinMult || 1) + (isDebuff ? -v : v);
    if (k === 'magnet') mods.magnetMult = (mods.magnetMult || 1) + (isDebuff ? -v : v);
    if (k === 'dash')   mods.dashCdMult = (mods.dashCdMult || 1) + (isDebuff ? v : -v);
    if (k === 'skill')  mods.skillCdMult= (mods.skillCdMult || 1) + (isDebuff ? v : -v);
    if (k === 'res')    mods.resMult    = (mods.resMult || 1) + (isDebuff ? -v : v);
  };
  applyKey(def.buffKey, buffVal, false);
  applyKey(def.debuffKey, debuffVal, true);
  return {
    uid: `${def.slotId}:${def.id}:${Date.now().toString(36)}${Math.floor(rnd() * 9999).toString(36)}`,
    slotId: def.slotId, rarityId: def.rarityId, itemId: def.id, icon: def.icon, name: def.name,
    buffKey: def.buffKey, buffVal, debuffKey: def.debuffKey, debuffVal, rollPct: Math.round(tRoll * 100),
    price: Math.round(def.basePrice * (0.85 + 0.35 * tRoll)), score: Math.round(def.baseScore + tRoll * 10),
    grantCons: def.grantCons || 0, showTime: !!def.showTime, mods,
  };
}

export function formatStatLabel(key, val, isDebuff, lang = 'ru') {
  const pct = Math.round(Math.abs(val) * 100);
  const map = lang === 'en'
    ? { dmg: 'DMG', hp: 'Max HP', speed: 'Speed', rate: 'Rate', crit: 'Crit', armor: 'Armor', noise: 'Noise', coin: 'Shells', magnet: 'Pickup', dash: 'Dash CD', skill: 'Skill CD', res: 'Meter' }
    : { dmg: 'Урон', hp: 'Макс. HP', speed: 'Скорость', rate: 'Темп', crit: 'Крит', armor: 'Броня', noise: 'Шум', coin: 'Гильзы', magnet: 'Подбор', dash: 'КД рывка', skill: 'КД скилла', res: 'Ресурс' };
  const s = (key === 'noise' || key === 'dash' || key === 'skill') ? (isDebuff ? '+' : '-') : (isDebuff ? '-' : '+');
  return `${map[key] || ''} ${s}${pct}%`;
}

export function defaultMeta() {
  return {
    currency: 120, bestTime: 0, bestLevel: 1, totalKills: 0, totalBosses: 0, totalCoinsEarned: 0, runsPlayed: 0, pity: 0,
    upgrades: { hp: 0, speed: 0, paint: 0, dash: 0, crit: 0, armor: 0, coin: 0, magnet: 0 },
    settings: { controlMode: 'pc', language: 'ru', selectedChar: 'sub', selectedMap: 'collector', musicEnabled: true, musicVolume: 0.55, fxEnabled: true, fxVolume: 0.70 },
    stash: {
      inventory: [
        rollGearInstance(GEAR_CATALOG.common.hat[0], () => 0.45),
        rollGearInstance(GEAR_CATALOG.common.jacket[0], () => 0.50),
      ],
      equipped: { hat: null, jacket: null, pendant: null, watch: null, pants: null, sneakers: null },
    },
  };
}

export function loadMeta() {
  try {
    const raw = localStorage.getItem(CONFIG.saveKey) || localStorage.getItem('underpass-collector-v8');
    return raw ? JSON.parse(raw) : null;
  } catch (e) { return null; }
}

export function saveMeta(m) {
  try { localStorage.setItem(CONFIG.saveKey, JSON.stringify(m)); } catch (e) {}
}

export function removeMetaSave() {
  try { localStorage.removeItem(CONFIG.saveKey); localStorage.removeItem('underpass-collector-v8'); } catch (e) {}
}

export function applySavedMeta(targetMeta, saved) {
  if (!saved) return;
  Object.assign(targetMeta, {
    currency: saved.currency | 0, bestTime: saved.bestTime | 0, bestLevel: Math.max(1, saved.bestLevel | 0),
    totalKills: saved.totalKills | 0, totalBosses: saved.totalBosses | 0, totalCoinsEarned: saved.totalCoinsEarned | 0,
    runsPlayed: saved.runsPlayed | 0, pity: saved.pity | 0,
  });
  if (saved.upgrades) for (const k in targetMeta.upgrades) targetMeta.upgrades[k] = saved.upgrades[k] | 0;
  if (saved.settings) Object.assign(targetMeta.settings, saved.settings);
  if (saved.stash && Array.isArray(saved.stash.inventory) && saved.stash.inventory.length) {
    targetMeta.stash.inventory = saved.stash.inventory.filter((x) => x && x.uid && x.mods);
    if (saved.stash.equipped) {
      for (const sl of GEAR_SLOTS) {
        const val = saved.stash.equipped[sl.id];
        targetMeta.stash.equipped[sl.id] = (val && targetMeta.stash.inventory.some((x) => x.uid === val)) ? val : null;
      }
    }
  }
}

export function getGearMods(p) {
  const m = { hpMult: 1, speedMult: 1, dmgMult: 1, rateMult: 1, critAdd: 0, armorAdd: 0, coinMult: 1, magnetMult: 1, noiseMult: 1, dashCdMult: 1, skillCdMult: 1, resMult: 1, showTime: false };
  if (!p || !p.gear) return m;
  for (const sl of GEAR_SLOTS) {
    const g = p.gear[sl.id]; if (!g || !g.mods) continue;
    const gm = g.mods;
    if (gm.hpMult) m.hpMult *= gm.hpMult; if (gm.speedMult) m.speedMult *= gm.speedMult; if (gm.dmgMult) m.dmgMult *= gm.dmgMult;
    if (gm.rateMult) m.rateMult *= gm.rateMult; if (gm.critAdd) m.critAdd += gm.critAdd; if (gm.armorAdd) m.armorAdd += gm.armorAdd;
    if (gm.coinMult) m.coinMult *= gm.coinMult; if (gm.magnetMult) m.magnetMult *= gm.magnetMult; if (gm.noiseMult) m.noiseMult *= gm.noiseMult;
    if (gm.dashCdMult) m.dashCdMult *= gm.dashCdMult; if (gm.skillCdMult) m.skillCdMult *= gm.skillCdMult; if (gm.resMult) m.resMult *= gm.resMult;
    if (g.showTime) m.showTime = true;
  }
  return m;
}
