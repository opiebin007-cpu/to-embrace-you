/**
 * Main Entry for 《为了抱住你 · 追光行》 Complete 6-Stage Edition
 */

import { AssetStore } from './engine/assets.js?v=38';
import { CutscenePlayer } from './engine/cutscene.js?v=38';
import { RunnerInput } from './engine/input.js?v=38';
import { RhythmAudio } from './engine/rhythm-audio.js?v=38';
import { WorldRenderer } from './game/world.js?v=38';
import { Runner } from './game/runner.js?v=38';
import { CoinSystem } from './game/coins.js?v=38';
import { STAGES } from './stages/stages-meta.js?v=38';
import { StageEngine } from './stages/stage-engine.js?v=38';

const $ = (s) => document.querySelector(s);
const SAVE_KEY = 'embrace_runner_progress_v2';

const canvas = $('#runner-canvas');
const ctx = canvas.getContext('2d');
const assets = new AssetStore();
const input = new RunnerInput();
const audio = new RhythmAudio();
const world = new WorldRenderer();
const runner = new Runner();
const coins = new CoinSystem();
const engine = new StageEngine();
const cutscene = new CutscenePlayer({
  layer: $('#cutscene-layer'),
  videoA: $('#cutscene-video-a'),
  videoB: $('#cutscene-video-b'),
  posterEl: $('#cutscene-poster'),
  statusEl: $('#cutscene-status'),
  statusTextEl: $('#cutscene-status-text'),
  playBtn: $('#btn-cutscene-play'),
  badgeEl: $('#cutscene-badge'),
  captionEl: $('#cutscene-caption'),
  progressFill: $('#cutscene-progress-fill'),
  skipBtn: $('#btn-cutscene-skip'),
  unmuteBtn: $('#btn-cutscene-unmute'),
});

input.bindTouchDeck($('#touch-deck'), $('.arena-wrap'));

function syncViewportMode() {
  const isMobile = window.matchMedia('(pointer: coarse)').matches
    || navigator.maxTouchPoints > 0
    || Math.min(window.innerWidth, window.innerHeight) <= 540;
  document.body.classList.toggle('is-mobile-ui', isMobile);
  const shouldForceRotate = isMobile && window.innerHeight > window.innerWidth;
  $('#app').classList.toggle('force-landscape', shouldForceRotate);
}

async function tryLockLandscape() {
  if (!document.body.classList.contains('is-mobile-ui')) return;
  try {
    if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
      await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
    }
  } catch {}
  try {
    if (screen.orientation && screen.orientation.lock) {
      await screen.orientation.lock('landscape');
    }
  } catch {}
}

window.addEventListener('resize', syncViewportMode);
window.addEventListener('orientationchange', () => setTimeout(syncViewportMode, 120));

let state = 'LAUNCH'; // LAUNCH | TITLE | CHAPTER_INTRO | RUNNING | CUTSCENE | MODAL | GIFT
let currentStageIdx = 0;
let selectedMode = 'story'; // 'story' | 'endless'
let practiceMode = false;
let assetsReady = false;
let menuMusicTime = 0;
let launchFxTime = 0;
let launchToken = 0;
let galleryReturnState = 'TITLE';
let lastResultStars = 0;
let chapterToken = 0;
let chapterTimer = 0;
let chapterCleanup = null;
let bossIntroToken = 0;
let bossIntroTimer = 0;
let activeGalleryTab = 'cutscenes';
let openedGiftFromGallery = false;
let lastHeartsKey = '';
let lastBossNotchKey = '';
let lastNow = performance.now();

const launchCanvas = $('#launch-fx');
const launchCtx = launchCanvas ? launchCanvas.getContext('2d') : null;
const launchMotes = Array.from({ length: 34 }, (_, i) => ({
  x: (i * 79.3) % 960,
  y: (i * 47.1) % 540,
  vx: -10 - (i % 4) * 5,
  vy: -14 - (i % 5) * 4,
  r: 1.4 + (i % 4) * 0.75,
  phase: i * 0.91,
}));

function loadSave() {
  try {
    return JSON.parse(localStorage.getItem(SAVE_KEY) || '{}');
  } catch {
    return {};
  }
}

function writeSave(data) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
  } catch {}
}

let save = loadSave();

function parseDedication() {
  const params = new URLSearchParams(window.location.search);
  const to = (params.get('to') || '').trim();
  const from = (params.get('from') || '').trim();
  const msg = (params.get('msg') || '').trim();
  return {
    custom: Boolean(to || from || msg),
    to: to || '勇敢又温柔的你',
    from: from || '一直陪伴在旁的盾牌',
    msg: msg || '原来我走过的一切漫长与颠簸，都是为了稳稳抱住你。',
  };
}

let dedication = parseDedication();

function applyDedication() {
  if (dedication.custom) {
    $('#title-dedication').classList.remove('hidden');
    $('#title-dedication-to').textContent = `致 ${dedication.to}：`;
    $('#title-dedication-msg').textContent = dedication.msg;
    const ld = $('#launch-dedication');
    if (ld) {
      ld.textContent = `✦ 一份献给 ${dedication.to} 的追光礼物 ✦`;
      ld.classList.remove('hidden');
    }
  }
  $('#gift-to').textContent = `致 ${dedication.to}：`;
  $('#gift-msg').textContent = dedication.msg;
  $('#gift-from').textContent = `—— ${dedication.from}`;
  $('#in-to').value = dedication.to;
  $('#in-from').value = dedication.from;
  $('#in-msg').value = dedication.msg;
}

function setSelectedMode(mode) {
  selectedMode = mode === 'endless' ? 'endless' : 'story';
  const isEndless = selectedMode === 'endless';
  $('#tab-mode-story')?.classList.toggle('active', !isEndless);
  $('#tab-mode-endless')?.classList.toggle('active', isEndless);
  const heading = $('#map-heading');
  if (heading) {
    heading.textContent = isEndless
      ? '无尽追光秘境（任选一关无限奔跑冲榜）'
      : '六重试炼地图（任意关卡均可直接挑战）';
  }
  const startBtn = $('#btn-start-journey');
  if (startBtn) {
    startBtn.textContent = isEndless ? '进入无尽追光 →' : '从第一关出发 →';
  }
  renderStageMap();
}

