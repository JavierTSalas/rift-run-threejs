const LEFT = -2.35;
const CENTER = 0;
const RIGHT = 2.35;
const RUN_SPEED = 8.4;
const STARTING_SQUAD = 6;
const MAX_SQUAD = 600;
const SHOT_INTERVAL = 0.15;
const COMBAT_RANGE = 31;
const OVERDRIVE_DURATION = 4.5;
const COMBO_DURATION = 4.5;

const boost = (at, x, value, operator = 'add') => ({ at, x, type: 'boost', value, operator, hp: 0, maxHp: 0 });
const trail = (x, positions, value) => positions.map(at => boost(at, x, value));
const enemy = (at, x, hp, value, formation) => ({ at, x, type: 'enemy', value, hp, maxHp: hp, formation });
const vault = (at, x, hp, value) => ({ at, x, type: 'vault', value, hp, maxHp: hp });
const guardian = (at, hp, value) => ({ at, x: CENTER, type: 'boss', value, hp, maxHp: hp });

const missions = [
  {
    name: 'The Divide', subtitle: 'First breach',
    course: [
      boost(11, LEFT, 4), boost(11, RIGHT, 6),
      ...trail(LEFT, [17, 22, 27, 32, 37, 42, 49, 54], 2),
      enemy(19, CENTER, 138, 3, 16), enemy(24, CENTER, 180, 3, 21),
      vault(25, RIGHT, 134, 36), enemy(30, CENTER, 186, 8, 22),
      boost(36, RIGHT, 8), enemy(38, CENTER, 245, 10, 23), boost(44, RIGHT, 14, 'subtract'),
      enemy(48, CENTER, 315, 13, 26), enemy(57, CENTER, 395, 14, 30),
      boost(60, RIGHT, 2, 'multiply'), boost(64, LEFT, 22), vault(71, LEFT, 590, 52),
      enemy(74, CENTER, 530, 17, 31), enemy(77, RIGHT, 800, 23, 18),
      boost(82, LEFT, 4), boost(86, RIGHT, 26), enemy(88, CENTER, 720, 25, 28),
      boost(92, LEFT, 12), enemy(98, CENTER, 860, 26, 32),
      boost(105, LEFT, 2, 'multiply'), boost(111, RIGHT, 2, 'multiply'),
      enemy(117, CENTER, 1100, 30, 26), enemy(122, CENTER, 1300, 32, 30),
      boost(126, LEFT, 17), boost(131, RIGHT, 21), enemy(140, LEFT, 1480, 25, 18),
      enemy(145, CENTER, 1940, 35, 33), boost(152, LEFT, 20), vault(159, RIGHT, 2550, 86),
      enemy(161, CENTER, 2180, 45, 36), enemy(169, CENTER, 2580, 45, 38),
      boost(176, LEFT, 21), boost(182, RIGHT, 27),
      ...trail(LEFT, [189, 194, 199], 8), enemy(190, CENTER, 2920, 52, 40),
      enemy(198, CENTER, 3110, 58, 42), boost(205, RIGHT, 2, 'multiply'),
      enemy(208, CENTER, 3250, 60, 46), vault(217, LEFT, 3200, 46),
      enemy(224, CENTER, 3650, 64, 49), boost(231, RIGHT, 29, 'subtract'),
      boost(239, LEFT, 33), enemy(240, CENTER, 4100, 66, 52),
      guardian(270, 18500, 8),
    ],
  },
  {
    name: 'Furnace Pass', subtitle: 'Thermal crossing',
    course: [
      boost(11, LEFT, 8), boost(11, RIGHT, 12),
      ...trail(RIGHT, [17, 22, 27, 32], 3), enemy(19, CENTER, 195, 3, 20),
      enemy(25, CENTER, 210, 4, 24), boost(28, LEFT, 2, 'multiply'),
      enemy(34, CENTER, 370, 12, 26), vault(39, RIGHT, 400, 65),
      enemy(41, LEFT, 520, 23, 24), boost(47, LEFT, 23), enemy(50, CENTER, 540, 16, 28),
      boost(53, RIGHT, 24, 'subtract'), enemy(58, CENTER, 610, 20, 30),
      boost(62, LEFT, 18), boost(67, RIGHT, 28), vault(74, LEFT, 720, 85),
      enemy(75, CENTER, 1125, 29, 32), enemy(84, CENTER, 1425, 34, 33),
      boost(91, RIGHT, 2, 'multiply'), boost(98, LEFT, 2, 'multiply'),
      enemy(100, CENTER, 1560, 39, 38), boost(108, RIGHT, 35),
      enemy(117, RIGHT, 2250, 48, 29), vault(126, RIGHT, 2300, 73),
      ...trail(LEFT, [128, 133, 138, 143], 14), enemy(133, CENTER, 2740, 52, 40),
      enemy(146, CENTER, 3300, 52, 45), boost(157, RIGHT, 26),
      boost(160, LEFT, 32, 'subtract'), enemy(163, CENTER, 3850, 65, 45),
      boost(177, LEFT, 47), boost(185, RIGHT, 2, 'multiply'),
      enemy(190, CENTER, 4330, 68, 50), enemy(199, CENTER, 4620, 70, 52),
      vault(204, LEFT, 2700, 94), enemy(208, RIGHT, 4870, 58, 40),
      boost(215, RIGHT, 34, 'subtract'), enemy(225, CENTER, 5200, 72, 52),
      boost(231, LEFT, 2, 'multiply'), enemy(235, CENTER, 5500, 82, 58),
      boost(242, RIGHT, 28), guardian(278, 30700, 11),
    ],
  },
  {
    name: 'Rift Core', subtitle: 'Final descent',
    course: [
      boost(11, LEFT, 9), boost(11, RIGHT, 11),
      ...trail(LEFT, [17, 22, 27], 4), enemy(19, CENTER, 211, 4, 22),
      enemy(24, CENTER, 240, 3, 25), vault(34, LEFT, 365, 75),
      boost(36, RIGHT, 24), enemy(38, CENTER, 625, 15, 28),
      boost(43, LEFT, 34), enemy(45, RIGHT, 990, 26, 22),
      enemy(52, CENTER, 900, 24, 30), boost(58, LEFT, 40),
      vault(62, RIGHT, 790, 79), enemy(68, CENTER, 1440, 33, 34),
      boost(79, LEFT, 2, 'multiply'), boost(83, RIGHT, 35),
      enemy(89, LEFT, 3100, 96, 36), boost(92, RIGHT, 40),
      enemy(96, CENTER, 2000, 42, 39), enemy(104, CENTER, 2640, 52, 41),
      vault(112, RIGHT, 3220, 84), boost(114, LEFT, 59, 'subtract'),
      ...trail(RIGHT, [120, 125, 130, 135], 15), enemy(124, CENTER, 3100, 58, 42),
      enemy(139, RIGHT, 3750, 66, 34), enemy(147, CENTER, 4250, 65, 45),
      boost(155, RIGHT, 2, 'multiply'), enemy(160, CENTER, 5350, 70, 48),
      boost(174, RIGHT, 115, 'subtract'), enemy(181, CENTER, 5600, 82, 54),
      vault(188, LEFT, 4600, 102), enemy(193, RIGHT, 6800, 117, 45),
      boost(200, LEFT, 48), enemy(207, CENTER, 6260, 90, 55),
      boost(216, LEFT, 2, 'multiply'), enemy(223, CENTER, 6890, 92, 58),
      vault(229, RIGHT, 5900, 108), boost(233, LEFT, 52),
      enemy(242, CENTER, 7300, 108, 62), boost(247, LEFT, 32),
      guardian(286, 41000, 13),
    ],
  },
];

