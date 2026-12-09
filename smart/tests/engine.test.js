import test from 'node:test';
import assert from 'node:assert/strict';
import { GRADE, createSrsState, scheduleReview, SRS_PROFILES, isDue, retrievability, reviewHorizon, difficulty } from '../src/srs.js';
import { applyWordAnswer, createDims, weakestDimension, classifyWord, applySkillResult, overallScore } from '../src/mastery.js';
import * as T from '../src/timer.js';
import { assessFeasibility, generateSchedule, replan, transition, defaultConfig, crashA2Config, remainingWorkSeconds, plannedNewWords } from '../src/planner.js';
import { VocabSession, checkProduction, selectSessionWords, createWordState } from '../src/vocab.js';
import { GrammarSession, isTopicUnlocked, pickGrammarTopic, ListeningActivity, evaluateWriting, evaluateSpeaking, scoreMockExam } from '../src/skills.js';
import { computeDashboard } from '../src/analytics.js';
import { emptyState, load, save, memoryAdapter, parseVocabFile } from '../src/store.js';
import { VOCAB, GRAMMAR, LISTENING, READING, WRITING, SPEAKING } from '../src/data.js';

const MIN = 60000;
const A2 = VOCAB.filter((w) => w.level === 'A2');
const content = { words: A2.length, grammar: GRAMMAR.length, listening: LISTENING.length, reading: READING.length, writing: WRITING.length, speaking: SPEAKING.length };
const seeded = (seed = 1) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

// ---------------- SRS
test('SRS: AGAIN gives an immediate retry, not a long interval', () => {
  const s = scheduleReview(createSrsState(), GRADE.AGAIN, 0);
  assert.equal(s.phase, 'learning');
  assert.equal(s.nextReviewAt, 1 * MIN);
  assert.equal(reviewHorizon(s, 0), 'immediate');
});

test('SRS: learning steps then graduation to next-day review (standard)', () => {
  let s = createSrsState(); let t = 0;
  s = scheduleReview(s, GRADE.GOOD, t); assert.equal(s.nextReviewAt - t, 10 * MIN);
  t = s.nextReviewAt; s = scheduleReview(s, GRADE.GOOD, t);
  assert.equal(s.phase, 'review');
  assert.equal(s.intervalMin, 3 * 24 * 60, 'never failed => easy graduation');
});

test('SRS: a failed learning card graduates to plain next-day', () => {
  let s = createSrsState(); let t = 0;
  s = scheduleReview(s, GRADE.AGAIN, t);
  s = scheduleReview(s, GRADE.GOOD, (t = s.nextReviewAt));
  s = scheduleReview(s, GRADE.GOOD, (t = s.nextReviewAt));
  assert.equal(s.phase, 'review');
  assert.equal(s.intervalMin, 24 * 60);
  assert.equal(reviewHorizon(s, t), 'next-day');
});

test('SRS: intervals grow on GOOD, shrink and relearn on lapse', () => {
  let s = { ...createSrsState(), phase: 'review', intervalMin: 1440, lastReviewedAt: 0 };
  const good = scheduleReview(s, GRADE.GOOD, 0);
  assert.ok(good.intervalMin > 1440);
  const lapse = scheduleReview(good, GRADE.AGAIN, 0);
  assert.equal(lapse.phase, 'relearning');
  assert.ok(lapse.intervalMin < good.intervalMin);
  assert.ok(lapse.ease < good.ease);
  assert.equal(lapse.lapses, 1);
  assert.ok(difficulty(lapse) > difficulty(good));
});

test('SRS: intensive profile keeps reviews same-day', () => {
  let s = createSrsState(SRS_PROFILES.intensive); let t = 0;
  for (let i = 0; i < 3; i++) { s = scheduleReview(s, GRADE.GOOD, t, SRS_PROFILES.intensive); t = s.nextReviewAt; }
  assert.equal(s.phase, 'review');
  assert.ok(s.intervalMin <= 180);
  assert.equal(reviewHorizon(s, s.lastReviewedAt), 'same-day');
});

