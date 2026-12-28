module.exports = async (req, res) => {
  if (req.method !== "POST") {
    return res.status(405).json({
      error: "Method not allowed"
    });
  }

  const apiKey = process.env.OPENAI_API_KEY;

  if (!apiKey) {
    return res.status(500).json({
      error: "API key is missing"
    });
  }

  try {
    const { message, level = "A2", language } = req.body || {};

    if (typeof message !== "string" || !message.trim()) {
      return res.status(400).json({
        error: "Message is required"
      });
    }

    const explain = { en: "English", tr: "Turkish" }[language] || "Persian";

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
Explain in ${explain}.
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
