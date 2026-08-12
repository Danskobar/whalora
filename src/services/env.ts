/**
 * Central place that decides whether each integration runs in REAL or DEMO mode.
 * REAL mode activates automatically once the corresponding env var is present —
 * no code changes needed elsewhere. Until then every service below returns
 * clearly-labeled demo data instead of pretending to be live.
 */

const env = import.meta.env;

export const config = {
  keeperHub: {
    apiUrl: env.VITE_KEEPERHUB_API_URL as string | undefined,
    apiKey: env.VITE_KEEPERHUB_API_KEY as string | undefined,
    get isConfigured() {
      return Boolean(this.apiUrl && this.apiKey);
    },
  },
  ai: {
    provider: (env.VITE_AI_PROVIDER as string | undefined) ?? "anthropic",
    apiKey: env.VITE_AI_API_KEY as string | undefined,
    get isConfigured() {
      return Boolean(this.apiKey);
    },
  },
  telegram: {
    botToken: env.VITE_TELEGRAM_BOT_TOKEN as string | undefined,
    get isConfigured() {
      return Boolean(this.botToken);
    },
  },
  walletConnect: {
    projectId: env.VITE_WALLETCONNECT_PROJECT_ID as string | undefined,
  },
  backend: {
    url: (env.VITE_WHALORA_API_URL as string | undefined) ?? "http://localhost:8787",
  },
};

export type Mode = "REAL" | "DEMO";

export function modeFor(configured: boolean): Mode {
  return configured ? "REAL" : "DEMO";
}
