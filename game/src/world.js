// The game's rules and state, with no drawing and no browser in it: the
// courier bike, the pool of market traffic, spawning, collisions, score,
// lives, waves and the combo multiplier. step() advances one fixed step and
// returns what happened as bit flags, so the caller can react (sound, banner)
// without the world knowing about screens or sound. Nothing here allocates
// after createWorld returns.
import { COMBO, FIELD, KOPI, LIVES, NEAR_MISS, OBSTACLE, PARCEL, POOL_SIZE, RIDER, SCROLL, WAVE } from './config.js';
import { pick, range } from './random.js';

export const KIND_CART = 0;
export const KIND_BECAK = 1;
export const KIND_PERSON = 2;
export const KIND_TRUCK = 3;
export const KIND_PUDDLE = 4;
export const KIND_PARCEL = 5;
export const KIND_KOPI = 6;

export const EVENT_HIT = 1;
export const EVENT_PARCEL = 2;
export const EVENT_OVER = 4;
export const EVENT_WAVE = 8;
export const EVENT_NEAR_MISS = 16;
export const EVENT_SHIELD = 32;
export const EVENT_DASH = 64;

const LANES = [300, 460, 620, 780, 940];
const STALL_COLORS = ['#ff5d8f', '#2dd4bf', '#ffb020', '#7c5cff'];

