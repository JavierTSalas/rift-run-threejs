import './style.css';
import { createRun, MISSIONS } from './game.js';
import { createWorld } from './world.js';
import { createGameAudio } from './audio.js';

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
const missionMenu = byId('mission-menu');
const progress = byId('route-progress');
const callout = byId('callout');
const calloutValue = byId('callout-value');
const calloutLabel = byId('callout-label');
const screenFx = byId('screen-fx');
const eventBanner = byId('event-banner');
const bannerTag = byId('banner-tag');
const bannerTitle = byId('banner-title');
const scoreLabel = byId('score');
const squadLabel = byId('squad');
const phaseLabel = byId('phase');
const percentLabel = byId('percent');
const bestLabel = byId('best');
const readyPanel = byId('ready-panel');
const runHint = byId('run-hint');
const missionPicker = byId('mission-picker');
const missionName = byId('mission-name');
const combatStatus = byId('combat-status');
const powerMeter = byId('power-meter');
const powerRail = powerMeter.querySelector('.power-rail');
const chain = byId('chain');
const chainCount = byId('chain-count');
const guardianStatus = byId('guardian-status');
const guardianPhase = byId('guardian-phase');
const guardianHealth = byId('guardian-health');
const guardianHealthLabel = byId('guardian-health-label');
const resultStats = byId('result-stats');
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

function loadCampaign() {
  let saved;
  try { saved = JSON.parse(readSetting('campaign')); }
  catch { saved = null; }
  const records = MISSIONS.map((_, index) => {
    const record = saved?.records?.[index];
    return {
      cleared: record?.cleared === true,
      score: Number.isSafeInteger(record?.score) && record.score > 0 ? record.score : 0,
    };
  });
  const firstUncleared = records.findIndex(record => !record.cleared);
  const unlocked = firstUncleared === -1 ? MISSIONS.length - 1 : firstUncleared;
  const selected = Number.isInteger(saved?.selected) ? Math.max(0, Math.min(unlocked, saved.selected)) : 0;
  return { records, unlocked, selected };
}

let muted = readSetting('muted') === 'true';
let best = Number(readSetting('best')) || 0;
const audio = createGameAudio();
const campaign = loadCampaign();
const run = createRun(campaign.selected);
const frame = run.frame;

function applySoundSetting() {
  sound.setAttribute('aria-pressed', String(muted));
  sound.title = muted ? 'Unmute sound' : 'Mute sound';
  sound.setAttribute('aria-label', sound.title);
  audio.setMuted(muted);
}

function saveCampaign() {
  writeSetting('campaign', JSON.stringify({ records: campaign.records, selected: campaign.selected }));
}

const missionButtons = MISSIONS.map((mission, index) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'mission-button';
  button.textContent = String(index + 1).padStart(2, '0');
  button.addEventListener('click', () => showMission(index));
  byId('mission-choices').append(button);
  return button;
});

const idleFrame = Object.create(frame);
idleFrame.time = 0;
let shownMode = '';
let lastEffect = -1;
let activePointer = null;
let targetX = 0;
let previousTime;
let moved = false;
let contextLost = false;
let outro = null;
let newMission = false;
let improvedScore = false;
let previewDirty = true;

function updateMissionPicker() {
  missionName.textContent = MISSIONS[frame.mission].name;
  missionButtons.forEach((button, index) => {
    const { name } = MISSIONS[index];
    const record = campaign.records[index];
    const locked = index > campaign.unlocked;
    button.disabled = locked;
    button.dataset.cleared = String(record.cleared);
    button.setAttribute('aria-pressed', String(index === frame.mission));
    button.setAttribute('aria-label', name + (locked ? ', locked' : record.cleared ? ', cleared' : ''));
    button.title = record.score ? `${name} · Best ${scoreText(record.score)}` : name;
  });
}

function setText(element, value) {
  if (element.textContent !== value) element.textContent = value;
}

