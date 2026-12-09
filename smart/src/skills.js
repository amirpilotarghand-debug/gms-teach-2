// GrammarLearningEngine, ListeningLearningEngine, reading / writing / speaking evaluators, mock exam
import { normalize } from './vocab.js';
import { createSkill } from './mastery.js';

const shuffle = (arr, rng = Math.random) => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// ------------------------------------------------------------------ Grammar
export const UNLOCK_THRESHOLD = 60;
export const REPEATED_ERROR_THRESHOLD = 2;

/** Unlocking depends on prerequisite MASTERY, never on a timer. */
export function isTopicUnlocked(topic, grammarStates) {
  return topic.prereq.every((p) => (grammarStates[p]?.score || 0) >= UNLOCK_THRESHOLD);
}

/** Next topic: topics with flagged repeated errors first, then the weakest unlocked non-mastered one. */
export function pickGrammarTopic(topics, grammarStates) {
  const open = topics.filter((t) => isTopicUnlocked(t, grammarStates));
  const st = (t) => grammarStates[t.id] || createSkill();
  const flagged = open.filter((t) => (st(t).flaggedCategories || []).length > 0);
  if (flagged.length) return flagged[0];
  const notMastered = open.filter((t) => st(t).score < 80);
  const pool = notMastered.length ? notMastered : open;
  return [...pool].sort((a, b) => st(a).score - st(b).score)[0] || null;
}

export function checkGrammarAnswer(q, response) {
  if (q.type === 'mcq') return response === q.answer;
  if (q.type === 'build') return normalize(response) === normalize(q.answer);
  if (q.type === 'correct') return normalize(response) === normalize(q.answer);
  return false;
}

export class GrammarSession {
  constructor(topic, { rng = Math.random, allTopics = [], flaggedCategories = [] } = {}) {
    this.topic = topic; this.allTopics = allTopics; this.rng = rng;
    const focus = topic.questions.filter((q) => flaggedCategories.includes(q.cat));
    const rest = topic.questions.filter((q) => !flaggedCategories.includes(q.cat));
    this.queue = [...shuffle(focus, rng), ...shuffle(rest, rng)].map((q) => ({ ...q, topicId: topic.id }));
    this.errors = {}; // category -> count
    this.results = [];
    this.remediated = new Set();
    this.flagged = new Set();
  }
  current() { return this.queue[0] || null; }
  isDone() { return this.queue.length === 0; }

  answer(response) {
    const q = this.queue.shift();
    const correct = checkGrammarAnswer(q, response);
    this.results.push(q.remedial ? (correct ? 1 : 0) * 1 : correct ? 1 : 0);
    let remediation = null;
    if (!correct) {
      this.errors[q.cat] = (this.errors[q.cat] || 0) + 1;
      if (this.errors[q.cat] >= REPEATED_ERROR_THRESHOLD && !this.remediated.has(q.cat)) {
        // repeated error: identify category, short explanation, targeted exercises, schedule review
        this.remediated.add(q.cat);
        this.flagged.add(q.cat);
        const targeted = this.allTopics.flatMap((t) => t.questions.filter((x) => x.cat === q.cat).map((x) => ({ ...x, topicId: t.id, remedial: true })))
          .filter((x) => x.q !== q.q || x.wrong !== q.wrong).slice(0, 3);
        this.queue.unshift(...shuffle(targeted, this.rng));
        remediation = { category: q.cat, explanation: this.topic.explain, added: targeted.length };
      }
    }
    return { correct, question: q, expected: q.type === 'mcq' ? q.options[q.answer] : q.answer, remediation };
  }

  summary() {
    const ratio = this.results.length ? this.results.reduce((a, b) => a + b, 0) / this.results.length : 0;
    return { ratio, masteryScore: Math.round(ratio * 100), flaggedCategories: [...this.flagged], errors: { ...this.errors } };
  }
}

// ------------------------------------------------------------------ Listening
export const LISTEN_PHASES = ['listen', 'questions', 'check', 'transcript', 'relisten', 'final', 'done'];