function renderStageMap() {
  const grid = $('#stages-grid');
  grid.innerHTML = '';
  const isEndless = selectedMode === 'endless';
  for (const [idx, st] of STAGES.entries()) {
    const rec = save[st.key] || {};
    const stars = rec.stars ? '✦'.repeat(rec.stars) : '';
    const bestDist = rec.bestDist || 0;
    const badgeText = isEndless
      ? (bestDist > 0 ? `最佳 ${bestDist} m` : '无限奔跑 ∞')
      : (rec.stars ? '已通关' : '可挑战 ▶');
    const rightMeta = isEndless
      ? (rec.endlessScore ? `<span class="stage-stars">${rec.endlessScore} 分</span>` : '')
      : (stars ? `<span class="stage-stars">${stars}</span>` : '');

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `stage-card ${!isEndless && rec.stars ? 'cleared' : isEndless && bestDist > 0 ? 'cleared' : ''}`;
    btn.innerHTML = `
      <img src="${st.portrait}" alt="${st.bossName}">
      <div class="stage-info">
        <strong>${st.title}</strong>
        <small>${st.bossName}</small>
        <div class="stage-meta-row">
          <span class="stage-badge">${badgeText}</span>
          ${rightMeta}
        </div>
      </div>
    `;
    btn.addEventListener('click', () => startStage(idx, isEndless));
    grid.append(btn);
  }
}

function updateAudioUi(on) {
  $('#btn-audio').setAttribute('aria-pressed', String(on));
  $('#btn-audio').textContent = on ? '♪' : '♩';
  $('#btn-title-audio').textContent = on ? '声音：开启' : '声音：关闭';
  const launchBtn = $('#btn-launch-audio');
  if (launchBtn) {
    launchBtn.setAttribute('aria-pressed', String(on));
    launchBtn.textContent = on ? '♪' : '♩';
  }
}

function updateLaunchSaveBadge() {
  const badge = $('#launch-save-badge');
  if (!badge) return;
  const { clearedCount, totalStars } = getJourneyTotals();
  if (clearedCount > 0) {
    badge.textContent = `✦ 已点亮 ${clearedCount} / 6 关 · ${totalStars} / 18 ✦`;
    badge.classList.remove('hidden');
  } else {
    badge.classList.add('hidden');
  }
}

function drawLaunchFx(dt) {
  if (!launchCtx || !launchCanvas) return;
  launchFxTime += dt;
  const c = launchCtx;
  c.clearRect(0, 0, 960, 540);
  c.save();
  for (const m of launchMotes) {
    m.phase += dt * 2.1;
    m.x += m.vx * dt;
    m.y += m.vy * dt + Math.sin(m.phase) * 6 * dt;
    if (m.x < -16) m.x += 992;
    if (m.y < -16) m.y += 572;
    const glow = 0.25 + (Math.sin(m.phase * 1.3) + 1) * 0.34;
    const g = c.createRadialGradient(m.x, m.y, 0.5, m.x, m.y, m.r * 5.2);
    g.addColorStop(0, `rgba(255, 242, 186, ${glow})`);
    g.addColorStop(1, 'rgba(255, 224, 128, 0)');
    c.fillStyle = g;
    c.beginPath();
    c.arc(m.x, m.y, m.r * 5.2, 0, Math.PI * 2);
    c.fill();
  }
  c.restore();
}

function showLaunchScreen() {
  launchToken += 1;
  state = 'LAUNCH';
  updateLaunchSaveBadge();
  $('#title-screen').classList.add('hidden');
  const launchEl = $('#launch-screen');
  if (launchEl) {
    launchEl.classList.remove('hidden', 'exiting');
  }
  audio.startLaunchBgm(500);
}

async function enterFromLaunch(mode = 'story') {
  if (state !== 'LAUNCH' || !assetsReady) return;
  const tok = launchToken;
  setSelectedMode(mode);

  if (audio.enabled) {
    audio.unlockFromGesture();
    audio.startLaunchBgm(420);
    audio.playGoldenWave();
  }

  menuMusicTime = 0;
  audio.resetClock();
  state = 'TITLE';
  $('#title-screen').classList.remove('hidden');

  const launchEl = $('#launch-screen');
  if (launchEl) {
    launchEl.classList.add('exiting');
    window.setTimeout(() => {
      if (launchToken !== tok || state === 'LAUNCH') return;
      launchEl.classList.add('hidden');
      launchEl.classList.remove('exiting');
    }, 620);
  }
}

function openModal(el) {
  if (!el) return;
  el.classList.remove('is-open');
  el.classList.remove('hidden');
  void el.offsetWidth;
  el.classList.add('is-open');
}

function closeModal(el) {
  if (!el) return;
  el.classList.remove('is-open');
  el.classList.add('hidden');
}

function hideChapterBanner() {
  chapterToken += 1;
  if (chapterTimer) {
    clearTimeout(chapterTimer);
    chapterTimer = 0;
  }
  if (chapterCleanup) {
    chapterCleanup();
    chapterCleanup = null;
  }
  const el = $('#chapter-banner');
  if (el) {
    el.classList.remove('visible', 'fading');
    el.classList.add('hidden');
  }
}

