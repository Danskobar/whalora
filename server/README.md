# WHALORA backend

A small Express server with two jobs:

1. Expose `/api/portfolio` and `/api/whales` — the same demo data/logic the
   frontend uses in-browser, available over HTTP for anything that isn't a
   browser (like a Telegram bot process).
2. **Bring-your-own-bot Telegram connections.** Any user can paste their own
   bot token (from [@BotFather](https://t.me/BotFather)) into the app's
   Connections page. This server validates the token against Telegram,
   starts a dedicated long-polling loop for it, and answers that bot's
   messages using that user's wallet address. Multiple users can each
   connect their own bot to the same running server at once — nothing is
   hardcoded to one operator's bot.

Long polling (not webhooks) is used on purpose: it needs no public HTTPS
endpoint, so this works identically on a laptop during a hackathon demo or
on a real deployment.

## Run it

```bash
cd server
npm install
npm start
# WHALORA backend listening on http://localhost:8787
```

The frontend talks to this server at `VITE_WHALORA_API_URL` (defaults to
`http://localhost:8787` — see the root `.env.example`). Start this server
before using the "Connect Bot" flow on the Connections page.

## Endpoints

- `GET /api/portfolio?address=0x...` — demo portfolio, tagged with whatever
  address is passed
- `GET /api/whales?query=accumulating` — scored/filtered whale results
- `POST /api/telegram/connect` — `{ token, walletAddress }` → validates the
  token via Telegram's `getMe`, starts polling, returns `{ connected, username }`
- `POST /api/telegram/disconnect` — `{ token }` → stops that bot's polling loop
- `GET /api/telegram/active-count` — how many bots are currently connected

## Security notes

- Tokens are held in memory only, keyed by the token itself — never
  written to disk, never echoed back to any client, never logged.
- Restarting the server disconnects every bot (in-memory only) — each user
  would need to reconnect. For a real deployment, back `BotManager` with
  persistent storage (e.g. a small database) instead of the in-memory
  `Map` used here.

## Known limitations

- `data.mjs` duplicates the demo dataset and whale-scoring formula from
  `../src/data/demoData.ts` and `../src/services/whale.ts`. A production
  build should share one implementation (e.g. a shared package both the
  frontend and this server import) rather than keeping two copies in sync.
- No rate limiting or per-user auth on the connect endpoint — fine for a
  hackathon demo, not for a public deployment.
