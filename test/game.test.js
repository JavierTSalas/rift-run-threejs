import assert from 'node:assert/strict';
import test from 'node:test';
import { createRun } from '../src/game.js';

function advance(run, distance, x, frameTime = 1 / 60) {
  run.steer(x);
  for (let time = 0; time < 48 && run.frame.distance < distance && run.frame.mode === 'running'; time += frameTime) {
    run.step(frameTime);
  }
}

function takeBoostRoute(run, frameTime = 1 / 60) {
  for (const [distance, x] of [[13, 2.35], [39, -2.35], [66, 2.35], [95, 0], [118, -2.35], [148, 2.35], [165, 0], [196, 0], [225, 2.35]]) {
    advance(run, distance, x, frameTime);
  }
}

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

test('boosts and aligned guardian fire produce a full run at both frame rates', () => {
  for (const frameTime of [1 / 60, 1 / 30]) {
    const run = createRun();
    run.start();
    takeBoostRoute(run, frameTime);
    assert.ok(run.frame.squad > 65);
    advance(run, 300, 0, frameTime);
    assert.equal(run.frame.mode, 'won');
    assert.equal(run.frame.progress, 1);
    assert.equal(run.frame.shooting, false);
    assert.ok(run.frame.time >= 32 && run.frame.time <= 45);
    assert.ok(run.frame.score > 5000);
  }
});

test('the guardian stops progress and still damages a squad parked on the side', () => {
  const run = createRun();
  run.start();
  takeBoostRoute(run);
  advance(run, 250, 2.35);
  const { squad } = run.frame;
  for (let i = 0; i < 180; i++) run.step(1 / 60);
  assert.equal(run.frame.phase, 'guardian');
  assert.equal(run.frame.mode, 'running');
  assert.ok(run.frame.progress < 1);
  assert.ok(run.frame.squad < squad);
  assert.ok(run.frame.events.some(event => event.type === 'boss' && event.hp === event.maxHp));
});