export const MISSIONS = missions.map(({ name, subtitle }) => ({ name, subtitle }));

export function createRun(mission = 0) {
  const frame = {};
  let targetX;
  let earnedScore;
  let nextEffectId;
  let shotCooldown;
  let guardianCooldown;
  let comboRemaining;
  let boss;

  function reset(index = frame.mission) {
    const selected = Number.isInteger(index) && missions[index] ? index : 0;
    const events = missions[selected].course.map((event, id) => ({ ...event, id, z: -event.at }));
    events.sort((a, b) => a.at - b.at);
    boss = events.at(-1);
    Object.assign(frame, {
      mission: selected,
      time: 0,
      distance: 0,
      progress: 0,
      playerX: 0,
      squad: STARTING_SQUAD,
      score: 0,
      combo: 0,
      peakCombo: 0,
      charge: 0,
      overdrive: 0,
      kills: 0,
      bossStage: 0,
      shooting: false,
      mode: 'ready',
      phase: 'approach',
      events,
      effects: [],
    });
    targetX = 0;
    earnedScore = 0;
    nextEffectId = 0;
    shotCooldown = 0;
    guardianCooldown = 0.85;
    comboRemaining = 0;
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

  function effect(type, x, z, value, context) {
    frame.effects.push({ id: nextEffectId++, type, x, z, age: 0, value, ...context });
  }

  function startOverdrive() {
    if (frame.charge < 100 || frame.overdrive > 0 || frame.mode !== 'running') return;
    frame.charge = 0;
    frame.overdrive = OVERDRIVE_DURATION;
    effect('overdrive', frame.playerX, 0, OVERDRIVE_DURATION);
  }

  function reward(points, charge) {
    frame.combo++;
    frame.peakCombo = Math.max(frame.peakCombo, frame.combo);
    comboRemaining = COMBO_DURATION;
    const awarded = Math.round(points * Math.min(3, 1 + (frame.combo - 1) * 0.25));
    earnedScore += awarded;
    frame.charge = Math.min(100, frame.charge + charge);
    return awarded;
  }

  function reinforce(event) {
    const increased = event.operator === 'multiply' ? frame.squad * event.value : frame.squad + event.value;
    const added = Math.min(MAX_SQUAD, increased) - frame.squad;
    const isVault = event.type === 'vault';
    frame.squad += added;
    const charge = isVault ? 30 : event.operator === 'multiply' ? 27 : Math.min(24, 8 + Math.floor(event.value * 0.5));
    const points = reward(added * 25 + (isVault ? event.maxHp : 0), charge);
    effect(event.type, event.x, event.z, added, { points, combo: frame.combo });
    startOverdrive();
  }

  function damage(amount) {
    const lost = Math.min(frame.squad, amount);
    frame.squad -= lost;
    frame.combo = 0;
    comboRemaining = 0;
    effect('damage', frame.playerX, 0, lost);
    if (frame.squad === 0) setMode('lost');
  }

  function hit(target, strength) {
    const dealt = Math.min(target.hp, Math.round(frame.squad * strength));
    target.hp -= dealt;
    if (target.hp > 0) {
      effect('hit', target.x, target.z, dealt);
      if (target.type === 'boss') {
        const stage = target.hp / target.maxHp <= 1 / 3 ? 3 : target.hp / target.maxHp <= 2 / 3 ? 2 : 1;
        if (stage > frame.bossStage) {
          frame.bossStage = stage;
          effect('breach', target.x, target.z, stage);
        }
      }
      return;
    }

    frame.events.splice(frame.events.indexOf(target), 1);
    if (target.type === 'vault') {
      reinforce(target);
      return;
    }
    const isBoss = target.type === 'boss';
    const bounty = isBoss ? target.maxHp : target.maxHp * 2;
    frame.kills += target.formation ?? 1;
    const points = reward(bounty, isBoss ? 0 : Math.min(25, 10 + Math.floor(target.formation / 3)));
    effect('destroy', target.x, target.z, points, { boss: isBoss, combo: frame.combo });
    if (isBoss) setMode('won');
    else startOverdrive();
  }

  function fire() {
    const powered = frame.overdrive > 0;
    let firedLanes = 0;
    for (let index = 0; index < frame.events.length; index++) {
      const target = frame.events[index];
      if (target.z < -(COMBAT_RANGE + (powered ? 5 : 0))) break;
      if (target.z > 0 || target.type === 'boost' || (target.type === 'boss' && !frame.bossStage)) continue;
      const offset = Math.abs(target.x - frame.playerX);
      const straight = offset < (target.type === 'boss' ? 1.25 : 0.95);
      if (!straight && !(powered && offset < 2.85)) continue;

      const lane = target.x < 0 ? 1 : target.x > 0 ? 2 : 4;
      if (firedLanes & lane) continue;
      firedLanes |= lane;
      hit(target, powered ? (straight ? 1.65 : 1.1) : 1);
      if (!powered || frame.mode !== 'running') return;
      if (target.hp === 0) index--;
    }
  }

  function passEvents() {
    while (frame.events[0]?.z >= 0 && frame.mode === 'running') {
      const event = frame.events.shift();
      if (Math.abs(event.x - frame.playerX) > 0.95) continue;
      if (event.type === 'enemy' || event.operator === 'subtract') damage(event.value);
      else if (event.type === 'boost') reinforce(event);
    }
  }

  function tick(dt) {
    const previousDistance = frame.distance;
    const hold = boss.at - 18;
    frame.time += dt;
    frame.distance = Math.min(hold, frame.distance + RUN_SPEED * dt);
    frame.playerX += (targetX - frame.playerX) * (1 - Math.exp(-12 * dt));
    if (!frame.bossStage && frame.distance >= boss.at - 25) {
      frame.phase = 'guardian';
      frame.bossStage = 1;
    }

    for (const event of frame.events) event.z = frame.distance - event.at;
    const scroll = frame.distance - previousDistance;
    for (let i = frame.effects.length - 1; i >= 0; i--) {
      const active = frame.effects[i];
      active.age += dt;
      active.z += scroll;
      if (active.age > (active.type === 'hit' ? 0.4 : 1.08)) frame.effects.splice(i, 1);
    }
    if (comboRemaining > 0) {
      comboRemaining -= dt;
      if (comboRemaining <= 0) frame.combo = 0;
    }
    if (frame.overdrive > 0) {
      frame.overdrive = Math.max(0, frame.overdrive - dt);
      if (frame.overdrive === 0) startOverdrive();
    }

    shotCooldown -= dt;
    if (shotCooldown <= 0) {
      shotCooldown += SHOT_INTERVAL;
      fire();
    }
    passEvents();
    if (frame.distance === hold && frame.mode === 'running') {
      guardianCooldown -= dt;
      if (guardianCooldown <= 0) {
        guardianCooldown += 0.95 - 0.13 * (frame.bossStage - 1);
        const amount = boss.value + 4 * (frame.bossStage - 1);
        effect('slam', frame.playerX, 0, amount);
        damage(amount);
      }
    }

    frame.score = earnedScore + Math.floor(frame.distance * 8);
    frame.progress = frame.mode === 'won' ? 1 : frame.distance / boss.at;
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

  reset(mission);
  return { frame, step, start, pause, resume, reset, steer };
}
