// Gobble Getaway: boot, the frame loop, and the flow between screens (title, stage intro, the
// run, pause, and the two endings). The rules live in world.js; this file turns keys into
// input, world events into sound and sparkle, and picks which screen to draw.
import { createWorld, stepWorld, PHASE_CAUGHT, PHASE_DINNER, PHASE_ESCAPED, PHASE_PLAY, PHASE_STAGE_CLEAR } from './world.js';
import { FARMER_CHASE } from './farmer.js';
import { STEP, VIEW } from './config.js';
import { loadBestScore, saveBestScore } from './scoring.js';
import { drawDinnerScreen, drawEscapedScreen, drawGotchaBanner, drawMutedMark, drawPauseCard, drawStageClearTally, drawStageIntro, drawTitleScreen } from './render/screens.js';
import { drawChaseVignette, drawHud } from './render/hud.js';
import { createCamera, drawPlayView, followTurkeyWithCamera } from './render/playView.js';
import { paintStageBackdrop } from './render/stageArt.js';
import { burstParticles, createEffects, flashScreen, floatText, shakeScreen, stepEffects } from './render/effects.js';
import { createAudio, playSound, stepMusic, toggleMute, unlockAudio } from './audio.js';
import { createInput } from './input.js';
import { stageShot } from './shots.js';

/** Begin a new escape from the first stage, with the stage's intro card up. */
function startEscapeRun() {
  game.world = createWorld();
  game.effects = createEffects();
  followTurkeyWithCamera(game.camera, game.world, 0, true);
  setScreen(SCREEN_INTRO);
  playSound(game.audio, 'start');
  announce(`Stage 1: ${game.world.layout.name}. ${game.world.layout.blurb}`);
}

/** The stage's painted backdrop, repainted only when the stage changes. */
function backdropFor(world) {
  if (game.backdrop === null || game.backdropStage !== world.layout.id) {
    game.backdrop = paintStageBackdrop(world.layout);
    game.backdropStage = world.layout.id;
  }
  return game.backdrop;
}

/** Turn one world event into its sound, its particles and its words on screen. */
function reactToWorldEvent(event) {
  const { effects, audio, world } = game;
  playSound(audio, event.type);
  switch (event.type) {
    case 'dash':
      burstParticles(effects, 'feather', event.x, event.y - 20, 6);
      break;
    case 'hide':
      burstParticles(effects, world.layout.id === 'farmyard' ? 'leaf' : 'dust', event.x, event.y, 9);
      floatText(effects, 'Hidden!', event.x, event.y - 70, '#b9f08a');
      break;
    case 'hide-seen':
      floatText(effects, 'He saw that!', event.x, event.y - 70, '#ffb3a0');
      break;
    case 'points':
      floatText(effects, event.label === '' ? `+${event.points}` : `${event.label} +${event.points}`, event.x, event.y - 30, '#ffe68a');
      break;
    case 'corn':
    case 'acorn-pickup':
      burstParticles(effects, 'spark', event.x, event.y, 6);
      break;
    case 'key':
    case 'feather':
    case 'stage-clear':
      burstParticles(effects, 'spark', event.x, event.y, 18);
      break;
    case 'suspicious':
      floatText(effects, 'Huh?', event.x, event.y - 170, '#ffd76a', 26);
      break;
    case 'spotted':
      floatText(effects, 'THERE YOU ARE!', event.x, event.y - 170, '#ff6a5a', 28);
      shakeScreen(effects, 5, 0.25);
      announce('Spotted! The farmer is chasing you.');
      break;
    case 'lost':
      floatText(effects, 'Where did it go?', event.x, event.y - 170, '#ffd76a', 22);
      announce('The farmer lost you and is searching.');
      break;
    case 'winded':
      floatText(effects, 'Huff... puff...', event.x, event.y - 170, '#bfe9ff', 24);
      announce('The farmer is out of breath. Hide now.');
      break;
    case 'poke':
      burstParticles(effects, world.layout.id === 'farmyard' ? 'leaf' : 'dust', event.x, event.y, 8);
      break;
    case 'flushed':
      floatText(effects, 'FOUND YOU!', event.x, event.y - 80, '#ff6a5a', 28);
      burstParticles(effects, 'feather', event.x, event.y - 20, 10);
      break;
    case 'rake':
      floatText(effects, 'CLANG!', event.x, event.y - 80, '#ffffff', 30);
      burstParticles(effects, 'spark', event.x, event.y - 40, 8);
      shakeScreen(effects, 6, 0.2);
      break;
    case 'acorn-land':
      floatText(effects, 'tok!', event.x, event.y - 20, '#ffffff', 18);
      burstParticles(effects, 'dust', event.x, event.y, 5);
      break;
    case 'no-acorns':
      floatText(effects, 'No acorns!', event.x, event.y - 80, '#ffb3a0', 18);
      break;
    case 'hurt':
      floatText(effects, event.kind === 'oven' ? 'SIZZLE!' : event.kind === 'knife' ? 'SLICE!' : 'SNAP!', event.x, event.y - 80, '#ff6a5a', 30);
      burstParticles(effects, 'feather', event.x, event.y - 20, 16);
      shakeScreen(effects, 10, 0.35);
      flashScreen(effects, '#ff3b2e', 0.25);
      announce(`Ouch! ${world.turkey.lives} lives left.`);
      break;
    case 'oven-blast':
      burstParticles(effects, 'ember', event.x, event.y + 40, 8);
      break;
    case 'knife-drop':
    case 'knife-stuck':
      burstParticles(effects, 'spark', event.x, event.y, 5);
      break;
    case 'caught':
      burstParticles(effects, 'feather', event.x, event.y - 20, 24);
      shakeScreen(effects, 12, 0.4);
      flashScreen(effects, '#ff3b2e', 0.3);
      announce(`Caught! ${world.turkey.lives} lives left.`);
      break;
    case 'respawn':
      followTurkeyWithCamera(game.camera, world, 0, true);
      break;
    case 'stage-start':
      followTurkeyWithCamera(game.camera, world, 0, true);
      setScreen(SCREEN_INTRO);
      announce(`Stage ${world.stageIndex + 1}: ${world.layout.name}. ${world.layout.blurb}`);
      break;
    default:
      break;
  }
}