function showChapterBanner(st, onDone) {
  hideChapterBanner();
  const el = $('#chapter-banner');
  if (!el || !st) {
    if (onDone) onDone();
    return;
  }
  const tok = chapterToken;
  $('#chapter-eyebrow').textContent = `CHAPTER ${st.id} · ${st.bossName}`;
  $('#chapter-title').textContent = st.title;
  $('#chapter-quote').textContent = st.chapterQuote || '';

  // Mount black curtain immediately at opacity 1, reveal typography smoothly
  el.classList.remove('hidden', 'fading', 'visible');
  el.style.opacity = '1';
  void el.offsetWidth;
  el.style.opacity = '';
  el.classList.add('visible');

  let finishedFade = false;
  const startedAt = performance.now();

  const beginFadeOut = () => {
    if (chapterToken !== tok || finishedFade) return;
    finishedFade = true;
    if (chapterTimer) {
      clearTimeout(chapterTimer);
      chapterTimer = 0;
    }
    if (chapterCleanup) {
      chapterCleanup();
      chapterCleanup = null;
    }
    el.classList.remove('visible');
    el.classList.add('fading');
    chapterTimer = window.setTimeout(() => {
      if (chapterToken !== tok) return;
      el.classList.remove('fading');
      el.classList.add('hidden');
      if (onDone) onDone();
    }, 850);
  };

  const onPointer = () => {
    if (performance.now() - startedAt < 700) return;
    beginFadeOut();
  };
  const onKey = (e) => {
    if (performance.now() - startedAt < 700) return;
    if (['Space', 'Enter', 'Escape', 'KeyJ', 'KeyK', 'KeyW', 'KeyD', 'KeyS'].includes(e.code)) {
      e.preventDefault();
      beginFadeOut();
    }
  };

  el.addEventListener('pointerdown', onPointer);
  window.addEventListener('keydown', onKey);
  chapterCleanup = () => {
    el.removeEventListener('pointerdown', onPointer);
    window.removeEventListener('keydown', onKey);
  };

  // Hold full black title card for 4.0 seconds before gradual 850ms fade-out
  chapterTimer = window.setTimeout(beginFadeOut, 4000);
}

function hideBossIntroBanner() {
  bossIntroToken += 1;
  if (bossIntroTimer) {
    clearTimeout(bossIntroTimer);
    bossIntroTimer = 0;
  }
  const el = $('#boss-intro-banner');
  if (el) {
    el.classList.remove('visible', 'fading');
    el.classList.add('hidden');
  }
}

function showBossIntroBanner(st) {
  hideBossIntroBanner();
  const el = $('#boss-intro-banner');
  if (!el || !st) return;
  const tok = bossIntroToken;
  $('#boss-intro-eyebrow').textContent = st.isStormClimax
    ? 'FINAL TRIAL · 终章试炼主宰'
    : `TRIAL GUARDIAN · 第 ${st.id} 关试炼主宰`;
  $('#boss-intro-name').textContent = st.bossName;
  $('#boss-intro-sub').textContent = st.bossTitle ? `「${st.bossTitle}」` : '';
  el.style.setProperty('--boss-accent', st.accent || '#e8ca89');

  el.classList.remove('hidden', 'fading', 'visible');
  void el.offsetWidth;
  el.classList.add('visible');

  bossIntroTimer = window.setTimeout(() => {
    if (bossIntroToken !== tok) return;
    el.classList.remove('visible');
    el.classList.add('fading');
    bossIntroTimer = window.setTimeout(() => {
      if (bossIntroToken !== tok) return;
      el.classList.remove('fading');
      el.classList.add('hidden');
    }, 460);
  }, 1750);
}

function hideBossHud() {
  const bh = $('#boss-hud');
  if (bh) {
    bh.classList.add('hidden');
    bh.classList.remove('visible', 'is-enraged', 'is-resonance');
  }
  lastBossNotchKey = '';
}

function renderStageSnapshot() {
  ctx.save();
  world.drawBackdrop(ctx, assets, engine.progress);
  world.drawGroundTrack(ctx, engine.gaps, engine.pools, assets, runner.x);
  coins.draw(ctx, assets);
  engine.draw(ctx, assets, world, runner);
  runner.draw(ctx, assets, world);
  world.drawForeground(ctx, assets, runner);
  ctx.restore();
}

async function startStage(index, practice = false) {
  currentStageIdx = Math.max(0, Math.min(STAGES.length - 1, index));
  const st = STAGES[currentStageIdx];
  practiceMode = practice;

  tryLockLandscape();
  audio.stopLaunchBgm(380);

  if (audio.enabled) {
    audio.unlockFromGesture();
  }

  await assets.preloadStage(st);
  hideChapterBanner();
  hideBossIntroBanner();
  hideBossHud();
  lastHeartsKey = '';
  cutscene.stop(false);
  audio.resetClock();
  audio.setWindLevel(0);
  audio.setDucked(false);
  world.slowMoTimer = 0;

  $('#launch-screen')?.classList.add('hidden');
  $('#title-screen').classList.add('hidden');
  closeModal($('#result-modal'));
  closeModal($('#gift-modal'));
  closeModal($('#gallery-modal'));

  runner.reset();
  coins.reset();
  engine.reset(st, practice);
  renderStageSnapshot();

  const beginStageRun = () => {
    input.buffers.jump = 0;
    input.buffers.shield = 0;
    input.buffers.slash = 0;
    state = 'RUNNING';
    lastNow = performance.now();
    $('#runner-hud').classList.remove('hidden');
    $('#touch-deck').classList.remove('hidden');
    updateHud();
    if (!practice) {
      if (st.cutscenes) cutscene.preload(st.cutscenes);
      if (st.embraceCutscenes) cutscene.preload(st.embraceCutscenes);
    }
  };

  if (practice) {
    $('#progress-track').classList.add('hidden');
    $('#endless-dist').classList.remove('hidden');
    beginStageRun();
  } else {
    $('#progress-track').classList.remove('hidden');
    $('#endless-dist').classList.add('hidden');
    $('#runner-hud').classList.add('hidden');
    $('#runner-whisper').classList.add('hidden');
    $('#touch-deck').classList.add('hidden');
    state = 'CHAPTER_INTRO';
    showChapterBanner(st, beginStageRun);
  }
}

function playCutsceneSequence(clips, onDone, posterSrc = '') {
  if (!clips || clips.length === 0) {
    onDone();
    return;
  }
  state = 'CUTSCENE';
  hideBossIntroBanner();
  hideBossHud();
  $('#runner-hud').classList.add('hidden');
  $('#runner-whisper').classList.add('hidden');
  $('#touch-deck').classList.add('hidden');
  closeModal($('#result-modal'));
  closeModal($('#gift-modal'));
  closeModal($('#gallery-modal'));
  $('#launch-screen')?.classList.add('hidden');
  $('#title-screen').classList.add('hidden');
  audio.stopLaunchBgm(260);
  audio.setWindLevel(0);
  audio.setDucked(true);
  audio.playCutscenePad();

  cutscene.play(clips, {
    muted: !audio.enabled,
    poster: posterSrc,
    onFinish: () => {
      audio.setDucked(false);
      onDone();
    },
  });
}

