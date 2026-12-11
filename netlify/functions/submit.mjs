export default async (req) => {
  if (req.method !== "POST") {
    return new Response("Method not allowed", { status: 405 });
  }

  try {
    const { answers } = await req.json();

    if (
      !Array.isArray(answers) ||
      answers.length !== 12 ||
      answers.some(a => !Number.isInteger(a) || a < 0 || a > 3)
    ) {
      return new Response("Invalid answers", { status: 400 });
    }

    const names = ["انبه", "لوتوس", "شکلات", "توت‌فرنگی"];

    // وزن بیشتر برای سؤال‌های مربوط به دسر
    const weights = [1, 1, 2, 1, 2, 1, 2, 2, 0, 2, 2];

    const scores = [0, 0, 0, 0];

    for (let i = 0; i < 11; i++) {
      if (i === 8) continue;
      scores[answers[i]] += weights[i];
    }

    const max = Math.max(...scores);
    const winners = names.filter((name, i) => scores[i] === max);

    const colorClue = names[answers[8]];
    const forgiveness = [
      "بخشیدم و عاشقشم ❤️",
      "بخشیدم، خیلی خره ولی داره بچه خوبی می‌شه 😂",
      "نبخشیدم، خیلی خره!",
      "بخشیدم اما فعلاً باش حال نمی‌کنم 😒"
    ][answers[11]];

    const sorted = [...scores].sort((a, b) => b - a);
    const confidence =
      sorted[0] - sorted[1] >= 3 ? "نسبتاً مشخص" : "نزدیک و نامطمئن";

    const token = Netlify.env.get("BOT_TOKEN");
    const chatId = Netlify.env.get("ADMIN_CHAT_ID");

    if (!token || !chatId) {
      return new Response("Telegram settings missing", { status: 500 });
    }

    const message =
      "💗 آزمون جدید دیانا\n\n" +
      "نتیجه بر اساس ۱۰ سؤال اصلی: " + winners.join(" یا ") + "\n" +
      "میزان قطعیت: " + confidence + "\n\n" +
      "امتیازها:\n" +
      names.map((n, i) => n + ": " + scores[i]).join("\n") +
      "\n\n🎨 نشانه رنگی سؤال ۹: " + colorClue +
      "\n❤️ پاسخ سؤال ۱۲: " + forgiveness +
      "\n\n📝 تمام پاسخ‌ها:\n" +
      answers.map((a, i) => (i + 1) + ": گزینه " + (a + 1)).join("\n");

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

  } catch (error) {
    return new Response("Server error", { status: 500 });
  }
};
