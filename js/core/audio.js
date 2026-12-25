export function createAudioEngine() {
  const s = {
    enabled: true,
    volume: 0.55,
    fxEnabled: true,
    fxVolume: 0.70,
    fade: 1.0,
    ctx: null,
    master: null,
    musicBus: null,
    fxBus: null,
    menuGain: null,
    battleGain: null,
    activeCtx: 'menu',
    paused: false,
  };

  function ensure() {
    if (!s.enabled && !s.fxEnabled) return null;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!s.ctx) {
      const ctx = new AC();
      const master = ctx.createGain();
      master.gain.value = s.fade;
      master.connect(ctx.destination);

      const musicBus = ctx.createGain();
      musicBus.gain.value = s.enabled ? s.volume : 0.0001;
      musicBus.connect(master);

      const fxBus = ctx.createGain();
      fxBus.gain.value = s.fxEnabled ? s.fxVolume : 0.0001;
      fxBus.connect(master);

      const menuGain = ctx.createGain();
      menuGain.gain.value = 0.0001;
      menuGain.connect(musicBus);

      const battleGain = ctx.createGain();
      battleGain.gain.value = 0.0001;
      battleGain.connect(musicBus);

      Object.assign(s, { ctx, master, musicBus, fxBus, menuGain, battleGain });
    }
    if (s.ctx.state === 'suspended') s.ctx.resume().catch(() => {});
    return s.ctx;
  }

  function apply() {
    if (!s.ctx || !s.menuGain || !s.battleGain) return;
    const now = s.ctx.currentTime;
    const active = s.enabled && !s.paused;
    s.menuGain.gain.setTargetAtTime((active && s.activeCtx === 'menu') ? 0.85 : 0.0001, now, 0.2);
    s.battleGain.gain.setTargetAtTime((active && s.activeCtx === 'battle') ? 0.75 : 0.0001, now, 0.2);
  }

  return {
    setFadeMultiplier(m) {
      s.fade = Math.max(0.0001, Math.min(1, m));
      if (s.master && s.ctx) s.master.gain.setValueAtTime(s.fade, s.ctx.currentTime);
    },
    setContext(c, p) {
      s.activeCtx = c;
      s.paused = !!p;
      if (c !== 'silent' && !p) ensure();
      apply();
    },
    setEnabled(v) {
      s.enabled = !!v;
      if (v) ensure();
      if (s.musicBus && s.ctx) s.musicBus.gain.setTargetAtTime(s.enabled ? s.volume : 0.0001, s.ctx.currentTime, 0.06);
      apply();
    },
    setVolume(v) {
      s.volume = Math.max(0, Math.min(1, v));
      if (s.musicBus && s.ctx && s.enabled) s.musicBus.gain.setTargetAtTime(s.volume, s.ctx.currentTime, 0.05);
    },
    setFxEnabled(v) {
      s.fxEnabled = !!v;
      if (v) ensure();
      if (s.fxBus && s.ctx) s.fxBus.gain.setTargetAtTime(s.fxEnabled ? s.fxVolume : 0.0001, s.ctx.currentTime, 0.05);
    },
    setFxVolume(v) {
      s.fxVolume = Math.max(0, Math.min(1, v));
      if (s.fxBus && s.ctx && s.fxEnabled) s.fxBus.gain.setTargetAtTime(s.fxVolume, s.ctx.currentTime, 0.05);
    },
    playFX(type) {
      if (!s.fxEnabled || s.fxVolume <= 0.001) return;
      const ctx = ensure();
      if (!ctx || !s.fxBus) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      const presets = {
        click:  ['square', 280, 140, 0.04, 0.07],
        shoot:  ['sawtooth', 190, 75, 0.06, 0.045],
        pickup: ['sine', 520, 760, 0.07, 0.05],
        dash:   ['sawtooth', 120, 340, 0.09, 0.075],
        hurt:   ['sawtooth', 98, 48, 0.14, 0.14],
        skill:  ['triangle', 90, 320, 0.18, 0.13],
        smoke:  ['sine', 220, 95, 0.22, 0.10],
        decoy:  ['square', 640, 880, 0.18, 0.08],
        evo:    ['triangle', 330, 880, 0.25, 0.12],
        spin:   ['square', 380, 190, 0.03, 0.04],
      };
      const pr = presets[type] || presets.click;
      osc.type = pr[0];
      osc.frequency.setValueAtTime(pr[1], now);
      osc.frequency.exponentialRampToValueAtTime(pr[2], now + pr[3]);
      g.gain.setValueAtTime(pr[4], now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + pr[3] + 0.01);
      osc.connect(g);
      g.connect(s.fxBus);
      osc.start(now);
      osc.stop(now + pr[3] + 0.02);
    },
  };
}
