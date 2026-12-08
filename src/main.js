/**
 * Main Entry for 《为了抱住你 · 追光行》 Complete 6-Stage Edition
 */

import { AssetStore } from './engine/assets.js';
import { CutscenePlayer } from './engine/cutscene.js';
import { RunnerInput } from './engine/input.js';
import { RhythmAudio } from './engine/rhythm-audio.js';
import { WorldRenderer } from './game/world.js';
import { Runner } from './game/runner.js';
import { CoinSystem } from './game/coins.js';
import { STAGES } from './stages/stages-meta.js';
import { StageEngine } from './stages/stage-engine.js';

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
  badgeEl: $('#cutscene-badge'),
  captionEl: $('#cutscene-caption'),
  progressFill: $('#cutscene-progress-fill'),
  skipBtn: $('#btn-cutscene-skip'),
  unmuteBtn: $('#btn-cutscene-unmute'),
});

input.bindTouchDeck($('#touch-deck'));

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

let state = 'TITLE'; // TITLE | RUNNING | CUTSCENE | MODAL | GIFT
let currentStageIdx = 0;
let practiceMode = false;
let lastResultStars = 0;
let lastNow = performance.now();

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
  }
  $('#gift-to').textContent = `致 ${dedication.to}：`;
  $('#gift-msg').textContent = dedication.msg;
  $('#gift-from').textContent = `—— ${dedication.from}`;
  $('#in-to').value = dedication.to;
  $('#in-from').value = dedication.from;
  $('#in-msg').value = dedication.msg;
}

function renderStageMap() {
  const grid = $('#stages-grid');
  grid.innerHTML = '';
  for (const [idx, st] of STAGES.entries()) {
    const rec = save[st.key] || {};
    const stars = rec.stars ? '✦'.repeat(rec.stars) : '';
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `stage-card ${rec.stars ? 'cleared' : ''}`;
    btn.innerHTML = `
      <img src="${st.portrait}" alt="${st.bossName}">
      <div class="stage-info">
        <strong>${st.title}</strong>
        <small>${st.bossName}</small>
        <div class="stage-meta-row">
          <span class="stage-badge">${rec.stars ? '已通关' : '可挑战 ▶'}</span>
          ${stars ? `<span class="stage-stars">${stars}</span>` : ''}
        </div>
      </div>
    `;
    btn.addEventListener('click', () => startStage(idx, false));
    grid.append(btn);
  }
}

function updateAudioUi(on) {
  $('#btn-audio').setAttribute('aria-pressed', String(on));
  $('#btn-audio').textContent = on ? '♪' : '♩';
  $('#btn-title-audio').textContent = on ? '声音：开启' : '声音：关闭';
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

async function startStage(index, practice = false) {
  currentStageIdx = Math.max(0, Math.min(STAGES.length - 1, index));
  const st = STAGES[currentStageIdx];
  practiceMode = practice;

  tryLockLandscape();

  if (!audio.enabled) {
    const on = await audio.enable().catch(() => false);
    updateAudioUi(on);
  }

  await assets.preloadStage(st);
  cutscene.stop(false);
  audio.setDucked(false);
  state = 'RUNNING';
  $('#title-screen').classList.add('hidden');
  closeModal($('#result-modal'));
  closeModal($('#gift-modal'));
  $('#runner-hud').classList.remove('hidden');
  $('#touch-deck').classList.remove('hidden');

  runner.reset();
  coins.reset();
  engine.reset(st, practice);

  if (practice) {
    $('#progress-track').classList.add('hidden');
    $('#endless-dist').classList.remove('hidden');
  } else {
    $('#progress-track').classList.remove('hidden');
    $('#endless-dist').classList.add('hidden');
  }
  updateHud();
}

function playCutsceneSequence(clips, onDone) {
  if (!clips || clips.length === 0) {
    onDone();
    return;
  }
  state = 'CUTSCENE';
  $('#runner-hud').classList.add('hidden');
  $('#runner-whisper').classList.add('hidden');
  $('#touch-deck').classList.add('hidden');
  closeModal($('#result-modal'));
  closeModal($('#gift-modal'));
  $('#title-screen').classList.add('hidden');
  audio.setDucked(true);
  audio.playCutscenePad();

  cutscene.play(clips, {
    muted: !audio.enabled,
    onFinish: () => {
      audio.setDucked(false);
      onDone();
    },
  });
}

function onBossSpawned() {
  const st = STAGES[currentStageIdx];
  if (!st || practiceMode) return;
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
  });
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
    playCutsceneSequence(st.embraceCutscenes, () => showGiftModal());
  } else {
    playCutsceneSequence(st.cutscenes, () => showResultModal(true, stars));
  }
}

