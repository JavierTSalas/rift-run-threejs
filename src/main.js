import './style.css';
import { createRun } from './game.js';
import { createWorld } from './world.js';

const byId = id => document.getElementById(id);
const arena = document.querySelector('.arena');
const canvas = byId('playfield');
const hud = document.querySelector('.hud');
const start = byId('start');
const pause = byId('pause');
const sound = byId('sound');
const overlay = byId('overlay');
const overlayAction = byId('overlay-action');
const overlaySecondary = byId('overlay-secondary');
const progress = byId('route-progress');
const callout = byId('callout');
const scoreLabel = byId('score');
const squadLabel = byId('squad');
const phaseLabel = byId('phase');
const percentLabel = byId('percent');
const bestLabel = byId('best');
const readyPanel = byId('ready-panel');
const runHint = byId('run-hint');
const keys = new Set();
const steeringKeys = new Set(['ArrowLeft', 'KeyA', 'ArrowRight', 'KeyD']);
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const scoreText = score => String(score).padStart(5, '0');

function readSetting(key) {
  try { return localStorage.getItem('rift-run:' + key); }
  catch { return null; }
}

function writeSetting(key, value) {
  try { localStorage.setItem('rift-run:' + key, String(value)); }
  catch { /* Keep the session playable when storage is unavailable. */ }
}

let muted = readSetting('muted') === 'true';
let best = Number(readSetting('best')) || 0;
let audio;

function applySoundSetting() {
  sound.setAttribute('aria-pressed', String(muted));
  sound.title = muted ? 'Unmute sound' : 'Mute sound';
  sound.setAttribute('aria-label', sound.title);
}

function unlockSound() {
  if (muted || !window.AudioContext) return;
  try {
    audio ??= new AudioContext();
    if (audio.state === 'suspended') audio.resume().catch(() => {});
  } catch {
    audio = undefined;
  }
}

function tone(from, to, duration = 0.16, volume = 0.065, delay = 0) {
  if (muted || audio?.state !== 'running') return;
  const t = audio.currentTime + delay;
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();
  oscillator.type = 'triangle';
  oscillator.frequency.setValueAtTime(from, t);
  oscillator.frequency.exponentialRampToValueAtTime(to, t + duration);
  gain.gain.setValueAtTime(0.001, t);
  gain.gain.linearRampToValueAtTime(volume, t + 0.018);
  gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
  oscillator.connect(gain).connect(audio.destination);
  oscillator.start(t);
  oscillator.stop(t + duration);
}

const run = createRun();
const frame = run.frame;
const idleFrame = Object.create(frame);
idleFrame.time = 0;
let shownMode = '';
let shownProgress = -1;
let lastEffect = -1;
let activePointer = null;
let targetX = 0;
let previousTime;
let moved = false;
let contextLost = false;