export class ListeningActivity {
  constructor(item, { teachingMode = false } = {}) {
    this.item = item; this.teachingMode = teachingMode;
    this.phase = 'listen'; this.replays = 0; this.plays = 0;
    this.first = {}; this.final = {};
  }
  canShowTranscript() { return this.teachingMode || ['transcript', 'relisten', 'final', 'done'].includes(this.phase); }
  play() { this.plays += 1; if (this.plays > 1) this.replays += 1; if (this.phase === 'listen') this.phase = 'questions'; }
  answerFirst(i, opt) { if (this.phase !== 'questions') throw new Error('not in questions phase'); this.first[i] = opt; }
  check() {
    if (this.phase !== 'questions') throw new Error('answer first');
    this.phase = 'check';
    return this.item.questions.map((q, i) => ({ correct: this.first[i] === q.answer, expected: q.options[q.answer] }));
  }
  showTranscript() { if (this.phase === 'check') this.phase = 'transcript'; }
  relisten() { this.phase = 'relisten'; this.play(); this.phase = 'final'; }
  answerFinal(i, opt) { this.final[i] = opt; }
  finish() {
    this.phase = 'done';
    const n = this.item.questions.length;
    const firstAcc = this.item.questions.filter((q, i) => this.first[i] === q.answer).length / n;
    const finalAcc = this.item.questions.filter((q, i) => (this.final[i] ?? this.first[i]) === q.answer).length / n;
    // comprehension = first-attempt weighted; replays beyond 2 slightly reduce the score
    const penalty = Math.max(0, this.replays - 2) * 0.05;
    const ratio = Math.max(0, 0.7 * firstAcc + 0.3 * finalAcc - penalty);
    return { firstAccuracy: firstAcc, finalAccuracy: finalAcc, replays: this.replays, ratio, masteryScore: Math.round(ratio * 100) };
  }
}

export function pickLeastPracticed(items, states) {
  return [...items].sort((a, b) => (states[a.id]?.attempts || 0) - (states[b.id]?.attempts || 0) || (states[a.id]?.score || 0) - (states[b.id]?.score || 0))[0];
}

// ------------------------------------------------------------------ Reading
export function scoreQuestions(questions, answers) {
  const correct = questions.filter((q, i) => answers[i] === q.answer).length;
  return { correct, total: questions.length, ratio: questions.length ? correct / questions.length : 0 };
}

// ------------------------------------------------------------------ Writing (approximate automatic check)
export function evaluateWriting(task, text) {
  const t = ' ' + String(text || '').toLowerCase() + ' ';
  const words = String(text || '').trim().split(/\s+/).filter(Boolean).length;
  const points = task.points.map((p) => ({ label: p.label, ok: p.keys.some((k) => t.includes(k)) }));
  const greeting = task.form.greeting.some((k) => t.includes(k));
  const closing = task.form.closing.some((k) => t.includes(k));
  const lengthOk = words >= task.minWords;
  const ratio = 0.6 * (points.filter((p) => p.ok).length / points.length) + 0.2 * Math.min(1, words / task.minWords) + 0.1 * greeting + 0.1 * closing;
  return { words, points, greeting, closing, lengthOk, ratio: Math.round(ratio * 100) / 100, masteryScore: Math.round(ratio * 100) };
}

// ------------------------------------------------------------------ Speaking
export function evaluateSpeaking(task, transcript, selfRating = null) {
  const t = String(transcript || '').toLowerCase();
  const hits = task.keys.filter((k) => t.includes(k));
  const keyRatio = task.keys.length ? hits.length / task.keys.length : 0;
  const self = selfRating === null ? null : selfRating / 2; // 0,1,2
  const ratio = transcript ? (self === null ? keyRatio : 0.6 * keyRatio + 0.4 * self) : self ?? 0;
  return { hits, missing: task.keys.filter((k) => !hits.includes(k)), ratio, masteryScore: Math.round(ratio * 100) };
}

// ------------------------------------------------------------------ Mock exam
export const PASS_MARK = 60;
export function buildMockExam({ words, grammar, listening, reading, writing, speaking }, rng = Math.random) {
  const w = shuffle(words, rng).slice(0, 6);
  return {
    sections: [
      { key: 'listening', title: 'Hören', items: shuffle(listening, rng).slice(0, 2) },
      { key: 'reading', title: 'Lesen', items: shuffle(reading, rng).slice(0, 1) },
      { key: 'grammar', title: 'Grammatik', items: shuffle(grammar.flatMap((t) => t.questions.filter((q) => q.type === 'mcq')), rng).slice(0, 6) },
      { key: 'vocabulary', title: 'Wortschatz', items: w.map((x) => ({ word: x, options: shuffle([x, ...shuffle(words.filter((y) => y.id !== x.id), rng).slice(0, 3)], rng) })) },
      { key: 'writing', title: 'Schreiben', items: shuffle(writing, rng).slice(0, 1) },
      { key: 'speaking', title: 'Sprechen', items: shuffle(speaking, rng).slice(0, 1) },
    ],
  };
}
export function scoreMockExam(sectionRatios) {
  const keys = Object.keys(sectionRatios);
  const pct = Object.fromEntries(keys.map((k) => [k, Math.round(sectionRatios[k] * 100)]));
  const overall = Math.round(keys.reduce((s, k) => s + pct[k], 0) / (keys.length || 1));
  return { sections: pct, overall, passedEstimate: overall >= PASS_MARK && keys.every((k) => pct[k] >= 45), weakest: keys.sort((a, b) => pct[a] - pct[b])[0] };
}
