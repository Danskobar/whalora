import { config } from "./env";

/**
 * Talks to the WHALORA backend (server/) so any user can connect their own
 * Telegram bot token — not a single shared bot the developer runs. The
 * token is sent once to register the bot and is never stored in the
 * browser or echoed back.
 */

export interface ConnectResult {
  connected: boolean;
  username?: string;
  error?: string;
}

export async function connectTelegramBot(token: string, walletAddress: string | null): Promise<ConnectResult> {
  try {
    const res = await fetch(`${config.backend.url}/api/telegram/connect`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, walletAddress }),
    });
    return await res.json();
  } catch {
    return {
      connected: false,
      error: `Couldn't reach the WHALORA backend at ${config.backend.url}. Run "npm start" inside /server first.`,
    };
  }
}

export async function disconnectTelegramBot(token: string): Promise<void> {
  try {
    await fetch(`${config.backend.url}/api/telegram/disconnect`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    });
  } catch {
    // best-effort — the bot manager also drops it once the frontend forgets the token
  }
}