function onBossSpawned() {
  const st = STAGES[currentStageIdx];
  if (!st) return;
  world.triggerSlowMo(1.15, 0.36);
  world.triggerFlash(st.burstColor || '#ffe89c', 0.28);
  audio.playBossIntro(st.id);
  showBossIntroBanner(st);
  if (practiceMode) return;
  if (st.cutscenes) cutscene.preload(st.cutscenes);
  if (st.embraceCutscenes) cutscene.preload(st.embraceCutscenes);
}

function onStormBossDefeated() {
  const st = STAGES[currentStageIdx];
  playCutsceneSequence(st.cutscenes, () => {
    engine.enterSanctuary(runner);
    state = 'RUNNING';
    $('#runner-hud').classList.remove('hidden');
    $('#touch-deck').classList.remove('hidden');
    updateHud();
  }, st.bg);
}

function onStageCleared() {
  const st = STAGES[currentStageIdx];
  const stars = runner.hitsTaken === 0 ? 3 : runner.hitsTaken <= 2 ? 2 : 1;
  lastResultStars = stars;
  const prev = save[st.key] || { stars: 0, coins: 0, score: 0 };
  save[st.key] = {
    stars: Math.max(prev.stars, stars),
    coins: Math.max(prev.coins, runner.coins),
    score: Math.max(prev.score, runner.score),
  };
  writeSave(save);
  renderStageMap();

  if (st.isStormClimax) {
    playCutsceneSequence(st.embraceCutscenes, () => showGiftModal(), './assets/bg/embrace_end.webp');
  } else {
    playCutsceneSequence(st.cutscenes, () => showResultModal(true, stars), st.bg);
  }
}

function showResultModal(won, stars = 0) {
  const st = STAGES[currentStageIdx];
  lastResultStars = stars;
  state = 'MODAL';
  hideBossIntroBanner();
  hideBossHud();
  audio.setWindLevel(0);
  $('#touch-deck').classList.add('hidden');

  if (won) {
    $('#res-eyebrow').textContent = `STAGE ${st.id} CLEARED · 通关`;
    $('#res-title').textContent = st.clearTitle;
    $('#res-stars').innerHTML = Array.from({ length: stars }, (_, i) => `<span class="star-pop" style="--i:${i}">✦</span>`).join('');
    $('#res-desc').textContent = st.clearDesc;
    $('#btn-next-stage').classList.toggle('hidden', currentStageIdx >= STAGES.length - 1);
    $('#btn-replay-cutscene').classList.toggle('hidden', !(st.cutscenes && st.cutscenes.length > 0));
  } else {
    if (practiceMode) {
      const distM = Math.round(world.scrollDist / 25);
      const prev = save[st.key] || {};
      const isNewBest = distM > (prev.bestDist || 0) && distM > 0;
      save[st.key] = {
        ...prev,
        bestDist: Math.max(prev.bestDist || 0, distM),
        endlessScore: Math.max(prev.endlessScore || 0, runner.score),
      };
      writeSave(save);
      renderStageMap();
      $('#res-eyebrow').textContent = isNewBest ? 'NEW ENDLESS RECORD · 新纪录' : 'ENDLESS RUN · 无尽追光';
      $('#res-title').textContent = `${st.title} · ${distM} m`;
      $('#res-stars').textContent = isNewBest ? '✦ 新纪录 ✦' : '∞ 无尽挑战 ∞';
      $('#res-desc').textContent = `本次无尽追光奔跑 ${distM} 米（历史最佳 ${save[st.key].bestDist} 米）。`;
      $('#btn-next-stage').classList.add('hidden');
      $('#btn-replay-cutscene').classList.add('hidden');
      $('#res-stats').innerHTML = `
        <div class="stat-box"><strong>${distM} m</strong><span>奔跑距离</span></div>
        <div class="stat-box"><strong>${runner.score}</strong><span>得分</span></div>
        <div class="stat-box"><strong>${runner.coins}</strong><span>金币</span></div>
        <div class="stat-box"><strong>${runner.maxCombo}</strong><span>最高连击</span></div>
      `;
      openModal($('#result-modal'));
      return;
    }

    $('#res-eyebrow').textContent = 'BREATHE & TRY AGAIN';
    $('#res-title').textContent = '暂歇一步，再来一次';
    $('#res-stars').textContent = '✧ ✧ ✧';
    $('#res-desc').textContent = `留意 ${st.bossName} 的攻击靠近时瞬按【举盾】弹反，遇${st.obstacleName}按【挥剑】劈开。`;
    $('#btn-next-stage').classList.add('hidden');
    $('#btn-replay-cutscene').classList.add('hidden');
  }

  $('#res-stats').innerHTML = `
    <div class="stat-box"><strong>${runner.coins}</strong><span>金币</span></div>
    <div class="stat-box"><strong>${runner.score}</strong><span>得分</span></div>
    <div class="stat-box"><strong>${runner.perfectParries}</strong><span>完美弹反</span></div>
    <div class="stat-box"><strong>${runner.maxCombo}</strong><span>最高连击</span></div>
  `;

  openModal($('#result-modal'));
}

function showGiftModal(fromGallery = false) {
  openedGiftFromGallery = Boolean(fromGallery);
  state = 'GIFT';
  audio.setWindLevel(0);
  applyDedication();
  $('#touch-deck').classList.add('hidden');
  if (openedGiftFromGallery) {
    const { clearedCount, totalStars } = getJourneyTotals();
    $('#gift-summary').textContent = `六关累计点亮 ${clearedCount}/6 关 · 共 ${totalStars}/18 ✦`;
  } else {
    $('#gift-summary').textContent = `最终关金币 ${runner.coins} · 得分 ${runner.score} · 完美弹反 ${runner.perfectParries} 次`;
  }
  openModal($('#gift-modal'));
  audio.playEmbraceChord();
}

