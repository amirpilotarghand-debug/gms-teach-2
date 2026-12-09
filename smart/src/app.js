// GMS TEACH — UI layer (vanilla JS). All learning logic lives in the engine modules.
import { GRAMMAR, LISTENING, READING, WRITING, SPEAKING } from './data.js';
import STYLE from './style.css';
import { GRADE } from './srs.js';
import { applySkillResult } from './mastery.js';
import * as T from './timer.js';
import { assessFeasibility, generateSchedule, replan, transition, defaultConfig, crashA2Config, plannedNewWords, nextPending, remainingWorkSeconds, TITLES } from './planner.js';
import { VocabSession, selectSessionWords, ITEM_SECONDS } from './vocab.js';
import { GrammarSession, pickGrammarTopic, ListeningActivity, pickLeastPracticed, scoreQuestions, evaluateWriting, evaluateSpeaking, buildMockExam, scoreMockExam, isTopicUnlocked } from './skills.js';
import { computeDashboard, dayKey } from './analytics.js';
import { load, save, localAdapter, reset as resetStore } from './store.js';

// ------------------------------------------------------------ state
let S = load(localAdapter);
const UI = { screen: 'marathon', params: {}, stack: [], engine: null, feedback: null, item: null, notice: null, draft: null };
const persist = () => save(S, localAdapter);
// ---- host bridge: GMS TEACH (index.html) owns the vocabulary and the known / unknown flags.
const HOST = window.GMS_HOST;
const host = document.getElementById('smartRoot');
const sh = host.attachShadow({ mode: 'open' });
sh.innerHTML = `<style>${STYLE}</style><div class="root"><div id="view"></div></div>`;
const $root = sh.getElementById('view');
const hostLemma = (w) => String(w).split(',')[0].trim();
const hostPlural = (w) => String(w).split(',').slice(1).join(',').trim();
let wordCache = { len: -1, level: '', list: [] };
function allWords() {
  const hw = HOST.words();
  if (wordCache.len === hw.length && wordCache.level === S.settings.level) return wordCache.list;
  wordCache = { len: hw.length, level: S.settings.level, list: hw.map((w) => ({
    id: w.id || 'w:' + w.word, level: S.settings.level, lesson: w.lesson || 99, german: hostLemma(w.word), persian: w.meaning,
    pronunciation: '', cat: /^(der|die|das) /i.test(w.word) ? 'noun' : 'other', grammar: hostPlural(w.word) ? 'Pl. ' + hostPlural(w.word) : '',
    example: '', translation: '', exam: false, _h: w })) };
  return wordCache.list;
}
const lvl = () => S.settings.level;
const byLevel = (arr) => { const f = arr.filter((x) => x.level === lvl()); return f.length ? f : arr; };
const ID = (id) => sh.getElementById(id);
const levelWords = () => allWords(); // the host app ships one A2 TELC pack; imports are added from the host import screen
const contentCounts = () => ({ words: levelWords().length, grammar: byLevel(GRAMMAR).length, listening: byLevel(LISTENING).length, reading: byLevel(READING).length, writing: byLevel(WRITING).length, speaking: byLevel(SPEAKING).length });
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fa = (n) => String(n);

// ------------------------------------------------------------ speech
function speak(text, rate = Number(HOST.rate()) || 0.9) {
  try {
    const synth = window.speechSynthesis; if (!synth) return false;
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'de-DE'; u.rate = rate;
    const v = synth.getVoices().find((x) => /^de/i.test(x.lang)); if (v) u.voice = v;
    synth.speak(u); return true;
  } catch { return false; }
}
const stopSpeak = () => { try { window.speechSynthesis?.cancel(); } catch {} };
const hasTTS = () => typeof window !== 'undefined' && 'speechSynthesis' in window;
const SR = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);

// ------------------------------------------------------------ in-page dialogs (alert/confirm are blocked in sandboxed frames)
function notify(text) { UI.modal = { text, kind: 'info' }; render(); }
function ask(text, onYes) { UI.modal = { text, kind: 'confirm', onYes }; render(); }
function modalHtml() {
  const m = UI.modal; if (!m) return '';
  return `<div class="mask"><div class="dlg" role="dialog"><p>${esc(m.text)}</p>${m.kind === 'copy' ? `<textarea class="ta sm" dir="ltr" readonly id="copyBox">${esc(m.payload)}</textarea>` : ''}
    <div class="row2">${m.kind === 'confirm' ? '<button class="btn-s" data-act="mCancel">انصراف</button><button class="btn-s pr" data-act="mOk">تأیید</button>' : m.kind === 'copy' ? '<button class="btn-s" data-act="mCancel">بستن</button><button class="btn-s pr" data-act="mCopy">کپی</button>' : '<button class="btn-s pr" data-act="mCancel">باشه</button>'}</div></div></div>`;
}

// ------------------------------------------------------------ navigation
function go(screen, params = {}, push = true) {
  if (push && UI.screen !== screen) UI.stack.push({ screen: UI.screen, params: UI.params });
  UI.screen = screen; UI.params = params; UI.notice = null;
  render(); window.scrollTo?.(0, 0);
}
function back() { const p = UI.stack.pop(); stopSpeak(); if (p) { UI.screen = p.screen; UI.params = p.params; render(); } else HOST.go('home'); }

// ------------------------------------------------------------ plan helpers
const sess = (id) => S.plan?.sessions.find((s) => s.id === id);
function putSession(s) { const i = S.plan.sessions.findIndex((x) => x.id === s.id); if (i >= 0) S.plan.sessions[i] = s; }
const activeSession = () => (S.timers.activeSessionId ? sess(S.timers.activeSessionId) : null);
const totalPlanMs = () => S.plan.sessions.reduce((t, s) => t + s.durationSeconds, 0) * 1000;
const srsProfile = () => (S.plan?.config.crash ? 'intensive' : 'standard');
const mode = () => S.plan?.config.mode || S.config?.mode || 'smart';

// ------------------------------------------------------------ engines
function buildEngine(type, { session = null, lessonId = null } = {}) {
  const now = () => Date.now();
  const pool = levelWords().length >= 4 ? levelWords() : allWords();
  if (type === 'vocabulary' || type === 'review') {
    let words = pool;
    if (lessonId) words = pool.filter((w) => w.lesson === lessonId);
    const newCount = type === 'review' ? 0 : session ? plannedNewWords(S.plan, session) : 8;
    let { reviews, fresh } = selectSessionWords(words, S.words, { newCount, level: lessonId ? null : lvl(), maxReviews: type === 'review' ? 20 : mode() === 'speed' ? 30 : 15 });
    if (type === 'review' && !reviews.length) {
      reviews = words.filter((w) => S.words[w.id]?.reviewCount).sort((a, b) => S.words[a.id].masteryScore - S.words[b.id].masteryScore).slice(0, 10);
      if (!reviews.length) fresh = selectSessionWords(words, S.words, { newCount: 5, level: lvl() }).fresh;
    }
    const vs = new VocabSession({ words: allWords(), pool, states: S.words, mode: mode(), profile: srsProfile(), reviews, fresh, now });
    return { type, vs, total: vs.total, done: 0 };
  }
  if (type === 'grammar') {
    const topics = byLevel(GRAMMAR);
    const topic = UI.params.topicId ? topics.find((t) => t.id === UI.params.topicId) : pickGrammarTopic(topics, S.skills.grammar);
    const flagged = S.skills.grammar[topic.id]?.flaggedCategories || [];
    return { type, topic, gs: new GrammarSession(topic, { allTopics: topics, flaggedCategories: flagged }), phase: 'explain', total: topic.questions.length, done: 0 };
  }
  if (type === 'listening') { const item = pickLeastPracticed(byLevel(LISTENING), S.skills.listening); return { type, item, la: new ListeningActivity(item), rate: 0.9, total: item.questions.length, done: 0 }; }
  if (type === 'reading') { const item = pickLeastPracticed(byLevel(READING), S.skills.reading); return { type, item, answers: {}, checked: null, total: item.questions.length, done: 0 }; }
  if (type === 'writing') { const item = pickLeastPracticed(byLevel(WRITING), S.skills.writing); return { type, item, text: '', result: null, total: 1, done: 0 }; }
  if (type === 'speaking') { const item = pickLeastPracticed(byLevel(SPEAKING), S.skills.speaking); return { type, item, transcript: '', rating: null, result: null, listening: false, showModel: false, total: 1, done: 0 }; }
  if (type === 'mockExam') {
    const exam = buildMockExam({ words: pool, grammar: byLevel(GRAMMAR), listening: byLevel(LISTENING), reading: byLevel(READING), writing: byLevel(WRITING), speaking: byLevel(SPEAKING) });
    return { type, exam, sec: 0, answers: {}, texts: {}, ratings: {}, ratios: {}, result: null, total: exam.sections.length, done: 0 };
  }
  return { type: 'break', total: 0, done: 0 };
}

