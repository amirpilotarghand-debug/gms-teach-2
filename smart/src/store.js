// Persistence layer. The current GMS TEACH web app has no backend in this workspace, so the store
// is a versioned JSON document behind a tiny adapter. Swap `adapter` for Supabase/IndexedDB later
// without touching the engines.
export const STORAGE_KEY = 'gms-teach.marathon.v1';
export const SCHEMA_VERSION = 1;

export function emptyState() {
  return {
    version: SCHEMA_VERSION,
    settings: { level: 'A2', name: 'امیر' },
    config: null,
    plan: null,
    timers: { marathon: null, session: null, activeSessionId: null },
    words: {},
    skills: { grammar: {}, listening: {}, reading: {}, writing: {}, speaking: {} },
    exams: [],
    studyLog: {},
    customWords: [],
  };
}

const memory = new Map();
export const memoryAdapter = { get: (k) => memory.get(k) ?? null, set: (k, v) => memory.set(k, v), remove: (k) => memory.delete(k) };
export const localAdapter = {
  get: (k) => { try { return window.localStorage.getItem(k); } catch { return memory.get(k) ?? null; } },
  set: (k, v) => { try { window.localStorage.setItem(k, v); } catch { memory.set(k, v); } },
  remove: (k) => { try { window.localStorage.removeItem(k); } catch { memory.delete(k); } },
};

export function migrate(raw) {
  const base = emptyState();
  if (!raw || typeof raw !== 'object') return base;
  return {
    ...base, ...raw,
    settings: { ...base.settings, ...(raw.settings || {}) },
    timers: { ...base.timers, ...(raw.timers || {}) },
    skills: { ...base.skills, ...(raw.skills || {}) },
    version: SCHEMA_VERSION,
  };
}

export function load(adapter = memoryAdapter) {
  try { return migrate(JSON.parse(adapter.get(STORAGE_KEY))); } catch { return emptyState(); }
}
export function save(state, adapter = memoryAdapter) {
  adapter.set(STORAGE_KEY, JSON.stringify(state));
}
export function reset(adapter = memoryAdapter) { adapter.remove(STORAGE_KEY); return emptyState(); }

/** CSV: german;persian;example;translation;pronunciation  (header optional, ; or , or tab) */
export function parseVocabFile(text, level = 'A2') {
  const trimmed = text.trim();
  if (trimmed.startsWith('[')) {
    return JSON.parse(trimmed).map((w, i) => normalizeImported(w, i, level)).filter(Boolean);
  }
  const lines = trimmed.split(/\r?\n/).filter(Boolean);
  const sep = lines[0].includes(';') ? ';' : lines[0].includes('\t') ? '\t' : ',';
  const rows = lines.map((l) => l.split(sep).map((c) => c.trim()));
  if (/german|deutsch|wort/i.test(rows[0][0])) rows.shift();
  return rows.map(([german, persian, example = '', translation = '', pronunciation = ''], i) =>
    normalizeImported({ german, persian, example, translation, pronunciation }, i, level)).filter(Boolean);
}

function normalizeImported(w, i, level) {
  if (!w.german || !w.persian) return null;
  const g = w.german.trim();
  const cat = /^(der|die|das) /i.test(g) ? 'noun' : /en$/.test(g) ? 'verb' : 'adj';
  return {
    id: w.id || `imp_${level}_${i}_${g.replace(/\W+/g, '').toLowerCase()}`,
    level: w.level || level, lesson: w.lesson || 99, german: g, persian: w.persian.trim(),
    pronunciation: w.pronunciation || '', cat: w.cat || cat, grammar: w.grammar || '',
    example: w.example || g, translation: w.translation || '', exam: !!w.exam, imported: true,
  };
}
