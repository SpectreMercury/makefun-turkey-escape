// Tuning for Gobble Getaway: every number the game balances on lives here, so the feel of a
// chase (how fast the farmer runs, how long a dash lasts, how far he sees) is changed in one place.

export const TURKEY = {
  radius: 20,
  walkSpeed: 235,
  dashSpeed: 560,
  dashSeconds: 0.24,
  dashCooldown: 1.5,
  startLives: 3,
  maxLives: 5,
  startAcorns: 3,
  maxAcorns: 6,
  throwRange: 520,
  hurtGraceSeconds: 1.6,
  rakeStunSeconds: 0.9,
};

export const FARMER = {
  radius: 24,
  patrolSpeed: 105,
  investigateSpeed: 150,
  searchSpeed: 165,
  chaseSpeed: 228,
  chaseSpeedPerStage: 10,
  catchDistance: 40,
  sightRange: 400,
  chaseSightRange: 540,
  sightHalfAngle: 0.62,
  chaseHalfAngle: 1.25,
  senseDistance: 78,
  alertFillPerSecond: 1.15,
  alertFillPerStage: 0.2,
  waryFillFactor: 1.8,
  alertDrainPerSecond: 0.45,
  loseTrackSeconds: 3.2,
  chaseStaminaSeconds: 8,
  chaseStaminaPerStage: 1.5,
  windedSeconds: 2.8,
  lookAroundSeconds: 2.1,
  pokeHideSeconds: 0.9,
  hearingRange: 640,
  knifeThrowEvery: 2.3,
  knifeWindupSeconds: 0.55,
  knifeSpeed: 520,
};

export const OVEN = { cycleSeconds: 4.2, warnSeconds: 1.3, blastSeconds: 1.0, laneTiles: 5 };
export const CARVING_KNIFE_DROP = { cycleSeconds: 2.6, warnSeconds: 1.0, stuckSeconds: 0.55 };
export const SNAP_TRAP = { rearmSeconds: 3.0 };

export const SCORE = {
  corn: 100,
  key: 250,
  stageClear: 500,
  parSeconds: 100,
  perSecondUnderPar: 12,
  unseenBonus: 1000,
  perLifeLeft: 500,
  acornDecoy: 50,
};

export const VIEW = { width: 1280, height: 720, hudHeight: 72 };
export const TILE = 64;
export const STEP = 1 / 60;

export const AUTUMN_PALETTE = {
  ink: '#2b1a12',
  cream: '#fff3d6',
  pumpkin: '#e8791d',
  rust: '#b5441c',
  mustard: '#e9b23a',
  cranberry: '#9c1f2e',
  leaf: '#7a8b2f',
  bark: '#6b4226',
  dusk: '#3a2540',
};
export const PALETTE = AUTUMN_PALETTE;