// ------------------------------------------------------------ marathon control
function startSession(id) {
  let s = sess(id); if (!s) return;
  const cur = activeSession();
  if (cur && cur.id !== id && ['active', 'paused'].includes(cur.status)) { putSession({ ...cur, status: 'pending' }); }
  if (s.status !== 'active') s = transition(s.status === 'paused' ? { ...s, status: 'active' } : s, s.status === 'paused' ? 'resume' : 'start');
  putSession(s);
  if (S.timers.activeSessionId !== id || !S.timers.session) S.timers.session = T.start(T.createTimer(s.durationSeconds * 1000));
  else S.timers.session = T.resume(S.timers.session);
  S.timers.activeSessionId = id;
  S.timers.marathon = S.timers.marathon ? T.resume(T.start(S.timers.marathon)) : T.start(T.createTimer(totalPlanMs()));
  UI.engine = buildEngine(s.type, { session: s });
  if (UI.engine.vs) { s.items = UI.engine.vs.wordIds; putSession(s); }
  UI.feedback = null; startItemTimer();
  persist(); go('runner', { sessionId: id });
}

function pauseMarathon() {
  const s = activeSession();
  if (s && s.status === 'active') putSession(transition(s, 'pause'));
  if (S.timers.session) S.timers.session = T.pause(S.timers.session);
  if (S.timers.marathon) S.timers.marathon = T.pause(S.timers.marathon);
  UI.item = UI.item ? { ...UI.item, pausedAt: Date.now() } : null;
  stopSpeak(); persist(); render();
}
function resumeMarathon() {
  const s = activeSession();
  if (s && s.status === 'paused') putSession(transition(s, 'resume'));
  if (S.timers.session) S.timers.session = T.resume(S.timers.session);
  if (S.timers.marathon) S.timers.marathon = T.resume(S.timers.marathon);
  if (UI.item?.pausedAt) UI.item = { ...UI.item, startedAt: UI.item.startedAt + (Date.now() - UI.item.pausedAt), pausedAt: null };
  persist(); render();
}
const isPaused = () => S.timers.session?.status === 'paused';

function finishSession(result, { auto = false } = {}) {
  const id = UI.params.sessionId;
  stopSpeak(); UI.item = null;
  if (!id) { UI.summary = { ...result, standalone: true }; persist(); go('summary', {}, false); return; }
  let s = sess(id);
  s = { ...s, masteryScore: result.masteryScore, completedItems: result.completedItems || s.completedItems, incorrectItems: result.incorrectItems || s.incorrectItems };
  if (s.status === 'paused') s = transition(s, 'resume');
  s = s.status === 'active' ? transition(s, 'complete') : s;
  S.plan = replan(S.plan, s);
  S.timers.session = null; S.timers.activeSessionId = null;
  const nxt = nextPending(S.plan);
  UI.summary = { ...result, session: s, next: nxt, auto, action: S.plan.adaptive.history.at(-1)?.action };
  persist();
  go('summary', {}, false);
}

function skipSession(id) {
  const s = sess(id); if (!s) return;
  putSession(transition(s.status === 'needs_review' || s.status === 'completed' ? { ...s, status: 'pending' } : s, 'skip'));
  if (S.timers.activeSessionId === id) { S.timers.session = null; S.timers.activeSessionId = null; }
  UI.engine = null; UI.item = null; stopSpeak(); persist();
  UI.notice = 'جلسه رد شد؛ محتوای آن «تسلط‌یافته» حساب نمی‌شود و برای مرور علامت خورد.';
  go('marathon', {}, false);
}

function restartSession(id) {
  const s = sess(id); if (!s) return;
  putSession(transition(s, 'restart'));
  S.timers.session = T.start(T.createTimer(s.durationSeconds * 1000));
  S.timers.activeSessionId = id;
  UI.engine = buildEngine(s.type, { session: s }); UI.feedback = null; startItemTimer();
  persist(); go('runner', { sessionId: id }, false);
}

function startStandalone(type, extra = {}) {
  UI.params = { ...extra };
  UI.engine = buildEngine(type, extra); UI.feedback = null; UI.standaloneStart = Date.now(); startItemTimer();
  go('runner', { standalone: true, ...extra });
}

// ------------------------------------------------------------ item timer (per vocabulary card)
function startItemTimer() {
  const e = UI.engine;
  if (!e?.vs || e.vs.isDone()) { UI.item = null; return; }
  const t = e.vs.current();
  if (t.kind === 'present') { UI.item = null; return; }
  const sec = ITEM_SECONDS[mode()] * (t.kind === 'production' ? 2 : 1);
  UI.item = { startedAt: Date.now(), limitMs: sec * 1000, pausedAt: null, revealed: false };
}
const itemRemaining = () => { if (!UI.item) return 0; const now = UI.item.pausedAt || Date.now(); return Math.max(0, UI.item.limitMs - (now - UI.item.startedAt)); };

// ------------------------------------------------------------ vocabulary answering
function vocabAnswer(response) {
  const e = UI.engine; const r = e.vs.answer(response);
  const id = r.word.id; S.words[id] = e.vs.states[id];
  if (r.grade !== null && r.word._h) { if (r.grade === GRADE.GOOD) HOST.setStat(r.word._h, true); else if (r.grade === GRADE.AGAIN) HOST.setStat(r.word._h, false); HOST.activity(1); }
  e.done = e.vs.total - e.vs.queue.length;
  persist();
  if (r.grade === null) { afterVocab(); return; }
  UI.feedback = r; UI.item = null; render();
}
function afterVocab() {
  UI.feedback = null;
  const e = UI.engine;
  if (e.vs.isDone()) { finishSession(e.vs.summary()); return; }
  startItemTimer(); render();
}

// ------------------------------------------------------------ skill results
function recordSkill(bucket, id, ratio, extra = {}) {
  S.skills[bucket][id] = { ...applySkillResult(S.skills[bucket][id] || { score: 0, attempts: 0, correct: 0, history: [] }, ratio), ...extra };
  persist();
}

// ------------------------------------------------------------ ticking
let lastLog = Date.now();
setInterval(() => {
  const now = Date.now();
  // study-time log (only while a runner is open and not paused)
  if (UI.screen === 'runner' && !isPaused() && document.visibilityState !== 'hidden') {
    const k = dayKey(now); S.studyLog[k] = (S.studyLog[k] || 0) + Math.round((now - lastLog) / 1000);
  }
  lastLog = now;
  // session expiry => automatic transition
  if (S.timers.session && S.timers.activeSessionId && T.isExpired(S.timers.session, now) && S.timers.session.status === 'running') {
    const s = activeSession();
    S.timers.session = { ...S.timers.session, status: 'finished' };
    if (UI.screen === 'runner' && UI.params.sessionId === s.id) finishSession(currentResult(), { auto: true });
    else { finishBackground(s); }
  }
  // item timer expiry
  if (UI.screen === 'runner' && UI.item && !UI.item.pausedAt && !UI.feedback && itemRemaining() === 0 && UI.engine?.vs) {
    const t = UI.engine.vs.current();
    if (t.kind === 'recall') { if (!UI.item.revealed) { UI.item.revealed = true; render(); } }
    else vocabAnswer({ timedOut: true });
  }
  if (now % 10000 < 260) persist();
  paintTimers();
}, 250);

function finishBackground(s) {
  let x = { ...s }; if (x.status === 'paused') x = transition(x, 'resume');
  x = transition(x, 'complete');
  S.plan = replan(S.plan, x); S.timers.session = null; S.timers.activeSessionId = null; persist(); render();
}

function currentResult() {
  const e = UI.engine; if (!e) return { masteryScore: 0 };
  if (e.vs) return e.vs.summary();
  if (e.gs) { const r = e.gs.summary(); saveGrammar(e, r); return r; }
  if (e.type === 'break') return { masteryScore: 100 };
  if (e.type === 'listening') { const r = e.la.finish(); recordSkill('listening', e.item.id, r.ratio, { firstAccuracy: Math.round(r.firstAccuracy * 100), replays: r.replays }); return r; }
  if (e.type === 'reading') { const r = scoreQuestions(e.item.questions, e.answers); recordSkill('reading', e.item.id, r.ratio); return { ...r, masteryScore: Math.round(r.ratio * 100) }; }
  if (e.type === 'writing') { const r = e.result || evaluateWriting(e.item, e.text); recordSkill('writing', e.item.id, r.ratio); return r; }
  if (e.type === 'speaking') { const r = e.result || evaluateSpeaking(e.item, e.transcript, e.rating); recordSkill('speaking', e.item.id, r.ratio); return r; }
  if (e.type === 'mockExam') return finishMock(e);
  return { masteryScore: 0 };
}

function saveGrammar(e, r) {
  const prev = S.skills.grammar[e.topic.id] || {};
  const flagged = new Set([...(prev.flaggedCategories || []), ...r.flaggedCategories]);
  if (r.ratio >= 0.8) for (const c of Object.keys(e.gs.errors)) if (!r.flaggedCategories.includes(c)) flagged.delete(c);
  recordSkill('grammar', e.topic.id, r.ratio, { flaggedCategories: [...flagged], reviewAt: flagged.size ? Date.now() + 6 * 3600e3 : null });
}