test('SRS: retrievability decays and isDue works', () => {
  const s = { ...createSrsState(), phase: 'review', intervalMin: 60, lastReviewedAt: 0, nextReviewAt: 60 * MIN };
  assert.ok(Math.abs(retrievability(s, 60 * MIN) - 0.9) < 1e-9);
  assert.ok(retrievability(s, 120 * MIN) < 0.9);
  assert.equal(isDue(s, 59 * MIN), false);
  assert.equal(isDue(s, 60 * MIN), true);
});

// ---------------- Mastery
test('Mastery: one correct answer never marks a word mastered', () => {
  let w = createWordState('x');
  w = applyWordAnswer(w, 'recall', GRADE.GOOD);
  assert.notEqual(w.status, 'mastered');
});

test('Mastery: needs repeated success across recall + production', () => {
  let w = createWordState('x');
  for (let i = 0; i < 6; i++) w = applyWordAnswer(w, 'recognition', GRADE.GOOD);
  assert.notEqual(w.status, 'mastered', 'recognition alone is not mastery');
  for (const d of ['recall', 'production', 'context', 'recall', 'production', 'context', 'recall', 'production']) w = applyWordAnswer(w, d, GRADE.GOOD);
  assert.equal(w.status, 'mastered');
});

test('Mastery: wrong answer marks weak; weakest dimension targets untried active skill', () => {
  let w = createWordState('x');
  w = applyWordAnswer(w, 'recognition', GRADE.GOOD);
  w = applyWordAnswer(w, 'recall', GRADE.AGAIN);
  assert.equal(w.status, 'weak');
  assert.equal(weakestDimension(w.dims), 'recall');
  const d = { ...createDims(), recognitionScore: 90, recallScore: 70, productionScore: 40, contextScore: 60 };
  assert.equal(weakestDimension(d), 'production');
});

test('Mastery: correct answers never make a word weak; a fail does until 2 correct in a row', () => {
  let w = createWordState('x');
  for (let i = 0; i < 4; i++) w = applyWordAnswer(w, 'recall', GRADE.GOOD);
  assert.equal(w.status, 'learning');
  w = applyWordAnswer(w, 'recall', GRADE.AGAIN); assert.equal(w.status, 'weak');
  w = applyWordAnswer(w, 'recall', GRADE.GOOD); assert.equal(w.status, 'weak');
  w = applyWordAnswer(w, 'recall', GRADE.GOOD); assert.equal(w.status, 'learning');
});

test('Mastery: words without example sentences are not penalised for context', () => {
  const d = { ...createDims(), noContext: true, recognitionScore: 100, recallScore: 100, productionScore: 100 };
  assert.equal(overallScore(d), 100);
  assert.notEqual(weakestDimension({ ...createDims(), noContext: true }), 'context');
});

test('Mastery: skill EMA', () => {
  let s = { score: 0, attempts: 0, correct: 0, history: [] };
  s = applySkillResult(s, 1); assert.equal(s.score, 80);
  s = applySkillResult(s, 0); assert.ok(s.score < 80 && s.score > 0);
});

// ---------------- Timer
test('Timer: timestamp based, survives pause and "restart of the app"', () => {
  let t = T.start(T.createTimer(60 * MIN), 0);
  t = T.pause(t, 10 * MIN);
  // simulate app closed for an hour while paused
  const restored = JSON.parse(JSON.stringify(t));
  assert.equal(T.remaining(restored, 70 * MIN), 50 * MIN);
  t = T.resume(restored, 70 * MIN);
  assert.equal(T.remaining(t, 80 * MIN), 40 * MIN);
  t = T.adjust(t, 10 * 1000);
  assert.equal(T.remaining(t, 80 * MIN), 40 * MIN + 10000);
  t = T.adjust(t, -100 * MIN);
  assert.equal(T.remaining(t, 80 * MIN), 0);
  assert.equal(T.isExpired(t, 80 * MIN), true);
  t = T.restart(t, 100 * MIN);
  assert.equal(T.remaining(t, 100 * MIN), 60 * MIN);
  assert.equal(T.format(59 * MIN + 42000), '59:42');
});

