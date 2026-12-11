import express from "express";
import path from "path";
import { fileURLToPath } from "url";

const app = express();
const __dirname = path.dirname(fileURLToPath(import.meta.url));
app.use(express.json({ limit: "20kb" }));
app.use(express.static(path.join(__dirname, "public")));

const outcomes = ["انبه", "لوتوس", "شکلات", "توت‌فرنگی"];

// ترتیب امتیازدهی در هر سؤال عمداً متفاوت است تا نتیجه از روی یک جواب لو نرود.
const answerMap = [
  [2,  0, 3, 1],
  [1,  3, 0, 2],
  [3,  1, 2, 0],
  [0,  2, 1, 3]
];

app.post("/api/submit", async (req, res) => {
  try {
    const answers = req.body?.answers;
    if (!Array.isArray(answers) || answers.length !== 4 ||
        answers.some(a => !Number.isInteger(a) || a < 0 || a > 3)) {
      return res.status(400).json({ error: "پاسخ‌ها معتبر نیستند." });
    }

    const scores = [0, 0, 0, 0];
    answers.forEach((choice, q) => scores[answerMap[q][choice]]++);

    const highest = Math.max(...scores);
    const tied = scores.map((s, i) => s === highest ? i : -1).filter(i => i >= 0);
    const winnerIndex = tied[Math.floor(Math.random() * tied.length)];
    const result = outcomes[winnerIndex];

    // پیام فقط به صاحب آزمون ارسال می‌شود؛ برای شرکت‌کننده پیام تلگرامی نمی‌رود.
    if (process.env.BOT_TOKEN && process.env.ADMIN_CHAT_ID) {
      const message =
        "📝 نتیجه‌ی جدید آزمون\n" +
        "نتیجه: " + result + "\n" +
        "امتیازها: " + outcomes.map((name, i) => `${name}: ${scores[i]}`).join(" | ");
      const tg = await fetch(`https://api.telegram.org/bot${process.env.BOT_TOKEN}/sendMessage`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ chat_id: process.env.ADMIN_CHAT_ID, text: message })
      });
      if (!tg.ok) console.error("Telegram send failed:", await tg.text());
    } else {
      console.warn("Telegram is not configured; result was not sent.");
    }

    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "ارسال نتیجه انجام نشد." });
  }
});

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`Quiz is running on ${port}`));
