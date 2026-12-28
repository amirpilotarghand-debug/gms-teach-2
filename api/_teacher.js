// Shared by chat.js and voice.js. Every use costs OpenAI credit, so only signed-in learners get in,
// and the database counts each use against the daily limits in private.ai_limits.
// Switched off unless SMART_TEACHER_ENABLED is "1" in Vercel; index.html hides it with SMART_TEACHER.
// The app can call the same addresses: send "Authorization: Bearer <Supabase access token>".
const SUPABASE_URL = "https://cjthxjtmqufvqkoxulox.supabase.co";
const SUPABASE_KEY = "sb_publishable_mepSg2Agg-L0A9QYfAxQKg_7zxZ5-gn";
const LANGUAGES = { en: "English", tr: "Turkish" };
const STATUS = { signin: 401, limit: 429, busy: 429 };

// Returns { left, seconds }, or throws an error with status and code.
async function countUse(req, kind) {
  const authorization = req.headers.authorization || "";
  if (!/^Bearer \S+$/.test(authorization)) throw refusal("signin");
  const response = await fetch(`${SUPABASE_URL}/rest/v1/rpc/use_ai`, {
    method: "POST",
    headers: { apikey: SUPABASE_KEY, Authorization: authorization, "Content-Type": "application/json" },
    body: JSON.stringify({ what: kind }),
    signal: AbortSignal.timeout(10_000)
  });
  if (response.status === 401 || response.status === 403) throw refusal("signin");
  if (!response.ok) throw new Error(`use_ai answered ${response.status}`);
  const use = await response.json();
  if (!use.ok) throw refusal(use.reason);
  return use;
}

function refusal(code, status = STATUS[code] || 500) {
  return Object.assign(new Error(code), { code, status });
}

// OpenAI's own words stay in the log; the learner gets a short code.
function openAiRefusal(status, error) {
  console.error("OpenAI error:", status, error?.code, error?.message);
  const empty = /quota|billing|credit/i.test(`${error?.code} ${error?.type} ${error?.message}`);
  return refusal(empty ? "credit" : "ai", 502);
}

// Wraps a handler: POST only, API key present, and every failure answered as { error: code }.
const endpoint = run => async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  try {
    if (req.method !== "POST") throw refusal("method", 405);
    if (process.env.SMART_TEACHER_ENABLED !== "1" || !process.env.OPENAI_API_KEY) throw refusal("off", 503);
    await run(req, res);
  } catch (error) {
    if (!error.status) console.error("Smart teacher failed:", error);
    res.status(error.status || 500).json({ error: error.status ? error.code : "server" });
  }
};

const levelOf = body => ["A1", "A2", "B1", "B2", "C1", "C2"].includes(body?.level) ? body.level : "A2";
const languageOf = body => LANGUAGES[body?.language] || "Persian";

// A published speaking exercise with its lesson, read from the database so the caller cannot rewrite it.
async function speakingExercise(id) {
  if (typeof id !== "string" || !/^[\w-]{1,100}$/.test(id)) throw refusal("exercise", 400);
  const query = `id=eq.${id}&skill=eq.sprechen&select=german,options,answer_index,lessons(level,german)`;
  const response = await fetch(`${SUPABASE_URL}/rest/v1/exercises?${query}`, {
    headers: { apikey: SUPABASE_KEY },
    signal: AbortSignal.timeout(10_000)
  });
  if (!response.ok) throw new Error(`exercises answered ${response.status}`);
  const [row] = await response.json();
  if (!row?.lessons) throw refusal("exercise", 404);
  const answer = row.options?.[row.answer_index];
  return { level: row.lessons.level, sentence: row.german || row.lessons.german, answer: typeof answer === "string" ? answer : answer?.de || "" };
}

module.exports = { speakingExercise, countUse, refusal, openAiRefusal, endpoint, levelOf, languageOf };
