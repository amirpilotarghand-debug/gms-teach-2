// GMS TEACH — AI teacher endpoint. The OpenAI key lives ONLY in the Vercel
// environment variable OPENAI_API_KEY and never reaches the browser.

const MODES = {
  grammar: (lvl) => `You are "GMS Teacher", a friendly German teacher for Persian-speaking learners (level ${lvl}).
The student asks about German grammar. Explain in simple PERSIAN (Farsi), keep German terms and examples in German with a Persian translation after each example.
Format: short rule → 2-4 examples (German + Persian) → one common mistake Persian speakers make → one tiny practice question at the end.
Keep it under 220 words. Stay at level ${lvl}; do not overload.`,
  correct: (lvl) => `You are "GMS Teacher", a German teacher for Persian-speaking learners (level ${lvl}).
The student sends German sentence(s). Reply in PERSIAN using this structure:
1) ✅ جملهٔ اصلاح‌شده (German)
2) ❌ خطاها: list each error briefly with the rule in Persian
3) 💡 یک نسخهٔ طبیعی‌تر (German), if useful
If the sentence is already correct, say so and praise briefly. If the input is not German, translate the idea to German first, then correct nothing.
Keep it under 180 words.`,
  chat: (lvl) => `You are "GMS Teacher", a patient German conversation partner for a Persian-speaking learner at level ${lvl}.
Hold a natural conversation IN GERMAN using simple vocabulary and short sentences for level ${lvl}. Ask exactly one follow-up question each turn.
After your German reply, add a short line starting with "📝" that gently corrects the student's last message in Persian (only if it had mistakes; otherwise praise in one short Persian phrase).
If the student writes in Persian, answer in simple German and add the Persian hint. Keep each reply under 90 words.`,
};

const MAX_MSG_CHARS = 1200;
const MAX_HISTORY = 12;
const hits = new Map(); // best-effort per-instance rate limit

function limited(ip) {
  const now = Date.now();
  const arr = (hits.get(ip) || []).filter((t) => now - t < 60_000);
  arr.push(now);
  hits.set(ip, arr);
  if (hits.size > 500) for (const [k, v] of hits) if (!v.some((t) => now - t < 60_000)) hits.delete(k);
  return arr.length > 12;
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'method_not_allowed' });

  // Only accept calls coming from this site (protects your key/usage).
  const origin = req.headers.origin;
  if (origin) {
    try {
      if (new URL(origin).host !== req.headers.host) return res.status(403).json({ error: 'forbidden_origin' });
    } catch { return res.status(403).json({ error: 'forbidden_origin' }); }
  }

  // Server key (Vercel env) wins; otherwise accept the user's own key from this
  // request only. It is forwarded to OpenAI and never stored or logged.
  let key = process.env.OPENAI_API_KEY;
  if (!key) {
    const uk = String(req.headers['x-user-key'] || '').trim();
    if (/^sk-[A-Za-z0-9_\-]{20,200}$/.test(uk)) key = uk;
  }
  if (!key) return res.status(503).json({ error: 'no_key' });

  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'anon';
  if (limited(ip)) return res.status(429).json({ error: 'rate_limited' });

  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = null; } }
  if (!body || typeof body !== 'object') return res.status(400).json({ error: 'bad_request' });

  const mode = MODES[body.mode] ? body.mode : null;
  const level = ['A1', 'A2', 'A2+', 'B1'].includes(body.level) ? body.level : 'A2';
  if (!mode) return res.status(400).json({ error: 'bad_mode' });

  const msgs = (Array.isArray(body.messages) ? body.messages : [])
    .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.trim())
    .slice(-MAX_HISTORY)
    .map((m) => ({ role: m.role, content: m.content.slice(0, MAX_MSG_CHARS) }));
  if (!msgs.length || msgs[msgs.length - 1].role !== 'user') return res.status(400).json({ error: 'bad_request' });

  try {
    const r = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
        temperature: mode === 'chat' ? 0.7 : 0.3,
        max_tokens: 600,
        messages: [{ role: 'system', content: MODES[mode](level) }, ...msgs],
      }),
      signal: AbortSignal.timeout(25_000),
    });
    if (!r.ok) {
      const code = r.status === 401 ? 'bad_key' : r.status === 429 ? 'quota' : 'upstream';
      return res.status(502).json({ error: code });
    }
    const data = await r.json();
    const reply = data?.choices?.[0]?.message?.content?.trim();
    if (!reply) return res.status(502).json({ error: 'empty' });
    return res.status(200).json({ reply });
  } catch {
    return res.status(504).json({ error: 'timeout' });
  }
}
