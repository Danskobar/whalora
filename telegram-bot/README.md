# Telegram bot — single-operator alternative

This folder holds `bot.mjs`, a simple standalone long-polling bot for a
single operator running one shared bot for everyone.

**For the hackathon submission, this is not the primary path.** WHALORA's
main Telegram feature is bring-your-own-bot, multi-tenant, and lives in
`/server` — any user pastes their own token into the Connections page in
the app and gets their own personalized bot. See `/server/README.md`.

Use this script only if you specifically want one bot shared by every user
of a deployment, run by you as the operator:

```bash
cd telegram-bot
TELEGRAM_BOT_TOKEN=your_token_here WHALORA_API_URL=http://localhost:8787 node bot.mjs
```