function getJourneyTotals() {
  let clearedCount = 0;
  let totalStars = 0;
  for (const st of STAGES) {
    const rec = save[st.key] || {};
    if (rec.stars) {
      clearedCount += 1;
      totalStars += rec.stars;
    }
  }
  return { clearedCount, totalStars };
}

function closeGallery() {
  closeModal($('#gallery-modal'));
}

function openGallery(tab = activeGalleryTab, fromLaunch = null) {
  if (fromLaunch !== null) {
    galleryReturnState = fromLaunch ? 'LAUNCH' : 'TITLE';
  }
  activeGalleryTab = tab || 'cutscenes';
  for (const btn of document.querySelectorAll('.gallery-tab')) {
    btn.classList.toggle('active', btn.dataset.galleryTab === activeGalleryTab);
  }
  renderGallery();
  openModal($('#gallery-modal'));
}

async function replayFromGallery(clips, posterSrc = '') {
  if (audio.enabled) {
    audio.unlockFromGesture();
  }
  closeGallery();
  playCutsceneSequence(clips, () => {
    if (galleryReturnState === 'LAUNCH') {
      showLaunchScreen();
    } else {
      state = 'TITLE';
      $('#title-screen').classList.remove('hidden');
      audio.startLaunchBgm(500);
    }
    openGallery('cutscenes');
  }, posterSrc);
}

function renderGallery() {
  const { clearedCount, totalStars } = getJourneyTotals();
  $('#gallery-progress').textContent = `已点亮 ${clearedCount} / ${STAGES.length} 关 · ${totalStars} / 18 ✦`;
  const body = $('#gallery-body');
  body.innerHTML = '';

  if (activeGalleryTab === 'cutscenes') {
    const grid = document.createElement('div');
    grid.className = 'memory-grid';
    STAGES.forEach((st) => {
      const rec = save[st.key] || {};
      const card = document.createElement('article');
      card.className = 'memory-card';
      card.innerHTML = `
        <div class="memory-thumb">
          <img src="${st.bg}" alt="${st.title}">
          <div class="memory-badge-row">
            <span class="memory-tag">第 ${st.id} 关 · ${st.bossName}</span>
            <span class="memory-seal">${rec.stars ? '已印刻 ' + '✦'.repeat(rec.stars) : '试炼记忆'}</span>
          </div>
        </div>
        <div class="memory-content">
          <h3>${st.title}</h3>
          <p>${st.clearDesc}</p>
          <button class="memory-play-btn" type="button">播放过场 (${st.cutscenes.length} 段) ▶</button>
        </div>
      `;
      card.querySelector('.memory-play-btn').addEventListener('click', () => replayFromGallery(st.cutscenes, st.bg));
      grid.append(card);
    });

    const storm = STAGES[5];
    const stormRec = save[storm.key] || {};
    const embraceCard = document.createElement('article');
    embraceCard.className = 'memory-card is-embrace';
    embraceCard.innerHTML = `
      <div class="memory-thumb">
        <img src="./assets/bg/embrace_end.webp" alt="终于抱住你">
        <div class="memory-badge-row">
          <span class="memory-tag">终幕尾声 · 树根圣所</span>
          <span class="memory-seal">${stormRec.stars ? '已通关拥抱 ✦' : '终章记忆'}</span>
        </div>
      </div>
      <div class="memory-content">
        <h3>终于，抱住你</h3>
        <p>${storm.embraceCutscenes[0].caption}</p>
        <button class="memory-play-btn" type="button">重温终幕拥抱动画 ▶</button>
      </div>
    `;
    embraceCard.querySelector('.memory-play-btn').addEventListener('click', () => replayFromGallery(storm.embraceCutscenes, './assets/bg/embrace_end.webp'));
    grid.append(embraceCard);
    body.append(grid);
    return;
  }

  if (activeGalleryTab === 'bestiary') {
    const grid = document.createElement('div');
    grid.className = 'bestiary-grid';
    STAGES.forEach((st, idx) => {
      const rec = save[st.key] || {};
      const card = document.createElement('article');
      card.className = 'bestiary-card';
      card.innerHTML = `
        <div class="bestiary-banner" style="background-image: url('${st.bg}')">
          <img class="bestiary-portrait" src="${st.portrait}" alt="${st.bossName}">
          <div class="bestiary-head">
            <h3>${st.bossName}</h3>
            <small>第 ${st.id} 关 · ${st.bossTitle}</small>
          </div>
        </div>
        <div class="bestiary-body">
          <p class="bestiary-lore">${st.bossLore}</p>
          <p class="bestiary-tip">对策：${st.bossWhisper}</p>
          <div class="bestiary-footer">
            <span>${rec.score ? `最佳 ${rec.score} 分 · ${'✦'.repeat(rec.stars || 0)}` : '尚未记录最高分'}</span>
            <button class="memory-play-btn" type="button">前往挑战 →</button>
          </div>
        </div>
      `;
      card.querySelector('.memory-play-btn').addEventListener('click', () => {
        closeGallery();
        startStage(idx, false);
      });
      grid.append(card);
    });
    body.append(grid);
    return;
  }

  // Postcard tab
  const panel = document.createElement('div');
  panel.className = 'gallery-postcard-panel';
  panel.innerHTML = `
    <div class="gallery-postcard-art">
      <img src="./assets/bg/embrace_end.webp" alt="为了抱住你 纪念明信片">
    </div>
    <div class="gallery-postcard-info">
      <div class="gallery-postcard-letter">
        <strong>致 ${dedication.to}：</strong>
        <p>${dedication.msg}</p>
        <span>—— ${dedication.from}</span>
      </div>
      <div class="gallery-postcard-actions">
        <button id="btn-gallery-open-gift" class="primary-btn full" type="button">打开完整纪念卡 / 定制寄语 ✉</button>
        <button id="btn-gallery-save-png" class="secondary-btn full" type="button">直接保存纪念明信片 (PNG)</button>
      </div>
    </div>
  `;
  panel.querySelector('#btn-gallery-open-gift').addEventListener('click', () => {
    closeGallery();
    showGiftModal(true);
  });
  panel.querySelector('#btn-gallery-save-png').addEventListener('click', exportPostcardPng);
  body.append(panel);
}

