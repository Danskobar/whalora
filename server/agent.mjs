/**
 * The real AI Command Center brain. This is a genuine LLM call, not
 * pattern matching — it requires ANTHROPIC_API_KEY to be set on this
 * server (never in the browser/frontend, since that would expose the key
 * to anyone who opens dev tools).
 *
 * The model gets real, live data (portfolio, whale scan, opportunities)
 * serialized into its context so it reasons over what's actually true
 * right now rather than hallucinating numbers.
 */
import { searchWhalesData } from "./data.mjs";
import { findOpportunitiesData } from "./opportunities.mjs";
import { getRealPortfolio } from "./onchain.mjs";

const MODEL = process.env.ANTHROPIC_MODEL || "claude-sonnet-4-5";

const SYSTEM_PROMPT = `You are the AI Command Center inside WHALORA, an onchain portfolio intelligence and execution app.

You are given the user's real current portfolio, a whale scan, and current opportunities as JSON context below. Answer using ONLY this data — never invent numbers, wallet addresses, or amounts that aren't in the context.

Keep replies short (2-4 sentences), concrete, and in plain text — no markdown headers, no bullet lists unless truly needed. If the user asks you to build a strategy, describe one grounded in the actual opportunities provided, and tell them to review it on the Strategy page before approving anything (you cannot execute transactions yourself — only the Strategy page's KeeperHub flow can, and only after the user approves).

If the context doesn't contain something needed to answer (e.g. portfolio is empty because no wallet is connected), say so plainly instead of guessing.`;

export async function isConfigured() {
  return Boolean(process.env.ANTHROPIC_API_KEY);
}

export async function chat({ message, walletAddress }) {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    throw new Error(
      "ANTHROPIC_API_KEY is not set on the server. Add it to server/.env to enable the real AI agent.",
    );
  }

  const portfolio = walletAddress ? await getRealPortfolio(walletAddress).catch((err) => ({ error: err.message })) : null;
  const whales = searchWhalesData("");
  const opportunities = findOpportunitiesData();

  const context = {
    walletConnected: Boolean(walletAddress),
    portfolio, // real onchain data, or null if no wallet is connected, or { error } if a chain read failed
    whaleScan: whales.slice(0, 5),
    opportunities: opportunities.slice(0, 5),
  };

  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: 400,
      system: SYSTEM_PROMPT,
      messages: [
        {
          role: "user",
          content: `Context:\n${JSON.stringify(context, null, 2)}\n\nUser message: ${message}`,
        },
      ],
    }),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`Anthropic API error ${res.status}: ${body.slice(0, 300)}`);
  }

  const data = await res.json();
  const text = data.content?.find((b) => b.type === "text")?.text ?? "";
  return text || "I couldn't generate a response for that.";
}