function finishMock(e) {
  const ratios = {};
  e.exam.sections.forEach((sec, si) => {
    if (sec.key === 'listening' || sec.key === 'reading') {
      let c = 0, n = 0; sec.items.forEach((it, ii) => it.questions.forEach((q, qi) => { n++; if (e.answers[`${si}.${ii}.${qi}`] === q.answer) c++; })); ratios[sec.key] = n ? c / n : 0;
    } else if (sec.key === 'grammar') { ratios.grammar = sec.items.filter((q, ii) => e.answers[`${si}.${ii}`] === q.answer).length / sec.items.length; }
    else if (sec.key === 'vocabulary') { ratios.vocabulary = sec.items.filter((x, ii) => e.answers[`${si}.${ii}`] === x.word.id).length / sec.items.length; }
    else if (sec.key === 'writing') { ratios.writing = evaluateWriting(sec.items[0], e.texts[si] || '').ratio; }
    else if (sec.key === 'speaking') { ratios.speaking = (e.ratings[si] ?? 0) / 2; }
  });
  const r = scoreMockExam(ratios);
  S.exams.push({ at: Date.now(), ...r }); persist();
  return { ...r, masteryScore: r.overall };
}

// ------------------------------------------------------------ rendering helpers
const icon = {
  back: '<svg viewBox="0 0 24 24" width="22" height="22"><path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  speaker: '<svg viewBox="0 0 24 24" width="22" height="22"><path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor"/><path d="M16 8.5a5 5 0 010 7M18.5 6a8.5 8.5 0 010 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  play: '<svg viewBox="0 0 24 24" width="22" height="22"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>',
  pause: '<svg viewBox="0 0 24 24" width="26" height="26"><rect x="6" y="5" width="4" height="14" rx="1.5" fill="currentColor"/><rect x="14" y="5" width="4" height="14" rx="1.5" fill="currentColor"/></svg>',
  runner: '🏃',
};

function header(title, opts = {}) {
  return `<header class="hdr"><button class="ib" data-act="back" aria-label="بازگشت">${icon.back}</button><h1>${title}</h1>${opts.right || '<span class="ib-sp"></span>'}</header>`;
}
function nav(active) {
  const items = [['marathon', '🎯', 'ماراتون'], ['plan', '📅', 'برنامه'], ['config', '⚙️', 'تنظیم'], ['progress', '📊', 'پیشرفت'], ['library', '📖', 'واژگان']];
  return `<nav class="tabs">${items.map(([k, i, t]) => `<button class="${active === k ? 'on' : ''}" data-act="nav" data-arg="${k}">${i} ${t}</button>`).join('')}</nav>`;
}
const bar = (pct, cls = '') => `<div class="bar ${cls}"><i style="width:${Math.max(0, Math.min(100, pct))}%"></i></div>`;
function ring(pct, label, size = 150) {
  const r = 52, c = 2 * Math.PI * r;
  return `<svg class="ring" viewBox="0 0 120 120" width="${size}" height="${size}"><circle cx="60" cy="60" r="${r}" class="ring-bg"/><circle cx="60" cy="60" r="${r}" class="ring-fg" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - pct / 100)}" transform="rotate(-90 60 60)"/><text x="60" y="58" class="ring-t">${label}</text></svg>`;
}
const statusIcon = { completed: '<span class="st ok">✓</span>', needs_review: '<span class="st warn">↺</span>', active: '<span class="st act">▶</span>', paused: '<span class="st act">❚❚</span>', pending: '<span class="st"></span>' };
const typeIcon = { vocabulary: '📇', grammar: '📚', listening: '🎧', speaking: '🗣️', reading: '📖', writing: '✍️', review: '🔁', mockExam: '🏁', break: '☕' };

// ------------------------------------------------------------ screens
const screens = {};

function lessonStats() { return {}; }
screens.dash = () => screens.marathon();

screens.library = () => {
  const q = (UI.params.q || '').toLowerCase();
  const ws = levelWords().filter((w) => !q || w.german.toLowerCase().includes(q) || w.persian.includes(q));
  const label = { new: 'ندیده', learning: 'در حال یادگیری', weak: 'ضعیف', mastered: 'مسلط' };
  return `<div class="pg">${header('واژگان در ماراتون هوشمند')}
  <input class="inp" id="libq" placeholder="جستجو…" value="${esc(UI.params.q || '')}" data-input="libq">
  <div class="list compact">${ws.slice(0, UI.params.lim || 60).map((w) => { const s = S.words[w.id]; const st = s?.status || 'new';
    return `<div class="wrow"><button class="ib sm" data-act="say" data-arg="${esc(w.german)}">${icon.speaker}</button><div><b dir="ltr">${esc(w.german)}</b><span>${esc(w.persian)}</span></div><span class="tag ${st}">${label[st]}${s ? ' · ' + s.masteryScore + '%' : ''}</span></div>`; }).join('') || '<p class="hint">چیزی پیدا نشد.</p>'}</div>${ws.length > (UI.params.lim || 60) ? '<button class="btn-s" data-act="libMore">نمایش بیشتر</button>' : ''}</div>${nav('library')}`;
};

// ---- marathon configuration
function cfgDraft() { if (!UI.draft) { UI.draft = { ...(S.config || defaultConfig(lvl())) }; if (!UI.draft.examDate && HOST.exam()) UI.draft.examDate = HOST.exam().slice(0, 10); } return UI.draft; }
screens.config = () => {
  const c = cfgDraft();
  const f = assessFeasibility(c, contentCounts());
  const modes = [['speed', 'حفظ سریع', 'Speed'], ['deep', 'یادگیری عمیق', 'Deep'], ['smart', 'مرور هوشمند', 'Smart']];
  const num = (k, label, step, min, max, unit = '') => `<div class="fld"><label>${label}</label><div class="stepper"><button data-act="step" data-arg="${k}|-${step}|${min}|${max}">−</button><b>${c[k]}${unit}</b><button data-act="step" data-arg="${k}|${step}|${min}|${max}">＋</button></div></div>`;
  const tog = (k, label) => `<label class="tg"><input type="checkbox" data-input="cfg:${k}" ${c[k] ? 'checked' : ''}><span>${label}</span></label>`;
  return `<div class="pg">${header('ماراتون لغات')}
  <p class="sub">${icon.runner} یادگیری فشرده و هوشمند با زمان‌بندی واقعی</p>
  <button class="card crash ${c.crash ? 'on' : ''}" data-act="crash"><b>🌙 حالت فشردهٔ دو شبه A2</b><span>دو شب مطالعه: واژگان، گرامر، Hören، Sprechen، Lesen، Schreiben، مرور ضعف‌ها و آزمون نهایی</span></button>
  <div class="card">
    <div class="fld"><label>سطح</label><div class="pills sm">${['A1', 'A2', 'B1'].map((l) => `<button class="${c.level === l ? 'on' : ''}" data-act="cfgset" data-arg="level|${l}">${l}</button>`).join('')}</div></div>
    ${num('vocabularyTarget', 'تعداد کلمات', 10, 10, 3000)}
    ${num('studyDays', 'تعداد روز/شب', 1, 1, 60)}
    ${num('dailyStudyHours', 'ساعت مطالعه در روز', 1, 1, 14, ' ساعت')}
    ${num('targetDurationHours', 'کل زمان در دسترس', 1, 1, 400, ' ساعت')}
    <div class="fld"><label>تاریخ آزمون</label><input type="date" class="inp sm" data-input="cfg:examDate" value="${c.examDate || ''}"></div>
    <div class="fld"><label>هدف</label><input class="inp sm" data-input="cfg:objective" value="${esc(c.objective)}"></div>
  </div>
  <h3>روش آموزش</h3>
  <div class="modes">${modes.map(([k, t, e]) => `<button class="${c.mode === k ? 'on' : ''}" data-act="cfgset" data-arg="mode|${k}">${t}<small>(${e})</small></button>`).join('')}</div>
  <div class="card tgs">${tog('includeGrammar', 'گرامر')}${tog('includeListening', 'Hören')}${tog('includeSpeaking', 'Sprechen')}${tog('includeReading', 'Lesen')}${tog('includeWriting', 'Schreiben')}${tog('includeMockExam', 'آزمون نهایی')}</div>
  <div class="card"><div class="row"><span>${levelWords().length} واژه در برنامه</span><button class="btn-s" data-act="tile" data-arg="hostImport">افزودن لغات ＋</button></div><small>واژه‌ها از همان فهرست GMS TEACH می‌آیند و «بلدم / بلد نیستم» با آن هماهنگ می‌ماند.</small></div>
  <div class="card feas ${f.realistic ? 'ok' : 'bad'}">
    <div class="row"><b>${f.realistic ? '✅ برنامه واقع‌بینانه است' : '⚠️ این حجم کار واقع‌بینانه نیست'}</b><span>${Math.round(f.requiredFocusMin / 60 * 10) / 10} / ${Math.round(f.focusAvailable / 60 * 10) / 10} ساعت</span></div>
    ${f.warnings.map((w) => `<p>• ${esc(w.text)}</p>`).join('')}
    ${f.suggestion ? `<p class="sug">💡 ${esc(f.suggestion.text)}</p><button class="btn-s" data-act="applySug">اعمال پیشنهاد (${f.suggestion.vocabularyTarget} واژه)</button>` : ''}
    <small>هیچ برنامه‌ای قبولی در آزمون یا تسلط کامل را تضمین نمی‌کند؛ تسلط با عملکرد واقعی شما سنجیده می‌شود.</small>
  </div>
  <button class="cta" data-act="buildPlan">▶ ساخت برنامه و شروع ماراتون</button></div>${nav('config')}`;
};