/** Advance the run one fixed step with the keys held and the presses of this frame. */
function stepEscapeRun(firstStepOfFrame) {
  const { input, world, camera } = game;
  const direction = input.heldDirection();
  const stepInput = {
    moveX: direction.x,
    moveY: direction.y,
    dash: firstStepOfFrame && input.dashPressed,
    throwAt: firstStepOfFrame && input.clicked && input.pointerY > VIEW.hudHeight ? { x: input.pointerX + camera.x, y: input.pointerY + camera.y } : null,
  };
  const events = stepWorld(world, STEP, stepInput);
  for (const event of events) reactToWorldEvent(event);
  stepEffects(game.effects, STEP);
  followTurkeyWithCamera(camera, world, STEP);
}

function updateScreenFlow(steps) {
  const { input, audio } = game;
  if (input.anyPressed) unlockAudio(audio);
  if (input.mutePressed) toggleMute(audio);

  if (game.screen === SCREEN_TITLE) {
    if (input.confirmPressed || input.clicked) startEscapeRun();
  } else if (game.screen === SCREEN_INTRO) {
    if (game.screenSeconds > INTRO_SECONDS || (game.screenSeconds > 0.4 && (input.confirmPressed || input.clicked || input.dashPressed))) setScreen(SCREEN_RUN);
  } else if (game.screen === SCREEN_RUN) {
    if (input.pausePressed && game.world.phase === PHASE_PLAY) setScreen(SCREEN_PAUSED);
    else {
      for (let step = 0; step < steps && game.screen === SCREEN_RUN; step += 1) stepEscapeRun(step === 0);
      const { phase, phaseSeconds } = game.world;
      if ((phase === PHASE_DINNER && phaseSeconds > ENDING_DELAY_SECONDS) || phase === PHASE_ESCAPED) {
        game.best = saveBestScore(game.world.score.total);
        setScreen(phase === PHASE_DINNER ? SCREEN_DINNER : SCREEN_ESCAPED);
        announce(phase === PHASE_DINNER ? `Caught. Dinner is served. Score ${game.world.score.total}. Press Enter to try again.` : `You escaped! Score ${game.world.score.total}. Press Enter to run again.`);
      }
    }
  } else if (game.screen === SCREEN_PAUSED) {
    if (input.pausePressed) setScreen(SCREEN_RUN);
    else if (input.confirmPressed) setScreen(SCREEN_TITLE);
  } else if (game.screenSeconds > 0.6 && (input.confirmPressed || input.clicked)) {
    startEscapeRun();
  }

  const inRun = game.screen === SCREEN_RUN || game.screen === SCREEN_INTRO;
  stepMusic(audio, inRun, inRun && game.world.farmer.state === FARMER_CHASE);
  input.clearPresses();
}

