module.exports = async (req, res) => {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return res.status(500).json({ error: "OPENAI_API_KEY is missing" });
  const level = ["A1", "A2", "B1"].includes(req.body?.level) ? req.body.level : "A2";
  const own = { en: "English", tr: "Turkish" }[req.body?.language] || "Persian";
  const instructions = `You are GMS TEACH 2, a warm, professional German language teacher. Teach at CEFR level ${level}. The learner speaks ${own} and is studying German. Speak naturally and keep turns concise. Use German for practice, explain corrections in ${own}, adapt to the learner's level, ask one question at a time, and encourage the learner to speak. If the learner speaks ${own}, answer in ${own}; during German practice, use clear, slow German.`;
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
