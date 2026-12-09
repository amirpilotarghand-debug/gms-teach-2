// MasteryEvaluator
// Mastery is measured per ability, never by "completed" counts.
// Word dimensions: recognition (pick meaning), recall (remember meaning unprompted),
// production (write the German word), context (use it in a sentence).
import { GRADE } from './srs.js';

export const DIMENSIONS = ['recognition', 'recall', 'production', 'context'];
export const DIM_WEIGHTS = { recognition: 0.15, recall: 0.3, production: 0.35, context: 0.2 };
const TARGET = { [GRADE.AGAIN]: 0, [GRADE.PARTIAL]: 55, [GRADE.GOOD]: 100 };
const ALPHA = 0.4;

export const MASTERY_RULES = Object.freeze({
  minConsecutiveCorrect: 3,
  minReviews: 3,
  minOverall: 75,
  minRecall: 70,
  minProduction: 65,
  weakBelow: 40,
});

export function createDims() {
  return { recognitionScore: 0, recallScore: 0, productionScore: 0, contextScore: 0, attempts: { recognition: 0, recall: 0, production: 0, context: 0 } };
}

export function updateDimension(dims, dim, grade) {
  if (!DIMENSIONS.includes(dim)) throw new Error('unknown dimension ' + dim);
  const key = dim + 'Score';
  const d = { ...dims, attempts: { ...dims.attempts } }; // keeps the noContext flag
  d[key] = Math.round(d[key] + ALPHA * (TARGET[grade] - d[key]));
  d.attempts[dim] += 1;
  return d;
}

export function overallScore(dims) {
  // words without example sentences cannot be tested in context: renormalise the weights
  const keys = dims.noContext ? DIMENSIONS.filter((k) => k !== 'context') : DIMENSIONS;
  const total = keys.reduce((t, k) => t + DIM_WEIGHTS[k], 0);
  return Math.round(keys.reduce((s, k) => s + dims[k + 'Score'] * DIM_WEIGHTS[k], 0) / total);
}

/** Weakest dimension; untried dims are weakest (score 0), ties prefer the more "active" skill. */
export function weakestDimension(dims) {
  const order = dims.noContext ? ['recall', 'production', 'recognition'] : ['recall', 'production', 'context', 'recognition'];
  let best = order[0];
  for (const k of order) if (dims[k + 'Score'] < dims[best + 'Score']) best = k;
  return best;
}

/** Applies one graded answer to a word learning-state (returns new object). */
export function applyWordAnswer(word, dim, grade) {
  const w = { ...word };
  w.dims = updateDimension(w.dims || createDims(), dim, grade);
  w.reviewCount = (w.reviewCount || 0) + 1;
  if (grade === GRADE.AGAIN) w.failCount = (w.failCount || 0) + 1;
  if (grade === GRADE.GOOD) {
    w.consecutiveCorrect = (w.consecutiveCorrect || 0) + 1;
    w.consecutiveIncorrect = 0;
  } else if (grade === GRADE.AGAIN) {
    w.consecutiveIncorrect = (w.consecutiveIncorrect || 0) + 1;
    w.consecutiveCorrect = 0;
  } else {
    w.consecutiveCorrect = 0; // partial breaks the streak but is not a failure
  }
  w.masteryScore = overallScore(w.dims);
  w.status = classifyWord(w);
  return w;
}

export function classifyWord(w) {
  if (!w.reviewCount) return 'new';
  const d = w.dims;
  const r = MASTERY_RULES;
  if (
    w.consecutiveCorrect >= r.minConsecutiveCorrect &&
    w.reviewCount >= r.minReviews &&
    w.masteryScore >= r.minOverall &&
    d.recallScore >= r.minRecall &&
    d.productionScore >= r.minProduction
  ) return 'mastered';
  // weak = failed recently and has not yet proven itself with 2 correct answers in a row.
  // (A low score alone is NOT weakness: a fresh word that was answered correctly is just still "learning".)
  if (w.consecutiveIncorrect >= 1 || ((w.failCount || 0) >= 1 && w.consecutiveCorrect < 2)) return 'weak';
  return 'learning';
}

/** Generic skill tracker (grammar topic, listening, reading, writing, speaking). */
export function createSkill() {
  return { score: 0, attempts: 0, correct: 0, history: [] };
}

/** ratio 0..1 of one exercise/activity; EMA so recent performance counts more. */
export function applySkillResult(skill, ratio, now = Date.now()) {
  const s = { ...skill, history: [...skill.history] };
  const pct = Math.round(Math.max(0, Math.min(1, ratio)) * 100);
  s.score = s.attempts === 0 ? Math.round(pct * 0.8) : Math.round(s.score + 0.35 * (pct - s.score));
  s.attempts += 1;
  s.history.push({ at: now, pct });
  if (s.history.length > 50) s.history.shift();
  return s;
}

/** Mastery of a set of sessions results: % correct weighted with partial = 0.5 */
export function sessionMastery(results) {
  if (!results.length) return 0;
  const pts = results.reduce((s, r) => s + (r === GRADE.GOOD ? 1 : r === GRADE.PARTIAL ? 0.5 : 0), 0);
  return Math.round((pts / results.length) * 100);
}
