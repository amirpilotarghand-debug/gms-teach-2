// One written question to the smart teacher: { message, level, language } gives { answer, left }.
const { countUse, refusal, openAiRefusal, endpoint, levelOf, languageOf } = require("./_teacher.js");
const MAX_MESSAGE = 2000;

module.exports = endpoint(async (req, res) => {
  const message = typeof req.body?.message === "string" ? req.body.message.trim() : "";
  if (!message) throw refusal("empty", 400);
  if (message.length > MAX_MESSAGE) throw refusal("long", 400);
  const { left } = await countUse(req, "chat");

  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
    body: JSON.stringify({
      model: "gpt-6.2-astra",
      store: false,
      max_output_tokens: 3000,
      instructions: `You are GMS TEACH 2, a professional German teacher.
Teach German at level ${levelOf(req.body)}.
Explain in ${languageOf(req.body)}.
Correct German mistakes and explain why.
Give examples and exercises.
Be patient and encouraging.`,
      input: message
    }),
    signal: AbortSignal.timeout(120_000)
  });
  const data = await response.json();
  if (!response.ok) throw openAiRefusal(response.status, data.error);
  const answer = (data.output || [])
    .filter(item => item.type === "message")
    .flatMap(item => item.content)
    .filter(part => part.type === "output_text")
    .map(part => part.text)
    .join("\n");
  if (!answer) throw openAiRefusal(data.status, data.incomplete_details);
  res.status(200).json({ answer, left });
});