// ---------------- Planner
test('Planner: 800 words in 2 days is flagged unrealistic with a practical alternative', () => {
  const cfg = { ...defaultConfig('A2') };
  const f = assessFeasibility(cfg, { ...content, words: 800 });
  assert.equal(f.realistic, false);
  assert.ok(f.suggestion.vocabularyTarget < 800);
  assert.ok(f.suggestion.studyDays > 2);
  assert.ok(f.warnings.some((w) => w.code === 'fatigue'));
});

test('Planner: realistic config passes and schedule fits the time', () => {
  const cfg = { ...defaultConfig('A2'), vocabularyTarget: 50, dailyStudyHours: 6, targetDurationHours: 12 };
  const f = assessFeasibility(cfg, content);
  assert.equal(f.realistic, true);
  const plan = generateSchedule(cfg, content);
  const total = plan.sessions.reduce((t, s) => t + s.durationSeconds, 0) / 60;
  assert.ok(total <= cfg.studyDays * cfg.dailyStudyHours * 60 + 1, `total ${total}`);
  const types = new Set(plan.sessions.map((s) => s.type));
  for (const t of ['vocabulary', 'grammar', 'listening', 'reading', 'writing', 'speaking', 'review', 'mockExam', 'break']) assert.ok(types.has(t), 'missing ' + t);
  assert.equal(plan.sessions.filter((s) => s.type !== 'break').at(-1).type, 'mockExam', 'final assessment last');
  for (let i = 1; i < plan.sessions.length; i++) assert.ok(!(plan.sessions[i].type === 'break' && plan.sessions[i - 1].type === 'break'));
});

test('Planner: two-night A2 crash mode covers all skills over 2 days and reviews before the mock exam', () => {
  const plan = generateSchedule(crashA2Config(), content);
  assert.deepEqual([...new Set(plan.sessions.map((s) => s.day))], [1, 2]);
  const real = plan.sessions.filter((s) => s.type !== 'break');
  assert.equal(real.at(-1).type, 'mockExam');
  assert.equal(real.at(-2).type, 'review');
  assert.equal(real.filter((s) => s.day === 2)[0].type, 'review', 'night 2 starts with overdue reviews');
});

test('Planner: struggling learner gets less new material and a targeted review; fast learner gets more', () => {
  const plan = generateSchedule({ ...defaultConfig('A2'), vocabularyTarget: 50, dailyStudyHours: 6, targetDurationHours: 12 }, content);
  const v = plan.sessions.find((s) => s.type === 'vocabulary');
  const before = remainingWorkSeconds(plan);
  const bad = replan(plan, { ...v, status: 'completed', masteryScore: 40 });
  assert.ok(bad.adaptive.newWordFactor < 1);
  assert.ok(plannedNewWords(bad, v) < plannedNewWords(plan, v));
  const idx = bad.sessions.findIndex((s) => s.id === v.id);
  assert.equal(bad.sessions[idx + 1].type, 'review');
  assert.ok(remainingWorkSeconds(bad) <= before, 'inserted review does not blow the time budget');
  const good = replan(plan, { ...v, status: 'completed', masteryScore: 95 });
  assert.ok(good.adaptive.newWordFactor > 1);
});

test('Sessions: state machine; skipping never counts as mastered', () => {
  let s = { id: 'a', type: 'vocabulary', status: 'pending', masteryScore: 0, completedItems: [], incorrectItems: [] };
  s = transition(s, 'start'); assert.equal(s.status, 'active');
  s = transition(s, 'pause'); assert.equal(s.status, 'paused');
  s = transition(s, 'resume'); assert.equal(s.status, 'active');
  const skipped = transition(s, 'skip');
  assert.equal(skipped.status, 'needs_review'); assert.equal(skipped.masteryScore, 0);
  const weak = transition({ ...s, masteryScore: 50 }, 'complete'); assert.equal(weak.status, 'needs_review');
  const ok = transition({ ...s, masteryScore: 80 }, 'complete'); assert.equal(ok.status, 'completed');
  assert.throws(() => transition(ok, 'pause'));
});

