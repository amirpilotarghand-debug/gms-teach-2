// MarathonPlanner + SessionScheduler (pure, UI-free)

export const SESSION_TYPES = ['vocabulary', 'grammar', 'listening', 'speaking', 'reading', 'writing', 'review', 'mockExam', 'break'];

export const MODE_PROFILE = Object.freeze({
  // seconds per new word / per review, expected reviews per new word inside the marathon,
  // focus block / short break length in minutes
  speed: { newSec: 40, reviewSec: 12, reviewsPerWord: 2, blockMin: 25, breakMin: 5 },
  smart: { newSec: 80, reviewSec: 20, reviewsPerWord: 3, blockMin: 35, breakMin: 8 },
  deep: { newSec: 150, reviewSec: 30, reviewsPerWord: 4, blockMin: 45, breakMin: 10 },
});
export const LONG_BREAK_MIN = 20;
export const BLOCKS_BEFORE_LONG_BREAK = 3;
export const SKILL_MIN = { grammar: 20, listening: 12, reading: 12, writing: 20, speaking: 12 };
export const MOCK_EXAM_MIN = 60;
export const MAX_HEALTHY_DAILY_HOURS = 8;

export const TITLES = {
  vocabulary: 'یادگیری واژگان', grammar: 'گرامر', listening: 'شنیداری (Hören)', speaking: 'گفتاری (Sprechen)',
  reading: 'خواندن (Lesen)', writing: 'نوشتاری (Schreiben)', review: 'مرور نقاط ضعف', mockExam: 'آزمون شبیه‌ساز', break: 'استراحت',
};

export function defaultConfig(level = 'A2') {
  return {
    level, mode: 'smart', crash: false,
    targetDurationHours: 18, studyDays: 2, dailyStudyHours: 9,
    lessons: 6, vocabularyTarget: 800,
    includeGrammar: true, includeListening: true, includeSpeaking: true,
    includeReading: true, includeWriting: true, includeMockExam: true,
    examDate: null, objective: 'آمادگی آزمون',
  };
}

export function crashA2Config() {
  return { ...defaultConfig('A2'), mode: 'smart', crash: true, studyDays: 2, dailyStudyHours: 6, targetDurationHours: 12, objective: 'مرور فشرده دو شبه A2' };
}

function effectiveRatio(p) {
  // fraction of wall-clock time that is focus time, after short + long breaks
  const cycle = BLOCKS_BEFORE_LONG_BREAK * (p.blockMin + p.breakMin) + (LONG_BREAK_MIN - p.breakMin);
  return (BLOCKS_BEFORE_LONG_BREAK * p.blockMin) / cycle;
}

export function availableMinutes(cfg) {
  return Math.round(Math.min(cfg.targetDurationHours * 60, cfg.studyDays * cfg.dailyStudyHours * 60));
}