screens.plan = () => {
  if (!S.plan) return screens.config();
  const days = [...new Set(S.plan.sessions.map((s) => s.day))];
  const word = S.plan.config.crash ? 'شب' : 'روز';
  const eta = remainingWorkSeconds(S.plan);
  return `<div class="pg">${header('برنامه شخصی شما', { right: '<span class="ib-sp">📅</span>' })}
  <h3 class="ctr">ماراتون ${S.plan.config.studyDays} ${word}ه – ${S.plan.config.level} · ${S.plan.wordsTarget} واژه</h3>
  <p class="sub">زمان باقی‌ماندهٔ برنامه: ${T.format(eta * 1000)} · ضریب واژهٔ جدید: ×${S.plan.adaptive.newWordFactor}</p>
  ${days.map((d) => `<h4>${word} ${d}</h4><div class="list compact">${S.plan.sessions.filter((s) => s.day === d).map((s) => `
    <div class="prow ${s.status} ${s.type === 'break' ? 'brk' : ''} ${S.timers.activeSessionId === s.id ? 'cur' : ''}">
      ${statusIcon[s.status] || ''}<span>${typeIcon[s.type]} ${esc(s.title)}${s.inserted ? ' <em class="tag weak">افزوده شد</em>' : ''}${s.skipped ? ' <em class="tag weak">رد شد</em>' : ''}</span>
      <small>${Math.round(s.durationSeconds / 60)}′${s.status === 'completed' || s.status === 'needs_review' ? ' · ' + s.masteryScore + '%' : ''}</small>
      ${s.type !== 'break' && s.status !== 'active' ? `<button class="btn-xs" data-act="startS" data-arg="${s.id}">${s.status === 'pending' ? 'شروع' : 'دوباره'}</button>` : ''}
    </div>`).join('')}</div>`).join('')}
  <button class="cta" data-act="nav" data-arg="marathon">▶ شروع برنامه روزانه</button>
  <button class="btn-link" data-act="newPlan">ساخت برنامهٔ جدید</button></div>${nav('plan')}`;
};

screens.marathon = () => {
  const quick = `<div class="card"><b>تمرین سریع (بدون برنامه)</b><div class="qgrid">${[['flash', '📇', 'واژگان'], ['review', '🔁', 'مرور ضعف‌ها'], ['grammar', '📘', 'گرامر'], ['hoeren', '🎧', 'Hören'], ['mock', '📝', 'آزمون']].map(([k, i, t]) => `<button class="tile" data-act="tile" data-arg="${k}"><em>${i}</em><span>${t}</span></button>`).join('')}</div></div><button class="btn-link" data-act="reset">پاک کردن داده‌های ماراتون هوشمند</button>`;
  if (!S.plan) return `<div class="pg">${header('ماراتون هوشمند')}<div class="empty"><p>هنوز برنامه‌ای نساخته‌اید.</p><button class="cta" data-act="tile" data-arg="config">ساخت ماراتون</button></div>${quick}</div>${nav('marathon')}`;
  const cur = activeSession(); const nxt = nextPending(S.plan); const s = cur || nxt;
  const mt = S.timers.marathon; const total = totalPlanMs();
  const d = computeDashboard(S, { words: allWords(), grammar: GRAMMAR });
  const remainingWords = Math.max(0, S.plan.wordsTarget - d.reviewed);
  const mins = Math.max(1, (mt ? T.elapsed(mt) : 0) / 60000);
  const rate = Math.round((d.reviewed / mins) * 10) / 10;
  const paused = isPaused();
  const upcoming = s ? S.plan.sessions.slice(S.plan.sessions.indexOf(s) + 1).find((x) => ['pending'].includes(x.status)) : null;
  return `<div class="pg">${header('ماراتون هوشمند', { right: `<button class="ib" data-act="nav" data-arg="plan">📅</button>` })}
  ${UI.notice ? `<div class="notice">${esc(UI.notice)}</div>` : ''}
  <div class="bigring">${ring(mt ? T.progress(mt) * 100 : 0, '', 230)}<div class="rc"><span class="rn">${icon.runner}</span><b data-timer="marathon">${T.format(mt ? T.remaining(mt) : total)}</b><small>از ${T.format(total)}</small></div></div>
  <div class="stats3"><div><b>${S.plan.wordsTarget}</b><small>کل کلمات</small></div><div><b>${rate}</b><small>کلمه/دقیقه</small></div><div><b>${remainingWords}</b><small>باقی‌مانده</small></div></div>
  ${s ? `<div class="card cur-s"><div class="row"><span>${typeIcon[s.type]} <b>${esc(s.title)}</b></span><span class="tag ${s.status}">${({ pending: 'در انتظار', active: 'فعال', paused: 'متوقف', needs_review: 'نیاز به مرور' })[s.status] || s.status}</span></div>
     <div class="row"><span>زمان جلسه</span><b data-timer="session">${cur && S.timers.session ? T.format(T.remaining(S.timers.session)) : T.format(s.durationSeconds * 1000)}</b></div>
     ${s.items?.length ? `<small>آیتم‌ها: ${s.completedItems.length} انجام · ${Math.max(0, s.items.length - s.completedItems.length)} مانده</small>` : ''}
     <small>بعدی: ${upcoming ? typeIcon[upcoming.type] + ' ' + esc(upcoming.title) : 'پایان برنامه'} · تخمین کار باقی‌مانده: ${T.format(remainingWorkSeconds(S.plan) * 1000)}</small></div>` : '<div class="card ok">🎉 همهٔ جلسه‌های برنامه انجام شد. گزارش پیشرفت را ببینید.</div>'}
  ${cur ? `<div class="ctrls"><button class="rb" data-act="adj" data-arg="-10"><span>↶</span>-10s</button><button class="pp" data-act="${paused ? 'resume' : 'pause'}">${paused ? icon.play : icon.pause}</button><button class="rb" data-act="adj" data-arg="10"><span>↷</span>+10s</button></div>` : ''}
  ${s ? `<button class="cta" data-act="startS" data-arg="${s.id}">${cur ? (paused ? '▶ ادامه' : '▶ ورود به جلسه') : '▶ شروع جلسه'}</button>
  <div class="row2"><button class="btn-s" data-act="skipS" data-arg="${s.id}">رد کردن ⏭</button><button class="btn-s" data-act="restartS" data-arg="${s.id}">شروع مجدد ↺</button></div>` : ''}
  <div class="pl"><span>پیشرفت کلی: ${d.marathon.pct}%</span>${bar(d.marathon.pct)}</div>${quick}</div>${nav('marathon')}`;
};

// ---- runner
screens.runner = () => {
  const e = UI.engine; if (!e) { return screens.marathon(); }
  const s = UI.params.sessionId ? sess(UI.params.sessionId) : null;
  const top = `<div class="rtop">${s ? `<span>${typeIcon[s.type]} ${esc(s.title)}</span><b data-timer="session">${S.timers.session ? T.format(T.remaining(S.timers.session)) : ''}</b>${isPaused() ? '<button class="btn-xs" data-act="resume">ادامه</button>' : '<button class="btn-xs" data-act="pause">توقف</button>'}` : '<span>تمرین آزاد</span>'}<button class="btn-xs ghost" data-act="endRunner">پایان</button></div>`;
  if (s && isPaused()) return `<div class="pg">${header(TITLES[e.type])}${top}<div class="empty"><p>⏸ جلسه متوقف است. زمان‌سنج ذخیره شده است.</p><button class="cta" data-act="resume">▶ ادامه</button></div></div>`;
  const body = (runners[e.type] || runners.break)(e);
  return `<div class="pg run">${header(e.type === 'vocabulary' || e.type === 'review' ? (e.vs.isDone() && !UI.feedback ? '' : `آیتم ${Math.min(e.done + (UI.feedback ? 0 : 1), e.total)} از ${e.total}`) : TITLES[e.type])}${top}${e.total ? bar((e.done / Math.max(1, e.total)) * 100, 'thin') : ''}${body}</div>`;
};

