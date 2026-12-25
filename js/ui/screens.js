import {
  ALL_GEAR_POOL,
  CHAR_PERKS,
  CHARACTERS,
  CONFIG,
  GEAR_CATALOG,
  GEAR_SLOTS,
  I18N,
  MAPS,
  META_UPGRADES,
  RARITY_BY_ID,
  RARITY_DEFS,
} from '../data/catalog.js';
import { formatStatLabel, rollGearInstance, saveMeta } from '../core/storage.js';
import { getGearIconDataURL } from '../render/sprites.js';

export function createScreenController({ gameState, audio, setMode, onStartRun, onEndRun, onUpdateTouch }) {
  const elMenu = document.getElementById('menu');
  const elStashScreen = document.getElementById('stash-screen');
  const elCharScreen = document.getElementById('char-screen');
  const elSettingsScreen = document.getElementById('settings-screen');
  const elRecordsScreen = document.getElementById('records-screen');
  const elPause = document.getElementById('pause');
  const elSummary = document.getElementById('summary');
  const elUpgrades = document.getElementById('upgrades');
  const elLevelUp = document.getElementById('levelup');
  const elHud = document.getElementById('hud');
  const elSeedBadge = document.getElementById('seed-badge');

  const elRouletteTrack = document.getElementById('roulette-track');
  const elRoulettePity = document.getElementById('roulette-pity');
  const elRouletteResult = document.getElementById('roulette-result');
  const elRouletteOdds = document.getElementById('roulette-odds');
  const elBtnSpinRoulette = document.getElementById('btn-spin-roulette');
  const elBtnRouletteContinue = document.getElementById('btn-roulette-continue');

  const elStashCurrency = document.getElementById('stash-currency');
  const elStashCount = document.getElementById('stash-count');
  const elStashSlotsGrid = document.getElementById('stash-slots-grid');
  const elStashInvGrid = document.getElementById('stash-inv-grid');
  const elStashDetailCol = document.getElementById('stash-detail-col');

  const elCharSelect = document.getElementById('char-select');
  const elCharDetailBox = document.getElementById('char-detail-box');
  const elMapSelect = document.getElementById('map-select');
  const elMapDetailBox = document.getElementById('map-detail-box');

  const elRecordsGrid = document.getElementById('records-grid');
  const elSummaryGrid = document.getElementById('summary-grid');
  const elSummaryReason = document.getElementById('summary-reason');

  const elControlToggle = document.getElementById('control-toggle');
  const elBtnMusicToggle = document.getElementById('btn-music-toggle');
  const elMusicVolume = document.getElementById('music-volume');
  const elMusicVolVal = document.getElementById('music-vol-val');
  const elBtnFxToggle = document.getElementById('btn-fx-toggle');
  const elFxVolume = document.getElementById('fx-volume');
  const elFxVolVal = document.getElementById('fx-vol-val');

  const elMenuMsg = document.getElementById('menu-message');
  const elMenuMapName = document.getElementById('menu-map-name');
  const elMenuCurrency = document.getElementById('menu-currency');
  const elMenuBest = document.getElementById('menu-best');
  const elMenuSeed = document.getElementById('menu-seed');

  const elHpFill = document.getElementById('hpfill');
  const elHpText = document.getElementById('hptext');
  const elLvlVal = document.getElementById('lvlval');
  const elResLabel = document.getElementById('res-label');
  const elResFill = document.getElementById('resfill');
  const elResText = document.getElementById('restext');
  const elNoiseStatus = document.getElementById('noise-status');
  const elSkillStatus = document.getElementById('skill-status');
  const elSmokeCnt = document.getElementById('smoke-cnt');
  const elDecoyCnt = document.getElementById('decoy-cnt');
  const elCoins = document.getElementById('coins');
  const elTime = document.getElementById('time');
  const elCurrency = document.getElementById('currency');
  const elUpgradeList = document.getElementById('upgrade-list');
  const elCardsList = document.getElementById('cards-list');
  const elLevelUpSub = document.getElementById('levelup-sub');
  const elBtnSkill = document.getElementById('btn-touch-skill');

  let rouletteSpinning = false;
  let rouletteSpunOnce = false;

  function getLang() {
    return gameState.meta?.settings?.language === 'en' ? 'en' : 'ru';
  }

  function t(k, params) {
    let str = (I18N[getLang()] && I18N[getLang()][k]) || I18N.ru[k] || k;
    if (params) for (const p in params) str = str.replace(`{${p}}`, params[p]);
    return str;
  }

  function loc(v) {
    if (!v || typeof v !== 'object') return v || '';
    return v[getLang()] || v.ru || v.en || '';
  }

  function getRarityById(id) {
    return RARITY_BY_ID[id] || RARITY_DEFS[0];
  }

  function renderRarityFrameById(rarityId) {
    const r = getRarityById(rarityId);
    return `<span class="rarity-frame-box" style="--rarity-color:${r.color};">${t(r.key)}</span>`;
  }

  function findStashItemByUid(uid) {
    return gameState.meta.stash.inventory.find((x) => x.uid === uid) || null;
  }

  function resetRouletteState() {
    rouletteSpinning = false;
    rouletteSpunOnce = false;
    elBtnSpinRoulette.disabled = false;
  }

  function rollBossGearDef() {
    const mp = MAPS[gameState.meta.settings.selectedMap] || MAPS.collector;
    const isPity = (gameState.meta.pity + 1) >= CONFIG.roulettePityMax;
    let rar;
    if (isPity || Math.random() < mp.mythicChance) {
      gameState.meta.pity = 0;
      rar = RARITY_BY_ID.mythic;
    } else {
      gameState.meta.pity = Math.min(CONFIG.roulettePityMax, gameState.meta.pity + 1);
      const pool = RARITY_DEFS.filter((r) => r.id !== 'mythic');
      let rnd = Math.random() * pool.reduce((s, r) => s + r.weight, 0);
      rar = pool[0];
      for (const r of pool) {
        rnd -= r.weight;
        if (rnd <= 0) { rar = r; break; }
      }
    }
    const slot = GEAR_SLOTS[(Math.random() * GEAR_SLOTS.length) | 0];
    const variants = GEAR_CATALOG[rar.id][slot.id];
    return variants[(Math.random() * variants.length) | 0];
  }

  function openBossRouletteModal() {
    resetRouletteState();
    const mp = MAPS[gameState.meta.settings.selectedMap] || MAPS.collector;
    elRoulettePity.textContent = gameState.meta.pity;
    elBtnSpinRoulette.classList.remove('hidden');
    elBtnRouletteContinue.classList.add('hidden');
    elRouletteResult.textContent = t('roulette_boss_ready');
    elRouletteOdds.textContent = t('roulette_odds', {
      map: loc(mp.name),
      chance: (mp.mythicChance * 100).toFixed(1),
      pity: CONFIG.roulettePityMax,
    });
    elRouletteTrack.innerHTML = '';
    elRouletteTrack.style.transition = 'none';
    elRouletteTrack.style.transform = 'translateX(0px)';
    for (let i = 0; i < 12; i++) {
      const def = ALL_GEAR_POOL[(Math.random() * ALL_GEAR_POOL.length) | 0];
      const r = getRarityById(def.rarityId);
      const div = document.createElement('div');
      div.className = 'roulette-item rarity-border';
      div.style.setProperty('--rarity-color', r.color);
      div.innerHTML = `<img src="${getGearIconDataURL(def.icon, r.color)}"><span>${loc(def.name)}</span>`;
      elRouletteTrack.appendChild(div);
    }
    setMode('roulette');
  }

  function openLevelUpModal(updateHUD) {
    const run = gameState.run;
    if (!run || run.pendingLevelUps <= 0) return;
    const p = run.player;
    const m = p.modules;
    const pool = [];

    if (!m.spray.evo && m.spray.lvl >= m.spray.max && p.synergy.pressure >= 2) {
      pool.push({ tag: 'EVO', evo: true, title: t('mod_evo_title'), desc: t('mod_evo_desc'), apply: () => { m.spray.evo = true; p.areaMult += 0.15; } });
    }
    if (m.spray.lvl < m.spray.max) pool.push({ tag: 'MOD', title: `${loc(m.spray.name)} ${m.spray.lvl + 1}`, desc: t('mod_spray_desc'), apply: () => { m.spray.lvl++; } });
    if (!m.subwave.lvl) pool.push({ tag: 'NEW', title: loc(m.subwave.name), desc: t('mod_subwave_desc'), apply: () => { m.subwave.lvl = 1; } });
    if (!m.chain.lvl) pool.push({ tag: 'NEW', title: loc(m.chain.name), desc: t('mod_chain_desc'), apply: () => { m.chain.lvl = 1; } });
    if (!m.acid.lvl) pool.push({ tag: 'NEW', title: loc(m.acid.name), desc: t('mod_acid_desc'), apply: () => { m.acid.lvl = 1; } });

    const charPerks = (CHAR_PERKS[p.charId] || []).filter((pk) => !p.perks[pk.id]);
    if (charPerks.length) {
      const pk = charPerks[(Math.random() * charPerks.length) | 0];
      pool.push({
        tag: 'CLASS',
        title: loc(pk.title),
        desc: loc(pk.desc),
        apply: () => {
          p.perks[pk.id] = true;
          if (pk.id === 'tape_cans') { p.smokes += 2; p.decoys += 2; }
          if (pk.id === 'rust_plate') { p.maxHp += 35; p.hp = Math.min(p.maxHp, p.hp + 35); }
          if (pk.id === 'volt_crit') { p.critChance = Math.min(0.85, p.critChance + 0.16); p.critMult += 0.2; }
          if (pk.id === 'rush_cd') { p.dashCooldownMax *= 0.75; p.speed *= 1.12; }
          if (pk.id === 'tag_xp') { p.synergy.pressure += 2; }
        },
      });
    }

    pool.push(
      { tag: 'STAT', title: t('perk_dmg_t'), desc: t('perk_dmg_d'), apply: () => { p.dmgMult *= 1.16; } },
      { tag: 'STAT', title: t('perk_rate_t'), desc: t('perk_rate_d'), apply: () => { p.rateMult *= 1.14; } },
      { tag: 'STAT', title: t('perk_area_t'), desc: t('perk_area_d'), apply: () => { p.areaMult += 0.16; } },
      { tag: 'STAT', title: t('perk_spd_t'), desc: t('perk_spd_d'), apply: () => { p.speed *= 1.10; } },
      { tag: 'STAT', title: t('perk_crit_t'), desc: t('perk_crit_d'), apply: () => { p.critChance = Math.min(0.9, p.critChance + 0.08); } },
      { tag: 'STAT', title: t('perk_loot_t'), desc: t('perk_loot_d'), apply: () => { p.coinMult *= 1.18; } },
      { tag: 'STAT', title: t('perk_vamp_t'), desc: t('perk_vamp_d'), apply: () => { p.maxHp += 14; p.hp = Math.min(p.maxHp, p.hp + 14); p.regenPerSec += 1.2; } },
      { tag: 'GEAR', title: t('mod_gear_title'), desc: t('mod_gear_desc'), apply: () => { p.smokes++; p.decoys++; } },
      { tag: 'HEAL', title: t('mod_heal_title'), desc: t('mod_heal_desc'), apply: () => { p.maxHp += 15; p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.35); } },
    );

    const shuffled = pool.slice().sort(() => Math.random() - 0.5);
    const picks = shuffled.slice(0, 3);

    elCardsList.innerHTML = '';
    elLevelUpSub.textContent = `${t('levelup_sub')} ${p.level}`;
    for (const c of picks) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `card-btn${c.evo ? ' card-evo' : ''}`;
      btn.innerHTML = `<span class="card-tag">${c.tag}</span><div class="card-title">${c.title}</div><div class="card-desc">${c.desc}</div>`;
      btn.addEventListener('click', () => {
        audio.playFX('click');
        c.apply();
        run.pendingLevelUps = Math.max(0, run.pendingLevelUps - 1);
        updateHUD();
        if (run.pendingLevelUps > 0) openLevelUpModal(updateHUD);
        else setMode('playing');
      });
      elCardsList.appendChild(btn);
    }
    setMode('levelup');
  }
  function renderStashScreen() {
    const stash = gameState.meta.stash;
    const lang = getLang();
    elStashCurrency.textContent = gameState.meta.currency;
    elStashCount.textContent = stash.inventory.length;
    elStashSlotsGrid.innerHTML = '';
    for (const sl of GEAR_SLOTS) {
      const inst = stash.equipped[sl.id] ? findStashItemByUid(stash.equipped[sl.id]) : null;
      const r = inst ? getRarityById(inst.rarityId) : null;
      const card = document.createElement('div');
      card.className = `stash-slot-card${r ? ' rarity-border' : ''}${inst && gameState.selectedStashUid === inst.uid ? ' active-slot' : ''}`;
      if (r) card.style.setProperty('--rarity-color', r.color);
      card.innerHTML = `<div class="slot-label">${loc(sl.label).toUpperCase()}</div>${
        inst
          ? `<img class="stash-icon-canvas" src="${getGearIconDataURL(inst.icon, r.color)}">`
          : `<div class="stash-icon-canvas" style="display:flex;align-items:center;justify-content:center;font-size:10px;color:#4a4336;">${loc(sl.short)}</div>`
      }<div class="slot-name">${inst ? loc(inst.name) : t('empty_slot')}</div>`;
      if (inst) card.addEventListener('click', () => { gameState.selectedStashUid = inst.uid; renderStashScreen(); });
      elStashSlotsGrid.appendChild(card);
    }

    elStashInvGrid.innerHTML = stash.inventory.length
      ? ''
      : `<div style="grid-column:1/-1;text-align:center;color:#6e6047;font-size:11px;padding:24px 8px;">${t('empty_bag')}</div>`;
    for (const inst of stash.inventory) {
      const r = getRarityById(inst.rarityId);
      const isEq = stash.equipped[inst.slotId] === inst.uid;
      const isSel = gameState.selectedStashUid === inst.uid;
      const card = document.createElement('div');
      card.className = `stash-item-card rarity-border${isEq ? ' equipped' : ''}${isSel ? ' selected' : ''}`;
      card.style.setProperty('--rarity-color', r.color);
      card.setAttribute('data-eq-label', t('equipped_badge'));
      card.innerHTML = `<img class="stash-icon-canvas" src="${getGearIconDataURL(inst.icon, r.color)}"><div class="item-name">${loc(inst.name)}</div>${renderRarityFrameById(inst.rarityId)}<div class="item-price">${inst.score} ${t('pts_lbl')} · ${inst.price} ⬤</div>`;
      card.addEventListener('click', () => { gameState.selectedStashUid = inst.uid; renderStashScreen(); });
      elStashInvGrid.appendChild(card);
    }

    const sel = findStashItemByUid(gameState.selectedStashUid) || stash.inventory[0] || null;
    if (!sel) {
      elStashDetailCol.innerHTML = `<div style="color:#6e6047;font-size:12px;text-align:center;margin:auto;">${t('pick_gear_hint')}</div>`;
      return;
    }
    const r = getRarityById(sel.rarityId);
    const slotObj = GEAR_SLOTS.find((s) => s.id === sel.slotId);
    const isEq = stash.equipped[sel.slotId] === sel.uid;
    elStashDetailCol.innerHTML = `<div style="display:flex;flex-direction:column;gap:8px;"><div class="stash-detail-head"><img class="stash-icon-canvas" style="width:48px;height:48px;" src="${getGearIconDataURL(sel.icon, r.color)}"><div><div class="stash-detail-title">${loc(sel.name)}</div>${renderRarityFrameById(sel.rarityId)}<div class="stash-detail-slot">${loc(slotObj.label)} · ${t('roll_lbl')} ${sel.rollPct}%</div></div></div><div class="stash-stats-box"><div class="stat-buff">${formatStatLabel(sel.buffKey, sel.buffVal, false, lang)}</div><div class="stat-debuff">${formatStatLabel(sel.debuffKey, sel.debuffVal, true, lang)}</div><div style="color:#a87b3e;margin-top:4px;">${sel.score} ${t('pts_lbl')} · ${sel.price} ⬤</div></div></div><div class="stash-actions"><button id="btn-item-equip" class="btn-equip" type="button">${isEq ? t('unequip_btn') : t('equip_btn')}</button><button id="btn-item-sell" class="btn-sell" type="button">${t('sell_btn')}</button></div>`;
    elStashDetailCol.querySelector('#btn-item-equip').addEventListener('click', () => {
      stash.equipped[sel.slotId] = isEq ? null : sel.uid;
      saveMeta(gameState.meta);
      renderStashScreen();
    });
    elStashDetailCol.querySelector('#btn-item-sell').addEventListener('click', () => {
      const idx = stash.inventory.findIndex((x) => x.uid === sel.uid);
      if (idx >= 0) {
        stash.inventory.splice(idx, 1);
        if (stash.equipped[sel.slotId] === sel.uid) stash.equipped[sel.slotId] = null;
        gameState.meta.currency += sel.price;
        gameState.selectedStashUid = null;
        saveMeta(gameState.meta);
        updateMenuMeta();
        renderStashScreen();
      }
    });
  }

  function updateMenuMeta() {
    const mp = MAPS[gameState.meta.settings.selectedMap] || MAPS.collector;
    elMenuMapName.textContent = loc(mp.name);
    elMenuMapName.style.color = mp.color;
    elMenuCurrency.textContent = gameState.meta.currency;
    elMenuBest.textContent = gameState.meta.bestTime;
  }

  function renderCharAndMapSelect() {
    elCharSelect.innerHTML = '';
    for (const id in CHARACTERS) {
      const ch = CHARACTERS[id];
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `char-btn${gameState.meta.settings.selectedChar === id ? ' active' : ''}`;
      btn.style.setProperty('--char-color', ch.color);
      btn.innerHTML = `<span class="swatch" style="background:${ch.color}"></span><span>${loc(ch.name)}</span>`;
      btn.addEventListener('click', () => { gameState.meta.settings.selectedChar = id; saveMeta(gameState.meta); renderCharAndMapSelect(); });
      elCharSelect.appendChild(btn);
    }
    const ch = CHARACTERS[gameState.meta.settings.selectedChar] || CHARACTERS.sub;
    elCharDetailBox.innerHTML = `<b style="color:${ch.color}">${loc(ch.name)}</b> — ${loc(ch.desc)}`;

    elMapSelect.innerHTML = '';
    for (const mid in MAPS) {
      const mp = MAPS[mid];
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `map-btn${gameState.meta.settings.selectedMap === mid ? ' active' : ''}`;
      btn.style.setProperty('--map-color', mp.color);
      btn.textContent = loc(mp.name);
      btn.addEventListener('click', () => { gameState.meta.settings.selectedMap = mid; saveMeta(gameState.meta); renderCharAndMapSelect(); updateMenuMeta(); });
      elMapSelect.appendChild(btn);
    }
    const mp = MAPS[gameState.meta.settings.selectedMap] || MAPS.collector;
    elMapDetailBox.innerHTML = `<b style="color:${mp.color}">${loc(mp.name)}</b> — ${loc(mp.subtitle)}`;
  }

  function renderRecordsScreen() {
    const m = gameState.meta;
    const cells = [
      [t('rec_time'), `${m.bestTime} ${t('sec_short')}`],
      [t('rec_lvl'), m.bestLevel],
      [t('rec_runs'), m.runsPlayed],
      [t('rec_kills'), m.totalKills],
      [t('rec_bosses'), m.totalBosses],
      [t('rec_coins'), m.totalCoinsEarned],
    ];
    elRecordsGrid.innerHTML = cells.map(([l, v]) => `<div class="record-cell"><span class="record-label">${l}</span><span class="record-value">${v}</span></div>`).join('');
    elMenuSeed.textContent = t('random_seed');
  }

  function renderSummaryScreen() {
    const s = gameState.lastSummary;
    if (!s) return;
    elSummaryReason.textContent = s.reason;
    const cells = [
      [t('sum_time'), `${s.time.toFixed(1)} ${t('sec_short')}`],
      [t('sum_lvl'), s.level],
      [t('sum_kills'), s.kills],
      [t('sum_bosses'), s.bosses],
      [t('sum_coins'), `+${s.coins}`],
      [t('sum_tier'), s.mapName],
    ];
    elSummaryGrid.innerHTML = cells.map(([l, v]) => `<div class="record-cell"><span class="record-label">${l}</span><span class="record-value">${v}</span></div>`).join('');
  }

  function renderUpgradesScreen() {
    elCurrency.textContent = gameState.meta.currency;
    elUpgradeList.innerHTML = '';
    for (const up of META_UPGRADES) {
      const lvl = gameState.meta.upgrades[up.key] | 0;
      const cost = Math.round(up.baseCost * Math.pow(1.78, lvl));
      const isMax = lvl >= up.max;
      const row = document.createElement('div');
      row.className = 'upgrade-row';
      row.innerHTML = `<div><div class="upg-name">${loc(up.name)} <span class="upg-lvl">(${lvl}/${up.max})</span></div><div class="upg-desc">${loc(up.desc)}</div><div class="upg-debuff">${loc(up.debuff)}</div></div><button type="button" class="upg-buy" ${isMax || gameState.meta.currency < cost ? 'disabled' : ''}>${isMax ? t('max_lbl') : `${cost} ⬤`}</button>`;
      row.querySelector('.upg-buy').addEventListener('click', () => {
        gameState.meta.currency -= cost;
        gameState.meta.upgrades[up.key] = lvl + 1;
        saveMeta(gameState.meta);
        renderUpgradesScreen();
        updateMenuMeta();
      });
      elUpgradeList.appendChild(row);
    }
  }

  function renderAudioControls() {
    const s = gameState.meta.settings;
    elBtnMusicToggle.textContent = s.musicEnabled ? t('on') : t('off');
    elMusicVolume.value = String(Math.round(s.musicVolume * 100));
    elMusicVolVal.textContent = `${elMusicVolume.value}%`;
    elBtnFxToggle.textContent = s.fxEnabled ? t('on') : t('off');
    elFxVolume.value = String(Math.round(s.fxVolume * 100));
    elFxVolVal.textContent = `${elFxVolume.value}%`;
    audio.setEnabled(s.musicEnabled);
    audio.setVolume(s.musicVolume);
    audio.setFxEnabled(s.fxEnabled);
    audio.setFxVolume(s.fxVolume);
  }

  function renderControlToggle() {
    elControlToggle.querySelectorAll('.ctrl-btn').forEach((b) => b.classList.toggle('active', b.dataset.mode === gameState.meta.settings.controlMode));
  }

  function applyLanguage() {
    document.documentElement.lang = getLang();
    document.title = t('page_title');
    document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.getAttribute('data-i18n')); });
    document.querySelectorAll('#lang-toggle .lang-btn').forEach((btn) => btn.classList.toggle('active', btn.dataset.lang === getLang()));
    renderAudioControls();
    renderCharAndMapSelect();
    renderRecordsScreen();
    renderUpgradesScreen();
    updateMenuMeta();
  }

  function syncModeScreens(mode, inHub) {
    for (const [el, m] of [
      [elMenu, 'menu'],
      [document.getElementById('roulette-screen'), 'roulette'],
      [elStashScreen, 'stash'],
      [elCharScreen, 'char'],
      [elSettingsScreen, 'settings'],
      [elRecordsScreen, 'records'],
      [elPause, 'paused'],
      [elSummary, 'summary'],
      [elUpgrades, 'upgrades'],
      [elLevelUp, 'levelup'],
    ]) el.classList.toggle('hidden', mode !== m);
    elHud.classList.toggle('hidden', inHub);
    elSeedBadge.classList.toggle('hidden', inHub);
  }

  function updateHUD(noiseStage, updateDashButton) {
    const run = gameState.run;
    if (!run) return;
    const p = run.player;
    const ch = CHARACTERS[p.charId] || CHARACTERS.sub;
    const st = noiseStage || { label: t('noise_quiet'), color: '#7d7052' };
    const hpPct = Math.max(0, Math.min(100, (p.hp / p.maxHp) * 100));
    elHpFill.style.width = `${hpPct}%`;
    elHpText.textContent = `${Math.max(0, Math.ceil(p.hp))}/${Math.ceil(p.maxHp)}`;
    elLvlVal.textContent = p.level;
    elResLabel.textContent = loc(ch.resource.name);
    elResFill.style.width = `${Math.max(0, Math.min(100, (p.resource / p.resourceMax) * 100))}%`;
    elResText.textContent = `${Math.floor(p.resource)}/${p.resourceMax}`;
    elNoiseStatus.textContent = st.label;
    elNoiseStatus.style.color = st.color;

    const skillReady = p.activeCooldown <= 0 && p.resource >= ch.active.cost;
    elSkillStatus.textContent = skillReady ? t('ready_skill') : `${Math.max(0, p.activeCooldown).toFixed(1)}${t('sec_short')}`;
    if (elBtnSkill) {
      const cdRatio = ch.active.cooldown > 0 ? Math.max(0, Math.min(1, p.activeCooldown / ch.active.cooldown)) : 0;
      elBtnSkill.style.setProperty('--cd', String(cdRatio));
      elBtnSkill.classList.toggle('ready', skillReady);
      elBtnSkill.classList.toggle('cooldown', p.activeCooldown > 0);
    }

    elSmokeCnt.textContent = p.smokes;
    elDecoyCnt.textContent = p.decoys;
    elCoins.textContent = run.coins;
    elTime.textContent = `${run.time.toFixed(1)}${t('sec_short')}`;
    if (typeof updateDashButton === 'function') updateDashButton();
  }

  function bindEvents() {
    document.getElementById('btn-play').addEventListener('click', () => { audio.playFX('click'); onStartRun(); });
    document.getElementById('btn-char').addEventListener('click', () => { audio.playFX('click'); renderCharAndMapSelect(); setMode('char'); });
    document.getElementById('btn-stash').addEventListener('click', () => { audio.playFX('click'); renderStashScreen(); setMode('stash'); });
    document.getElementById('btn-upgrades').addEventListener('click', () => { audio.playFX('click'); renderUpgradesScreen(); setMode('upgrades'); });
    document.getElementById('btn-settings').addEventListener('click', () => { audio.playFX('click'); setMode('settings'); });
    document.getElementById('btn-records').addEventListener('click', () => { audio.playFX('click'); renderRecordsScreen(); setMode('records'); });
    document.getElementById('btn-resume').addEventListener('click', () => { audio.playFX('click'); setMode('playing'); });
    document.getElementById('btn-quit-up').addEventListener('click', () => { audio.playFX('click'); onEndRun(t('quit_msg'), true); });
    document.getElementById('btn-retry').addEventListener('click', () => { audio.playFX('click'); onStartRun(); });
    document.getElementById('btn-menu').addEventListener('click', () => { audio.playFX('click'); setMode('menu'); });

    for (const id of ['btn-char-back', 'btn-stash-back', 'btn-upgrades-back', 'btn-settings-back', 'btn-records-back']) {
      document.getElementById(id).addEventListener('click', () => { audio.playFX('click'); setMode('menu'); });
    }

    document.getElementById('btn-equip-best').addEventListener('click', () => {
      const stash = gameState.meta.stash;
      for (const sl of GEAR_SLOTS) {
        let best = null;
        for (const it of stash.inventory) if (it.slotId === sl.id && (!best || it.score > best.score)) best = it;
        if (best) stash.equipped[sl.id] = best.uid;
      }
      saveMeta(gameState.meta);
      renderStashScreen();
    });

    elBtnSpinRoulette.addEventListener('click', () => {
      if (rouletteSpinning || rouletteSpunOnce) return;
      rouletteSpinning = true;
      rouletteSpunOnce = true;
      elBtnSpinRoulette.disabled = true;
      elRouletteResult.textContent = t('roulette_spinning');
      const winDef = rollBossGearDef();
      const inst = rollGearInstance(winDef);
      gameState.meta.stash.inventory.unshift(inst);
      if (!gameState.meta.stash.equipped[inst.slotId]) gameState.meta.stash.equipped[inst.slotId] = inst.uid;
      gameState.selectedStashUid = inst.uid;
      saveMeta(gameState.meta);

      const items = [];
      for (let i = 0; i < 24; i++) items.push(i === 19 ? winDef : ALL_GEAR_POOL[(Math.random() * ALL_GEAR_POOL.length) | 0]);
      elRouletteTrack.innerHTML = '';
      elRouletteTrack.style.transition = 'none';
      elRouletteTrack.style.transform = 'translateX(0px)';
      for (const def of items) {
        const r = getRarityById(def.rarityId);
        const div = document.createElement('div');
        div.className = 'roulette-item rarity-border';
        div.style.setProperty('--rarity-color', r.color);
        div.innerHTML = `<img src="${getGearIconDataURL(def.icon, r.color)}"><span>${loc(def.name)}</span>`;
        elRouletteTrack.appendChild(div);
      }
      requestAnimationFrame(() => {
        elRouletteTrack.style.transition = 'transform 2.2s cubic-bezier(0.12, 0.85, 0.2, 1)';
        elRouletteTrack.style.transform = 'translateX(-1640px)';
      });
      setTimeout(() => {
        rouletteSpinning = false;
        const r = getRarityById(inst.rarityId);
        elRouletteResult.innerHTML = `${t('in_bag')}: <b style="color:${r.color}">${loc(inst.name)}</b> (${inst.score} ${t('pts_lbl')})`;
        elRoulettePity.textContent = gameState.meta.pity;
        elBtnSpinRoulette.classList.add('hidden');
        elBtnRouletteContinue.classList.remove('hidden');
      }, 2250);
    });

    elBtnRouletteContinue.addEventListener('click', () => {
      audio.playFX('click');
      setMode('playing');
    });

    elControlToggle.addEventListener('click', (e) => {
      const btn = e.target.closest('.ctrl-btn');
      if (!btn) return;
      gameState.meta.settings.controlMode = btn.dataset.mode === 'phone' ? 'phone' : 'pc';
      saveMeta(gameState.meta);
      renderControlToggle();
      if (typeof onUpdateTouch === 'function') onUpdateTouch();
    });

    document.getElementById('lang-toggle').addEventListener('click', (e) => {
      const btn = e.target.closest('.lang-btn');
      if (!btn) return;
      gameState.meta.settings.language = btn.dataset.lang === 'en' ? 'en' : 'ru';
      saveMeta(gameState.meta);
      applyLanguage();
    });

    elBtnMusicToggle.addEventListener('click', () => {
      gameState.meta.settings.musicEnabled = !gameState.meta.settings.musicEnabled;
      saveMeta(gameState.meta);
      renderAudioControls();
    });
    elMusicVolume.addEventListener('input', () => {
      gameState.meta.settings.musicVolume = Number(elMusicVolume.value) / 100;
      saveMeta(gameState.meta);
      renderAudioControls();
    });
    elBtnFxToggle.addEventListener('click', () => {
      gameState.meta.settings.fxEnabled = !gameState.meta.settings.fxEnabled;
      saveMeta(gameState.meta);
      renderAudioControls();
    });
    elFxVolume.addEventListener('input', () => {
      gameState.meta.settings.fxVolume = Number(elFxVolume.value) / 100;
      saveMeta(gameState.meta);
      renderAudioControls();
    });

    document.getElementById('btn-reset-data').addEventListener('click', () => {
      try { localStorage.removeItem(CONFIG.saveKey); } catch (_) {}
      elMenuMsg.textContent = t('data_reset_msg');
      setTimeout(() => { location.reload(); }, 350);
    });
  }

  return {
    t,
    loc,
    getLang,
    applyLanguage,
    syncModeScreens,
    updateHUD,
    openLevelUpModal,
    openBossRouletteModal,
    renderStashScreen,
    renderCharAndMapSelect,
    renderRecordsScreen,
    renderSummaryScreen,
    renderUpgradesScreen,
    renderControlToggle,
    updateMenuMeta,
    bindEvents,
  };
}