/** Workload estimate + warnings + a practical alternative when unrealistic. */
export function assessFeasibility(cfg, content) {
  const p = MODE_PROFILE[cfg.mode] || MODE_PROFILE.smart;
  const warnings = [];
  const words = Math.min(cfg.vocabularyTarget, content.words);
  if (cfg.vocabularyTarget > content.words) {
    warnings.push({ code: 'not_enough_content', text: `فقط ${content.words} واژه در بانک موجود است؛ هدف ${cfg.vocabularyTarget} واژه است. فایل واژگان وارد کنید یا هدف را کم کنید.` });
  }
  const perWordSec = p.newSec + p.reviewsPerWord * p.reviewSec;
  const vocabMin = (words * perWordSec) / 60;
  const skillMin =
    (cfg.includeGrammar ? content.grammar * SKILL_MIN.grammar : 0) +
    (cfg.includeListening ? content.listening * SKILL_MIN.listening : 0) +
    (cfg.includeReading ? content.reading * SKILL_MIN.reading : 0) +
    (cfg.includeWriting ? content.writing * SKILL_MIN.writing : 0) +
    (cfg.includeSpeaking ? content.speaking * SKILL_MIN.speaking : 0);
  const mockMin = cfg.includeMockExam ? MOCK_EXAM_MIN : 0;
  const requiredFocusMin = Math.round(vocabMin + skillMin + mockMin);
  const available = availableMinutes(cfg);
  const focusAvailable = Math.round(available * effectiveRatio(p));
  const ratio = focusAvailable > 0 ? requiredFocusMin / focusAvailable : Infinity;

  if (cfg.dailyStudyHours > MAX_HEALTHY_DAILY_HOURS) {
    warnings.push({ code: 'fatigue', text: `${cfg.dailyStudyHours} ساعت در روز بسیار سنگین است؛ بعد از حدود ${MAX_HEALTHY_DAILY_HOURS} ساعت بازدهی یادگیری افت می‌کند. استراحت‌ها در برنامه لحاظ شده‌اند.` });
  }
  if (cfg.targetDurationHours > cfg.studyDays * cfg.dailyStudyHours) {
    warnings.push({ code: 'duration_capped', text: `مدت کل (${cfg.targetDurationHours} ساعت) از روزها × ساعت روزانه بیشتر است؛ ${available / 60} ساعت در نظر گرفته شد.` });
  }
  if (cfg.examDate) {
    const daysLeft = Math.ceil((new Date(cfg.examDate).getTime() - Date.now()) / 86400000);
    if (daysLeft >= 0 && daysLeft < cfg.studyDays) warnings.push({ code: 'exam_too_close', text: `تا آزمون ${daysLeft} روز مانده ولی برنامه ${cfg.studyDays} روزه است.` });
  }

  const realistic = ratio <= 1.1;
  let suggestion = null;
  if (!realistic) {
    const roomForWords = Math.max(0, focusAvailable - skillMin - mockMin);
    const maxWords = Math.floor((roomForWords * 60) / perWordSec);
    const perDayFocus = cfg.dailyStudyHours * 60 * effectiveRatio(p);
    const neededDays = Math.ceil(requiredFocusMin / Math.max(1, Math.min(perDayFocus, MAX_HEALTHY_DAILY_HOURS * 60 * effectiveRatio(p))));
    suggestion = {
      vocabularyTarget: Math.max(10, Math.min(words, maxWords)),
      studyDays: neededDays,
      text: `با این زمان حدود ${Math.max(10, Math.min(words, maxWords))} واژه به‌همراه مهارت‌ها واقع‌بینانه است؛ یا برای ${words} واژه حدود ${neededDays} روز لازم است.`,
    };
    warnings.unshift({ code: 'unrealistic', text: `حجم کار حدود ${Math.round(requiredFocusMin / 60)} ساعت تمرکز می‌خواهد اما ${Math.round(focusAvailable / 60)} ساعت وقت مفید دارید.` });
  }
  return { realistic, ratio: Math.round(ratio * 100) / 100, requiredFocusMin, focusAvailable, available, words, vocabMin: Math.round(vocabMin), skillMin, mockMin, warnings, suggestion };
}

let seq = 0;
const newId = (type) => `s_${type}_${Date.now().toString(36)}_${(seq++).toString(36)}`;

export function makeSession(type, durationMin, extra = {}) {
  return {
    id: newId(type), type, title: TITLES[type], durationSeconds: Math.round(durationMin * 60),
    status: 'pending', items: [], completedItems: [], incorrectItems: [], masteryScore: 0, ...extra,
  };
}

/**
 * Builds the schedule. Strategy:
 *  - wall-clock per day is filled with focus blocks + short breaks + a long break every 3 blocks
 *  - focus minutes are budgeted per skill (vocab gets what its word count needs, scaled to fit)
 *  - each block picks the type with the biggest remaining budget share, never the same skill twice in a row
 *  - from day 2 on, each day starts with a review block (overdue reviews first)
 *  - after every 3 content blocks a weak-point review is inserted
 *  - the last block(s) of the marathon are the mock exam (final assessment)
 */