function clearInput() {
  keys.clear();
  const id = activePointer?.id;
  activePointer = null;
  if (id !== undefined && canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
}

function beginRun() {
  unlockSound();
  clearInput();
  targetX = 0;
  moved = false;
  lastEffect = -1;
  callout.classList.remove('pop');
  run.reset();
  run.start();
  tone(260, 520, 0.22);
  updateHud();
  canvas.focus({ preventScroll: true });
}

function togglePause() {
  if (contextLost) return;
  clearInput();
  if (frame.mode === 'running') {
    run.pause();
  } else if (frame.mode === 'paused') {
    unlockSound();
    run.resume();
    canvas.focus({ preventScroll: true });
  }
  updateHud();
}

function overlayContent(mode) {
  if (mode === 'paused') return ['ON HOLD', 'Run paused', 'Ready when you are.', 'RESUME RUN'];
  if (mode === 'won') return ['MISSION COMPLETE', 'Rift secured', `Score ${scoreText(frame.score)} · Best ${scoreText(best)}`, 'RUN AGAIN'];
  return ['SQUAD LOST', 'Run over', `Score ${scoreText(frame.score)} · Best ${scoreText(best)}`, 'TRY AGAIN'];
}

function showOverlay([kicker, title, copy, action], allowRestart = false) {
  byId('overlay-kicker').textContent = kicker;
  byId('overlay-title').textContent = title;
  byId('overlay-copy').textContent = copy;
  overlayAction.textContent = action;
  overlaySecondary.hidden = !allowRestart;
  overlay.hidden = false;
  hud.inert = true;
  overlayAction.focus({ preventScroll: true });
}

function updateHud() {
  const percent = Math.floor(frame.progress * 100);
  if (shownProgress !== percent) {
    shownProgress = percent;
    percentLabel.textContent = percent + '%';
    progress.setAttribute('aria-valuenow', String(percent));
    progress.firstElementChild.style.transform = `scaleX(${percent / 100})`;
  }
  const squad = String(frame.squad).padStart(2, '0');
  const score = scoreText(frame.score);
  const phase = frame.phase === 'guardian' ? 'GUARDIAN ENGAGED' : 'BRIDGE APPROACH';
  if (squadLabel.textContent !== squad) squadLabel.textContent = squad;
  if (scoreLabel.textContent !== score) scoreLabel.textContent = score;
  if (phaseLabel.textContent !== phase) phaseLabel.textContent = phase;

  runHint.hidden = frame.mode !== 'running' || moved || frame.time > 2.6;
  if (shownMode === frame.mode) return;
  shownMode = frame.mode;
  arena.dataset.mode = shownMode;
  readyPanel.hidden = shownMode !== 'ready';
  pause.disabled = shownMode !== 'running';

  if (shownMode === 'ready' || shownMode === 'running') {
    overlay.hidden = true;
    hud.inert = false;
    return;
  }
  clearInput();
  if (shownMode === 'won' || shownMode === 'lost') {
    if (frame.score > best) {
      best = frame.score;
      bestLabel.textContent = scoreText(best);
      writeSetting('best', best);
    }
    if (shownMode === 'won') {
      tone(440, 550);
      tone(660, 825, 0.23, 0.07, 0.12);
    }
  }
  showOverlay(overlayContent(shownMode), shownMode === 'paused');
}

function playEffects() {
  for (const effect of frame.effects) {
    if (effect.id <= lastEffect) continue;
    lastEffect = effect.id;
    if (effect.type === 'destroy') tone(205, 88, 0.18, 0.033);
    if (effect.type !== 'boost' && effect.type !== 'damage') continue;
    const boosted = effect.type === 'boost';
    callout.textContent = (boosted ? '+' : '−') + effect.value;
    callout.dataset.type = effect.type;
    callout.classList.remove('pop');
    void callout.offsetWidth;
    callout.classList.add('pop');
    if (boosted) tone(490, 910, 0.23);
    else tone(165, 63, 0.22, 0.085);
  }
}

function steer(x) {
  targetX = Math.max(-2.8, Math.min(2.8, x));
  run.steer(targetX);
  moved = true;
}

function setupInput() {
  start.addEventListener('click', beginRun);
  const pauseRun = () => {
    if (frame.mode === 'running') togglePause();
  };
  pause.addEventListener('click', pauseRun);
  pause.addEventListener('pointerup', event => {
    // Chromium can suppress the click when a touch tap immediately follows a drag.
    if (event.pointerType === 'touch' && event.isPrimary && pause.contains(document.elementFromPoint(event.clientX, event.clientY))) {
      pauseRun();
    }
  });
  overlayAction.addEventListener('click', () => {
    if (contextLost) location.reload();
    else if (frame.mode === 'paused') togglePause();
    else beginRun();
  });
  overlaySecondary.addEventListener('click', beginRun);
  sound.addEventListener('click', () => {
    muted = !muted;
    writeSetting('muted', muted);
    applySoundSetting();
    unlockSound();
    tone(440, 610, 0.1, 0.032);
  });

  canvas.tabIndex = -1;
  canvas.addEventListener('pointerdown', event => {
    if (frame.mode !== 'running' || activePointer || !event.isPrimary || event.button !== 0) return;
    activePointer = { id: event.pointerId, x: event.clientX, target: targetX };
    keys.clear();
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', event => {
    if (activePointer?.id !== event.pointerId) return;
    const dx = event.clientX - activePointer.x;
    steer(activePointer.target + dx * 8.8 / canvas.clientWidth);
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    canvas.addEventListener(type, event => {
      if (activePointer?.id === event.pointerId) activePointer = null;
    });
  }

  window.addEventListener('keydown', event => {
    if (contextLost || event.altKey || event.ctrlKey || event.metaKey) return;
    if (steeringKeys.has(event.code) && frame.mode === 'running' && !activePointer) {
      event.preventDefault();
      keys.add(event.code);
    }
    if (event.code === 'Escape' && !event.repeat && ['running', 'paused'].includes(frame.mode)) {
      event.preventDefault();
      togglePause();
    }
  });
  window.addEventListener('keyup', event => keys.delete(event.code));
  window.addEventListener('blur', clearInput);
  document.addEventListener('visibilitychange', () => {
    previousTime = undefined;
    if (document.hidden && frame.mode === 'running') togglePause();
  });
}

bestLabel.textContent = scoreText(best);
applySoundSetting();

function launch() {
  const world = createWorld(canvas);
  setupInput();
  if (import.meta.env.DEV) window.__riftRun = { frame, getStats: world.getStats };

  function resize() {
    if (contextLost) return;
    world.resize(arena.clientWidth, arena.clientHeight);
    world.render(frame.mode === 'ready' ? idleFrame : frame);
  }

  new ResizeObserver(resize).observe(arena);
  resize();
  updateHud();
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    contextLost = true;
    clearInput();
    run.pause();
    readyPanel.hidden = true;
    showOverlay(['DISPLAY INTERRUPTED', 'Signal lost', 'Reload the game to restore the display.', 'RELOAD GAME']);
  });

  function animate(now) {
    requestAnimationFrame(animate);
    if (document.hidden || contextLost) return;
    const dt = previousTime === undefined ? 0 : Math.min((now - previousTime) / 1000, 0.1);
    previousTime = now;

    if (frame.mode === 'running') {
      const left = keys.has('ArrowLeft') || keys.has('KeyA');
      const right = keys.has('ArrowRight') || keys.has('KeyD');
      const direction = Number(right) - Number(left);
      if (direction) steer(targetX + direction * dt * 10);
      run.step(dt);
      playEffects();
      updateHud();
      world.render(frame);
    } else if (frame.mode === 'ready' && !reduceMotion.matches && now / 1000 - idleFrame.time >= 1 / 30) {
      idleFrame.time = now / 1000;
      world.render(idleFrame);
    }
  }
  requestAnimationFrame(animate);
}

try {
  launch();
} catch (error) {
  console.error('Rift Run could not start.', error);
  readyPanel.hidden = true;
  showOverlay(['DISPLAY UNAVAILABLE', 'Can’t launch', 'Rift Run needs a browser with WebGL 2 enabled.', 'RELOAD GAME']);
  overlayAction.addEventListener('click', () => location.reload(), { once: true });
}
