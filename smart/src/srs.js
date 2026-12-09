// SpacedRepetitionEngine
// A documented, configurable SM-2-style scheduler with explicit learning steps.
//
// Grades: 0 = AGAIN ("did not know"), 1 = PARTIAL ("partially knew"), 2 = GOOD ("knew correctly").
// Phases: new -> learning -> review; a lapse in review moves the card to relearning.
//  - learning / relearning use short step lists (minutes) => immediate correction + short-term retries
//  - graduating from learning gives the first review interval (same-day in "intensive", next-day in "standard")
//  - in review, GOOD multiplies the interval by `ease`; PARTIAL grows it slowly and lowers ease;
//    AGAIN is a lapse: interval shrinks by `lapseMultiplier`, ease drops, card relearns.
// Stability (minutes) is the interval at which predicted recall falls to `targetRetention`;
// retrievability(now) = targetRetention ^ (elapsed / stability).

export const GRADE = Object.freeze({ AGAIN: 0, PARTIAL: 1, GOOD: 2 });
const MIN = 60 * 1000;

export const SRS_PROFILES = Object.freeze({
  // normal multi-week study
  standard: {
    learningStepsMin: [1, 10],
    relearningStepsMin: [5],
    graduatingIntervalMin: 24 * 60, // next day
    easyGraduatingIntervalMin: 3 * 24 * 60,
    startEase: 2.5,
    minEase: 1.3,
    maxEase: 3.0,
    partialIntervalFactor: 1.2,
    lapseMultiplier: 0.5,
    minIntervalMin: 10,
    maxIntervalMin: 180 * 24 * 60,
    targetRetention: 0.9,
  },
  // crash marathons (e.g. two nights): everything compressed into hours
  intensive: {
    learningStepsMin: [1, 5, 15],
    relearningStepsMin: [3],
    graduatingIntervalMin: 60,
    easyGraduatingIntervalMin: 180,
    startEase: 2.3,
    minEase: 1.3,
    maxEase: 2.8,
    partialIntervalFactor: 1.15,
    lapseMultiplier: 0.4,
    minIntervalMin: 5,
    maxIntervalMin: 24 * 60,
    targetRetention: 0.9,
  },
});

export function createSrsState(profile = SRS_PROFILES.standard) {
  return {
    phase: 'new',
    step: 0,
    intervalMin: 0,
    ease: profile.startEase,
    lastReviewedAt: null,
    nextReviewAt: null,
    successCount: 0,
    failCount: 0,
    lapses: 0,
  };
}

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/** Returns a NEW state; never mutates the input. */
export function scheduleReview(prev, grade, now = Date.now(), profile = SRS_PROFILES.standard) {
  if (![0, 1, 2].includes(grade)) throw new Error('invalid grade ' + grade);
  const s = { ...prev };
  s.lastReviewedAt = now;
  if (grade === GRADE.AGAIN) s.failCount += 1; else if (grade === GRADE.GOOD) s.successCount += 1;

  const inSteps = (steps) => {
    if (grade === GRADE.AGAIN) {
      s.step = 0;
      return steps[0];
    }
    if (grade === GRADE.PARTIAL) {
      // repeat current step (average with next, so it still moves a little)
      const cur = steps[Math.min(s.step, steps.length - 1)];
      const nxt = steps[Math.min(s.step + 1, steps.length - 1)];
      return Math.round((cur + nxt) / 2) || cur;
    }
    s.step += 1;
    return s.step < steps.length ? steps[s.step] : null; // null => graduate
  };

  if (s.phase === 'new' || s.phase === 'learning') {
    s.phase = 'learning';
    const m = inSteps(profile.learningStepsMin);
    if (m === null) {
      s.phase = 'review';
      s.step = 0;
      // a card that never failed while learning graduates further
      s.intervalMin = s.failCount === 0 ? profile.easyGraduatingIntervalMin : profile.graduatingIntervalMin;
      s.nextReviewAt = now + s.intervalMin * MIN;
    } else {
      s.nextReviewAt = now + m * MIN;
    }
  } else if (s.phase === 'relearning') {
    const m = inSteps(profile.relearningStepsMin);
    if (m === null) {
      s.phase = 'review';
      s.step = 0;
      s.nextReviewAt = now + s.intervalMin * MIN;
    } else {
      s.nextReviewAt = now + m * MIN;
    }
  } else {
    // review
    if (grade === GRADE.AGAIN) {
      s.lapses += 1;
      s.ease = clamp(s.ease - 0.2, profile.minEase, profile.maxEase);
      s.intervalMin = clamp(Math.round(s.intervalMin * profile.lapseMultiplier), profile.minIntervalMin, profile.maxIntervalMin);
      s.phase = 'relearning';
      s.step = 0;
      s.nextReviewAt = now + profile.relearningStepsMin[0] * MIN;
    } else {
      if (grade === GRADE.PARTIAL) {
        s.ease = clamp(s.ease - 0.15, profile.minEase, profile.maxEase);
        s.intervalMin = s.intervalMin * profile.partialIntervalFactor;
      } else {
        s.intervalMin = s.intervalMin * s.ease;
        s.ease = clamp(s.ease + 0.05, profile.minEase, profile.maxEase);
      }
      s.intervalMin = clamp(Math.round(s.intervalMin), profile.minIntervalMin, profile.maxIntervalMin);
      s.nextReviewAt = now + s.intervalMin * MIN;
    }
  }
  return s;
}

/** Difficulty 1 (easy) .. 10 (hard), derived from ease and lapses. */
export function difficulty(s, profile = SRS_PROFILES.standard) {
  const span = profile.maxEase - profile.minEase;
  const d = 1 + 9 * (1 - (s.ease - profile.minEase) / span) + s.lapses * 0.5;
  return Math.round(clamp(d, 1, 10) * 10) / 10;
}

/** Stability in minutes: elapsed time at which recall prob. drops to targetRetention. */
export function stability(s) {
  if (s.phase === 'new') return 0;
  return Math.max(1, s.intervalMin || 1);
}

/** Estimated probability of recall at `now` (0..1). */
export function retrievability(s, now = Date.now(), profile = SRS_PROFILES.standard) {
  if (s.lastReviewedAt === null || s.lastReviewedAt === undefined) return 0;
  const st = stability(s);
  const elapsedMin = Math.max(0, (now - s.lastReviewedAt) / MIN);
  // learning cards have a tiny stability: use their next due gap instead
  const effective = s.phase === 'review' ? st : Math.max(1, ((s.nextReviewAt || now) - s.lastReviewedAt) / MIN);
  return Math.pow(profile.targetRetention, elapsedMin / effective);
}

export function isDue(s, now = Date.now()) {
  return s.nextReviewAt !== null && s.nextReviewAt <= now;
}

/** Bucket label for UI: immediate / short / same-day / next-day / long-term */
export function reviewHorizon(s, now = Date.now()) {
  if (s.nextReviewAt === null) return 'unscheduled';
  const m = (s.nextReviewAt - now) / MIN;
  if (m <= 1) return 'immediate';
  if (m <= 30) return 'short';
  if (m <= 18 * 60) return 'same-day';
  if (m <= 48 * 60) return 'next-day';
  return 'long-term';
}