function setMeter(element, value) {
  const percent = String(Math.max(0, Math.min(100, Math.round(value))));
  if (element.getAttribute('aria-valuenow') === percent) return;
  element.setAttribute('aria-valuenow', percent);
  element.firstElementChild.style.transform = `scaleX(${Number(percent) / 100})`;
}

function clearInput() {
  keys.clear();
  const id = activePointer?.id;
  activePointer = null;
  if (id !== undefined && canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
}

function resetRun(index = frame.mission) {
  clearInput();
  outro = null;
  newMission = false;
  improvedScore = false;
  targetX = 0;
  moved = false;
  lastEffect = -1;
  previewDirty = true;
  for (const element of [callout, screenFx, eventBanner]) element.getAnimations().forEach(animation => animation.cancel());
  run.reset(index);
  arena.dataset.mission = String(frame.mission);
}

function showMission(index = frame.mission) {
  if (index > campaign.unlocked) return;
  resetRun(index);
  campaign.selected = index;
  saveCampaign();
  updateMissionPicker();
  audio.update(frame);
  updateHud();
  if (document.activeElement !== missionButtons[index]) start.focus({ preventScroll: true });
}

function beginRun(index = frame.mission) {
  audio.unlock();
  resetRun(index);
  campaign.selected = index;
  saveCampaign();
  run.start();
  audio.update(frame);
  audio.play('start');
  showBanner('MISSION ' + String(index + 1).padStart(2, '0'), MISSIONS[index].name, 1000);
  updateHud();
  canvas.focus({ preventScroll: true });
}

function togglePause() {
  if (contextLost) return;
  clearInput();
  if (frame.mode === 'running') {
    run.pause();
  } else if (frame.mode === 'paused') {
    audio.unlock();
    run.resume();
    canvas.focus({ preventScroll: true });
  }
  audio.update(frame);
  if (frame.mode === 'running') audio.play('resume');
  updateHud();
}

function overlayContent(mode) {
  const mission = MISSIONS[frame.mission].name;
  if (mode === 'paused') return ['ON HOLD', 'Run paused', mission, 'RESUME RUN'];
  if (mode === 'won') {
    const final = frame.mission === MISSIONS.length - 1;
    const note = newMission ? MISSIONS[frame.mission + 1].name + ' unlocked.' : improvedScore ? 'New mission record.' : mission;
    return [final ? 'ALL MISSIONS COMPLETE' : 'MISSION COMPLETE', final ? 'Campaign clear' : 'Rift secured', note, final ? 'RUN AGAIN' : 'NEXT MISSION'];
  }
  return ['SQUAD LOST', 'Run over', improvedScore ? 'New mission record.' : mission, 'TRY AGAIN'];
}

function showOverlay([kicker, title, copy, action], mode = 'fault') {
  byId('overlay-kicker').textContent = kicker;
  byId('overlay-title').textContent = title;
  byId('overlay-copy').textContent = copy;
  overlayAction.textContent = action;
  overlaySecondary.hidden = mode !== 'paused' && !(mode === 'won' && frame.mission + 1 < MISSIONS.length);
  overlaySecondary.textContent = mode === 'won' ? 'Replay mission' : 'Restart run';
  missionMenu.hidden = mode === 'fault';
  resultStats.hidden = mode !== 'won' && mode !== 'lost';
  if (!resultStats.hidden) {
    byId('result-score').textContent = scoreText(frame.score);
    byId('result-squad').textContent = String(frame.squad);
    byId('result-chain').textContent = String(frame.peakCombo);
  }
  overlay.hidden = false;
  hud.inert = true;
  overlayAction.focus({ preventScroll: true });
}

function endRun() {
  const mission = frame.mission;
  const record = campaign.records[mission];
  improvedScore = frame.score > record.score;
  if (improvedScore) record.score = frame.score;
  if (frame.score > best) {
    best = frame.score;
    bestLabel.textContent = scoreText(best);
    writeSetting('best', best);
  }
  if (frame.mode === 'won') {
    record.cleared = true;
    if (mission === campaign.unlocked && mission < MISSIONS.length - 1) {
      campaign.unlocked++;
      newMission = true;
    }
  }
  saveCampaign();
  audio.play(frame.mode);
  const duration = reduceMotion.matches ? .37 : frame.mode === 'won' ? 1.24 : .72;
  outro = { elapsed: 0, duration, frame: { ...frame, effects: frame.effects.map(effect => ({ ...effect })) } };
}

function updateHud() {
  const percent = Math.floor(frame.progress * 100);
  setText(percentLabel, percent + '%');
  setMeter(progress, percent);
  setText(squadLabel, String(frame.squad).padStart(2, '0'));
  setText(scoreLabel, scoreText(frame.score));
  setText(phaseLabel, frame.phase === 'guardian' ? 'GUARDIAN ENGAGED' : MISSIONS[frame.mission].name.toUpperCase());
  const deployed = frame.mode !== 'ready';
  combatStatus.hidden = !deployed;
  if (deployed) {
    const active = frame.overdrive > 0;
    if (powerMeter.dataset.active !== String(active)) powerMeter.dataset.active = String(active);
    setMeter(powerRail, active ? (frame.overdrive / 4.5) * 100 : frame.charge);
    chain.hidden = frame.combo < 2;
    if (!chain.hidden) setText(chainCount, '×' + frame.combo);
  }
  const boss = frame.bossStage > 0 && frame.events.find(event => event.type === 'boss');
  guardianStatus.hidden = !boss;
  if (boss) {
    setText(guardianHealthLabel, String(Math.max(0, Math.ceil(100 * boss.hp / boss.maxHp))) + '%');
    setText(guardianPhase, 'GUARDIAN / FORM ' + frame.bossStage);
    setMeter(guardianHealth, 100 * boss.hp / boss.maxHp);
  }
  runHint.hidden = frame.mode !== 'running' || moved || frame.time > 2.6;
  if (shownMode === frame.mode) return;
  shownMode = frame.mode;
  arena.dataset.mode = shownMode;
  readyPanel.hidden = shownMode !== 'ready';
  missionPicker.hidden = shownMode !== 'ready';
  pause.disabled = shownMode !== 'running';

  if (shownMode === 'ready' || shownMode === 'running') {
    overlay.hidden = true;
    hud.inert = false;
    return;
  }
  clearInput();
  hud.inert = true;
  if (shownMode === 'paused') showOverlay(overlayContent(shownMode), shownMode);
  else endRun();
}

function animateFx(element, keyframes, duration) {
  element.getAnimations().forEach(animation => animation.cancel());
  element.animate(keyframes, { duration, easing: 'cubic-bezier(.2,.65,.3,1)' });
}

function showBanner(tag, title, duration) {
  bannerTag.textContent = tag;
  bannerTitle.textContent = title;
  const motion = !reduceMotion.matches;
  animateFx(eventBanner, [
    { opacity: 0, transform: motion ? 'translateY(-14px) scale(.94)' : undefined },
    { opacity: 1, offset: .18, transform: 'none' },
    { opacity: 1, offset: .64, transform: 'none' },
    { opacity: 0, transform: motion ? 'translateY(7px)' : undefined },
  ], motion ? duration : Math.min(duration, 700));
}

function showImpact(type, value, label) {
  callout.dataset.type = type;
  calloutValue.textContent = value;
  calloutLabel.textContent = label;
  const motion = !reduceMotion.matches;
  animateFx(callout, [
    { opacity: 0, transform: motion ? 'translateY(13px) scale(.68)' : undefined },
    { opacity: 1, offset: .17, transform: motion ? 'translateY(0) scale(1.06)' : undefined },
    { opacity: 1, offset: .58, transform: 'none' },
    { opacity: 0, transform: motion ? 'translateY(-22px) scale(.96)' : undefined },
  ], motion ? 760 : 570);
}

function flash(type, intensity, duration) {
  if (reduceMotion.matches) return;
  screenFx.dataset.type = type;
  animateFx(screenFx, [{ opacity: intensity }, { opacity: 0 }], duration);
}

function playEffects() {
  for (const effect of frame.effects) {
    if (effect.id <= lastEffect) continue;
    lastEffect = effect.id;
    audio.play(effect.type, effect);
    if (effect.type === 'boost' && effect.value > 0) {
      showImpact('boost', '+' + effect.value, 'REINFORCEMENTS');
      flash('boost', .27, 240);
    } else if (effect.type === 'vault') {
      showImpact('vault', '+' + (effect.value || effect.points), effect.value ? 'VAULT BREACHED' : 'VAULT SCORE');
      flash('vault', .5, 460);
    } else if (effect.type === 'damage') {
      showImpact('damage', '−' + effect.value, 'SQUAD HIT');
      flash('damage', .48, 440);
    } else if (effect.type === 'destroy' && effect.boss) {
      showBanner('GUARDIAN', 'Target shattered', 1020);
      flash('destroy', .59, 590);
    } else if (effect.type === 'destroy') {
      showImpact('destroy', '+' + effect.value, 'WAVE CLEARED');
      flash('destroy', .24, 270);
    } else if (effect.type === 'overdrive') {
      showBanner('WEAPONS SURGE', 'Overdrive', 1150);
      flash('overdrive', .57, 620);
    } else if (effect.type === 'breach') {
      showBanner('GUARDIAN', 'Armor broken', 930);
      flash('destroy', .35, 480);
    } else if (effect.type === 'slam') {
      flash('damage', .3, 340);
    }
  }
}

function steer(x) {
  targetX = Math.max(-2.8, Math.min(2.8, x));
  run.steer(targetX);
  moved = true;
}

function setupInput() {
  start.addEventListener('click', () => beginRun());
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
    else if (frame.mode === 'won' && frame.mission + 1 < MISSIONS.length) beginRun(frame.mission + 1);
    else beginRun();
  });
  overlaySecondary.addEventListener('click', () => beginRun());
  missionMenu.addEventListener('click', () => showMission());
  sound.addEventListener('click', () => {
    muted = !muted;
    writeSetting('muted', muted);
    applySoundSetting();
    audio.unlock();
    audio.play('toggle');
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
arena.dataset.mission = String(frame.mission);
updateMissionPicker();

function launch() {
  const world = createWorld(canvas);
  setupInput();
  if (import.meta.env.DEV) window.__riftRun = { frame, getStats: world.getStats };

  function resize() {
    if (contextLost) return;
    world.resize(arena.clientWidth, arena.clientHeight);
    world.render(outro?.frame ?? (frame.mode === 'ready' ? idleFrame : frame));
    previewDirty = false;
  }

  new ResizeObserver(resize).observe(arena);
  resize();
  updateHud();
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    contextLost = true;
    clearInput();
    run.pause();
    audio.update(frame);
    readyPanel.hidden = true;
    missionPicker.hidden = true;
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
      audio.update(frame);
      playEffects();
      updateHud();
      world.render(frame);
    } else if (outro) {
      outro.elapsed += dt;
      outro.frame.time = frame.time + outro.elapsed;
      for (const effect of outro.frame.effects) effect.age += dt;
      world.render(outro.frame);
      if (outro.elapsed >= outro.duration) {
        outro = null;
        showOverlay(overlayContent(frame.mode), frame.mode);
        if (newMission) audio.play('unlock');
      }
    } else if (frame.mode === 'ready' && (previewDirty || (!reduceMotion.matches && now / 1000 - idleFrame.time >= 1 / 30))) {
      previewDirty = false;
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
  missionPicker.hidden = true;
  showOverlay(['DISPLAY UNAVAILABLE', 'Can’t launch', 'Rift Run needs a browser with WebGL 2 enabled.', 'RELOAD GAME']);
  overlayAction.addEventListener('click', () => location.reload(), { once: true });
}
