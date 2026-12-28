module.exports = async (req, res) => {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  // Switched off for now, so nobody can spend the OpenAI credit. SMART_TEACHER_ENABLED=1 in Vercel brings it back.
  if (process.env.SMART_TEACHER_ENABLED !== "1") return res.status(503).json({ error: "معلم هوشمند فعلاً بسته است." });
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return res.status(500).json({ error: "OPENAI_API_KEY is missing" });
  const level = ["A1", "A2", "B1"].includes(req.body?.level) ? req.body.level : "A2";
  const instructions = `You are GMS TEACH 2, a warm, professional German language teacher. Teach at CEFR level ${level}. The learner speaks Persian and is studying German. Speak naturally and keep turns concise. Use German for practice, explain corrections in Persian, adapt to the learner's level, ask one question at a time, and encourage the learner to speak. If the learner speaks Persian, answer in Persian; during German practice, use clear, slow German.`;
  try {
    const response = await fetch("https://api.openai.com/v1/realtime/client_secrets", {
      method: "POST",
      headers: { "Authorization": `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        expires_after: { anchor: "created_at", seconds: 600 },
        session: {
          type: "realtime",
          model: "gpt-realtime-2.1-mini",
          instructions,
          audio: {
            input: {
              transcription: { model: "gpt-4o-mini-transcribe" },
              turn_detection: { type: "server_vad" }
            },
            output: { voice: "marin" }
          }
        }
      })
    });
    const data = await response.json();
    if (!response.ok) return res.status(response.status).json({ error: data.error?.message || "Could not create realtime session" });
    return res.status(200).json({ token: data.value, expires_at: data.expires_at });
  } catch (error) {
    console.error("Realtime token error:", error);
    return res.status(500).json({ error: "Realtime session setup failed" });
  }
};
