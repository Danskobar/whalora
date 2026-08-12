import express from "express";
import cors from "cors";
import { BotManager } from "./botManager.mjs";
import { getPortfolio, searchWhalesData } from "./data.mjs";
import { chat as agentChat, isConfigured as agentConfigured } from "./agent.mjs";
import { getRealPortfolio } from "./onchain.mjs";
import { getPolymarketPositions, getPolymarketActivity } from "./polymarket.mjs";
import { listAccounts, addAccount, removeAccount } from "./watchlist.mjs";

// Node 20.6+ supports loading a .env file directly — no dependency needed.
try {
  process.loadEnvFile(new URL("./.env", import.meta.url));
} catch {
  // no .env present — fine, everything just runs with demo/unconfigured defaults
}

const app = express();
app.use(cors());
app.use(express.json());

const manager = new BotManager({ getPortfolio, searchWhales: searchWhalesData });

// --- Shared data endpoints (used by the frontend's own Telegram preview
// and by any bot connected through /api/telegram/connect) ---
app.get("/api/portfolio", (req, res) => {
  res.json(getPortfolio(req.query.address));
});

app.get("/api/whales", (req, res) => {
  res.json(searchWhalesData(req.query.query || ""));
});

// --- Real AI Command Center (requires ANTHROPIC_API_KEY on this server) ---
app.get("/api/agent/status", async (_req, res) => {
  res.json({ configured: await agentConfigured() });
});

app.post("/api/agent/chat", async (req, res) => {
  const { message, walletAddress } = req.body || {};
  if (!message || typeof message !== "string") {
    return res.status(400).json({ error: "message is required" });
  }
  try {
    const reply = await agentChat({ message, walletAddress: walletAddress || null });
    res.json({ message: reply });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// --- Bring-your-own-bot Telegram connection ---
// Any user can paste their own token from @BotFather here. The token is
// kept only in memory for this server process (never written to disk) and
// is never echoed back to the client.
app.post("/api/telegram/connect", async (req, res) => {
  const { token, walletAddress } = req.body || {};
  try {
    const state = await manager.connect(token, { walletAddress });
    res.json({ connected: true, username: state.username });
  } catch (err) {
    res.status(400).json({ connected: false, error: err.message });
  }
});

app.post("/api/telegram/disconnect", (req, res) => {
  const { token } = req.body || {};
  const wasConnected = manager.disconnect(token);
  res.json({ connected: false, wasConnected });
});

app.get("/api/telegram/active-count", (_req, res) => {
  res.json({ count: manager.list().length });
});

// --- Real onchain portfolio (native + ERC-20 balances via public RPC,
// USD pricing via CoinGecko's free public tier — no API key needed) ---
app.get("/api/onchain/portfolio", async (req, res) => {
  const { address } = req.query;
  if (!address) return res.status(400).json({ error: "address is required" });
  try {
    const portfolio = await getRealPortfolio(address);
    res.json(portfolio);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// --- Real Polymarket account tracking (public Data API, no auth) ---
app.get("/api/polymarket/positions", async (req, res) => {
  const { address } = req.query;
  if (!address) return res.status(400).json({ error: "address is required" });
  try {
    res.json(await getPolymarketPositions(address));
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.get("/api/polymarket/activity", async (req, res) => {
  const { address, limit } = req.query;
  if (!address) return res.status(400).json({ error: "address is required" });
  try {
    res.json(await getPolymarketActivity(address, limit ? Number(limit) : undefined));
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// --- Multi-account watchlist: track any wallet, any Polymarket account ---
app.get("/api/watchlist", async (_req, res) => {
  res.json(await listAccounts());
});

app.post("/api/watchlist", async (req, res) => {
  const { address, label, kind } = req.body || {};
  if (!address || !kind) return res.status(400).json({ error: "address and kind are required" });
  try {
    const entry = await addAccount({ address, label, kind });
    res.json(entry);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.delete("/api/watchlist/:id", async (req, res) => {
  const removed = await removeAccount(req.params.id);
  res.json({ removed });
});

const PORT = process.env.PORT || 8787;
app.listen(PORT, () => {
  console.log(`WHALORA backend listening on http://localhost:${PORT}`);
});