// ---------------- Vocabulary engine
test('Vocab: production check handles articles, umlauts and typos', () => {
  const w = A2.find((x) => x.german === 'die Entscheidung');
  assert.equal(checkProduction(w, 'die Entscheidung').grade, GRADE.GOOD);
  assert.equal(checkProduction(w, 'Entscheidung').grade, GRADE.PARTIAL);
  assert.equal(checkProduction(w, 'der Entscheidung').grade, GRADE.PARTIAL);
  assert.equal(checkProduction(w, 'die Entscheidng').grade, GRADE.PARTIAL);
  assert.equal(checkProduction(w, 'Haus').grade, GRADE.AGAIN);
  const g = A2.find((x) => x.german === 'die Größe');
  assert.equal(checkProduction(g, 'die Groesse').grade, GRADE.GOOD);
});

test('Vocab: session priority = overdue, weak, then exam-important new', () => {
  const states = {};
  const [a, b] = A2;
  states[a.id] = { ...createWordState(a.id), reviewCount: 2, status: 'learning', seenAt: 1, srs: { ...createSrsState(), nextReviewAt: 0 } };
  states[b.id] = { ...createWordState(b.id), reviewCount: 2, status: 'weak', seenAt: 1, srs: { ...createSrsState(), nextReviewAt: 1e15 } };
  const { reviews, fresh } = selectSessionWords(A2, states, { now: 1000, newCount: 5, level: 'A2' });
  assert.deepEqual(reviews.map((w) => w.id), [a.id, b.id]);
  assert.ok(fresh.every((w) => w.exam), 'exam words first');
});

test('Vocab: passive viewing is not learning; wrong answers are retried in-session', () => {
  const words = A2.slice(0, 3);
  const sess = new VocabSession({ words: A2, pool: A2, states: {}, mode: 'smart', fresh: words, rng: seeded(3), now: () => 0 });
  const first = sess.current();
  assert.equal(first.kind, 'present');
  const r0 = sess.answer({ seen: true });
  assert.equal(r0.grade, null);
  assert.equal(sess.states[first.wordId].reviewCount, 0, 'viewing gives no credit');
  // recall: did not know
  const recall = sess.current(); assert.equal(recall.kind, 'recall');
  const before = sess.queue.length;
  const r1 = sess.answer({ grade: GRADE.AGAIN });
  assert.equal(r1.state.status, 'weak');
  assert.equal(sess.queue.length, before, 'one task consumed, one retry added');
  assert.ok(sess.queue.slice(0, 4).some((t) => t.retry && t.wordId === first.wordId), 'early retry scheduled');
  // finish the session answering everything correctly
  let guard = 0;
  while (!sess.isDone() && guard++ < 200) {
    const t = sess.current(); const w = sess.word(t.wordId);
    if (t.kind === 'present') sess.answer({ seen: true });
    else if (t.kind === 'recall') sess.answer({ grade: GRADE.GOOD });
    else if (t.kind === 'recognition') sess.answer({ optionId: w.id });
    else if (t.kind === 'context') sess.answer({ optionId: t.answerId });
    else sess.answer({ text: w.german });
  }
  const sum = sess.summary();
  assert.ok(sum.incorrectItems.includes(first.wordId));
  assert.equal(sum.completedItems.length, 3);
  for (const w of words) {
    assert.ok(sum.states[w.id].srs.nextReviewAt !== null, 'scheduled');
    assert.notEqual(sum.states[w.id].status, 'mastered', 'one session never masters a new word');
  }
});

// ---------------- Grammar / Listening / Writing / Speaking / Mock
test('Grammar: unlocking requires prerequisite mastery, not time', () => {
  const wechsel = GRAMMAR.find((g) => g.id === 'g_wechsel');
  assert.equal(isTopicUnlocked(wechsel, {}), false);
  assert.equal(isTopicUnlocked(wechsel, { g_dativ: { score: 70 } }), true);
  assert.notEqual(pickGrammarTopic(GRAMMAR, {}).id, 'g_wechsel');
});