export function generateSchedule(cfg, content) {
  const p = MODE_PROFILE[cfg.mode] || MODE_PROFILE.smart;
  const f = assessFeasibility(cfg, content);
  const words = f.suggestion && !f.realistic ? f.suggestion.vocabularyTarget : f.words;
  const scale = f.realistic ? 1 : Math.min(1, f.focusAvailable / f.requiredFocusMin);

  const budget = {
    vocabulary: ((words * (p.newSec + p.reviewsPerWord * p.reviewSec * 0.5)) / 60),
    review: ((words * p.reviewsPerWord * p.reviewSec * 0.5) / 60),
    grammar: cfg.includeGrammar ? content.grammar * SKILL_MIN.grammar * scale : 0,
    listening: cfg.includeListening ? content.listening * SKILL_MIN.listening * scale : 0,
    reading: cfg.includeReading ? content.reading * SKILL_MIN.reading * scale : 0,
    writing: cfg.includeWriting ? content.writing * SKILL_MIN.writing * scale : 0,
    speaking: cfg.includeSpeaking ? content.speaking * SKILL_MIN.speaking * scale : 0,
  };
  const need = { ...budget };
  const minutesPerDay = Math.min(cfg.dailyStudyHours * 60, (cfg.targetDurationHours * 60) / cfg.studyDays);
  const sessions = [];
  const mockBlocks = cfg.includeMockExam ? Math.ceil(MOCK_EXAM_MIN / p.blockMin) : 0;
  let lastType = null;
  let contentSinceReview = 0;
  let totalBlocks = 0;
  const dayBlocks = [];
  for (let d = 0; d < cfg.studyDays; d++) {
    // blocks that fit in the day's wall clock
    let n = 0, t = 0;
    while (true) {
      const extraBreak = (n + 1) % BLOCKS_BEFORE_LONG_BREAK === 0 ? LONG_BREAK_MIN : p.breakMin;
      if (t + p.blockMin > minutesPerDay) break;
      t += p.blockMin + extraBreak; n++;
    }
    dayBlocks.push(n); totalBlocks += n;
  }

  for (let d = 0; d < cfg.studyDays; d++) {
    const isLastDay = d === cfg.studyDays - 1;
    for (let b = 0; b < dayBlocks[d]; b++) {
      const isMockSlot = isLastDay && cfg.includeMockExam && b >= dayBlocks[d] - mockBlocks;
      let type;
      if (isMockSlot) {
        if (b === dayBlocks[d] - mockBlocks) sessions.push(makeSession('mockExam', MOCK_EXAM_MIN, { day: d + 1 }));
        type = null;
      } else if ((b === 0 && d > 0) || contentSinceReview >= 3 || (isLastDay && cfg.crash && b === dayBlocks[d] - mockBlocks - 1)) {
        type = 'review';
      } else {
        const candidates = Object.keys(budget).filter((k) => k !== 'review' && need[k] > 0 && budget[k] > 0.5 && k !== lastType);
        candidates.sort((a, c) => budget[c] / need[c] - budget[a] / need[a] || budget[c] - budget[a]);
        type = candidates[0] || (lastType !== 'vocabulary' ? 'vocabulary' : 'review');
      }
      if (type) {
        sessions.push(makeSession(type, p.blockMin, { day: d + 1 }));
        budget[type] = Math.max(0, (budget[type] || 0) - p.blockMin);
        contentSinceReview = type === 'review' ? 0 : contentSinceReview + 1;
        lastType = type;
      }
      if (!isMockSlot && b < dayBlocks[d] - 1) {
        const long = (b + 1) % BLOCKS_BEFORE_LONG_BREAK === 0;
        sessions.push(makeSession('break', long ? LONG_BREAK_MIN : p.breakMin, { day: d + 1 }));
      }
    }
  }
  sessions.forEach((s, i) => (s.order = i));
  const vocabCount = sessions.filter((s) => s.type === 'vocabulary').length || 1;
  const newPerSession = Math.max(3, Math.ceil(words / vocabCount));
  sessions.forEach((s) => { if (s.type === 'vocabulary') s.plannedNew = newPerSession; });
  return {
    createdAt: Date.now(), config: { ...cfg }, feasibility: f, wordsTarget: words,
    adaptive: { newWordFactor: 1, history: [] }, sessions,
  };
}

