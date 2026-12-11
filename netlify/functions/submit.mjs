
export default async (req) => {
  if (req.method !== "POST") {
    return new Response("Method not allowed", { status: 405 });
  }

  try {
    const { answers } = await req.json();

    if (!Array.isArray(answers) || answers.length !== 4 ||
        answers.some(a => !Number.isInteger(a) || a < 0 || a > 3)) {
      return new Response("Invalid answers", { status: 400 });
    }

    const names = ["انبه", "لوتوس", "شکلات", "توت‌فرنگی"];
    const map = [
      [2, 0, 3, 1],
      [1, 3, 0, 2],
      [3, 1, 2, 0],
      [0, 2, 1, 3]
    ];

    const scores = [0, 0, 0, 0];
    answers.forEach((choice, q) => {
      scores[map[q][choice]]++;
    });

    const max = Math.max(...scores);
    const winners = scores
      .map((s, i) => s === max ? i : -1)
      .filter(i => i >= 0);
    const winner = names[winners[Math.floor(Math.random() * winners.length)]];

    const token = Netlify.env.get("BOT_TOKEN");
    const chatId = Netlify.env.get("ADMIN_CHAT_ID");

    if (!token || !chatId) {
      return new Response("Telegram settings missing", { status: 500 });
    }

    const message =
      "📝 نتیجه آزمون جدید\n" +
      "نتیجه: " + winner + "\n" +
      "امتیازها: " +
      names.map((n, i) => n + ": " + scores[i]).join(" | ");

    const tg = await fetch(
      `https://api.telegram.org/bot${token}/sendMessage`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: chatId,
          text: message
        })
      }
    );

    if (!tg.ok) {
      return new Response("Telegram error", { status: 502 });
    }

    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: { "Content-Type": "application/json" }
    });

  } catch (e) {
    return new Response("Server error", { status: 500 });
  }
};
