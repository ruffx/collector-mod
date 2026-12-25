const menuMessage = document.getElementById('menu-message');

function reportBootError(label, detail) {
  const text = `${label}: ${detail}`;
  if (menuMessage) {
    menuMessage.textContent = text;
  }
  console.error(text);
}

window.addEventListener('error', (event) => {
  const loc = event.filename ? `${event.filename.split('/').pop()}:${event.lineno}` : 'inline';
  reportBootError('ERR', `${event.message} (${loc})`);
});

window.addEventListener('unhandledrejection', (event) => {
  const reason = event.reason?.message || String(event.reason || 'unknown');
  reportBootError('PROMISE', reason);
});

const SCREENS = {
  menu: document.getElementById('menu'),
  char: document.getElementById('char-screen'),
  stash: document.getElementById('stash-screen'),
  upgrades: document.getElementById('upgrades'),
  settings: document.getElementById('settings-screen'),
  records: document.getElementById('records-screen'),
  roulette: document.getElementById('roulette-screen'),
  pause: document.getElementById('pause'),
  summary: document.getElementById('summary'),
  levelup: document.getElementById('levelup'),
};

function showOverlay(name) {
  Object.values(SCREENS).forEach((el) => {
    if (!el) return;
    el.classList.toggle('hidden', el !== SCREENS[name]);
  });
}

function bindClick(id, handler) {
  const el = document.getElementById(id);
  if (!el) {
    console.warn(`Missing element #${id}`);
    return;
  }
  el.addEventListener('click', handler);
}

function initRotateHint() {
  const hint = document.getElementById('rotate-hint');
  const dismissBtn = document.getElementById('btn-rotate-dismiss');
  const fsBtn = document.getElementById('btn-fs-landscape');
  if (!hint) return;

  // На старте принудительно гасим оверлей, чтобы он не блокировал клики по меню
  hint.classList.remove('show');

  dismissBtn?.addEventListener('click', () => {
    hint.classList.remove('show');
    document.documentElement.classList.remove('force-landscape-lock');
  });

  fsBtn?.addEventListener('click', async () => {
    try {
      if (document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
      }
      if (screen.orientation?.lock) {
        await screen.orientation.lock('landscape').catch(() => {});
      }
    } finally {
      hint.classList.remove('show');
    }
  });
}

function initSettingsTabs() {
  const tabsWrap = document.getElementById('settings-tabs');
  if (!tabsWrap) return;

  tabsWrap.addEventListener('click', (event) => {
    const btn = event.target.closest('.settings-tab-btn');
    if (!btn) return;
    const tab = btn.dataset.tab;
    tabsWrap.querySelectorAll('.settings-tab-btn').forEach((b) => {
      b.classList.toggle('active', b === btn);
    });
    document.querySelectorAll('#settings-screen .settings-section').forEach((sec) => {
      sec.classList.toggle('hidden', sec.dataset.section !== tab);
    });
  });
}

function initNavigationFallback() {
  bindClick('btn-play', () => showOverlay('char'));
  bindClick('btn-char-back', () => showOverlay('menu'));
  bindClick('btn-stash', () => showOverlay('stash'));
  bindClick('btn-stash-back', () => showOverlay('menu'));
  bindClick('btn-upgrades', () => showOverlay('upgrades'));
  bindClick('btn-back', () => showOverlay('menu'));
  bindClick('btn-settings', () => showOverlay('settings'));
  bindClick('btn-settings-back', () => showOverlay('menu'));
  bindClick('btn-records', () => showOverlay('records'));
  bindClick('btn-records-back', () => showOverlay('menu'));
  bindClick('btn-summary-menu', () => showOverlay('menu'));
  bindClick('btn-quit', () => showOverlay('menu'));
}

async function boot() {
  // Сразу снимаем блокировку перехода, если она осталась со старого состояния
  const fade = document.getElementById('transition-fade');
  fade?.classList.remove('active');
  if (fade) fade.style.opacity = '0';

  initRotateHint();
  initSettingsTabs();
  initNavigationFallback();

  // Подключай сюда свои модули после проверки ID и экспортов:
  // const { initScreens } = await import('./screens.js');
  // const { initCombat } = await import('./combat.js');
  // initScreens?.({ showOverlay });
}

boot().catch((err) => {
  reportBootError('BOOT', err?.message || String(err));
});
