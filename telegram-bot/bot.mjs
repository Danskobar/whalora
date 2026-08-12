/**
 * WHALORA Telegram Agent — standalone long-polling bot.
 *
 * This is real, runnable code — not a mock. It needs a real bot token from
 * @BotFather to do anything: without one, this script exits immediately
 * rather than pretending to be connected.
 *
 * Run it:
 *   cd telegram-bot
 *   WHALORA_API_URL=http://localhost:5175 TELEGRAM_BOT_TOKEN=xxxx node bot.mjs
 *
 * WHALORA_API_URL should point at a backend that exposes the same
 * portfolio/whale/opportunity/strategy services used by the web app (see
 * ../src/services). This script deliberately does not duplicate that
 * business logic — it only formats and relays it, same as the web client.
 */

const TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const API_URL = process.env.WHALORA_API_URL || "http://localhost:5175";

if (!TOKEN) {
  console.error("TELEGRAM_BOT_TOKEN is not set. The bot will not start until you provide a real token from @BotFather.");
  process.exit(1);
}

const TELEGRAM_API = `https://api.telegram.org/bot${TOKEN}`;

async function sendMessage(chatId, text) {
  await fetch(`${TELEGRAM_API}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, text }),
  });
}

async function handleCommand(text) {
  const q = text.toLowerCase();

  // These calls hit your own WHALORA backend (not implemented in this
  // hackathon scaffold as a server — see README for wiring it up). Until
  // that backend exists, this returns a clear "not connected" message
  // rather than a fabricated portfolio.
  try {
    if (/portfolio/.test(q)) {
      const res = await fetch(`${API_URL}/api/portfolio`);
      if (!res.ok) throw new Error("backend unavailable");
      const data = await res.json();
      return `Portfolio:\n$${data.totalUsd.toLocaleString()}\n\nP&L: ${data.pnlUsd24h >= 0 ? "+" : ""}$${data.pnlUsd24h}\nRisk: ${data.risk}\nPositions: ${data.positions.length}`;
    }
    if (/whale/.test(q)) {
      const res = await fetch(`${API_URL}/api/whales?query=${encodeURIComponent(q)}`);
      if (!res.ok) throw new Error("backend unavailable");
      const whales = await res.json();
      const top = whales[0];
      return top
        ? `Found ${whales.length} candidates.\n\nTop candidate:\n${top.address}\n\nRecent activity: ${top.activity}\nSignal: ${top.aiSignal} (${top.signalScore}/100)`
        : "No whales matched that query.";
    }
    return "I can check your portfolio or find whales. Try \"portfolio\" or \"find whales accumulating ETH\".";
  } catch {
    return "WHALORA backend is not reachable from the bot right now (WHALORA_API_URL not set or server not running). This bot ships ready to wire up — see telegram-bot/README.md.";
  }
}

async function poll(offset) {
  const res = await fetch(`${TELEGRAM_API}/getUpdates?timeout=30&offset=${offset}`);
  const data = await res.json();
  let nextOffset = offset;

  for (const update of data.result ?? []) {
    nextOffset = update.update_id + 1;
    const msg = update.message;
    if (!msg?.text) continue;
    const reply = await handleCommand(msg.text);
    await sendMessage(msg.chat.id, reply);
  }
  return nextOffset;
}

async function main() {
  console.log("WHALORA Telegram Agent starting (long polling)...");
  let offset = 0;
  // eslint-disable-next-line no-constant-condition
  while (true) {
    try {
      offset = await poll(offset);
    } catch (err) {
      console.error("Poll error:", err.message);
      await new Promise((r) => setTimeout(r, 3000));
    }
  }
}

main();