function overlaps(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

export function createWorld(random) {
  const rider = {
    x: RIDER.startX,
    y: RIDER.startY,
    width: RIDER.width,
    height: RIDER.height,
    invulnerable: 0,
    dashTime: 0,
    dashCooldown: 0,
    tilt: 0,
    inPuddle: false,
  };
  const entities = [];
  for (let index = 0; index < POOL_SIZE; index += 1) {
    entities.push({ active: false, kind: KIND_CART, x: 0, y: 0, width: 0, height: 0, speed: 0, vx: 0, passed: false, scored: false, seed: 0 });
  }
  const particles = [];
  for (let index = 0; index < 48; index += 1) {
    particles.push({ active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 1, color: '#ffffff', size: 3 });
  }
  const state = {
    rider,
    entities,
    particles,
    score: 0,
    lives: LIVES,
    wave: 1,
    elapsed: 0,
    waveTime: 0,
    combo: 0,
    comboTimer: 0,
    multiplier: 1,
    shield: 0,
    delivered: 0,
    nearMisses: 0,
    distance: 0,
    gust: 0,
    gustTimer: 0,
    banner: '',
    bannerTimer: 0,
    cartTimer: 0.8,
    parcelTimer: PARCEL.interval,
    kopiTimer: KOPI.interval,
    personTimer: 2.5,
    truckTimer: 0,
    scroll: 0,
    rain: 0,
  };

  function reset() {
    rider.x = RIDER.startX;
    rider.y = RIDER.startY;
    rider.invulnerable = 0;
    rider.dashTime = 0;
    rider.dashCooldown = 0;
    rider.tilt = 0;
    for (const entity of entities) entity.active = false;
    for (const particle of particles) particle.active = false;
    state.score = 0;
    state.lives = LIVES;
    state.wave = 1;
    state.elapsed = 0;
    state.waveTime = 0;
    state.combo = 0;
    state.comboTimer = 0;
    state.multiplier = 1;
    state.shield = 0;
    state.delivered = 0;
    state.nearMisses = 0;
    state.distance = 0;
    state.gust = 0;
    state.gustTimer = 0;
    state.banner = 'Shift 1 — Pasar Senen, Dawn';
    state.bannerTimer = 2.5;
    state.cartTimer = 0.8;
    state.parcelTimer = PARCEL.interval;
    state.kopiTimer = KOPI.interval;
    state.personTimer = 2.5;
    state.truckTimer = 0;
    state.scroll = 0;
    state.rain = 0;
  }

  function freeEntity() {
    for (let index = 0; index < entities.length; index += 1) if (!entities[index].active) return entities[index];
    return null;
  }

  function freeParticle() {
    for (let index = 0; index < particles.length; index += 1) if (!particles[index].active) return particles[index];
    return null;
  }

  function burst(x, y, color, count, speed) {
    for (let index = 0; index < count; index += 1) {
      const particle = freeParticle();
      if (particle === null) return;
      const angle = random() * Math.PI * 2;
      const velocity = speed * (0.4 + random() * 0.8);
      particle.active = true;
      particle.x = x;
      particle.y = y;
      particle.vx = Math.cos(angle) * velocity;
      particle.vy = Math.sin(angle) * velocity;
      particle.maxLife = 0.4 + random() * 0.4;
      particle.life = particle.maxLife;
      particle.color = color;
      particle.size = 2 + random() * 3;
    }
  }

  function scrollSpeed() {
    return SCROLL.base + SCROLL.perWave * (state.wave - 1);
  }

  function spawnCart() {
    const entity = freeEntity();
    if (entity === null) return;
    const lane = pick(random, LANES);
    entity.active = true;
    entity.kind = KIND_CART;
    entity.width = OBSTACLE.cartWidth;
    entity.height = OBSTACLE.cartHeight;
    entity.x = lane - entity.width / 2 + range(random, -30, 30);
    entity.y = -entity.height;
    entity.speed = scrollSpeed() * range(random, 0.25, 0.55);
    entity.vx = 0;
    entity.passed = false;
    entity.scored = false;
    entity.seed = random();
  }

  function spawnBecak() {
    const entity = freeEntity();
    if (entity === null) return;
    const lane = pick(random, LANES);
    entity.active = true;
    entity.kind = KIND_BECAK;
    entity.width = OBSTACLE.becakWidth;
    entity.height = OBSTACLE.becakHeight;
    entity.x = lane - entity.width / 2 + range(random, -24, 24);
    entity.y = -entity.height;
    entity.speed = scrollSpeed() * range(random, 0.45, 0.7);
    entity.vx = 0;
    entity.passed = false;
    entity.scored = false;
    entity.seed = random();
  }

  function spawnPerson() {
    const entity = freeEntity();
    if (entity === null) return;
    const fromLeft = random() < 0.5;
    entity.active = true;
    entity.kind = KIND_PERSON;
    entity.width = OBSTACLE.personRadius * 2;
    entity.height = OBSTACLE.personRadius * 2;
    entity.x = fromLeft ? FIELD.roadLeft - entity.width : FIELD.roadRight;
    entity.y = range(random, 120, 560);
    entity.speed = scrollSpeed() * 0.55;
    entity.vx = (fromLeft ? 1 : -1) * range(random, 55, 110);
    entity.passed = false;
    entity.scored = false;
    entity.seed = random();
  }

  function spawnTruck() {
    const entity = freeEntity();
    if (entity === null) return;
    entity.active = true;
    entity.kind = KIND_TRUCK;
    entity.width = OBSTACLE.truckWidth;
    entity.height = OBSTACLE.truckHeight;
    entity.x = pick(random, [330, 640, 950]) - entity.width / 2;
    entity.y = -entity.height;
    entity.speed = scrollSpeed() * 0.35;
    // The storm truck sweeps from lane to lane as it bears down.
    entity.vx = range(random, -70, 70);
    entity.passed = false;
    entity.scored = false;
    entity.seed = random();
  }

  function spawnPuddle() {
    const entity = freeEntity();
    if (entity === null) return;
    entity.active = true;
    entity.kind = KIND_PUDDLE;
    entity.width = OBSTACLE.puddleRadius * 2;
    entity.height = OBSTACLE.puddleRadius * 1.4;
    entity.x = range(random, FIELD.roadLeft + 20, FIELD.roadRight - entity.width - 20);
    entity.y = -entity.height;
    entity.speed = scrollSpeed() * 0.9;
    entity.vx = 0;
    entity.passed = false;
    entity.scored = false;
    entity.seed = random();
  }

  function spawnParcel() {
    const entity = freeEntity();
    if (entity === null) return;
    entity.active = true;
    entity.kind = KIND_PARCEL;
    entity.width = PARCEL.size;
    entity.height = PARCEL.size;
    entity.x = range(random, FIELD.roadLeft + 10, FIELD.roadRight - PARCEL.size - 10);
    entity.y = -PARCEL.size;
    entity.speed = scrollSpeed() * 0.92;
    entity.vx = 0;
    entity.passed = false;
    entity.scored = false;
    entity.seed = random();
  }

  function spawnKopi() {
    const entity = freeEntity();
    if (entity === null) return;
    entity.active = true;
    entity.kind = KIND_KOPI;
    entity.width = KOPI.size;
    entity.height = KOPI.size;
    entity.x = range(random, FIELD.roadLeft + 10, FIELD.roadRight - KOPI.size - 10);
    entity.y = -KOPI.size;
    entity.speed = scrollSpeed() * 0.92;
    entity.vx = 0;
    entity.passed = false;
    entity.scored = false;
    entity.seed = random();
  }

  /** The wave's spawn table: what appears, and how often, at this wave. */
  function spawnWave(dt) {
    const wave = state.wave;
    state.cartTimer -= dt;
    if (state.cartTimer <= 0) {
      spawnCart();
      if (wave >= 3 && random() < 0.7) spawnBecak();
      if (wave >= 6 && random() < 0.5) spawnBecak();
      const base = Math.max(0.42, 0.95 - wave * 0.09);
      state.cartTimer += base * range(random, 0.8, 1.25);
    }
    state.parcelTimer -= dt;
    if (state.parcelTimer <= 0) {
      spawnParcel();
      state.parcelTimer += PARCEL.interval + random() * PARCEL.intervalJitter;
    }
    state.kopiTimer -= dt;
    if (state.kopiTimer <= 0) {
      spawnKopi();
      state.kopiTimer += KOPI.interval + random() * 4;
    }
    if (wave >= 2) {
      // Rain-slick streets from shift 2 on: puddles drift down and slow the bike.
      if (random() < dt * (wave >= 4 ? 0.55 : 0.3)) spawnPuddle();
    }
    if (wave >= 5) {
      state.personTimer -= dt;
      if (state.personTimer <= 0) {
        spawnPerson();
        if (random() < 0.4) spawnPerson();
        state.personTimer += range(random, 1.1, 2.2);
      }
    }
    if (wave >= 6) {
      state.truckTimer -= dt;
      if (state.truckTimer <= 0) {
        spawnTruck();
        state.truckTimer += range(random, 7, 11);
      }
    }
  }

  function addScore(base) {
    const gained = Math.round(base * state.multiplier);
    state.score += gained;
    return gained;
  }

  function raiseCombo() {
    state.combo += 1;
    state.comboTimer = COMBO.decaySeconds;
    state.multiplier = Math.min(1 + (state.combo - 1) * COMBO.step, COMBO.cap);
  }

  function breakCombo() {
    state.combo = 0;
    state.multiplier = 1;
    state.comboTimer = 0;
  }

  /**
   * One fixed step. `steer` is the rider's movement (-1..1 on each axis),
   * `dash` requests a dash this step. With `harmless` set (the title screen's
   * backdrop) traffic rolls but nothing touches the rider and nothing scores.
   */
  function step(dt, steer, dash, harmless) {
    let events = 0;
    state.elapsed += dt;
    state.distance += scrollSpeed() * dt;
    state.scroll += scrollSpeed() * dt;

    // Wave clock: a new shift every WAVE.seconds, with a clear bonus.
    state.waveTime += dt;
    if (state.waveTime >= WAVE.seconds && state.wave < WAVE.count) {
      state.wave += 1;
      state.waveTime = 0;
      state.score += WAVE.clearBonus * state.wave;
      state.banner = [
        'Shift 1 — Pasar Senen, Dawn',
        'Shift 2 — Hujan Rintik, Slick Streets',
        'Shift 3 — Jam Sibuk, Rush Hour',
        'Shift 4 — Monsoon, Storm Gusts',
        'Shift 5 — Pasar Malam, Night Crowd',
        'Shift 6 — Boss: Truk Badai',
      ][state.wave - 1];
      state.bannerTimer = 2.8;
      events |= EVENT_WAVE;
    }
    if (state.bannerTimer > 0) state.bannerTimer -= dt;

    // Monsoon gusts (shift 4+) shove the bike sideways in bursts.
    if (state.wave >= 4) {
      state.gustTimer -= dt;
      if (state.gustTimer <= 0) {
        state.gust = range(random, -160, 160);
        state.gustTimer = range(random, 0.7, 1.6);
      }
    } else {
      state.gust = 0;
    }

    // Combo decay.
    if (state.comboTimer > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) breakCombo();
    }
    if (state.shield > 0) state.shield -= dt;

    // Dash: a short burst of speed with a cooldown.
    if (rider.dashCooldown > 0) rider.dashCooldown -= dt;
    if (dash && rider.dashCooldown <= 0 && rider.dashTime <= 0) {
      rider.dashTime = RIDER.dashTime;
      rider.dashCooldown = RIDER.dashCooldown;
      events |= EVENT_DASH;
    }
    if (rider.dashTime > 0) rider.dashTime -= dt;

    // Move the rider.
    const speed = rider.inPuddle ? RIDER.speed * 0.55 : RIDER.speed;
    const boost = rider.dashTime > 0 ? RIDER.dashSpeed : speed;
    const targetTilt = steer.x * 0.28;
    rider.tilt += (targetTilt - rider.tilt) * Math.min(1, dt * 10);
    rider.x += (steer.x * boost + state.gust) * dt;
    rider.y += steer.y * boost * 0.8 * dt;
    rider.x = Math.min(FIELD.roadRight - rider.width, Math.max(FIELD.roadLeft, rider.x));
    rider.y = Math.min(FIELD.floorY - rider.height, Math.max(120, rider.y));
    if (rider.invulnerable > 0) rider.invulnerable = Math.max(0, rider.invulnerable - dt);

    spawnWave(dt);

    rider.inPuddle = false;
    for (let index = 0; index < entities.length; index += 1) {
      const entity = entities[index];
      if (!entity.active) continue;
      entity.y += entity.speed * dt;
      entity.x += entity.vx * dt;
      if (entity.kind === KIND_TRUCK) {
        // The storm truck sweeps between the road edges.
        if (entity.x < FIELD.roadLeft || entity.x + entity.width > FIELD.roadRight) entity.vx = -entity.vx;
      }
      if (entity.kind === KIND_PERSON) {
        if (entity.x < FIELD.roadLeft - entity.width || entity.x > FIELD.roadRight) entity.active = false;
      }
      if (entity.y > FIELD.height + 80) {
        if ((entity.kind === KIND_CART || entity.kind === KIND_BECAK || entity.kind === KIND_TRUCK) && !harmless && !entity.passed) {
          // Slipped past a vehicle without touching it: a near miss pays for risk.
          const gap = Math.abs((entity.x + entity.width / 2) - (rider.x + rider.width / 2));
          if (gap < rider.width + NEAR_MISS.distance + entity.width / 2) {
            state.nearMisses += 1;
            addScore(NEAR_MISS.points);
            events |= EVENT_NEAR_MISS;
          }
        }
        entity.active = false;
        continue;
      }
      if (harmless) continue;
      if (entity.kind === KIND_PUDDLE) {
        if (overlaps(entity, rider)) rider.inPuddle = true;
        continue;
      }
      if (!overlaps(entity, rider)) continue;
      if (entity.kind === KIND_PARCEL) {
        entity.active = false;
        state.delivered += 1;
        raiseCombo();
        addScore(PARCEL.points);
        burst(entity.x + entity.width / 2, entity.y + entity.height / 2, '#ffd166', 10, 160);
        events |= EVENT_PARCEL;
      } else if (entity.kind === KIND_KOPI) {
        entity.active = false;
        state.shield = KOPI.shieldSeconds;
        addScore(15);
        burst(entity.x + entity.width / 2, entity.y + entity.height / 2, '#c084fc', 12, 180);
        events |= EVENT_SHIELD;
      } else if (rider.invulnerable === 0) {
        entity.active = false;
        if (state.shield > 0) {
          state.shield = 0;
          rider.invulnerable = RIDER.invulnerable;
          burst(rider.x + rider.width / 2, rider.y + rider.height / 2, '#c084fc', 16, 240);
          events |= EVENT_HIT;
        } else {
          state.lives -= 1;
          rider.invulnerable = RIDER.invulnerable;
          breakCombo();
          burst(rider.x + rider.width / 2, rider.y + rider.height / 2, '#ff4d6d', 22, 300);
          events |= EVENT_HIT;
          if (state.lives === 0) {
            events |= EVENT_OVER;
            break;
          }
        }
      }
    }

    // Particles drift and fade.
    for (let index = 0; index < particles.length; index += 1) {
      const particle = particles[index];
      if (!particle.active) continue;
      particle.life -= dt;
      if (particle.life <= 0) {
        particle.active = false;
        continue;
      }
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.vy += 60 * dt;
    }

    // Rain picks up from shift 2: a number the renderer turns into streaks.
    state.rain = state.wave >= 2 ? Math.min(1, (state.wave - 1) * 0.25) : 0;
    return events;
  }

  reset();
  return { state, reset, step, stallColor: (index) => STALL_COLORS[index % STALL_COLORS.length] };
}
