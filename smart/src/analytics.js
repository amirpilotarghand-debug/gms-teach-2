// LearningAnalytics — distinguishes completed vs reviewed vs mastered.
import { isDue } from './srs.js';

const avg = (xs) => (xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : 0);
export const dayKey = (t = Date.now()) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

export function computeDashboard(state, content, now = Date.now()) {
  const level = state.settings.level;
  const words = content.words.filter((w) => w.level === level).length ? content.words.filter((w) => w.level === level) : content.words;
  const ws = (w) => state.words[w.id];
  const seen = words.filter((w) => ws(w) && (ws(w).seenAt || ws(w).reviewCount > 0));
  const reviewed = words.filter((w) => ws(w) && ws(w).reviewCount > 0);
  const mastered = words.filter((w) => ws(w)?.status === 'mastered');
  const weak = words.filter((w) => ws(w)?.status === 'weak');
  const backlog = reviewed.filter((w) => isDue(ws(w).srs, now)).length;
  const vocabMastery = avg(words.map((w) => ws(w)?.masteryScore || 0));

  const grammarTopics = content.grammar.filter((g) => g.level === level);
  const grammar = avg(grammarTopics.map((g) => state.skills.grammar[g.id]?.score || 0));
  const skillAvg = (bucket) => avg(Object.values(state.skills[bucket] || {}).map((s) => s.score));
  const listening = skillAvg('listening');
  const reading = skillAvg('reading');
  const writing = skillAvg('writing');
  const speaking = skillAvg('speaking');
  const listenAttempts = Object.values(state.skills.listening || {});
  const listeningAccuracy = avg(listenAttempts.map((s) => s.firstAccuracy ?? s.score));
  const mock = state.exams.length ? state.exams[state.exams.length - 1].overall : 0;

  const skillScores = { vocabulary: vocabMastery, grammar, listening, speaking, reading, writing, mockExam: mock };
  const overall = Math.round(vocabMastery * 0.35 + grammar * 0.2 + listening * 0.15 + reading * 0.1 + writing * 0.1 + speaking * 0.1);

  const sessions = state.plan?.sessions?.filter((s) => s.type !== 'break') || [];
  const done = sessions.filter((s) => s.status === 'completed').length;
  const needsReview = sessions.filter((s) => s.status === 'needs_review').length;

  // last 7 days of study minutes
  const daily = [];
  for (let i = 6; i >= 0; i--) {
    const k = dayKey(now - i * 86400000);
    daily.push({ day: k, minutes: Math.round((state.studyLog[k] || 0) / 60) });
  }
  let streak = 0;
  for (let i = 0; i < 365; i++) { if ((state.studyLog[dayKey(now - i * 86400000)] || 0) > 0) streak++; else if (i > 0) break; }

  return {
    totalVocab: words.length, unseen: words.length - seen.length, completed: seen.length, reviewed: reviewed.length,
    learned: mastered.length, weak: weak.length, learning: reviewed.length - mastered.length - weak.length,
    reviewBacklog: backlog, skillScores, overall, listeningAccuracy, daily, streak,
    marathon: { total: sessions.length, completed: done, needsReview, pct: sessions.length ? Math.round((done / sessions.length) * 100) : 0 },
    mock,
  };
}
