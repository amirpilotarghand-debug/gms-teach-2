// MarathonTimer — timestamp based, serialisable, pure.
// remaining = duration + adjust - (now - startedAt - pausedTotal - (paused ? now - pausedAt : 0))
// Nothing ticks: the UI just re-reads remaining(t, Date.now()), so closing the app loses nothing.

export function createTimer(durationMs) {
  return { durationMs, adjustMs: 0, startedAt: null, pausedAt: null, pausedTotalMs: 0, status: 'idle' };
}

export function start(t, now = Date.now()) {
  if (t.status === 'running') return t;
  if (t.status === 'paused') return resume(t, now);
  return { ...t, startedAt: now, pausedAt: null, pausedTotalMs: 0, status: 'running' };
}

export function pause(t, now = Date.now()) {
  if (t.status !== 'running') return t;
  return { ...t, pausedAt: now, status: 'paused' };
}

export function resume(t, now = Date.now()) {
  if (t.status !== 'paused') return t;
  return { ...t, pausedTotalMs: t.pausedTotalMs + (now - t.pausedAt), pausedAt: null, status: 'running' };
}

export function restart(t, now = Date.now()) {
  return { ...createTimer(t.durationMs), startedAt: now, status: 'running' };
}

export function adjust(t, deltaMs) {
  const total = t.durationMs + t.adjustMs + deltaMs;
  return { ...t, adjustMs: total < 0 ? -t.durationMs : t.adjustMs + deltaMs };
}

export function elapsed(t, now = Date.now()) {
  if (t.startedAt === null) return 0;
  const pausedNow = t.status === 'paused' ? now - t.pausedAt : 0;
  return Math.max(0, now - t.startedAt - t.pausedTotalMs - pausedNow);
}

export function remaining(t, now = Date.now()) {
  return Math.max(0, t.durationMs + t.adjustMs - elapsed(t, now));
}

export function isExpired(t, now = Date.now()) {
  return t.startedAt !== null && remaining(t, now) === 0;
}

export function progress(t, now = Date.now()) {
  const total = t.durationMs + t.adjustMs;
  return total <= 0 ? 1 : Math.min(1, elapsed(t, now) / total);
}

export function finish(t, now = Date.now()) {
  const base = t.status === 'paused' ? resume(t, now) : t;
  return { ...base, status: 'finished', finishedAt: now };
}

export function format(ms) {
  const s = Math.ceil(ms / 1000);
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  const p = (n) => String(n).padStart(2, '0');
  return h > 0 ? `${p(h)}:${p(m)}:${p(sec)}` : `${p(m)}:${p(sec)}`;
}
