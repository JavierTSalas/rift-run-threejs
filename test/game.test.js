import assert from 'node:assert/strict';
import test from 'node:test';
import { createRun, MISSIONS } from '../src/game.js';

function advance(run, distance, x, frameTime = 1 / 60) {
  run.steer(x);
  for (let time = 0; time < 48 && run.frame.distance < distance && run.frame.mode === 'running'; time += frameTime) {
    run.step(frameTime);
  }
}

const routes = [
  [[240, -2.35], [300, 0]],
  [[244, 2.35], [300, 0]],
  [[83, -2.35], [170, 2.35], [249, -2.35], [310, 0]],
];

test('an aligned gate adds units once and removes both choices after passing', () => {
  const run = createRun();
  run.start();
  advance(run, 14, 2.35);
  assert.equal(run.frame.squad, 12);
  assert.equal(run.frame.effects.filter(effect => effect.type === 'boost').length, 1);
  assert.equal(run.frame.events.some(event => event.z >= 0), false);
});

test('steering has a bounded lane range and invalid input cannot corrupt the run', () => {
  const run = createRun();
  run.start();
  advance(run, 7, 1000);
  assert.ok(run.frame.playerX > 2.35 && run.frame.playerX <= 2.8);
  advance(run, 8, Number.NaN);
  assert.ok(Number.isFinite(run.frame.playerX));
});

test('pause freezes combat and retry restores the same frame to a fresh run', () => {
  const run = createRun();
  const { frame } = run;
  run.step(0.05);
  assert.equal(frame.distance, 0);
  run.start();
  advance(run, 13, 2.35);
  run.pause();
  const pausedDistance = frame.distance;
  const pausedTime = frame.time;
  run.step(0.1);
  assert.equal(frame.mode, 'paused');
  assert.equal(frame.shooting, false);
  assert.equal(frame.distance, pausedDistance);
  assert.equal(frame.time, pausedTime);
  run.resume();
  run.step(0.05);
  assert.ok(frame.distance > pausedDistance);
  run.reset();
  assert.equal(run.frame, frame);
  assert.equal(frame.mode, 'ready');
  assert.equal(frame.distance, 0);
  assert.equal(frame.score, 0);
  assert.equal(frame.squad, 6);
  assert.deepEqual(frame.events, createRun().frame.events);
  assert.deepEqual(frame.effects, []);
});

test('running into enemies without reinforcements depletes the squad', () => {
  const run = createRun();
  run.start();
  advance(run, 120, 0);
  assert.equal(run.frame.mode, 'lost');
  assert.equal(run.frame.squad, 0);
  assert.equal(run.frame.shooting, false);
  assert.ok(run.frame.effects.some(effect => effect.type === 'damage'));
});

test('a reinforcement vault must be shot before it awards troops', () => {
  const run = createRun();
  run.start();
  advance(run, 14, 2.35);
  assert.ok(run.frame.events.some(event => event.type === 'vault' && event.z > -20 && event.hp < event.maxHp));
  assert.equal(run.frame.squad, 12);
  advance(run, 26, 2.35);
  assert.equal(run.frame.squad, 48);
  const breach = run.frame.effects.find(effect => effect.type === 'vault');
  assert.equal(breach.value, 36);
  assert.equal(breach.combo, 2);
  assert.equal(breach.points, 1293);

  run.reset();
  run.start();
  advance(run, 26, -2.35);
  assert.ok(run.frame.squad < 48);
  assert.ok(run.frame.effects.every(effect => effect.type !== 'vault'));
});

test('a penalty gate takes troops and resets a live combo chain', () => {
  const run = createRun();
  run.start();
  advance(run, 43, 2.35);
  const { squad } = run.frame;
  assert.ok(run.frame.combo > 1);
  advance(run, 45, 2.35);
  assert.equal(run.frame.squad, squad - 14);
  assert.equal(run.frame.combo, 0);
  assert.ok(run.frame.peakCombo > 1);
});

test('dense gate streaks trigger Overdrive automatically and clear the saved charge', () => {
  const run = createRun();
  run.start();
  run.steer(-2.35);
  for (let i = 0; i < 660 && !run.frame.overdrive; i++) run.step(1 / 60);
  assert.ok(run.frame.overdrive > 3);
  assert.equal(run.frame.charge, 0);
  assert.ok(run.frame.effects.some(effect => effect.type === 'overdrive'));
});

test('each mission has a distinct viable route and a three-stage guardian', () => {
  assert.equal(MISSIONS.length, 3);
  assert.equal(new Set(MISSIONS.map(mission => mission.name)).size, 3);
  const run = createRun();
  for (const [index, route] of routes.entries()) {
    run.reset(index);
    assert.equal(run.frame.mission, index);
    run.start();
    const stages = new Set();
    const frameTime = index === 1 ? 1 / 30 : 1 / 60;
    for (const [distance, x] of route) {
      run.steer(x);
      for (let time = 0; time < 50 && run.frame.distance < distance && run.frame.mode === 'running'; time += frameTime) {
        run.step(frameTime);
        if (run.frame.bossStage) stages.add(run.frame.bossStage);
      }
    }
    assert.equal(run.frame.mode, 'won', MISSIONS[index].name);
    assert.equal(run.frame.progress, 1);
    assert.equal(run.frame.shooting, false);
    assert.deepEqual([...stages], [1, 2, 3]);
    assert.ok(run.frame.time >= 32 && run.frame.time <= 45, `${MISSIONS[index].name} ran for ${run.frame.time}s`);
    assert.ok(run.frame.score > 5000);
    assert.ok(run.frame.kills > 0);
  }
  run.reset();
  assert.equal(run.frame.mission, 2);
  assert.equal(run.frame.combo, 0);
  assert.equal(run.frame.charge, 0);
  assert.equal(run.frame.bossStage, 0);
});
