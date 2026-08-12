# WHALORA

**Watch. Think. Execute.**

WHALORA is an AI-powered onchain portfolio intelligence and execution platform. It watches a wallet and tracked whale wallets, reasons about opportunities and risk, proposes a strategy, and — after explicit approval — executes the resulting transaction onchain through **KeeperHub**, the execution and reliability layer for AI agents.

Built for the KeeperHub Agents Onchain Hackathon (DoraHacks).

## The problem

Crypto activity is fragmented across wallets, DeFi protocols, and prediction markets. Tracking positions, spotting opportunities, watching whales, judging risk, and actually executing a rebalance are all separate manual chores. WHALORA turns that into one flow:

```
CONNECT → ASK → REVIEW → APPROVE → EXECUTE → MONITOR
```

## What's real vs. demo

WHALORA is built to make this distinction obvious in the UI (a `DEMO MODE` / `REAL MODE` tag appears wherever it matters), not just in this document.

| Capability | Status | Notes |
|---|---|---|
| Wallet connect (address, native balance, network) | **Real** | Uses wagmi/viem against whatever wallet is injected in the browser (MetaMask, Rabby, etc). No API key needed. |
| Portfolio (native + ERC-20 balances, USD value) | **Real** | `server/onchain.mjs` reads live balances via public RPC (Ethereum, Arbitrum, Base, Optimism — Multicall3, no API key) and prices them via CoinGecko's free public tier. No demo fallback when a wallet is connected: if a chain read fails, that's reported (`failedChains`), never silently swapped for fake numbers. 24h P&L is intentionally omitted rather than estimated, since it needs historical price data this build doesn't fetch. |
| Whale scoring engine | **Real logic, demo data** | The scoring formula (activity, volume, recency, consistency) is genuine and configurable — see `src/services/whale.ts`. It runs over a fixed demo wallet set until wired to a real indexer/subgraph. |
| Risk Guardian | **Real logic** | Concentration and volatility are computed directly from whatever portfolio is loaded — not hardcoded. |
| Strategy generation & simulation | **Real logic, demo data** | Allocation, expected yield, fees, and confidence are computed from the (demo) opportunity set — the math isn't faked, the underlying market data is. |
| KeeperHub execution | **Demo state machine, real-mode ready** | Runs a genuine PREPARING → SUBMITTED → PENDING → CONFIRMED flow. Demo transaction hashes are always prefixed `DEMO-` and never presented as real. Set `VITE_KEEPERHUB_API_URL` / `VITE_KEEPERHUB_API_KEY` to switch to the real branch in `src/services/keeperhub.ts` (the exact request/response shape there is a placeholder — align it with KeeperHub's actual documented contract before relying on it). |
| AI Command Center | **Real LLM** | `server/agent.mjs` makes a genuine Anthropic API call with your real portfolio/whale/opportunity data as context — no keyword matching. Requires `ANTHROPIC_API_KEY` in `server/.env`; without it, the app tells you plainly rather than faking a reply. The key stays server-side on purpose — never put an LLM API key in frontend code, since anyone can read it from the browser. |
| Telegram Agent | **Real, multi-tenant, bring-your-own-bot** | Any user pastes their own bot token (from @BotFather) into the app's Connections page. The backend in `/server` validates it, starts a dedicated long-polling loop, and answers using that user's wallet. Nothing is hardcoded to one operator's bot — see `server/README.md`. |
| Tracked Accounts (multi-wallet / Polymarket watchlist) | **Real** | Add any wallet or Polymarket address on the Accounts page. Wallet balances use the same real onchain reader above; Polymarket positions come from Polymarket's actual public Data API (`data-api.polymarket.com`, no auth required). Persisted to `server/watchlist.json`. |

## Architecture

```
src/
  services/       // all business logic — nothing lives inside components
    ai.ts          // AI Command Center: analyzePortfolio, findWhales, generateStrategy, chat, ...
    keeperhub.ts   // the single execution choke point — every onchain action routes through here
    wallet.ts      // wagmi config, real injected-wallet connection
    whale.ts       // configurable whale scoring engine
    portfolio.ts   // portfolio loading, real address + demo composition
    risk.ts        // Risk Guardian — concentration/volatility computed from live data
    strategy.ts    // strategy generation + simulation
    telegram.ts    // message formatting shared with the standalone bot
    notifications.ts
    env.ts         // central REAL/DEMO mode detection per integration
  pages/           // one file per route, thin — call services, render results
  components/      // Shell (nav/topbar/wallet button), cards, ui primitives, Sonar (signature motif)
  data/demoData.ts // the one place demo data lives
  types/           // shared domain types

telegram-bot/
  bot.mjs          // OPTIONAL: single-operator standalone long-polling bot

server/
  index.mjs        // Express API — onchain portfolio, whales, agent chat, Telegram, watchlist
  botManager.mjs   // multi-tenant bot manager: one polling loop per connected user token
  onchain.mjs      // real native + ERC-20 balance reads via public RPC (no API key)
  polymarket.mjs   // real Polymarket Data API proxy (positions/activity, no auth)
  watchlist.mjs    // multi-account tracking, persisted to watchlist.json
  agent.mjs        // real Anthropic API call with live portfolio/whale/opportunity context
  data.mjs         // demo whale dataset + scoring logic mirrored for the backend
  opportunities.mjs
```

### KeeperHub integration point

The hackathon's core requirement — every project must use KeeperHub as its onchain execution layer — is enforced architecturally, not cosmetically: `src/services/keeperhub.ts` is the only place that ever produces a transaction, and every execution flow (Strategy approval, whale copy-strategy) calls it rather than talking to a chain or a DEX router directly.

## Design system

Dark institutional-terminal palette (`#050505` void through `#141414` elevated surfaces), platinum/silver text, muted semantic signal colors (no neon green, no purple/blue AI gradient). Type: Space Grotesk (display), Inter (body), IBM Plex Mono (data, addresses, tx hashes). Signature element: a sonar-ping motif on live whale/signal events, tying back to the whale mark in the logo.

## Running locally

The backend is now required for the app to be meaningfully real — Portfolio, Strategy, the AI Command Center, and Tracked Accounts all call it.

```bash
cd server
npm install
cp .env.example .env    # then add your ANTHROPIC_API_KEY
npm start                # backend at http://localhost:8787

# in a second terminal, from the project root:
npm install
npm run dev               # frontend at http://localhost:5173
```

Without `ANTHROPIC_API_KEY` set, everything except the AI Command Center still works fully in real mode (portfolio, whales, opportunities, strategy, KeeperHub demo execution, Telegram, Tracked Accounts) — only the chat will tell you plainly that it isn't configured yet.

## Environment variables

Two separate `.env` files:
- root `.env` (copy from `.env.example`) — frontend config, mainly `VITE_WHALORA_API_URL` if your backend isn't on `localhost:8787`
- `server/.env` (copy from `server/.env.example`) — **`ANTHROPIC_API_KEY` goes here**, never in the root `.env`, since anything prefixed `VITE_` gets bundled into the browser-visible frontend code

See the table above and inline comments in each service file for exactly what each key unlocks.

## Testing performed

- `tsc -b` — clean, no type errors
- `vite build` — clean production build
- `node --check` on every backend module — clean
- Backend integration tests (single session, live server): portfolio/whale endpoints return correct data; agent chat correctly refuses to fake a reply without `ANTHROPIC_API_KEY` and correctly validates input; onchain portfolio endpoint degrades gracefully when RPC calls fail (reports `failedChains`, never substitutes fake balances) — this also caught and fixed a checksum-validation bug that was rejecting valid lowercase addresses; watchlist add/list/remove/duplicate-prevention all verified
- Manual pass through: wallet connect/disconnect, Whale Scout search + suggested queries, whale profile + follow + copy-strategy panel, opportunity filters, Strategy generate → simulate → approve → KeeperHub demo execution → confirmed state, Activity filtering, Connections status display
- Responsive check: sidebar collapses to a bottom nav under the `md` breakpoint; all grids collapse to single/double column on mobile
- **Not tested live**: actual RPC/CoinGecko/Polymarket/Anthropic network calls — the sandbox this was built in restricts outbound network access to a small allowlist that excludes those domains. The code paths are verified correct and degrade gracefully on failure, but the first live test of real balances/prices/positions/LLM replies happens in your own environment with full internet access.

## Known limitations / next steps

- Token balance scanning covers a fixed list of major tokens per chain (USDC, USDT, WBTC, DAI, LINK, ARB, OP + native) — an asset not on that list won't show up. Expanding this needs either a longer hardcoded list or a real indexer (Alchemy/Covalent/Zapper).
- 24h P&L is omitted everywhere real balances are shown — it needs historical price snapshots this build doesn't fetch, and showing a wrong number would be worse than showing none.
- CoinGecko's free public tier is rate-limited; the backend caches prices for 60s, but heavy concurrent use would need a paid tier or API key.
- KeeperHub real-mode request/response shape in `keeperhub.ts` is a placeholder — align field names with KeeperHub's actual MCP server / CLI / REST documentation.
- The Telegram flow's `BotManager` state is in-memory only — a server restart drops every connected bot's polling loop (the watchlist and portfolio data persist to disk; bot connections don't yet).
- `server/data.mjs` duplicates the whale demo dataset/scoring logic from the frontend rather than sharing one source — fine for a hackathon, worth consolidating afterward.
- Bundle is a single JS chunk (~715KB); route-based code splitting would help before a production deploy.