function drawCurrentScreen() {
  const { world, effects, time, input } = game;
  if (game.screen === SCREEN_TITLE) drawTitleScreen(ctx, time, game.best);
  else if (game.screen === SCREEN_DINNER) drawDinnerScreen(ctx, world, game.best, time);
  else if (game.screen === SCREEN_ESCAPED) drawEscapedScreen(ctx, world, game.best, time);
  else {
    const aiming = game.screen === SCREEN_RUN && world.phase === PHASE_PLAY && input.pointerSeen ? { x: input.pointerX, y: input.pointerY } : null;
    drawPlayView(ctx, world, backdropFor(world), game.camera, effects, time, aiming);
    drawChaseVignette(ctx, world, time);
    if (effects.flashSeconds > 0) {
      ctx.globalAlpha = Math.min(0.5, effects.flashSeconds * 2);
      ctx.fillStyle = effects.flashColour;
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
      ctx.globalAlpha = 1;
    }
    drawHud(ctx, world, time);
    if (game.screen === SCREEN_INTRO) drawStageIntro(ctx, world.stageIndex, game.screenSeconds);
    else if (game.screen === SCREEN_PAUSED) drawPauseCard(ctx);
    else if (world.phase === PHASE_CAUGHT) drawGotchaBanner(ctx, world.turkey.lives, world.phaseSeconds);
    else if (world.phase === PHASE_STAGE_CLEAR) drawStageClearTally(ctx, world);
  }
  if (game.audio.muted) drawMutedMark(ctx);
}

function setScreen(screen) {
  game.screen = screen;
  game.screenSeconds = 0;
}

/** Say what just happened on the hidden status line, for screen readers. */
function announce(text) {
  if (statusLine !== null) statusLine.textContent = text;
}

const SCREEN_TITLE = 'title';
const SCREEN_INTRO = 'intro';
const SCREEN_RUN = 'run';
const SCREEN_PAUSED = 'paused';
const SCREEN_DINNER = 'dinner';
const SCREEN_ESCAPED = 'escaped';

const INTRO_SECONDS = 2.6;
const ENDING_DELAY_SECONDS = 1.3;

const canvas = document.getElementById('game');
canvas.width = VIEW.width;
canvas.height = VIEW.height;
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');

const game = {
  screen: SCREEN_TITLE,
  screenSeconds: 0,
  time: 0,
  world: null,
  backdrop: null,
  backdropStage: '',
  camera: createCamera(),
  effects: createEffects(),
  audio: createAudio(),
  input: createInput(canvas),
  best: loadBestScore(),
};

let lastFrame = 0;
let owed = 0;

function runFrame(now) {
  const elapsed = Math.min(0.1, (now - lastFrame) / 1000 || 0);
  lastFrame = now;
  owed += elapsed;
  const steps = Math.floor(owed / STEP);
  owed -= steps * STEP;
  game.time += elapsed;
  game.screenSeconds += elapsed;
  updateScreenFlow(steps);
  drawCurrentScreen();
  window.requestAnimationFrame(runFrame);
}

/** `?shot=<scene>` shows one still, staged scene instead of running the game: how the screenshots are taken. */
function showShot(name) {
  const shot = stageShot(name);
  game.world = shot.world;
  game.time = shot.time;
  game.best = shot.best;
  game.screen = shot.screen;
  game.screenSeconds = 1;
  if (shot.world !== null) {
    game.effects = shot.effects;
    followTurkeyWithCamera(game.camera, shot.world, 0, true);
  }
  drawCurrentScreen();
}

/** Run the game forward a number of fixed steps without waiting for the display: for testing from the console. */
function advanceFrames(count) {
  for (let index = 0; index < count; index += 1) {
    game.time += STEP;
    game.screenSeconds += STEP;
    updateScreenFlow(1);
  }
  drawCurrentScreen();
}

const query = new URLSearchParams(window.location.search);
// `?debug` exposes the game's state on the page, for poking at a run from the browser console.
if (query.has('debug')) {
  window.gobbleGetaway = game;
  game.advanceFrames = advanceFrames;
}
const shotName = query.get('shot');
if (shotName !== null) showShot(shotName);
else window.requestAnimationFrame(runFrame);