function renderHeartSvg(filled, low) {
  const cls = filled ? (low ? 'heart-svg on low' : 'heart-svg on') : 'heart-svg off';
  const body = filled
    ? '<path d="M12 20.6C11.7 20.6 3.4 15.1 3.4 8.7C3.4 5.8 5.6 3.7 8.3 3.7C9.9 3.7 11.2 4.5 12 5.7C12.8 4.5 14.1 3.7 15.7 3.7C18.4 3.7 20.6 5.8 20.6 8.7C20.6 15.1 12.3 20.6 12 20.6Z" fill="#ea6a5b" stroke="#f5d58c" stroke-width="1.5" stroke-linejoin="round"/><path d="M7.2 6.8C6 7.4 5.4 8.6 5.6 9.9" stroke="#ffe7dc" stroke-width="1.35" stroke-linecap="round" fill="none"/>'
    : '<path d="M12 20.6C11.7 20.6 3.4 15.1 3.4 8.7C3.4 5.8 5.6 3.7 8.3 3.7C9.9 3.7 11.2 4.5 12 5.7C12.8 4.5 14.1 3.7 15.7 3.7C18.4 3.7 20.6 5.8 20.6 8.7C20.6 15.1 12.3 20.6 12 20.6Z" fill="rgba(16, 26, 21, 0.55)" stroke="rgba(232, 202, 137, 0.34)" stroke-width="1.3" stroke-linejoin="round"/>';
  return `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${body}</svg>`;
}

function renderBossNotches(key, marks) {
  if (lastBossNotchKey === key) return;
  lastBossNotchKey = key;
  const wrap = $('#boss-bar-notches');
  if (!wrap) return;
  wrap.innerHTML = marks
    .map((m) => `<span class="boss-notch${m.major ? ' is-enrage-mark' : ''}" style="left:${m.pct}%"></span>`)
    .join('');
}

function updateHud() {
  const st = STAGES[currentStageIdx];
  const hKey = `${runner.hearts}/${runner.maxHearts}`;
  if (hKey !== lastHeartsKey) {
    lastHeartsKey = hKey;
    const low = runner.hearts > 0 && runner.hearts <= 2;
    let hearts = '';
    for (let i = 0; i < runner.maxHearts; i += 1) {
      hearts += renderHeartSvg(i < runner.hearts, low);
    }
    $('#hud-hearts').innerHTML = hearts;
  }
  $('#hud-act').textContent = engine.sanctuary
    ? '终幕 · 树根圣所'
    : practiceMode
      ? `${st.title} · 练手`
      : st.title;

  $('#hud-coins').textContent = String(runner.coins);
  $('#hud-score').textContent = String(runner.score);

  const wFill = $('#warmth-fill');
  const wLabel = $('#warmth-label');
  const wBar = wFill ? wFill.closest('.warmth-bar') : null;
  if (wFill && wLabel) {
    const wPct = runner.isBursting ? Math.round((runner.burstTimer / 4.0) * 100) : Math.round(runner.warmth);
    wFill.style.width = `${Math.max(0, Math.min(100, wPct))}%`;
    wFill.classList.toggle('bursting', runner.isBursting);
    if (wBar) wBar.classList.toggle('is-bursting', runner.isBursting);
    wLabel.textContent = runner.isBursting
      ? `限时护盾 ${runner.burstTimer.toFixed(1)}s`
      : `暖光 ${Math.round(runner.warmth)}%`;
  }

  const comboEl = $('#hud-combo');
  if (runner.combo >= 2) {
    comboEl.textContent = `连击 x${runner.combo}`;
    comboEl.classList.remove('hidden');
  } else {
    comboEl.classList.add('hidden');
  }

  $('#resonance-wrap').classList.add('hidden');

  const activeBoss = engine.boss && !engine.boss.defeated && !engine.sanctuary ? engine.boss : null;
  const bossHud = $('#boss-hud');
  if (activeBoss && bossHud) {
    $('#progress-track').classList.add('hidden');
    bossHud.classList.remove('hidden');
    bossHud.classList.add('visible');
    bossHud.style.setProperty('--boss-accent', st.accent || '#e8ca89');
    $('#boss-hud-name').textContent = st.bossName;

    if (st.isStormClimax) {
      bossHud.classList.add('is-resonance');
      bossHud.classList.toggle('is-enraged', (activeBoss.stormPhase || 1) >= 3);
      const pct = Math.max(0, Math.min(100, activeBoss.resonance));
      $('#boss-hud-tag').textContent = `终章共鸣 · 第 ${activeBoss.stormPhase || 1} 阶段`;
      $('#boss-bar-fill').style.width = `${pct.toFixed(1)}%`;
      $('#boss-bar-trail').style.width = `${pct.toFixed(1)}%`;
      $('#boss-hud-meta').textContent = `暖光共鸣 ${Math.round(pct)}% · 破雪驱暗`;
      renderBossNotches('storm-3phase', [
        { pct: 35, major: true },
        { pct: 70, major: true },
      ]);
    } else {
      bossHud.classList.remove('is-resonance');
      bossHud.classList.toggle('is-enraged', Boolean(activeBoss.enraged));
      const pct = Math.max(0, Math.min(100, (activeBoss.hp / activeBoss.maxHp) * 100));
      $('#boss-hud-tag').textContent = activeBoss.enraged ? '狂暴阶段' : (st.bossTitle || '试炼主宰');
      $('#boss-bar-fill').style.width = `${pct.toFixed(1)}%`;
      $('#boss-bar-trail').style.width = `${pct.toFixed(1)}%`;
      $('#boss-hud-meta').textContent = `HP ${activeBoss.hp} / ${activeBoss.maxHp}`;

      const enrageIdx = Math.ceil(activeBoss.maxHp * 0.5);
      const marks = [];
      for (let i = 1; i < activeBoss.maxHp; i += 1) {
        marks.push({ pct: (i / activeBoss.maxHp) * 100, major: i === enrageIdx });
      }
      renderBossNotches(`${st.key}:${activeBoss.maxHp}`, marks);
    }
  } else {
    hideBossHud();
    if (!practiceMode) $('#progress-track').classList.remove('hidden');
  }

  if (!practiceMode) {
    const pct = Math.min(100, Math.round(engine.progress * 100));
    $('#progress-fill').style.width = `${pct}%`;
    $('#progress-marker').style.left = `${pct}%`;
  } else {
    $('#endless-dist').textContent = `${Math.round(world.scrollDist / 25)} m`;
  }

  const wEl = $('#runner-whisper');
  if (engine.whisper) {
    wEl.textContent = engine.whisper;
    wEl.classList.remove('hidden');
  } else {
    wEl.classList.add('hidden');
  }
}