/** Called after every finished session. Mutates a copy of the plan and returns it. */
export function replan(plan, finished, now = Date.now()) {
  const pl = { ...plan, adaptive: { ...plan.adaptive, history: [...plan.adaptive.history] }, sessions: plan.sessions.map((s) => ({ ...s })) };
  const perf = finished.masteryScore;
  const idx = pl.sessions.findIndex((s) => s.id === finished.id);
  if (idx >= 0) pl.sessions[idx] = { ...finished };
  if (finished.type === 'break' || finished.skipped) return pl;
  const a = pl.adaptive;
  let action = 'keep';
  if (perf < 60) {
    a.newWordFactor = Math.max(0.4, +(a.newWordFactor * 0.75).toFixed(2));
    action = 'struggling';
    const next = pl.sessions.slice(idx + 1).find((s) => s.status === 'pending' && s.type !== 'break');
    if (!next || next.type !== 'review') {
      // targeted practice: insert a 15-min review and take the time from the last pending new-content block
      const review = makeSession('review', 15, { day: finished.day, inserted: true, focus: finished.type });
      pl.sessions.splice(idx + 1, 0, review);
      const donor = [...pl.sessions].reverse().find((s) => s.status === 'pending' && ['vocabulary', 'reading', 'speaking', 'writing'].includes(s.type) && s.id !== review.id);
      if (donor) {
        donor.durationSeconds -= 15 * 60;
        if (donor.durationSeconds < 10 * 60) pl.sessions.splice(pl.sessions.indexOf(donor), 1);
      }
    }
  } else if (perf >= 85) {
    a.newWordFactor = Math.min(1.6, +(a.newWordFactor * 1.2).toFixed(2));
    action = 'accelerating';
  }
  a.history.push({ at: now, sessionId: finished.id, type: finished.type, perf, action, factor: a.newWordFactor });
  pl.sessions.forEach((s, i) => (s.order = i));
  return pl;
}

export function plannedNewWords(plan, session) {
  return Math.max(2, Math.round((session.plannedNew || 8) * plan.adaptive.newWordFactor));
}

export function nextPending(plan) {
  return plan.sessions.find((s) => ['pending', 'active', 'paused'].includes(s.status)) || null;
}

export function remainingWorkSeconds(plan) {
  return plan.sessions.filter((s) => ['pending', 'active', 'paused'].includes(s.status)).reduce((t, s) => t + s.durationSeconds, 0);
}

/** Session state machine */
const TRANSITIONS = {
  start: { pending: 'active', needs_review: 'active', completed: 'active' },
  pause: { active: 'paused' },
  resume: { paused: 'active' },
  complete: { active: 'completed', paused: 'completed' },
  restart: { active: 'active', paused: 'active', completed: 'active', needs_review: 'active', pending: 'active' },
  skip: { pending: 'needs_review', active: 'needs_review', paused: 'needs_review' },
};

export function transition(session, action, extra = {}) {
  const to = TRANSITIONS[action] && TRANSITIONS[action][session.status];
  if (!to) throw new Error(`cannot ${action} a ${session.status} session`);
  const s = { ...session, status: to, ...extra };
  if (action === 'restart') Object.assign(s, { completedItems: [], incorrectItems: [], masteryScore: 0, skipped: false });
  if (action === 'skip') s.skipped = true; // never counts as mastery
  if (action === 'complete' && s.type !== 'break' && s.masteryScore < 60) s.status = 'needs_review';
  return s;
}