const runners = {};
runners.vocabulary = (e) => {
  if (UI.feedback) return vocabFeedback(UI.feedback);
  if (e.vs.isDone()) return `<div class="empty"><p>آیتمی برای این جلسه نمانده.</p><button class="cta" data-act="endRunner">پایان جلسه</button></div>`;
  const t = e.vs.current(); const w = e.vs.word(t.wordId);
  const itemBar = UI.item ? `<div class="itimer"><b data-timer="item">${T.format(itemRemaining())}</b>${bar(100 - (itemRemaining() / UI.item.limitMs) * 100, 'thin y')}</div>` : '';
  const say = `<button class="ib round" data-act="say" data-arg="${esc(w.german)}">${icon.speaker}</button>`;
  if (t.kind === 'present') {
    setTimeout(() => speak(w.german), 50);
    return `<div class="card word"><span class="badge">واژهٔ جدید</span><h2 dir="ltr">${esc(w.german)}</h2>${w.pronunciation ? `<p class="ipa" dir="ltr">${esc(w.pronunciation)}</p>` : ''}${say}<h3>${esc(w.persian)}</h3><small class="gr" dir="ltr">${esc(w.grammar)}</small></div>
      ${w.example ? `<div class="card ex"><small>مثال:</small><p dir="ltr">${esc(w.example)} <button class="ib sm" data-act="say" data-arg="${esc(w.example)}">${icon.speaker}</button></p><p class="tr">${esc(w.translation)}</p></div>` : ''}
      <p class="hint">دیدن واژه یعنی یادگرفتن نیست؛ در مرحلهٔ بعد باید آن را از حافظه بازیابی کنید.</p>
      <button class="cta purple" data-act="vSeen">فهمیدم، امتحانم کن ◀</button>`;
  }
  if (t.kind === 'recall') {
    const rev = UI.item?.revealed || UI.params.revealed;
    return `<div class="card word"><span class="badge">${t.retry ? 'تلاش دوباره' : 'یادآوری'}</span><h2 dir="ltr">${esc(w.german)}</h2>${w.pronunciation ? `<p class="ipa" dir="ltr">${esc(w.pronunciation)}</p>` : ''}${say}
      ${rev ? `<h3>${esc(w.persian)}</h3>` : `<button class="reveal" data-act="reveal">معنی را در ذهن بیاور، بعد بزن برای دیدن</button>`}</div>
      ${rev && w.example ? `<div class="card ex"><small>مثال:</small><p dir="ltr">${esc(w.example)}</p><p class="tr">${esc(w.translation)}</p></div>` : ''}
      <div class="grade3"><button class="g0" data-act="vGrade" data-arg="0">✕<span>بلد نیستم</span></button><button class="g1" data-act="vGrade" data-arg="1">〜<span>نسبتاً بلدم</span></button><button class="g2" data-act="vGrade" data-arg="2">✓<span>بلدم</span></button></div>${itemBar}`;
  }
  if (t.kind === 'recognition') {
    return `<div class="card word"><span class="badge">تشخیص معنی</span><h2 dir="ltr">${esc(w.german)}</h2>${say}</div>
      <div class="opts">${t.options.map((o, i) => `<button data-act="vOpt" data-arg="${o.id}">${'ABCD'[i]}) ${esc(o.text)}</button>`).join('')}</div>${itemBar}`;
  }
  if (t.kind === 'context') {
    return `<div class="card word"><span class="badge">کاربرد در جمله</span><p class="ctx" dir="ltr">${esc(t.prompt)}</p>${t.mode === 'cloze' ? `<p class="tr">${esc(t.translation)}</p>` : '<p class="tr">ترجمهٔ درست این جمله کدام است؟</p>'}</div>
      <div class="opts" ${t.mode === 'cloze' ? 'dir="ltr"' : ''}>${t.options.map((o) => `<button data-act="vOpt" data-arg="${o.id}">${esc(o.text)}</button>`).join('')}</div>${itemBar}`;
  }
  // production
  return `<div class="card word"><span class="badge">تولید واژه</span><h2>${esc(w.persian)}</h2><p class="tr">معادل آلمانی را با حرف تعریف (der/die/das) بنویسید</p></div>
    <form class="prod" data-form="prod"><input class="inp" id="prodInput" dir="ltr" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="z. B. die Reise"><button class="cta purple" type="submit">بررسی ✓</button></form>
    <div class="umls" dir="ltr">${['ä', 'ö', 'ü', 'ß', 'Ä', 'Ö', 'Ü'].map((c) => `<button data-act="uml" data-arg="${c}">${c}</button>`).join('')}</div>${itemBar}`;
};
runners.review = runners.vocabulary;

function vocabFeedback(r) {
  const ok = r.grade === GRADE.GOOD, part = r.grade === GRADE.PARTIAL;
  const why = { article: 'حرف تعریف را فراموش کردید یا اشتباه بود.', typo: 'یک اشتباه املایی کوچک.', reflexive: 'ضمیر sich را جا انداختید.', wrong: '', empty: '' }[r.detail] || '';
  return `<div class="card fb ${ok ? 'ok' : part ? 'part' : 'bad'}"><h3>${ok ? '✓ درست' : part ? '〜 نسبتاً درست' : '✕ نادرست'}</h3>
    <p class="big" dir="ltr">${esc(r.word.german)} <button class="ib sm" data-act="say" data-arg="${esc(r.word.german)}">${icon.speaker}</button></p><p>${esc(r.word.persian)}</p>${why ? `<p class="why">${why}</p>` : ''}
    ${!ok ? `<div class="ex">${r.word.example ? `<p dir="ltr">${esc(r.word.example)}</p><p class="tr">${esc(r.word.translation)}</p>` : ''}<small>${r.grade === 0 ? 'این واژه به صف واژه‌های ضعیف رفت و چند کارت بعد دوباره پرسیده می‌شود.' : 'کمی بعد دوباره بازیابی می‌کنید.'}</small></div>` : ''}
    <div class="dims">${['recognition', 'recall', 'production', 'context'].map((k) => `<span>${({ recognition: 'تشخیص', recall: 'یادآوری', production: 'تولید', context: 'کاربرد' })[k]} ${r.state.dims[k + 'Score']}</span>`).join('')}</div></div>
    <button class="cta purple" data-act="vNext" autofocus>ادامه ◀</button>`;
}

runners.grammar = (e) => {
  if (e.phase === 'explain') {
    return `<div class="card"><h3>${esc(e.topic.title)}</h3><p>${esc(e.topic.explain)}</p>${e.topic.examples.map(([de, tr]) => `<div class="ex"><p dir="ltr">${esc(de)} <button class="ib sm" data-act="say" data-arg="${esc(de)}">${icon.speaker}</button></p><p class="tr">${esc(tr)}</p></div>`).join('')}
      ${(S.skills.grammar[e.topic.id]?.flaggedCategories || []).length ? '<p class="why">⚠️ این موضوع به‌خاطر خطاهای تکراری قبلی برای مرور برگشته است.</p>' : ''}</div>
      <button class="cta purple" data-act="gStart">شروع تمرین ◀</button>`;
  }
  if (e.gs.isDone()) return `<div class="empty"><button class="cta" data-act="endRunner">مشاهدهٔ نتیجه</button></div>`;
  if (UI.feedback) {
    const f = UI.feedback;
    return `<div class="card fb ${f.correct ? 'ok' : 'bad'}"><h3>${f.correct ? '✓ درست' : '✕ نادرست'}</h3>${f.correct ? '' : `<p>پاسخ درست: <b dir="ltr">${esc(f.expected)}</b></p>`}
      ${f.remediation ? `<div class="why"><b>خطای تکراری: ${esc(f.remediation.category)}</b><p>${esc(f.remediation.explanation)}</p><small>${f.remediation.added} تمرین هدفمند اضافه شد و موضوع برای مرور زمان‌بندی می‌شود.</small></div>` : ''}</div>
      <button class="cta purple" data-act="gNext">ادامه ◀</button>`;
  }
  const q = e.gs.current();
  if (q.type === 'mcq') return `<div class="card"><span class="badge">${q.remedial ? 'تمرین هدفمند' : 'چندگزینه‌ای'}</span><p class="ctx" dir="ltr">${esc(q.q)}</p></div><div class="opts" dir="ltr">${q.options.map((o, i) => `<button data-act="gAns" data-arg="${i}">${esc(o)}</button>`).join('')}</div>`;
  if (q.type === 'build') {
    const picked = UI.params.built || [];
    const left = q.words.map((w, i) => ({ w, i })).filter((x) => !picked.includes(x.i));
    return `<div class="card"><span class="badge">جمله بسازید</span><p class="built" dir="ltr">${picked.map((i) => esc(q.words[i])).join(' ') || '…'}</p></div>
      <div class="chips" dir="ltr">${left.map((x) => `<button data-act="gPick" data-arg="${x.i}">${esc(x.w)}</button>`).join('')}</div>
      <div class="row2"><button class="btn-s" data-act="gClear">پاک کردن</button><button class="btn-s pr" data-act="gBuild" ${left.length ? 'disabled' : ''}>بررسی</button></div>`;
  }
  return `<div class="card"><span class="badge">اصلاح خطا</span><p>جملهٔ زیر را اصلاح کنید:</p><p class="ctx" dir="ltr">${esc(q.wrong)}</p></div>
    <form data-form="gCorrect"><input class="inp" id="gInput" dir="ltr" value="${esc(q.wrong)}" autocomplete="off" spellcheck="false"><button class="cta purple" type="submit">بررسی</button></form>`;
};

