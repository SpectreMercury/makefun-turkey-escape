// Feedback that outlives the event that caused it: bursts of feathers, leaves and sparks,
// floating score text, and screen shake.
import { PALETTE } from '../config.js';
import { drawLeaf, drawOutlinedText, fillCircle, fillEllipse, LEAF_COLOURS } from './drawing.js';

export function createEffects() {
  return { particles: [], texts: [], shakeSeconds: 0, shakeStrength: 0, flashSeconds: 0, flashColour: '#ffffff' };
}

/** Throw out `count` particles of a kind ('feather', 'leaf', 'spark', 'dust', 'ember') from a point. */
export function burstParticles(effects, kind, x, y, count) {
  for (let index = 0; index < count; index += 1) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 60 + Math.random() * 180;
    effects.particles.push({
      kind,
      x,
      y,
      velocityX: Math.cos(angle) * speed,
      velocityY: Math.sin(angle) * speed - 80,
      spin: Math.random() * 6,
      spinSpeed: (Math.random() - 0.5) * 12,
      life: 0.5 + Math.random() * 0.6,
      age: 0,
      colour: kind === 'feather' ? [PALETTE.rust, PALETTE.mustard, PALETTE.cream, '#7a4a2a'][index % 4] : LEAF_COLOURS[index % LEAF_COLOURS.length],
    });
  }
}

export function floatText(effects, text, x, y, colour = PALETTE.cream, size = 22) {
  effects.texts.push({ text, x, y, colour, size, age: 0, life: 1.1 });
}

export function shakeScreen(effects, strength, seconds) {
  effects.shakeStrength = Math.max(effects.shakeStrength, strength);
  effects.shakeSeconds = Math.max(effects.shakeSeconds, seconds);
}

export function flashScreen(effects, colour, seconds) {
  effects.flashColour = colour;
  effects.flashSeconds = seconds;
}

export function stepEffects(effects, dt) {
  for (const particle of effects.particles) {
    particle.age += dt;
    particle.x += particle.velocityX * dt;
    particle.y += particle.velocityY * dt;
    particle.velocityY += 320 * dt;
    particle.velocityX *= 1 - dt * 1.5;
    particle.spin += particle.spinSpeed * dt;
  }
  effects.particles = effects.particles.filter((particle) => particle.age < particle.life);
  for (const text of effects.texts) {
    text.age += dt;
    text.y -= 46 * dt;
  }
  effects.texts = effects.texts.filter((text) => text.age < text.life);
  effects.shakeSeconds = Math.max(0, effects.shakeSeconds - dt);
  if (effects.shakeSeconds === 0) effects.shakeStrength = 0;
  effects.flashSeconds = Math.max(0, effects.flashSeconds - dt);
}

/** How far to nudge the view this frame while the screen shakes. */
export function shakeOffset(effects) {
  if (effects.shakeSeconds === 0) return { x: 0, y: 0 };
  return { x: (Math.random() - 0.5) * effects.shakeStrength * 2, y: (Math.random() - 0.5) * effects.shakeStrength * 2 };
}

/** Draw the particles and floating texts, in world space. */
export function drawEffects(ctx, effects) {
  for (const particle of effects.particles) {
    const fade = 1 - particle.age / particle.life;
    ctx.globalAlpha = Math.max(0, fade);
    if (particle.kind === 'feather') fillEllipse(ctx, particle.x, particle.y, 4, 10, particle.colour, particle.spin);
    else if (particle.kind === 'leaf') drawLeaf(ctx, particle.x, particle.y, 8, particle.spin, particle.colour);
    else if (particle.kind === 'spark') fillCircle(ctx, particle.x, particle.y, 3 + fade * 3, '#ffe9a0');
    else if (particle.kind === 'ember') fillCircle(ctx, particle.x, particle.y, 3 + fade * 4, '#ff8a2a');
    else fillCircle(ctx, particle.x, particle.y, 4 + (1 - fade) * 8, 'rgba(230, 215, 190, 0.7)');
  }
  ctx.globalAlpha = 1;
  for (const text of effects.texts) {
    ctx.globalAlpha = Math.max(0, Math.min(1, (text.life - text.age) * 2.5));
    drawOutlinedText(ctx, text.text, text.x, text.y, { size: text.size, fill: text.colour, outlineWidth: 5 });
  }
  ctx.globalAlpha = 1;
}
