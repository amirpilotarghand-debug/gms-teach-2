module.exports = async (req, res) => {
  if (req.method !== "POST") {
    return res.status(405).json({
      error: "Method not allowed"
    });
  }

  // Switched off for now, so nobody can spend the OpenAI credit. SMART_TEACHER_ENABLED=1 in Vercel brings it back.
  if (process.env.SMART_TEACHER_ENABLED !== "1") return res.status(503).json({ error: "معلم هوشمند فعلاً بسته است." });
  const apiKey = process.env.OPENAI_API_KEY;

  if (!apiKey) {
    return res.status(500).json({
      error: "API key is missing"
    });
  }

  try {
    const { message, level = "A2" } = req.body || {};

    if (typeof message !== "string" || !message.trim()) {
      return res.status(400).json({
        error: "Message is required"
      });
    }

    const response = await fetch(
      "https://api.openai.com/v1/responses",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: "gpt-6.2-astra",
          instructions: `You are GMS TEACH 2, a professional German teacher.
Teach German at level ${level}.
Explain in Persian.
Correct German mistakes and explain why.
Give examples and exercises.
Be patient and encouraging.`,
          input: message.trim()
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({
        error: data.error?.message || "OpenAI request failed"
      });
    }

    return res.status(200).json({
      answer: data.output_text || ""
    });

  } catch (error) {
    return res.status(500).json({
      error: "Server error"
    });
  }
};