function exportPostcardPng() {
  const W = 1200;
  const H = 1520;
  const off = document.createElement('canvas');
  off.width = W;
  off.height = H;
  const c = off.getContext('2d');

  c.fillStyle = '#f5f0e5';
  c.fillRect(0, 0, W, H);
  c.strokeStyle = '#c89b52';
  c.lineWidth = 4;
  c.strokeRect(36, 36, W - 72, H - 72);

  const img = assets.get('bg:embrace_end');
  const ax = 84;
  const ay = 96;
  const aw = W - 168;
  const ah = Math.round(aw * 9 / 16);
  if (img && img.naturalWidth > 0) c.drawImage(img, ax, ay, aw, ah);

  c.fillStyle = '#b8914f';
  c.font = '500 22px "PingFang SC", sans-serif';
  c.textAlign = 'center';
  c.fillText('TO EMBRACE YOU · 六关通关纪念明信片', W / 2, ay + ah + 84);

  c.fillStyle = '#2a241b';
  c.font = '600 56px "Songti SC", "STSong", serif';
  c.fillText('为了抱住你', W / 2, ay + ah + 158);

  c.textAlign = 'left';
  c.font = '600 30px "Songti SC", "STSong", serif';
  c.fillText(`致 ${dedication.to}：`, 128, ay + ah + 250);

  c.font = '400 30px "Songti SC", "STSong", serif';
  let line = '';
  let y = ay + ah + 314;
  for (const ch of dedication.msg) {
    if (c.measureText(line + ch).width > W - 256) {
      c.fillText(line, 128, y);
      line = ch;
      y += 50;
    } else {
      line += ch;
    }
  }
  if (line) c.fillText(line, 128, y);

  c.textAlign = 'right';
  c.fillStyle = '#6b5e49';
  c.font = '500 26px "Songti SC", "STSong", serif';
  c.fillText(`—— ${dedication.from}`, W - 128, H - 140);

  const a = document.createElement('a');
  a.href = off.toDataURL('image/png');
  a.download = '为了抱住你_六关通关明信片.png';
  document.body.appendChild(a);
  a.click();
  a.remove();
}

/* ---------- Events ---------- */

$('#btn-mode-story')?.addEventListener('click', () => enterFromLaunch('story'));
$('#btn-mode-endless')?.addEventListener('click', () => enterFromLaunch('endless'));
$('#btn-launch-audio')?.addEventListener('click', async () => {
  const on = await audio.toggle().catch(() => false);
  updateAudioUi(on);
});
$('#btn-launch-gallery')?.addEventListener('click', () => openGallery('cutscenes', true));
$('#btn-back-launch')?.addEventListener('click', showLaunchScreen);

for (const modeTab of document.querySelectorAll('.mode-tab')) {
  modeTab.addEventListener('click', () => setSelectedMode(modeTab.dataset.mode));
}

$('#btn-start-journey').addEventListener('click', () => startStage(0, selectedMode === 'endless'));

$('#btn-open-gallery').addEventListener('click', () => openGallery('cutscenes', false));
$('#btn-gallery-close').addEventListener('click', closeGallery);
$('#gallery-modal').addEventListener('click', (e) => {
  if (e.target === $('#gallery-modal')) closeGallery();
});
for (const tabBtn of document.querySelectorAll('.gallery-tab')) {
  tabBtn.addEventListener('click', () => openGallery(tabBtn.dataset.galleryTab));
}
window.addEventListener('keydown', (e) => {
  if (e.code === 'Escape' && !$('#gallery-modal').classList.contains('hidden')) {
    closeGallery();
    return;
  }
  if (e.code === 'Enter' && state === 'LAUNCH' && assetsReady && $('#gallery-modal').classList.contains('hidden')) {
    e.preventDefault();
    enterFromLaunch('story');
  }
});

$('#btn-title-audio').addEventListener('click', async () => {
  const on = await audio.toggle().catch(() => false);
  updateAudioUi(on);
});

$('#btn-audio').addEventListener('click', async () => {
  const on = await audio.toggle().catch(() => false);
  updateAudioUi(on);
});

$('#btn-menu').addEventListener('click', () => {
  hideChapterBanner();
  hideBossIntroBanner();
  hideBossHud();
  cutscene.stop(false);
  audio.resetClock();
  audio.setWindLevel(0);
  audio.setDucked(false);
  world.slowMoTimer = 0;
  state = 'TITLE';
  $('#runner-hud').classList.add('hidden');
  $('#runner-whisper').classList.add('hidden');
  $('#touch-deck').classList.add('hidden');
  closeModal($('#result-modal'));
  closeModal($('#gift-modal'));
  $('#title-screen').classList.remove('hidden');
  audio.startLaunchBgm(500);
});

$('#btn-next-stage').addEventListener('click', () => startStage(currentStageIdx + 1, false));
$('#btn-replay-cutscene').addEventListener('click', () => {
  const st = STAGES[currentStageIdx];
  playCutsceneSequence(st.cutscenes, () => showResultModal(true, lastResultStars), st.bg);
});
$('#btn-restart').addEventListener('click', () => startStage(currentStageIdx, practiceMode));
$('#btn-practice-stage').addEventListener('click', () => startStage(currentStageIdx, true));