runners.listening = (e) => {
  const la = e.la; const it = e.item;
  const qs = (phase) => it.questions.map((q, qi) => `<div class="card q"><p>${esc(q.q)}</p><div class="opts" dir="ltr">${q.options.map((o, oi) => {
    const chosen = (phase === 'final' ? la.final[qi] ?? la.first[qi] : la.first[qi]) === oi;
    const checked = la.phase !== 'questions' && la.phase !== 'final';
    const cls = checked ? (oi === q.answer ? 'right' : chosen ? 'wrong' : '') : chosen ? 'sel' : '';
    return `<button class="${cls}" ${checked ? 'disabled' : ''} data-act="lAns" data-arg="${phase}|${qi}|${oi}">${'ABCD'[oi]}) ${esc(o)}</button>`; }).join('')}</div></div>`).join('');
  const player = `<div class="player"><div class="wave">${Array.from({ length: 28 }, (_, i) => `<i style="height:${10 + ((i * 37) % 30)}px"></i>`).join('')}<span>🎧</span></div>
    <div class="prow2"><button class="pbtn" data-act="lPlay">${icon.play}</button><span>پخش ${la.plays} · تکرار ${la.replays}</span>
    <div class="spd">${[0.75, 0.9, 1.1].map((r) => `<button class="${e.rate === r ? 'on' : ''}" data-act="lRate" data-arg="${r}">${r}×</button>`).join('')}</div></div>
    ${hasTTS() ? '' : '<small class="why">مرورگر شما صدای آلمانی ندارد؛ از حالت آموزشی (نمایش متن) استفاده کنید.</small>'}</div>`;
  let body = '';
  if (la.phase === 'listen') body = `<p class="hint">۱) اول بدون دیدن متن گوش کنید.</p><button class="btn-link" data-act="lTeach">حالت آموزشی (نمایش متن از اول)</button>`;
  else if (la.phase === 'questions') body = `<h3>چه چیزی شنیدید؟</h3>${qs('first')}<button class="cta purple" data-act="lCheck" ${Object.keys(la.first).length < it.questions.length ? 'disabled' : ''}>✓ بررسی پاسخ</button>`;
  else if (la.phase === 'check') body = `${qs('first')}<button class="cta purple" data-act="lTrans">مشاهدهٔ متن ◀</button>`;
  else if (la.phase === 'final') body = `<p class="hint">دوباره گوش کنید و پاسخ نهایی را بدهید.</p>${qs('final')}<button class="cta purple" data-act="lFinish">پایان فعالیت</button>`;
  const showT = la.canShowTranscript() && la.phase !== 'listen' || la.teachingMode;
  return `<div class="card"><b>${esc(it.title)}</b></div>${player}${showT ? `<div class="card ex" dir="ltr"><p>${esc(it.transcript)}</p></div>` : ''}${body}
    ${la.phase === 'transcript' ? `<button class="cta purple" data-act="lRelisten">🔁 گوش دادن دوباره و بررسی نهایی</button>` : ''}`;
};

runners.reading = (e) => {
  const it = e.item; const c = e.checked;
  return `<div class="card"><b>${esc(it.title)}</b><p class="read" dir="ltr">${esc(it.text)}</p></div>
    ${it.questions.map((q, qi) => `<div class="card q"><p dir="ltr">${esc(q.q)}</p><div class="opts" dir="ltr">${q.options.map((o, oi) => {
      const cls = c ? (oi === q.answer ? 'right' : e.answers[qi] === oi ? 'wrong' : '') : e.answers[qi] === oi ? 'sel' : '';
      return `<button class="${cls}" ${c ? 'disabled' : ''} data-act="rAns" data-arg="${qi}|${oi}">${esc(o)}</button>`; }).join('')}</div></div>`).join('')}
    ${c ? `<div class="card fb ${c.ratio >= 0.6 ? 'ok' : 'bad'}"><h3>${c.correct} از ${c.total} درست</h3></div><button class="cta" data-act="endRunner">پایان</button>`
        : `<button class="cta purple" data-act="rCheck" ${Object.keys(e.answers).length < it.questions.length ? 'disabled' : ''}>✓ بررسی</button>`}`;
};

runners.writing = (e) => {
  const it = e.item; const r = e.result;
  const wc = e.text.trim().split(/\s+/).filter(Boolean).length;
  return `<div class="card"><b>${esc(it.title)}</b><p dir="ltr">${esc(it.task)}</p></div>
    <textarea class="ta" dir="ltr" data-input="wText" placeholder="Liebe Julia, …" ${r ? 'disabled' : ''}>${esc(e.text)}</textarea><small class="wc">${wc} کلمه (حداقل ${it.minWords})</small>
    ${r ? `<div class="card fb ${r.ratio >= 0.6 ? 'ok' : 'bad'}"><h3>امتیاز تقریبی: ${r.masteryScore}%</h3>
      ${r.points.map((p) => `<p>${p.ok ? '✓' : '✕'} ${p.label}</p>`).join('')}<p>${r.greeting ? '✓' : '✕'} خطاب ابتدای نامه · ${r.closing ? '✓' : '✕'} پایان‌بندی</p>
      <small>بررسی خودکار تقریبی است (کلیدواژه‌ها)، نه تصحیح گرامری کامل.</small></div><button class="cta" data-act="endRunner">پایان</button>`
      : `<button class="cta purple" data-act="wCheck">✓ ارزیابی</button>`}`;
};

runners.speaking = (e) => {
  const it = e.item; const r = e.result;
  return `<div class="card"><b>${esc(it.title)}</b><p dir="ltr">${esc(it.task)}</p></div>
    ${SR ? `<button class="cta ${e.listening ? 'rec' : 'purple'}" data-act="spRec">${e.listening ? '⏺ در حال ضبط… (برای توقف بزنید)' : '🎙️ شروع صحبت'}</button>` : '<p class="hint">تشخیص گفتار در این مرورگر در دسترس نیست؛ بلند صحبت کنید و سپس خودتان را ارزیابی کنید.</p>'}
    <textarea class="ta sm" dir="ltr" data-input="spText" placeholder="آنچه گفتید (اختیاری)">${esc(e.transcript)}</textarea>
    <p>خودارزیابی:</p><div class="grade3"><button class="g0 ${e.rating === 0 ? 'sel' : ''}" data-act="spRate" data-arg="0">✕<span>نتوانستم</span></button><button class="g1 ${e.rating === 1 ? 'sel' : ''}" data-act="spRate" data-arg="1">〜<span>تا حدی</span></button><button class="g2 ${e.rating === 2 ? 'sel' : ''}" data-act="spRate" data-arg="2">✓<span>روان</span></button></div>
    <button class="btn-link" data-act="spModel">${e.showModel ? 'پنهان کردن' : 'نمایش'} پاسخ نمونه</button>${e.showModel ? `<div class="card ex" dir="ltr"><p>${esc(it.model)} <button class="ib sm" data-act="say" data-arg="${esc(it.model)}">${icon.speaker}</button></p></div>` : ''}
    ${r ? `<div class="card fb ${r.ratio >= 0.6 ? 'ok' : 'bad'}"><h3>${r.masteryScore}%</h3>${r.missing.length && e.transcript ? `<p dir="ltr">Fehlt: ${r.missing.map(esc).join(', ')}</p>` : ''}</div><button class="cta" data-act="endRunner">پایان</button>`
      : `<button class="cta purple" data-act="spCheck" ${e.rating === null ? 'disabled' : ''}>✓ ثبت</button>`}`;
};

runners.mockExam = (e) => {
  if (e.result) return '';
  const si = e.sec; const sec = e.exam.sections[si];
  const head = `<div class="card"><b>بخش ${si + 1} از ${e.exam.sections.length}: ${sec.title}</b></div>`;
  let body = '';
  const opt = (key, val, label, extra = '') => `<button class="${e.answers[key] === val ? 'sel' : ''}" data-act="mAns" data-arg="${key}|${val}" ${extra}>${esc(label)}</button>`;
  if (sec.key === 'listening' || sec.key === 'reading') {
    body = sec.items.map((it, ii) => `<div class="card">${sec.key === 'listening' ? `<button class="pbtn" data-act="say" data-arg="${esc(it.transcript)}">${icon.play}</button> <small>${esc(it.title)} (متن نمایش داده نمی‌شود)</small>` : `<p class="read" dir="ltr">${esc(it.text)}</p>`}
      ${it.questions.map((q, qi) => `<p dir="${sec.key === 'reading' ? 'ltr' : 'rtl'}">${esc(q.q)}</p><div class="opts" dir="ltr">${q.options.map((o, oi) => opt(`${si}.${ii}.${qi}`, oi, o)).join('')}</div>`).join('')}</div>`).join('');
  } else if (sec.key === 'grammar') {
    body = sec.items.map((q, ii) => `<div class="card"><p dir="ltr">${esc(q.q)}</p><div class="opts" dir="ltr">${q.options.map((o, oi) => opt(`${si}.${ii}`, oi, o)).join('')}</div></div>`).join('');
  } else if (sec.key === 'vocabulary') {
    body = sec.items.map((x, ii) => `<div class="card"><p dir="ltr"><b>${esc(x.word.german)}</b></p><div class="opts">${x.options.map((o) => opt(`${si}.${ii}`, o.id, o.persian)).join('')}</div></div>`).join('');
  } else if (sec.key === 'writing') {
    body = `<div class="card"><p dir="ltr">${esc(sec.items[0].task)}</p></div><textarea class="ta" dir="ltr" data-input="mText:${si}">${esc(e.texts[si] || '')}</textarea>`;
  } else {
    body = `<div class="card"><p dir="ltr">${esc(sec.items[0].task)}</p><p class="hint">۲ دقیقه بلند صحبت کنید، سپس صادقانه ارزیابی کنید.</p></div><div class="grade3">${[['نتوانستم', 0], ['تا حدی', 1], ['روان', 2]].map(([t, v]) => `<button class="g${v} ${e.ratings[si] === v ? 'sel' : ''}" data-act="mRate" data-arg="${si}|${v}"><span>${t}</span></button>`).join('')}</div>`;
  }
  return head + body + `<button class="cta purple" data-act="mNext">${si === e.exam.sections.length - 1 ? 'پایان آزمون و نمره' : 'بخش بعد ◀'}</button>`;
};

