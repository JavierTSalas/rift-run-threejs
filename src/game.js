const LEFT = -2.35;
const CENTER = 0;
const RIGHT = 2.35;
const RUN_SPEED = 8.4;
const STARTING_SQUAD = 6;
const MAX_SQUAD = 120;
const SHOT_INTERVAL = 0.15;
const COMBAT_RANGE = 31;
const GUARDIAN_APPROACH = 245;
const GUARDIAN_HOLD = 252;
const GUARDIAN_POSITION = 270;

const boost = (at, x, value, operator = 'add') => ({ at, x, type: 'boost', value, operator, hp: 0, maxHp: 0 });
const enemy = (at, x, hp, value) => ({ at, x, type: 'enemy', value, hp, maxHp: hp });

const course = [
  boost(11, LEFT, 4), boost(11, RIGHT, 6),
  enemy(23, CENTER, 116, 2),
  boost(37, LEFT, 8), boost(37, RIGHT, 4),
  enemy(47, CENTER, 210, 4), enemy(51, RIGHT, 140, 4),
  boost(64, LEFT, 7), boost(64, RIGHT, 2, 'multiply'),
  enemy(79, CENTER, 210, 5), enemy(84, LEFT, 150, 3),
  boost(93, LEFT, 5), boost(93, CENTER, 9),
  enemy(105, RIGHT, 280, 7),
  boost(116, LEFT, 2, 'multiply'), boost(116, CENTER, 11),
  enemy(135, LEFT, 320, 6), enemy(146, CENTER, 400, 9),
  boost(146, RIGHT, 13),
  boost(163, LEFT, 12), boost(163, CENTER, 2, 'multiply'),
  enemy(176, RIGHT, 462, 9),
  boost(194, LEFT, 6), boost(194, CENTER, 10),
  enemy(209, CENTER, 450, 13),
  boost(223, LEFT, 12), boost(223, RIGHT, 18),
  enemy(234, CENTER, 530, 13),
  { at: GUARDIAN_POSITION, x: CENTER, type: 'boss', value: 4, hp: 2950, maxHp: 2950 },
];

export function createRun() {
  const frame = {};
  let targetX;
  let earnedScore;
  let nextEffectId;
  let shotCooldown;
  let guardianCooldown;

  function reset() {
    Object.assign(frame, {
      time: 0,
      distance: 0,
      progress: 0,
      playerX: 0,
      squad: STARTING_SQUAD,
      score: 0,
      shooting: false,
      mode: 'ready',
      phase: 'approach',
      events: course.map((event, id) => ({ ...event, id, z: -event.at })),
      effects: [],
    });
    targetX = 0;
    earnedScore = 0;
    nextEffectId = 0;
    shotCooldown = 0;
    guardianCooldown = 0.8;
  }

  function setMode(mode) {
    frame.mode = mode;
    frame.shooting = mode === 'running';
  }

  function start() {
    if (frame.mode === 'ready') setMode('running');
  }

  function pause() {
    if (frame.mode === 'running') setMode('paused');
  }

  function resume() {
    if (frame.mode === 'paused') setMode('running');
  }

  function steer(x) {
    if (Number.isFinite(x)) targetX = Math.max(-2.8, Math.min(2.8, x));
  }

  function effect(type, x, z, value) {
    frame.effects.push({ id: nextEffectId++, type, x, z, age: 0, value });
  }

  function damage(amount) {
    const lost = Math.min(frame.squad, amount);
    frame.squad -= lost;
    effect('damage', frame.playerX, 0, lost);
    if (frame.squad === 0) setMode('lost');
  }

  function fire() {
    const target = frame.events.find(event => {
      if (event.z < -COMBAT_RANGE || event.z > 0 || event.type === 'boost') return false;
      if (event.type === 'boss' && frame.phase !== 'guardian') return false;
      return Math.abs(event.x - frame.playerX) < (event.type === 'boss' ? 1.25 : 0.95);
    });
    if (!target) return;

    target.hp = Math.max(0, target.hp - frame.squad);
    if (target.hp > 0) {
      effect('hit', target.x, target.z, frame.squad);
      return;
    }
    const bounty = target.type === 'boss' ? 5000 : target.maxHp * 2;
    earnedScore += bounty;
    effect('destroy', target.x, target.z, bounty);
    frame.events.splice(frame.events.indexOf(target), 1);
    if (target.type === 'boss') setMode('won');
  }

  function passEvents() {
    while (frame.events[0]?.z >= 0 && frame.mode === 'running') {
      const event = frame.events.shift();
      if (Math.abs(event.x - frame.playerX) > 0.95) continue;
      if (event.type === 'enemy') {
        damage(event.value);
        continue;
      }
      const expanded = event.operator === 'multiply' ? frame.squad * event.value : frame.squad + event.value;
      const added = Math.min(MAX_SQUAD, expanded) - frame.squad;
      frame.squad += added;
      earnedScore += added * 25;
      effect('boost', event.x, 0, added);
    }
  }

  function tick(dt) {
    const previousDistance = frame.distance;
    frame.time += dt;
    frame.distance = Math.min(GUARDIAN_HOLD, frame.distance + RUN_SPEED * dt);
    frame.playerX += (targetX - frame.playerX) * (1 - Math.exp(-12 * dt));
    if (frame.distance >= GUARDIAN_APPROACH) frame.phase = 'guardian';

    for (const event of frame.events) event.z = frame.distance - event.at;
    const scroll = frame.distance - previousDistance;
    for (let i = frame.effects.length - 1; i >= 0; i--) {
      const active = frame.effects[i];
      active.age += dt;
      active.z += scroll;
      if (active.age > (active.type === 'hit' ? 0.4 : 0.95)) frame.effects.splice(i, 1);
    }

    shotCooldown -= dt;
    if (shotCooldown <= 0) {
      shotCooldown += SHOT_INTERVAL;
      fire();
    }

    passEvents();
    if (frame.distance === GUARDIAN_HOLD && frame.mode === 'running') {
      guardianCooldown -= dt;
      if (guardianCooldown <= 0) {
        guardianCooldown += 0.8;
        const guardian = frame.events[0];
        damage(Math.abs(frame.playerX) < 1.25 ? guardian.value : guardian.value / 2);
      }
    }

    frame.score = earnedScore + Math.floor(frame.distance * 8);
    frame.progress = frame.mode === 'won' ? 1 : frame.distance / GUARDIAN_POSITION;
  }

  function step(delta) {
    if (!Number.isFinite(delta) || delta <= 0) return;
    let remaining = Math.min(delta, 0.1);
    while (remaining > 1e-8 && frame.mode === 'running') {
      const dt = Math.min(remaining, 1 / 60);
      tick(dt);
      remaining -= dt;
    }
  }

  reset();
  return { frame, step, start, pause, resume, reset, steer };
}
