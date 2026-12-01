// Drawing only: the world's state and the current screen in, pixels out.
// The 1280x720 playfield is scaled to fit the window and centred, the margin
// filled with the backdrop colour. Canvas shapes and text only — every sprite
// is drawn, nothing is loaded. Text that holds a number is rebuilt only when
// the number changes, so a frame allocates nothing.
import { FIELD, FONT, LIVES, PALETTE, WAVE, WAVE_NAMES } from './config.js';
import { KIND_BECAK, KIND_CART, KIND_KOPI, KIND_PARCEL, KIND_PERSON, KIND_PUDDLE, KIND_TRUCK } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const PANEL = { width: 640, top: 150, line: 32, bottom: 76 };
const HEART_SIZE = 22;
const HEART_GAP = 8;

function cachedLabel(prefix) {
  let value = -1;
  let text = '';
  return function label(next) {
    if (next !== value) {
      value = next;
      text = prefix + next;
    }
    return text;
  };
}

export function createRenderer(canvas, stallColor) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const scoreLabel = cachedLabel('SCORE ');
  const waveLabel = cachedLabel('WAVE ');
  const finalLabel = cachedLabel('FINAL SCORE ');
  const bestLabel = cachedLabel('BEST ');
  const comboLabel = cachedLabel('COMBO x');

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align) {
    if (!fonts.has(size)) fonts.set(size, `${size}px ${FONT}`);
    context.font = fonts.get(size);
    context.fillStyle = color;
    context.textAlign = align;
    context.fillText(value, x, y);
  }

  function roundRect(x, y, w, h, r) {
    context.beginPath();
    context.moveTo(x + r, y);
    context.arcTo(x + w, y, x + w, y + h, r);
    context.arcTo(x + w, y + h, x, y + h, r);
    context.arcTo(x, y + h, x, y, r);
    context.arcTo(x, y, x + w, y, r);
    context.closePath();
  }

  function drawHeart(x, y, size, filled) {
    context.fillStyle = filled ? PALETTE.danger : '#3a3350';
    context.beginPath();
    context.moveTo(x + size / 2, y + size * 0.85);
    context.bezierCurveTo(x - size * 0.1, y + size * 0.4, x + size * 0.15, y - size * 0.1, x + size / 2, y + size * 0.2);
    context.bezierCurveTo(x + size * 0.85, y - size * 0.1, x + size * 1.1, y + size * 0.4, x + size / 2, y + size * 0.85);
    context.fill();
  }

  /** The street: sidewalks with market stalls on both sides, the road, scrolling lane dashes. */
  function drawStreet(state) {
    context.fillStyle = PALETTE.sky;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    // Sidewalks.
    context.fillStyle = PALETTE.sidewalk;
    context.fillRect(0, 0, FIELD.roadLeft, FIELD.height);
    context.fillRect(FIELD.roadRight, 0, FIELD.width - FIELD.roadRight, FIELD.height);
    // Market stalls: a row of coloured awnings that scroll with the road.
    const stallHeight = 74;
    const stallGap = 26;
    const cycle = stallHeight + stallGap;
    const offset = state.scroll % cycle;
    for (let side = 0; side < 2; side += 1) {
      const baseX = side === 0 ? 18 : FIELD.roadRight + 18;
      for (let row = -1; row < 9; row += 1) {
        const y = row * cycle + offset - cycle;
        const color = stallColor(row + side * 3 + Math.floor(state.scroll / cycle));
        context.fillStyle = color;
        roundRect(baseX, y, 150, stallHeight, 8);
        context.fill();
        context.fillStyle = 'rgba(0,0,0,0.35)';
        context.fillRect(baseX, y + stallHeight - 16, 150, 16);
        context.fillStyle = '#ffffff';
        context.fillRect(baseX + 12, y + 14, 60, 8);
        context.fillRect(baseX + 12, y + 28, 96, 6);
      }
    }
    // Road.
    context.fillStyle = PALETTE.road;
    context.fillRect(FIELD.roadLeft, 0, FIELD.roadRight - FIELD.roadLeft, FIELD.height);
    context.fillStyle = PALETTE.roadEdge;
    context.fillRect(FIELD.roadLeft, 0, 6, FIELD.height);
    context.fillRect(FIELD.roadRight - 6, 0, 6, FIELD.height);
    // Lane dashes scrolling down.
    context.fillStyle = PALETTE.lane;
    const dashCycle = 64;
    const dashOffset = state.scroll % dashCycle;
    for (const laneX of [400, 560, 720, 880]) {
      for (let y = -dashCycle; y < FIELD.height + dashCycle; y += dashCycle) {
        context.fillRect(laneX - 3, y + dashOffset, 6, 30);
      }
    }
    // Rain streaks from shift 2 on.
    if (state.rain > 0) {
      context.strokeStyle = 'rgba(180, 210, 255, 0.35)';
      context.lineWidth = 2;
      const count = Math.floor(state.rain * 40);
      for (let index = 0; index < count; index += 1) {
        const x = ((index * 137.5 + state.scroll * 2.2) % FIELD.width);
        const y = ((index * 89.3 + state.scroll * 3.1) % FIELD.height);
        context.beginPath();
        context.moveTo(x, y);
        context.lineTo(x - 6, y + 18);
        context.stroke();
      }
    }
  }

  function drawEntity(entity) {
    const cx = entity.x + entity.width / 2;
    const cy = entity.y + entity.height / 2;
    if (entity.kind === KIND_CART) {
      context.fillStyle = PALETTE.cart;
      roundRect(entity.x, entity.y, entity.width, entity.height, 8);
      context.fill();
      context.fillStyle = '#7f1d1d';
      context.fillRect(entity.x + 8, entity.y + 8, entity.width - 16, 12);
      context.fillStyle = '#fde68a';
      context.fillRect(entity.x + 12, entity.y + 26, 18, 18);
      context.fillRect(entity.x + entity.width - 30, entity.y + 26, 18, 18);
      context.fillStyle = '#111111';
      context.beginPath();
      context.arc(entity.x + 18, entity.y + entity.height - 4, 8, 0, Math.PI * 2);
      context.arc(entity.x + entity.width - 18, entity.y + entity.height - 4, 8, 0, Math.PI * 2);
      context.fill();
    } else if (entity.kind === KIND_BECAK) {
      context.fillStyle = PALETTE.becak;
      roundRect(entity.x, entity.y + 10, entity.width, entity.height - 20, 10);
      context.fill();
      context.fillStyle = '#7c2d12';
      context.beginPath();
      context.arc(cx, entity.y + 14, 12, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = '#111111';
      context.beginPath();
      context.arc(entity.x + 12, entity.y + entity.height - 6, 8, 0, Math.PI * 2);
      context.arc(entity.x + entity.width - 12, entity.y + entity.height - 6, 8, 0, Math.PI * 2);
      context.fill();
    } else if (entity.kind === KIND_PERSON) {
      const bob = Math.sin(entity.seed * 40 + entity.y * 0.05) * 2;
      context.fillStyle = PALETTE.person;
      context.beginPath();
      context.arc(cx, cy + bob, 13, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = '#92400e';
      context.fillRect(cx - 9, cy + 10 + bob, 18, 14);
    } else if (entity.kind === KIND_TRUCK) {
      context.fillStyle = PALETTE.truck;
      roundRect(entity.x, entity.y, entity.width, entity.height, 10);
      context.fill();
      context.fillStyle = '#3b0764';
      context.fillRect(entity.x + 10, entity.y + 10, entity.width - 20, 30);
      context.fillStyle = '#fde68a';
      for (let i = 0; i < 4; i += 1) context.fillRect(entity.x + 16 + i * 44, entity.y + 52, 30, 10);
      context.fillStyle = '#fef08a';
      context.fillRect(entity.x + 14, entity.y + entity.height - 18, 26, 10);
      context.fillRect(entity.x + entity.width - 40, entity.y + entity.height - 18, 26, 10);
      text('BADAI', cx, entity.y + 96, 26, '#ffffff', 'center');
    } else if (entity.kind === KIND_PUDDLE) {
      context.fillStyle = 'rgba(56, 189, 248, 0.55)';
      context.beginPath();
      context.ellipse(cx, cy, entity.width / 2, entity.height / 2, 0, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = 'rgba(255, 255, 255, 0.5)';
      context.beginPath();
      context.ellipse(cx - 12, cy - 6, 14, 5, 0, 0, Math.PI * 2);
      context.fill();
    } else if (entity.kind === KIND_PARCEL) {
      context.fillStyle = PALETTE.parcel;
      roundRect(entity.x, entity.y, entity.width, entity.height, 4);
      context.fill();
      context.fillStyle = '#b45309';
      context.fillRect(cx - 2, entity.y, 4, entity.height);
      context.fillRect(entity.x, cy - 2, entity.width, 4);
    } else if (entity.kind === KIND_KOPI) {
      context.fillStyle = '#ffffff';
      roundRect(entity.x + 4, entity.y + 6, entity.width - 8, entity.height - 6, 4);
      context.fill();
      context.fillStyle = '#78350f';
      context.fillRect(entity.x + 4, entity.y + 6, entity.width - 8, 8);
      context.strokeStyle = '#ffffff';
      context.lineWidth = 3;
      context.beginPath();
      context.arc(entity.x + entity.width - 2, entity.y + 16, 7, -Math.PI / 2, Math.PI / 2);
      context.stroke();
    }
  }

  /** The courier bike, pointing up the road: body, rider, wheels, headlight beam, dash trail. */
  function drawRider(state) {
    const rider = state.rider;
    if (rider.invulnerable > 0 && Math.floor(rider.invulnerable * 10) % 2 === 0) return;
    const cx = rider.x + rider.width / 2;
    const cy = rider.y + rider.height / 2;
    context.save();
    context.translate(cx, cy);
    context.rotate(rider.tilt);
    // Headlight beam, shining up the road ahead.
    context.fillStyle = 'rgba(253, 230, 138, 0.18)';
    context.beginPath();
    context.moveTo(0, -16);
    context.lineTo(-34, -84);
    context.lineTo(34, -84);
    context.lineTo(0, -16);
    context.closePath();
    context.fill();
    // Dash trail behind the bike.
    if (rider.dashTime > 0) {
      context.fillStyle = 'rgba(34, 211, 238, 0.35)';
      context.fillRect(-14, 16, 28, 46);
    }
    // Wheels, front and back.
    context.fillStyle = '#111111';
    context.beginPath();
    context.arc(0, -26, 9, 0, Math.PI * 2);
    context.arc(0, 26, 9, 0, Math.PI * 2);
    context.fill();
    // Bike body.
    context.fillStyle = PALETTE.rider;
    roundRect(-11, -22, 22, 44, 9);
    context.fill();
    context.fillStyle = PALETTE.riderDark;
    roundRect(-11, 8, 22, 8, 4);
    context.fill();
    // Rider: helmet and visor at the front.
    context.fillStyle = '#f97316';
    context.beginPath();
    context.arc(0, -12, 10, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#fde68a';
    context.fillRect(-10, -22, 20, 6);
    // Headlight.
    context.fillStyle = '#fef08a';
    context.beginPath();
    context.arc(0, -28, 4, 0, Math.PI * 2);
    context.fill();
    context.restore();
    // Shield ring.
    if (state.shield > 0) {
      context.strokeStyle = 'rgba(192, 132, 252, 0.8)';
      context.lineWidth = 3;
      context.beginPath();
      context.arc(cx, cy, 44, 0, Math.PI * 2);
      context.stroke();
    }
  }

  function drawParticles(state) {
    for (const particle of state.particles) {
      if (!particle.active) continue;
      context.globalAlpha = Math.max(0, particle.life / particle.maxLife);
      context.fillStyle = particle.color;
      context.fillRect(particle.x - particle.size / 2, particle.y - particle.size / 2, particle.size, particle.size);
    }
    context.globalAlpha = 1;
  }

  /** Score at the top, wave at the left, lives in the top-right corner. */
  function drawHud(state) {
    context.textBaseline = 'top';
    text(scoreLabel(state.score), FIELD.width / 2, 16, 30, PALETTE.text, 'center');
    // Wave and shift name live inside the road's left edge, off the stalls.
    text(waveLabel(state.wave), FIELD.roadLeft + 16, 16, 26, PALETTE.text, 'left');
    text(WAVE_NAMES[state.wave - 1], FIELD.roadLeft + 16, 48, 16, PALETTE.text, 'left');
    // Lives sit inside the road's right edge, in the top-right corner.
    const firstHeart = FIELD.roadRight - 16 - LIVES * (HEART_SIZE + HEART_GAP) + HEART_GAP;
    text('LIVES', firstHeart - 14, 16, 26, PALETTE.text, 'right');
    for (let life = 0; life < LIVES; life += 1) {
      drawHeart(firstHeart + life * (HEART_SIZE + HEART_GAP), 46, HEART_SIZE, life < state.lives);
    }
    // Combo meter under the score.
    if (state.combo >= 2) {
      text(comboLabel(state.multiplier.toFixed(1)), FIELD.width / 2, 52, 22, PALETTE.parcel, 'center');
      const barWidth = 120;
      const ratio = Math.max(0, state.comboTimer / 4);
      context.fillStyle = '#3a3350';
      context.fillRect(FIELD.width / 2 - barWidth / 2, 80, barWidth, 6);
      context.fillStyle = PALETTE.parcel;
      context.fillRect(FIELD.width / 2 - barWidth / 2, 80, barWidth * ratio, 6);
    }
    // Wave progress bar along the bottom.
    const progress = Math.min(1, state.waveTime / WAVE.seconds);
    context.fillStyle = 'rgba(58, 51, 80, 0.9)';
    context.fillRect(24, FIELD.height - 18, FIELD.width - 48, 8);
    context.fillStyle = PALETTE.stallB;
    context.fillRect(24, FIELD.height - 18, (FIELD.width - 48) * progress, 8);
    // Dash cooldown pip, bottom-left inside the road.
    const dashReady = state.rider.dashCooldown <= 0;
    context.fillStyle = dashReady ? PALETTE.rider : '#3a3350';
    roundRect(FIELD.roadLeft + 16, FIELD.height - 52, 110, 22, 6);
    context.fill();
    text(dashReady ? 'DASH READY' : 'DASH...', FIELD.roadLeft + 71, FIELD.height - 48, 14, '#0d0a1a', 'center');
    // Wave banner.
    if (state.bannerTimer > 0) {
      context.globalAlpha = Math.min(1, state.bannerTimer);
      text(state.banner, FIELD.width / 2, 120, 40, PALETTE.text, 'center');
      context.globalAlpha = 1;
    }
  }

  function drawPanel(title, lines, prompt, bigLine) {
    // A big line (the game-over summary) takes its own row: grow the panel and push the lines down.
    const extra = bigLine ? 48 : 0;
    const height = PANEL.top + extra + lines.length * PANEL.line + PANEL.bottom;
    const x = (FIELD.width - PANEL.width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = 'rgba(23, 18, 43, 0.94)';
    roundRect(x, y, PANEL.width, height, 16);
    context.fill();
    context.strokeStyle = PALETTE.stallB;
    context.lineWidth = 2;
    context.stroke();
    context.textBaseline = 'alphabetic';
    text(title, FIELD.width / 2, y + 72, 46, PALETTE.text, 'center');
    if (bigLine) text(bigLine, FIELD.width / 2, y + 132, 34, PALETTE.parcel, 'center');
    for (let index = 0; index < lines.length; index += 1) {
      text(lines[index], FIELD.width / 2, y + PANEL.top + extra + index * PANEL.line, 21, PALETTE.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 38, 23, PALETTE.parcel, 'center');
  }

  const TITLE_LINES = [
    'Ride your courier bike down a Jakarta night market.',
    'Dodge carts, becak and the storm truck. Grab parcels.',
    'Near misses pay extra. Chain parcels to raise your combo.',
    'Arrows / WASD or mouse to steer. Shift to dash. P to pause.',
    '',
  ];
  const PAUSED_LINES = ['The market waits for you.'];
  const OVER_LINES = ['', ''];

  /** Paint one frame: the street, the traffic, the rider, then the HUD or a panel. */
  function draw(state, screen, best) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawStreet(state);
    for (const entity of state.entities) if (entity.active) drawEntity(entity);
    drawRider(state);
    drawParticles(state);
    if (screen === SCREEN_TITLE) {
      TITLE_LINES[4] = bestLabel(best);
      drawPanel('PASAR MALAM RUSH', TITLE_LINES, 'Press Space or click to start');
      return;
    }
    drawHud(state);
    if (screen === SCREEN_PAUSED) drawPanel('Paused', PAUSED_LINES, 'Press P to resume');
    else if (screen === SCREEN_OVER) {
      OVER_LINES[0] = finalLabel(state.score);
      OVER_LINES[1] = bestLabel(best);
      drawPanel('Game over', OVER_LINES, 'Press Space or click to ride again', `WAVE ${state.wave}  •  ${state.delivered} PARCELS`);
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
