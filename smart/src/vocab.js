// VocabularyLearningEngine
import { GRADE, createSrsState, scheduleReview, isDue, SRS_PROFILES } from './srs.js';
import { applyWordAnswer, createDims, weakestDimension, sessionMastery } from './mastery.js';

export function createWordState(wordId, word = null) {
  const dims = createDims();
  if (word && !word.example) dims.noContext = true;
  return {
    wordId, status: 'new', masteryScore: 0, consecutiveCorrect: 0, consecutiveIncorrect: 0,
    reviewCount: 0, nextReviewAt: null, srs: createSrsState(), dims, seenAt: null,
  };
}

export function normalize(s) {
  return String(s || '').toLowerCase().trim()
    .replace(/ß/g, 'ss').replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue')
    .replace(/[.,!?;:"']/g, '').replace(/\s+/g, ' ');
}

const ARTICLES = ['der ', 'die ', 'das '];
const stripArticle = (s) => { for (const a of ARTICLES) if (s.startsWith(a)) return s.slice(a.length); return s; };

export function levenshtein(a, b) {
  const m = a.length, n = b.length;
  const dp = Array.from({ length: m + 1 }, (_, i) => [i, ...Array(n).fill(0)]);
  for (let j = 1; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++)
    dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return dp[m][n];
}

/** Production check: exact => GOOD; right word but wrong/missing article or 1 typo => PARTIAL */
export function checkProduction(word, input) {
  const target = normalize(word.german);
  const got = normalize(input);
  if (!got) return { grade: GRADE.AGAIN, reason: 'empty' };
  if (got === target) return { grade: GRADE.GOOD, reason: 'exact' };
  const tBare = stripArticle(target).replace(/^sich /, '');
  const gBare = stripArticle(got).replace(/^sich /, '');
  if (tBare === gBare) return { grade: GRADE.PARTIAL, reason: word.cat === 'noun' ? 'article' : 'reflexive' };
  if (levenshtein(gBare, tBare) <= (tBare.length > 6 ? 1 : 0)) return { grade: GRADE.PARTIAL, reason: 'typo' };
  return { grade: GRADE.AGAIN, reason: 'wrong' };
}

function shuffle(arr, rng = Math.random) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

export function recognitionOptions(word, pool, rng = Math.random, n = 4) {
  const others = shuffle(pool.filter((w) => w.id !== word.id && w.persian !== word.persian), rng).slice(0, n - 1);
  return shuffle([word, ...others], rng).map((w) => ({ id: w.id, text: w.persian }));
}

/** Context task: cloze when the word's stem appears in its example, otherwise pick the right translation. */
export function contextTask(word, pool, rng = Math.random) {
  const stem = stripArticle(word.german.toLowerCase()).replace(/^sich /, '');
  const idx = word.example.toLowerCase().indexOf(stem);
  if (idx >= 0) {
    const cloze = word.example.slice(0, idx) + '_____' + word.example.slice(idx + stem.length);
    const same = pool.filter((w) => w.id !== word.id && w.cat === word.cat);
    const opts = shuffle([word, ...shuffle(same.length >= 3 ? same : pool.filter((w) => w.id !== word.id), rng).slice(0, 3)], rng);
    return { mode: 'cloze', prompt: cloze, translation: word.translation, options: opts.map((w) => ({ id: w.id, text: stripArticle(w.german).replace(/^sich /, '') })), answerId: word.id };
  }
  const opts = shuffle([word, ...shuffle(pool.filter((w) => w.id !== word.id), rng).slice(0, 2)], rng);
  return { mode: 'meaning', prompt: word.example, options: opts.map((w) => ({ id: w.id, text: w.translation })), answerId: word.id };
}

/**
 * Priority for a vocabulary session:
 *  1. overdue reviews (most overdue first)  2. weak / previously incorrect  3. exam-important new  4. other new
 */
export function selectSessionWords(words, states, { now = Date.now(), newCount = 8, maxReviews = 25, level } = {}) {
  const inLevel = words.filter((w) => !level || w.level === level);
  const st = (w) => states[w.id] || createWordState(w.id, w);
  const seen = inLevel.filter((w) => st(w).reviewCount > 0);
  const due = seen.filter((w) => isDue(st(w).srs, now)).sort((a, b) => st(a).srs.nextReviewAt - st(b).srs.nextReviewAt);
  const weak = seen.filter((w) => st(w).status === 'weak' && !due.includes(w));
  const reviews = [...due, ...weak].slice(0, maxReviews);
  const fresh = inLevel.filter((w) => st(w).reviewCount === 0 && !st(w).seenAt);
  fresh.sort((a, b) => (b.exam ? 1 : 0) - (a.exam ? 1 : 0) || (a.lesson || 99) - (b.lesson || 99));
  return { reviews, fresh: fresh.slice(0, newCount) };
}

const NEW_CHAIN = {
  speed: ['present', 'recall', 'recognition'],
  smart: ['present', 'recall', 'recognition', 'production'],
  deep: ['present', 'recall', 'recognition', 'production', 'context'],
};
export const ITEM_SECONDS = { speed: 8, smart: 20, deep: 45 };

/**
 * One vocabulary (or review) session: an ordered task queue with in-session retries.
 * The engine is UI-free: call current(), then answer(response). Learning states are returned
 * through onUpdate(wordState) so the caller persists them.
 */
export class VocabSession {
  constructor({ words, pool, states, mode = 'smart', profile = 'standard', now = () => Date.now(), rng = Math.random, reviews = [], fresh = [] }) {
    this.mode = mode; this.pool = pool; this.now = now; this.rng = rng;
    this.profile = SRS_PROFILES[profile] || SRS_PROFILES.standard;
    this.states = { ...states };
    this.byId = Object.fromEntries(words.map((w) => [w.id, w]));
    this.queue = [];
    this.results = [];
    this.chainGrades = {};
    this.retries = {};
    this.completed = new Set();
    this.incorrect = new Set();
    for (const w of fresh) {
      for (const kind of NEW_CHAIN[mode] || NEW_CHAIN.smart) { if (kind === 'context' && !w.example) continue; this.queue.push(this.makeTask(w, kind, true)); }
    }
    // interleave reviews between new chains so new words get spaced a little
    const revTasks = reviews.map((w) => this.makeTask(w, this.reviewKind(w), false));
    let pos = 0;
    for (const t of revTasks) { pos = Math.min(this.queue.length, pos + 3); this.queue.splice(pos, 0, t); pos++; }
    this.total = this.queue.length;
    this.wordIds = [...new Set([...fresh, ...reviews].map((w) => w.id))];
  }

  st(id) { return this.states[id] || createWordState(id, this.byId[id]); }

  reviewKind(w) {
    if (this.mode === 'speed') return 'recall';
    const k = weakestDimension(this.st(w.id).dims);
    return k === 'context' && !w.example ? 'recall' : k;
  }

  makeTask(w, kind, isNew) {
    const t = { kind, wordId: w.id, isNew };
    if (kind === 'recognition') t.options = recognitionOptions(w, this.pool, this.rng);
    if (kind === 'context') Object.assign(t, contextTask(w, this.pool, this.rng));
    return t;
  }

  current() { return this.queue[0] || null; }
  isDone() { return this.queue.length === 0; }
  word(id) { return this.byId[id]; }

  /** response: present -> {seen:true}; recall -> {grade}; recognition/context -> {optionId}; production -> {text} */
  answer(response) {
    const task = this.queue.shift();
    if (!task) throw new Error('session finished');
    const w = this.byId[task.wordId];
    if (task.kind === 'present') {
      // passive viewing: marks as seen, never as learned
      this.states[w.id] = { ...this.st(w.id), seenAt: this.st(w.id).seenAt || this.now() };
      return { grade: null, task, word: w };
    }
    let grade, detail = null;
    if (task.kind === 'recall') grade = response.grade;
    else if (task.kind === 'recognition' || task.kind === 'context') grade = response.optionId === (task.answerId || w.id) ? GRADE.GOOD : GRADE.AGAIN;
    else if (task.kind === 'production') { const r = checkProduction(w, response.text); grade = r.grade; detail = r.reason; }
    if (response.timedOut) grade = GRADE.AGAIN;
    const dim = task.kind === 'context' ? 'context' : task.kind;
    let s = applyWordAnswer(this.st(w.id), dim, grade);

    // SRS: new words get one schedule update when their intro chain ends (min grade of the chain);
    // retries and reviews update immediately.
    const chain = (this.chainGrades[w.id] = this.chainGrades[w.id] || []);
    chain.push(grade);
    const chainOpen = task.isNew && this.queue.some((q) => q.wordId === w.id && q.isNew);
    if (!chainOpen) {
      s.srs = scheduleReview(s.srs, task.isNew ? Math.min(...chain) : grade, this.now(), this.profile);
      s.nextReviewAt = s.srs.nextReviewAt;
      if (task.isNew) this.chainGrades[w.id] = [];
    }
    this.states[w.id] = s;
    this.results.push(grade);

    // adaptive in-session retries
    this.retries[w.id] = this.retries[w.id] || 0;
    if (grade !== GRADE.GOOD && this.retries[w.id] < 3) {
      this.retries[w.id] += 1;
      const gap = grade === GRADE.AGAIN ? 3 : 6;
      const retry = this.makeTask(w, task.kind === 'recognition' ? 'recall' : task.kind, false);
      retry.retry = true;
      this.queue.splice(Math.min(gap, this.queue.length), 0, retry);
    }
    if (grade === GRADE.AGAIN) this.incorrect.add(w.id);
    if (!this.queue.some((q) => q.wordId === w.id)) this.completed.add(w.id);
    return { grade, task, word: w, detail, state: s, correctAnswer: w.german, meaning: w.persian };
  }

  summary() {
    return {
      masteryScore: sessionMastery(this.results),
      completedItems: [...this.completed], incorrectItems: [...this.incorrect],
      items: this.wordIds, answered: this.results.length, states: this.states,
    };
  }
}