$('#btn-to-title').addEventListener('click', () => {
  hideBossHud();
  cutscene.stop(false);
  audio.resetClock();
  audio.setWindLevel(0);
  audio.setDucked(false);
  closeModal($('#result-modal'));
  $('#runner-hud').classList.add('hidden');
  $('#runner-whisper').classList.add('hidden');
  $('#touch-deck').classList.add('hidden');
  $('#title-screen').classList.remove('hidden');
  state = 'TITLE';
  audio.startLaunchBgm(500);
});

$('#btn-gift-close').addEventListener('click', () => {
  hideBossHud();
  cutscene.stop(false);
  audio.resetClock();
  audio.setWindLevel(0);
  audio.setDucked(false);
  closeModal($('#gift-modal'));
  $('#runner-hud').classList.add('hidden');
  $('#touch-deck').classList.add('hidden');
  $('#title-screen').classList.remove('hidden');
  state = 'TITLE';
  audio.startLaunchBgm(500);
});

$('#btn-gift-title').addEventListener('click', () => {
  hideBossHud();
  cutscene.stop(false);
  audio.resetClock();
  audio.setWindLevel(0);
  audio.setDucked(false);
  closeModal($('#gift-modal'));
  $('#runner-hud').classList.add('hidden');
  $('#touch-deck').classList.add('hidden');
  $('#title-screen').classList.remove('hidden');
  state = 'TITLE';
  audio.startLaunchBgm(500);
});

$('#btn-replay-embrace').addEventListener('click', () => {
  const st = STAGES[5];
  playCutsceneSequence(st.embraceCutscenes, () => showGiftModal(openedGiftFromGallery), './assets/bg/embrace_end.webp');
});

$('#btn-save-postcard').addEventListener('click', exportPostcardPng);
$('#btn-customize-toggle').addEventListener('click', () => $('#gift-form').classList.toggle('hidden'));

$('#gift-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  dedication = {
    custom: true,
    to: $('#in-to').value.trim() || '勇敢又温柔的你',
    from: $('#in-from').value.trim() || '一直陪伴在旁的盾牌',
    msg: $('#in-msg').value.trim() || '原来我走过的一切漫长与颠簸，都是为了稳稳抱住你。',
  };
  applyDedication();
  const url = new URL(window.location.href);
  url.search = '';
  url.searchParams.set('to', dedication.to);
  url.searchParams.set('from', dedication.from);
  url.searchParams.set('msg', dedication.msg);
  let copied = false;
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(url.toString());
      copied = true;
    }
  } catch {}
  $('#copy-status').textContent = copied ? '已复制专属链接，快分享吧！' : url.toString();
});

/* ---------- Main Loop ---------- */

function frame(now) {
  requestAnimationFrame(frame);
  const rawDt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
  lastNow = now;

  if (state === 'LAUNCH') {
    drawLaunchFx(rawDt);
    return;
  }

  if (state === 'TITLE') {
    return;
  }

  if (state !== 'RUNNING') return;

  input.update(rawDt);

  const timeScale = world.getTimeScale(rawDt);
  const dt = rawDt * timeScale;

  if (world.hitStop > 0) {
    world.hitStop = Math.max(0, world.hitStop - rawDt);
  } else {
    engine.update(dt, runner, coins, audio, world, onStageCleared, {
      onBossSpawn: onBossSpawned,
      onStormDefeated: onStormBossDefeated,
    });
    world.update(dt, engine.getEffectiveSpeed(runner));
    runner.update(dt, input, audio, world, engine.gaps, !engine.sanctuary, engine.getEffectiveSpeed(runner), engine.platforms, engine.windPush);

    if (runner.hearts <= 0) {
      hideChapterBanner();
      showResultModal(false);
    } else {
      updateHud();
    }
  }

  ctx.save();
  if (world.shakeTime > 0) {
    const mag = world.shakeAmp * (world.shakeTime / 0.22);
    ctx.translate((Math.random() - 0.5) * mag * 2, (Math.random() - 0.5) * mag * 2);
  }

  world.drawBackdrop(ctx, assets, engine.progress);
  world.drawGroundTrack(ctx, engine.gaps, engine.pools, assets, runner.x);
  coins.draw(ctx, assets);
  engine.draw(ctx, assets, world, runner);
  runner.draw(ctx, assets, world);
  world.drawForeground(ctx, assets, runner);
  ctx.restore();
}

async function boot() {
  syncViewportMode();
  applyDedication();
  renderStageMap();
  updateLaunchSaveBadge();
  updateAudioUi(true);
  requestAnimationFrame(frame);

  // Music is default ON: attempt immediate autoplay; capture-phase gesture unlocks if browser restricts autoplay
  audio.tryAutoplayLaunch().catch(() => {});

  const unlockFromGesture = (e) => {
    if (!audio.enabled) return;
    if (e.target && e.target.closest && e.target.closest('#btn-launch-audio, #btn-title-audio, #btn-audio')) return;
    audio.unlockFromGesture();
    const ctxReady = audio.ctx && audio.ctx.state === 'running';
    const bgmReady = !audio.launchWanted || (audio.launchAudio && !audio.launchAudio.paused);
    if (ctxReady && bgmReady) {
      window.removeEventListener('pointerdown', unlockFromGesture, true);
      window.removeEventListener('touchstart', unlockFromGesture, true);
      window.removeEventListener('keydown', unlockFromGesture, true);
    }
  };
  window.addEventListener('pointerdown', unlockFromGesture, true);
  window.addEventListener('touchstart', unlockFromGesture, true);
  window.addEventListener('keydown', unlockFromGesture, true);

  const loadFill = $('#launch-load-fill');
  const loadText = $('#launch-load-text');
  await assets.preloadAllStages(STAGES, (done, total) => {
    const pct = total > 0 ? Math.round((done / total) * 100) : 100;
    if (loadFill) loadFill.style.width = `${pct}%`;
    if (loadText) loadText.textContent = `正在展开六重绘本画卷… ${pct}%`;
  });

  assetsReady = true;
  $('#launch-loader')?.classList.add('hidden');
  $('#launch-actions')?.classList.remove('hidden');
}

boot();