runners.break = () => `<div class="empty brk"><div class="cup">☕</div><h2 data-timer="session">${S.timers.session ? T.format(T.remaining(S.timers.session)) : ''}</h2><p>بلند شوید، آب بنوشید و به صفحه نگاه نکنید. بعد از استراحت، جلسهٔ بعدی خودکار شروع می‌شود.</p><button class="btn-s" data-act="endRunner">رد کردن استراحت</button></div>`;

screens.summary = () => {
  const r = UI.summary || {}; const s = r.session;
  const pct = r.masteryScore ?? 0;
  const msg = r.action === 'struggling' ? 'عملکرد زیر ۶۰٪ بود: واژهٔ جدید کمتر شد و یک جلسهٔ مرور هدفمند اضافه شد.' : r.action === 'accelerating' ? 'عالی! سرعت شما بالاست؛ مقدار واژهٔ جدید جلسه‌های بعد بیشتر شد.' : '';
  return `<div class="pg">${header('نتیجهٔ جلسه')}
    <div class="ctr">${ring(pct, pct + '%', 170)}</div>
    ${s ? `<h3 class="ctr">${typeIcon[s.type]} ${esc(s.title)} · ${s.status === 'completed' ? '<span class="tag mastered">تکمیل</span>' : '<span class="tag weak">نیاز به مرور</span>'}</h3>` : ''}
    ${r.auto ? '<p class="hint">زمان جلسه تمام شد و به‌طور خودکار ثبت شد.</p>' : ''}
    ${r.incorrectItems?.length ? `<div class="card"><b>واژه‌های ضعیف این جلسه</b><p dir="ltr">${r.incorrectItems.map((id) => esc(allWords().find((w) => w.id === id)?.german)).join(' · ')}</p></div>` : ''}
    ${r.sections ? `<div class="card">${Object.entries(r.sections).map(([k, v]) => `<div class="row"><span dir="ltr">${k}</span><b>${v}%</b></div>${bar(v, 'thin')}`).join('')}<p>${r.passedEstimate ? 'تخمین: احتمالاً در سطح قبولی هستید (بالای ۶۰٪ و هیچ بخشی زیر ۴۵٪).' : `تخمین: هنوز آماده نیستید. ضعیف‌ترین بخش: ${r.weakest}`}</p><small>این آزمون تخمینی است و قبولی را تضمین نمی‌کند.</small></div>` : ''}
    ${msg ? `<div class="notice">${msg}</div>` : ''}
    ${r.standalone ? `<button class="cta" data-act="nav" data-arg="dash">بازگشت به خانه</button>` :
      r.next ? `<button class="cta" data-act="startS" data-arg="${r.next.id}">▶ ${typeIcon[r.next.type]} ${esc(r.next.title)}</button><button class="btn-link" data-act="nav" data-arg="marathon">صفحهٔ ماراتون</button>` : `<button class="cta" data-act="nav" data-arg="progress">🎉 برنامه تمام شد · گزارش پیشرفت</button>`}
  </div>`;
};

screens.progress = () => {
  const d = computeDashboard(S, { words: allWords(), grammar: GRAMMAR });
  const max = Math.max(10, ...d.daily.map((x) => x.minutes));
  const days = ['ی', 'د', 'س', 'چ', 'پ', 'ج', 'ش'];
  const skills = [['vocabulary', 'واژگان'], ['grammar', 'گرامر'], ['listening', 'شنیداری'], ['reading', 'خواندن'], ['writing', 'نوشتن'], ['speaking', 'صحبت'], ['mockExam', 'آزمون شبیه‌ساز']];
  return `<div class="pg">${header('گزارش پیشرفت')}
  <div class="prog-top"><div class="pr-ring">${ring(d.overall, d.overall + '%', 150)}<small>تسلط کلی</small></div>
    <div class="pr-cards"><div><b>${d.totalVocab}</b><small>کل کلمات</small></div><div class="g"><b>${d.learned}</b><small>مسلط‌شده</small></div><div class="o"><b>${d.unseen}</b><small>دیده‌نشده</small></div></div></div>
  <div class="card three"><div><b>${d.completed}</b><small>دیده‌شده (کامل‌شده)</small></div><div><b>${d.reviewed}</b><small>مرورشده</small></div><div><b>${d.learned}</b><small>تسلط واقعی</small></div></div>
  <div class="card three"><div><b class="r">${d.weak}</b><small>واژهٔ ضعیف</small></div><div><b>${d.reviewBacklog}</b><small>صف مرور</small></div><div><b>${d.marathon.completed}/${d.marathon.total}</b><small>جلسات ماراتون</small></div></div>
  <div class="card"><b>تسلط هر مهارت</b>${skills.map(([k, t]) => `<div class="row"><span>${t}</span><b>${d.skillScores[k]}%</b></div>${bar(d.skillScores[k], 'thin')}`).join('')}<small>دقت شنیداری (اولین تلاش): ${d.listeningAccuracy}%</small></div>
  <div class="card"><b>نمودار یادگیری روزانه (دقیقه)</b><div class="chart">${d.daily.map((x) => `<div><i style="height:${(x.minutes / max) * 100}%"></i><small>${days[new Date(x.day).getDay()]}</small><em>${x.minutes || ''}</em></div>`).join('')}</div></div>
  <div class="pr-foot"><div>🔥<b>${d.streak}</b><small>روز متوالی</small></div><div>🎯<b>${d.mock}%</b><small>دقت آزمون</small></div><div>⭐<b>${lvl()}</b><small>سطح فعلی</small></div></div>
  </div>${nav('progress')}`;
};

// ------------------------------------------------------------ render + live timers
function render() {
  const fn = screens[UI.screen] || screens.dash;
  $root.innerHTML = fn() + modalHtml();
  const tabs = $root.querySelector(':scope > .tabs'), hd = $root.querySelector('.pg > .hdr');
  if (tabs && hd) hd.after(tabs);
  const inp = ID('prodInput') || ID('gInput');
  if (inp) setTimeout(() => inp.focus(), 30);
}
function paintTimers() {
  const now = Date.now();
  sh.querySelectorAll('[data-timer]').forEach((el) => {
    const k = el.dataset.timer;
    let v = null;
    if (k === 'marathon' && S.timers.marathon) v = T.remaining(S.timers.marathon, now);
    if (k === 'session' && S.timers.session) v = T.remaining(S.timers.session, now);
    if (k === 'item' && UI.item) { v = itemRemaining(); const b = el.parentElement.querySelector('.bar i'); if (b) b.style.width = (100 - (v / UI.item.limitMs) * 100) + '%'; }
    if (v !== null) el.textContent = T.format(v);
  });
  const fg = sh.querySelector('.bigring .ring-fg');
  if (fg && S.timers.marathon) { const c = 2 * Math.PI * 52; fg.setAttribute('stroke-dashoffset', c * (1 - T.progress(S.timers.marathon, now))); }
}

