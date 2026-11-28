// Points, the end-of-stage tally, the escape's grade, and the best score kept between runs.
import { SCORE } from './config.js';

export function createScore() {
  return { total: 0, corn: 0, decoys: 0, timesSpotted: 0, seconds: 0, stagesUnseen: 0 };
}

/** The bonus lines for clearing a stage: the clear itself, time under par, and never being spotted. */
export function tallyStageClear(stageSeconds, spottedThisStage) {
  const lines = [{ label: 'Stage clear', points: SCORE.stageClear }];
  const underPar = Math.max(0, Math.floor(SCORE.parSeconds - stageSeconds));
  if (underPar > 0) lines.push({ label: `Quick feet (${underPar}s under par)`, points: underPar * SCORE.perSecondUnderPar });
  if (!spottedThisStage) lines.push({ label: 'Ghost gobbler: never spotted', points: SCORE.unseenBonus });
  return lines;
}

/** The bonus for each life still in hand at the final escape. */
export function tallyLivesLeft(lives) {
  return { label: `Feathers intact x${lives}`, points: lives * SCORE.perLifeLeft };
}

/** A letter grade and a title for a finished run, from its score. */
export function gradeEscape(total, escaped) {
  if (!escaped) return { grade: 'D', title: 'Dinner' };
  if (total >= 9000) return { grade: 'S', title: 'Legend of the Flock' };
  if (total >= 7000) return { grade: 'A', title: 'Master Escape Artist' };
  if (total >= 5000) return { grade: 'B', title: 'Slippery Drumsticks' };
  return { grade: 'C', title: 'Lucky Bird' };
}

/** The best score saved on this browser; 0 when none, or when storage is closed to the page. */
export function loadBestScore() {
  try {
    const saved = Number(window.localStorage.getItem(BEST_KEY));
    return Number.isFinite(saved) && saved > 0 ? saved : 0;
  } catch {
    return 0;
  }
}

/** Keep a score if it beats the saved best. Returns the best after this run. */
export function saveBestScore(total) {
  const best = Math.max(loadBestScore(), total);
  try {
    window.localStorage.setItem(BEST_KEY, String(best));
  } catch {
    // Storage is closed (a private window, a sandboxed frame): the run still counts on screen.
  }
  return best;
}

/** Seconds as m:ss. */
export function formatSeconds(seconds) {
  const whole = Math.floor(seconds);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}

const BEST_KEY = 'gobble-getaway-best';