function showResultModal(won, stars = 0) {
  const st = STAGES[currentStageIdx];
  lastResultStars = stars;
  state = 'MODAL';
  $('#touch-deck').classList.add('hidden');

  if (won) {
    $('#res-eyebrow').textContent = `STAGE ${st.id} CLEARED · 通关`;
    $('#res-title').textContent = st.clearTitle;
    $('#res-stars').innerHTML = Array.from({ length: stars }, (_, i) => `<span class="star-pop" style="--i:${i}">✦</span>`).join('');
    $('#res-desc').textContent = st.clearDesc;
    $('#btn-next-stage').classList.toggle('hidden', currentStageIdx >= STAGES.length - 1);
    $('#btn-replay-cutscene').classList.toggle('hidden', !(st.cutscenes && st.cutscenes.length > 0));
  } else {
    $('#res-eyebrow').textContent = 'BREATHE & TRY AGAIN';
    $('#res-title').textContent = practiceMode ? `${st.title} 练手结束` : '暂歇一步，再来一次';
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

function showGiftModal() {
  state = 'GIFT';
  applyDedication();
  $('#touch-deck').classList.add('hidden');
  $('#gift-summary').textContent = `最终关金币 ${runner.coins} · 得分 ${runner.score} · 完美弹反 ${runner.perfectParries} 次`;
  openModal($('#gift-modal'));
  audio.playEmbraceChord();
}

function updateHud() {
  const st = STAGES[currentStageIdx];
  let hearts = '';
  for (let i = 0; i < runner.maxHearts; i += 1) {
    hearts += `<span class="${i < runner.hearts ? 'heart-on' : 'heart-off'}">♥</span>`;
  }
  $('#hud-hearts').innerHTML = hearts;
  $('#hud-act').textContent = engine.sanctuary
    ? '终幕 · 树根圣所'
    : practiceMode
      ? `${st.title} · 练手`
      : st.title;

  $('#hud-coins').textContent = String(runner.coins);
  $('#hud-score').textContent = String(runner.score);

  const comboEl = $('#hud-combo');
  if (runner.combo >= 2) {
    comboEl.textContent = `连击 x${runner.combo}`;
    comboEl.classList.remove('hidden');
  } else {
    comboEl.classList.add('hidden');
  }

  if (st.isStormClimax && engine.boss && !engine.boss.defeated) {
    $('#resonance-wrap').classList.remove('hidden');
    $('#resonance-fill').style.width = `${Math.min(100, Math.round(engine.boss.resonance))}%`;
  } else {
    $('#resonance-wrap').classList.add('hidden');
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

$('#btn-start-journey').addEventListener('click', () => startStage(0, false));

$('#btn-title-audio').addEventListener('click', async () => {
  const on = await audio.toggle().catch(() => false);
  updateAudioUi(on);
});

$('#btn-audio').addEventListener('click', async () => {
  const on = await audio.toggle().catch(() => false);
  updateAudioUi(on);
});

$('#btn-menu').addEventListener('click', () => {
  cutscene.stop(false);
  audio.setDucked(false);
  state = 'TITLE';
  $('#runner-hud').classList.add('hidden');
  $('#runner-whisper').classList.add('hidden');
  $('#touch-deck').classList.add('hidden');
  closeModal($('#result-modal'));
  closeModal($('#gift-modal'));
  $('#title-screen').classList.remove('hidden');
});

$('#btn-next-stage').addEventListener('click', () => startStage(currentStageIdx + 1, false));
$('#btn-replay-cutscene').addEventListener('click', () => {
  const st = STAGES[currentStageIdx];
  playCutsceneSequence(st.cutscenes, () => showResultModal(true, lastResultStars));
});
$('#btn-restart').addEventListener('click', () => startStage(currentStageIdx, false));
$('#btn-practice-stage').addEventListener('click', () => startStage(currentStageIdx, true));

$('#btn-to-title').addEventListener('click', () => {
  cutscene.stop(false);
  audio.setDucked(false);
  closeModal($('#result-modal'));
  $('#runner-hud').classList.add('hidden');
  $('#runner-whisper').classList.add('hidden');
  $('#touch-deck').classList.add('hidden');
  $('#title-screen').classList.remove('hidden');
  state = 'TITLE';
});

$('#btn-gift-close').addEventListener('click', () => {
  cutscene.stop(false);
  audio.setDucked(false);
  closeModal($('#gift-modal'));
  $('#runner-hud').classList.add('hidden');
  $('#touch-deck').classList.add('hidden');
  $('#title-screen').classList.remove('hidden');
  state = 'TITLE';
});

$('#btn-gift-title').addEventListener('click', () => {
  cutscene.stop(false);
  audio.setDucked(false);
  closeModal($('#gift-modal'));
  $('#runner-hud').classList.add('hidden');
  $('#touch-deck').classList.add('hidden');
  $('#title-screen').classList.remove('hidden');
  state = 'TITLE';
});

$('#btn-replay-embrace').addEventListener('click', () => {
  const st = STAGES[5];
  playCutsceneSequence(st.embraceCutscenes, () => showGiftModal());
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

  if (state !== 'RUNNING') return;

  input.update(rawDt);

  if (world.hitStop > 0) {
    world.hitStop = Math.max(0, world.hitStop - rawDt);
  } else {
    engine.update(rawDt, runner, coins, audio, world, onStageCleared, {
      onBossSpawn: onBossSpawned,
      onStormDefeated: onStormBossDefeated,
    });
    world.update(rawDt, engine.getEffectiveSpeed(runner));
    runner.update(rawDt, input, audio, world, engine.gaps, !engine.sanctuary, engine.getEffectiveSpeed(runner), engine.platforms, engine.windPush);

    if (runner.hearts <= 0) {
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
  world.drawGroundTrack(ctx, engine.gaps, engine.pools);
  coins.draw(ctx);
  engine.draw(ctx, assets, world, runner);
  runner.draw(ctx, assets);
  world.drawForeground(ctx, assets);
  ctx.restore();
}

async function boot() {
  syncViewportMode();
  applyDedication();
  renderStageMap();
  await assets.preloadAllStages(STAGES);
  requestAnimationFrame(frame);
}

boot();