test('Grammar: repeated error in a category triggers remediation', () => {
  const topic = GRAMMAR.find((g) => g.id === 'g_perfekt');
  const s = new GrammarSession(topic, { allTopics: GRAMMAR, rng: seeded(2) });
  let remediation = null; let guard = 0;
  while (!s.isDone() && !remediation && guard++ < 50) {
    const q = s.current();
    const wrong = q.type === 'mcq' ? (q.answer + 1) % q.options.length : 'falsch';
    if (q.cat === 'aux') remediation = s.answer(wrong).remediation; else s.answer(q.type === 'mcq' ? q.answer : q.answer);
  }
  assert.ok(remediation, 'remediation triggered');
  assert.equal(remediation.category, 'aux');
  assert.ok(s.summary().flaggedCategories.includes('aux'));
});

test('Listening: transcript hidden before first listening; replays tracked', () => {
  const a = new ListeningActivity(LISTENING[0]);
  assert.equal(a.canShowTranscript(), false);
  a.play(); a.play();
  assert.equal(a.replays, 1);
  a.answerFirst(0, 1); a.answerFirst(1, 0);
  const chk = a.check();
  assert.deepEqual(chk.map((c) => c.correct), [true, false]);
  a.showTranscript(); assert.equal(a.canShowTranscript(), true);
  a.relisten(); a.answerFinal(1, 1);
  const r = a.finish();
  assert.equal(r.firstAccuracy, 0.5); assert.equal(r.finalAccuracy, 1);
  assert.ok(new ListeningActivity(LISTENING[0], { teachingMode: true }).canShowTranscript());
});

test('Writing and speaking evaluators', () => {
  const w = evaluateWriting(WRITING[0], 'Liebe Julia, danke für die Einladung! Leider kann ich nicht kommen, weil ich arbeiten muss. Wollen wir uns am Samstag treffen? Wir können zusammen Kaffee trinken und reden. Viele Grüße, Amir');
  assert.ok(w.points.every((p) => p.ok)); assert.ok(w.greeting && w.closing); assert.ok(w.ratio > 0.9);
  const bad = evaluateWriting(WRITING[0], 'Hallo Julia');
  assert.ok(bad.ratio < 0.4);
  const sp = evaluateSpeaking(SPEAKING[0], 'Ich heiße Amir und ich komme aus dem Iran');
  assert.ok(sp.hits.includes('ich heiße') && sp.missing.length > 0);
});

test('Mock exam scoring never implies a guaranteed pass', () => {
  const r = scoreMockExam({ listening: 0.8, reading: 0.7, grammar: 0.3, vocabulary: 0.9, writing: 0.8, speaking: 0.7 });
  assert.equal(r.weakest, 'grammar');
  assert.equal(r.passedEstimate, false, 'a section below 45% fails the estimate');
});

// ---------------- Analytics / Store
test('Analytics: completed ≠ reviewed ≠ mastered', () => {
  const st = emptyState();
  const [a, b, c] = A2;
  st.words[a.id] = { ...createWordState(a.id), seenAt: 1 };
  st.words[b.id] = { ...createWordState(b.id), seenAt: 1, reviewCount: 3, status: 'learning', masteryScore: 50 };
  st.words[c.id] = { ...createWordState(c.id), seenAt: 1, reviewCount: 6, status: 'mastered', masteryScore: 90 };
  const d = computeDashboard(st, { words: VOCAB, grammar: GRAMMAR });
  assert.equal(d.completed, 3); assert.equal(d.reviewed, 2); assert.equal(d.learned, 1);
  assert.equal(d.unseen, A2.length - 3);
});

test('Store: round-trips state and imports CSV vocabulary', () => {
  const st = emptyState(); st.settings.level = 'B1';
  save(st, memoryAdapter);
  assert.equal(load(memoryAdapter).settings.level, 'B1');
  const words = parseVocabFile('german;persian;example\ndie Lampe;چراغ;Die Lampe ist neu.\nlaufen;دویدن;Ich laufe.');
  assert.equal(words.length, 2); assert.equal(words[0].cat, 'noun'); assert.equal(words[1].cat, 'verb');
});
