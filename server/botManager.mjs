/**
 * Runs one long-polling loop per connected user bot token. This is what
 * makes "connect your own Telegram bot" possible: nothing here is
 * hardcoded to a single operator's bot. Each hackathon participant (or
 * judge) can paste their own token from @BotFather and get a bot that
 * answers using their own wallet's portfolio.
 *
 * Long polling (not webhooks) is used deliberately: it needs no public
 * HTTPS endpoint, so it works the same whether this server runs on your
 * laptop or a real host.
 */
export class BotManager {
  constructor({ getPortfolio, searchWhales }) {
    this.bots = new Map(); // token -> state
    this.getPortfolio = getPortfolio;
    this.searchWhales = searchWhales;
  }

  async connect(token, { walletAddress } = {}) {
    if (!token || typeof token !== "string") {
      throw new Error("A bot token is required.");
    }
    if (this.bots.has(token)) {
      const existing = this.bots.get(token);
      existing.walletAddress = walletAddress || existing.walletAddress;
      return existing;
    }

    let me;
    try {
      const meRes = await fetch(`https://api.telegram.org/bot${token}/getMe`);
      me = await meRes.json();
    } catch (err) {
      throw new Error("Couldn't reach Telegram to verify that token \u2014 check the server's internet access and try again.");
    }
    if (!me?.ok) {
      throw new Error("Telegram rejected that token \u2014 double check it was copied correctly from @BotFather.");
    }

    const state = {
      username: me.result.username,
      walletAddress: walletAddress || null,
      offset: 0,
      stopped: false,
      connectedAt: Date.now(),
    };
    this.bots.set(token, state);
    this.pollLoop(token, state);
    return state;
  }

  disconnect(token) {
    const state = this.bots.get(token);
    if (state) state.stopped = true;
    this.bots.delete(token);
    return Boolean(state);
  }

  status(token) {
    const state = this.bots.get(token);
    if (!state) return { connected: false };
    return { connected: true, username: state.username, walletAddress: state.walletAddress };
  }

  list() {
    return [...this.bots.values()].map((s) => ({
      username: s.username,
      walletAddress: s.walletAddress,
      connectedAt: s.connectedAt,
    }));
  }

  async pollLoop(token, state) {
    const api = `https://api.telegram.org/bot${token}`;
    while (!state.stopped) {
      try {
        const res = await fetch(`${api}/getUpdates?timeout=25&offset=${state.offset}`);
        const data = await res.json();
        for (const update of data.result ?? []) {
          state.offset = update.update_id + 1;
          const msg = update.message;
          if (!msg?.text) continue;
          const reply = await this.handleCommand(msg.text, state);
          await fetch(`${api}/sendMessage`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ chat_id: msg.chat.id, text: reply }),
          });
        }
      } catch (err) {
        if (state.stopped) break;
        console.error(`[bot @${state.username}] poll error:`, err.message);
        await new Promise((r) => setTimeout(r, 3000));
      }
    }
  }

  async handleCommand(text, state) {
    const q = text.toLowerCase();

    if (/start/.test(q)) {
      return "Connected to WHALORA. Try \"portfolio\" or \"find whales accumulating ETH\".";
    }
    if (/portfolio/.test(q)) {
      const p = this.getPortfolio(state.walletAddress);
      return [
        "Portfolio:",
        `$${p.totalUsd.toLocaleString()}`,
        "",
        `P&L: ${p.pnlUsd24h >= 0 ? "+" : ""}$${p.pnlUsd24h}`,
        `Risk: ${p.risk}`,
        `Positions: ${p.positions.length}`,
      ].join("\n");
    }
    if (/whale/.test(q)) {
      const whales = this.searchWhales(q);
      const top = whales[0];
      return top
        ? [
            `Found ${whales.length} candidates.`,
            "",
            "Top candidate:",
            top.address,
            "",
            `Activity: ${top.activity}`,
            `Signal: ${top.aiSignal} (${top.signalScore}/100)`,
          ].join("\n")
        : "No whales matched that query.";
    }
    return "I can check your portfolio or find whales. Try \"portfolio\" or \"find whales accumulating ETH\".";
  }
}
