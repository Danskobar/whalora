import { config } from "./env";

/**
 * This is a thin client for the real agent running in server/agent.mjs —
 * a genuine Anthropic API call with live portfolio/whale/opportunity data
 * as context. There is no local keyword-matching fallback here on purpose:
 * if the backend isn't configured with ANTHROPIC_API_KEY, chat() returns
 * that fact plainly rather than faking intelligence with pattern matching.
 */

export interface AgentReply {
  message: string;
}

export interface AgentStatus {
  configured: boolean;
  reachable: boolean;
}

export async function getAgentStatus(): Promise<AgentStatus> {
  try {
    const res = await fetch(`${config.backend.url}/api/agent/status`);
    const data = await res.json();
    return { configured: Boolean(data.configured), reachable: true };
  } catch {
    return { configured: false, reachable: false };
  }
}

export async function chat(message: string, walletAddress: string | null): Promise<AgentReply> {
  try {
    const res = await fetch(`${config.backend.url}/api/agent/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message, walletAddress }),
    });
    const data = await res.json();
    if (!res.ok) {
      return { message: data.error ?? "The agent couldn't answer that." };
    }
    return { message: data.message };
  } catch {
    return {
      message: `Couldn't reach the WHALORA backend at ${config.backend.url}. Run "npm start" inside /server, and make sure ANTHROPIC_API_KEY is set there.`,
    };
  }
}
