// The screenshot scenes behind ?shot=start|play|power|end. Each one plays the
// real rules forward from a fresh world for a fixed number of steps, steered
// by a simple autopilot (keep clear of traffic, chase the nearest parcel when
// that is safe), so the frame is what a short game really looks like and the
// same seed always gives the same frame.
import { FIELD, STEP } from './config.js';
import { EVENT_OVER, KIND_CART, KIND_PARCEL, KIND_PERSON, KIND_TRUCK } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 4;
const PLAY_SECONDS = 34;
const POWER_SECONDS = 44;
const END_LIMIT_SECONDS = 600;
/**
 * How far ahead, in seconds, the autopilot checks each way it could move: the
 * play scene's pilot looks well ahead and keeps all its lives; the end scene's
 * looks only a moment ahead, so it is caught out once the rush-hour traffic
 * thickens, as a hurried player is.
 */
const HORIZON_PLAY = 0.8;
const HORIZON_END = 0.25;
const SAMPLE = 1 / 30;
const DIRECTIONS = [0, -1, 1];
/** Extra room, each side, it keeps between the bike and a vehicle. */
const MARGIN = 14;

/** Seconds until steering in `direction` (-1, 0, 1) runs the bike into traffic; Infinity when it never does. */
function timeToHit(state, direction, horizon) {
  const rider = state.rider;
  for (let t = SAMPLE; t <= horizon; t += SAMPLE) {
    const x = Math.min(FIELD.roadRight - rider.width, Math.max(FIELD.roadLeft, rider.x + direction * 430 * t));
    for (let index = 0; index < state.entities.length; index += 1) {
      const entity = state.entities[index];
      if (!entity.active) continue;
      if (entity.kind !== KIND_CART && entity.kind !== KIND_TRUCK && entity.kind !== KIND_PERSON) continue;
      const y = entity.y + entity.speed * t;
      const ex = entity.x + (entity.vx || 0) * t;
      if (y + entity.height > rider.y && y < rider.y + rider.height && ex < x + rider.width + MARGIN && ex + entity.width > x - MARGIN) return t;
    }
  }
  return Infinity;
}

/** Of the safe ways to move, the one toward the lowest parcel (or the centre); else the one that is hit last. */
function autopilot(state, horizon) {
  const rider = state.rider;
  let parcel = null;
  for (let index = 0; index < state.entities.length; index += 1) {
    const entity = state.entities[index];
    if (entity.active && entity.kind === KIND_PARCEL && (parcel === null || entity.y > parcel.y)) parcel = entity;
  }
  const target = parcel === null ? (FIELD.roadLeft + FIELD.roadRight) / 2 : parcel.x + parcel.width / 2;
  const centre = rider.x + rider.width / 2;
  const wanted = target > centre + 10 ? 1 : target < centre - 10 ? -1 : 0;
  let best = wanted;
  let bestTime = timeToHit(state, wanted, horizon);
  for (let index = 0; index < DIRECTIONS.length && bestTime !== Infinity; index += 1) {
    const time = timeToHit(state, DIRECTIONS[index], horizon);
    if (time > bestTime) {
      bestTime = time;
      best = DIRECTIONS[index];
    }
  }
  return { x: best, y: 0 };
}

/**
 * Set `world` to the named scene (start, play, power or end; any other name is
 * start) and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'power' && name !== 'end') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) world.step(STEP, { x: 0, y: 0 }, false, true);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : name === 'power' ? POWER_SECONDS : PLAY_SECONDS;
  const horizon = name === 'end' ? HORIZON_END : HORIZON_PLAY;
  for (let index = 0; index < limit / STEP; index += 1) {
    if (world.step(STEP, autopilot(world.state, horizon), false, false) & EVENT_OVER) break;
  }
  const over = world.state.lives === 0;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}