// ------------------------------------------------------------ actions
const A = {
  back, nav: (k) => go(k, {}, true),
  level: (l) => { S.settings.level = l; UI.draft = null; persist(); render(); },
  tile: (k) => ({
    flash: () => startStandalone('vocabulary'), grammar: () => startStandalone('grammar'),
    review: () => startStandalone('review'), hoeren: () => startStandalone('listening'), mock: () => startStandalone('mockExam'),
    config: () => { UI.draft = null; go('config'); }, library: () => go('library'), progress: () => go('progress'), marathon: () => go('marathon'), hostImport: () => HOST.go('import'),
  })[k]?.(),
  libMore: () => { UI.params.lim = (UI.params.lim || 60) + 60; render(); },
  locked: () => notify('ابتدا حداقل ۶۰٪ واژه‌های درس قبل را تمرین کنید.'),
  mCancel: () => { UI.modal = null; render(); },
  mOk: () => { const f = UI.modal?.onYes; UI.modal = null; render(); if (f) f(); },
  mCopy: async () => { const b = ID('copyBox'); try { await navigator.clipboard.writeText(UI.modal.payload); UI.modal.text = 'کپی شد ✓'; } catch { b?.select(); UI.modal.text = 'کپی خودکار ممکن نشد؛ متن را انتخاب و دستی کپی کنید.'; } render(); },
  say: (t) => speak(t),
  // config
  step: (arg) => { const [k, d, lo, hi] = arg.split('|'); const c = cfgDraft(); c[k] = Math.max(+lo, Math.min(+hi, (+c[k]) + (+d))); if (k === 'studyDays' || k === 'dailyStudyHours') c.targetDurationHours = c.studyDays * c.dailyStudyHours; render(); },
  cfgset: (arg) => { const [k, v] = arg.split('|'); cfgDraft()[k] = v; if (k === 'level') { S.settings.level = v; persist(); } render(); },
  crash: () => { const c = cfgDraft(); UI.draft = c.crash ? { ...defaultConfig(lvl()) } : { ...crashA2Config(), vocabularyTarget: Math.min(800, contentCounts().words) }; if (!c.crash) { S.settings.level = 'A2'; persist(); } render(); },
  applySug: () => { const c = cfgDraft(); const f = assessFeasibility(c, contentCounts()); if (f.suggestion) c.vocabularyTarget = f.suggestion.vocabularyTarget; render(); },
  buildPlan: () => { const c = cfgDraft(); S.config = { ...c }; S.plan = generateSchedule(c, contentCounts()); S.timers = { marathon: null, session: null, activeSessionId: null }; UI.draft = null; persist(); go('plan'); },
  newPlan: () => { UI.draft = { ...(S.config || defaultConfig(lvl())) }; go('config'); },
  // marathon
  startS: (id) => startSession(id), skipS: (id) => ask('این جلسه رد شود؟ محتوایش «تسلط‌یافته» حساب نمی‌شود.', () => skipSession(id)),
  restartS: (id) => restartSession(id), pause: pauseMarathon, resume: resumeMarathon,
  adj: (d) => { if (S.timers.session) S.timers.session = T.adjust(S.timers.session, +d * 1000); if (S.timers.marathon) S.timers.marathon = T.adjust(S.timers.marathon, +d * 1000); persist(); paintTimers(); },
  endRunner: () => {
    if (UI.params.sessionId) finishSession(currentResult());
    else { const r = currentResult(); UI.engine = null; UI.summary = { ...r, standalone: true }; go('summary', {}, false); }
  },
  // vocab
  vSeen: () => vocabAnswer({ seen: true }), reveal: () => { if (UI.item) UI.item.revealed = true; else UI.params.revealed = true; render(); },
  vGrade: (g) => { UI.params.revealed = false; vocabAnswer({ grade: +g }); },
  vOpt: (id) => vocabAnswer({ optionId: id }), vNext: () => afterVocab(),
  uml: (c) => { const i = ID('prodInput'); if (i) { i.value += c; i.focus(); } },
  // grammar
  gStart: () => { UI.engine.phase = 'quiz'; render(); },
  gAns: (i) => grammarAnswer(+i),
  gPick: (i) => { UI.params.built = [...(UI.params.built || []), +i]; render(); },
  gClear: () => { UI.params.built = []; render(); },
  gBuild: () => { const q = UI.engine.gs.current(); grammarAnswer((UI.params.built || []).map((i) => q.words[i]).join(' ')); UI.params.built = []; },
  gNext: () => { UI.feedback = null; if (UI.engine.gs.isDone()) A.endRunner(); else render(); },
  // listening
  lPlay: () => { const e = UI.engine; speak(e.item.transcript, e.rate); e.la.play(); render(); },
  lRate: (r) => { UI.engine.rate = +r; render(); },
  lTeach: () => { UI.engine.la.teachingMode = true; render(); },
  lAns: (arg) => { const [ph, qi, oi] = arg.split('|').map((x, i) => (i ? +x : x)); const la = UI.engine.la; if (ph === 'first') la.answerFirst(qi, oi); else la.answerFinal(qi, oi); UI.engine.done = Object.keys(la.first).length; render(); },
  lCheck: () => { UI.engine.la.check(); render(); },
  lTrans: () => { UI.engine.la.showTranscript(); render(); },
  lRelisten: () => { const e = UI.engine; speak(e.item.transcript, e.rate); e.la.relisten(); render(); },
  lFinish: () => A.endRunner(),
  // reading
  rAns: (arg) => { const [qi, oi] = arg.split('|').map(Number); UI.engine.answers[qi] = oi; UI.engine.done = Object.keys(UI.engine.answers).length; render(); },
  rCheck: () => { const e = UI.engine; e.checked = scoreQuestions(e.item.questions, e.answers); render(); },
  // writing
  wCheck: () => { const e = UI.engine; e.result = evaluateWriting(e.item, e.text); e.done = 1; render(); },
  // speaking
  spRec: () => toggleRecognition(),
  spRate: (v) => { UI.engine.rating = +v; render(); },
  spModel: () => { UI.engine.showModel = !UI.engine.showModel; render(); },
  spCheck: () => { const e = UI.engine; e.result = evaluateSpeaking(e.item, e.transcript, e.rating); e.done = 1; render(); },
  // mock
  mAns: (arg) => { const i = arg.lastIndexOf('|'); const key = arg.slice(0, i); let v = arg.slice(i + 1); UI.engine.answers[key] = /^\d+$/.test(v) ? +v : v; render(); },
  mRate: (arg) => { const [si, v] = arg.split('|').map(Number); UI.engine.ratings[si] = v; render(); },
  mNext: () => { const e = UI.engine; stopSpeak(); if (e.sec < e.exam.sections.length - 1) { e.sec++; e.done = e.sec; render(); window.scrollTo?.(0, 0); } else { e.done = e.total; A.endRunner(); } },
  // profile
  export: () => { UI.modal = { kind: 'copy', text: 'خروجی پیشرفت شما (JSON):', payload: JSON.stringify(S) }; render(); },
  reset: () => ask('همهٔ پیشرفت پاک شود؟ این کار برگشت‌پذیر نیست.', () => { S = resetStore(localAdapter); UI.engine = null; UI.draft = null; persist(); go('marathon', {}, false); }),
};

function grammarAnswer(resp) {
  const e = UI.engine; const r = e.gs.answer(resp);
  e.done += 1; e.total = e.done + e.gs.queue.length;
  UI.feedback = r; render();
}

let rec = null;
function toggleRecognition() {
  const e = UI.engine;
  if (e.listening && rec) { rec.stop(); return; }
  rec = new SR(); rec.lang = 'de-DE'; rec.interimResults = true; rec.continuous = true;
  rec.onresult = (ev) => { e.transcript = Array.from(ev.results).map((r) => r[0].transcript).join(' '); const ta = sh.querySelector('[data-input="spText"]'); if (ta) ta.value = e.transcript; };
  rec.onend = () => { e.listening = false; render(); };
  rec.onerror = () => { e.listening = false; render(); };
  e.listening = true; rec.start(); render();
}

$root.addEventListener('click', (ev) => {
  const el = ev.target.closest('[data-act]'); if (!el || el.disabled) return;
  ev.preventDefault();
  const fn = A[el.dataset.act]; if (fn) fn(el.dataset.arg, el);
});
$root.addEventListener('submit', (ev) => {
  ev.preventDefault();
  const f = ev.target.dataset.form;
  if (f === 'prod') vocabAnswer({ text: ID('prodInput').value });
  if (f === 'gCorrect') grammarAnswer(ID('gInput').value);
});
$root.addEventListener('input', (ev) => {
  const k = ev.target.dataset.input; if (!k) return;
  const v = ev.target.type === 'checkbox' ? ev.target.checked : ev.target.value;
  if (k.startsWith('cfg:')) { cfgDraft()[k.slice(4)] = v || null; if (ev.target.type === 'checkbox') render(); }
  else if (k === 'wText') { UI.engine.text = v; const wc = sh.querySelector('.wc'); if (wc) wc.textContent = `${v.trim().split(/\s+/).filter(Boolean).length} کلمه (حداقل ${UI.engine.item.minWords})`; }
  else if (k === 'spText') UI.engine.transcript = v;
  else if (k.startsWith('mText:')) UI.engine.texts[+k.slice(6)] = v;
  else if (k === 'libq') { UI.params.q = v; render(); const i = ID('libq'); i.focus(); i.setSelectionRange(v.length, v.length); }
});
document.addEventListener('keydown', (ev) => {
  const tgt = ev.composedPath()[0];
  if (UI.screen !== 'runner' || !UI.engine?.vs || !host.offsetParent || tgt.tagName === 'INPUT' || tgt.tagName === 'TEXTAREA') return;
  if (UI.feedback && ev.key === 'Enter') return A.vNext();
  const t = UI.engine.vs.current(); if (!t) return;
  if (t.kind === 'present' && ev.key === 'Enter') A.vSeen();
  if (t.kind === 'recall' && ['1', '2', '3'].includes(ev.key)) A.vGrade(+ev.key - 1);
});
document.addEventListener('visibilitychange', () => persist());
window.addEventListener('beforeunload', () => persist());

// restore: an interrupted session resumes with its persisted timer
UI.screen = 'marathon';
if (S.timers.activeSessionId && activeSession()) { UI.notice = 'جلسهٔ قبلی از همان زمان باقی‌مانده ادامه پیدا می‌کند.'; }
if (hasTTS()) window.speechSynthesis.onvoiceschanged = () => {};
render();
window.GMS_SMART = { mount() { render(); }, S: () => S, UI, A };
window.__gms = window.GMS_SMART;
