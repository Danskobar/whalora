import { config } from "./env";
import type { PortfolioSnapshot, WhaleWallet, AppAlert } from "../types";

/**
 * Telegram is a full extension of the agent, not just a notification pipe
 * (spec section 19). Running a real long-polling bot requires a persistent
 * Node process — it can't live inside this static frontend — so the actual
 * runnable bot lives in /telegram-bot at the project root and imports these
 * same formatting functions to stay in sync with the web app. This module
 * is what both surfaces share.
 */

export const isTelegramConfigured = config.telegram.isConfigured;

export function formatPortfolioMessage(p: PortfolioSnapshot): string {
  return [
    "Portfolio:",
    `$${p.totalUsd.toLocaleString()}`,
    "",
    `P&L: ${p.pnlUsd24h >= 0 ? "+" : ""}$${p.pnlUsd24h.toLocaleString()}`,
    `Risk: ${p.risk}`,
    `Positions: ${p.positions.length}`,
  ].join("\n");
}

export function formatWhaleAlert(w: WhaleWallet): string {
  return [
    "\uD83D\uDC0B WHALE ALERT",
    "",
    `Wallet: ${w.address}`,
    `Action: ${w.recentAction}`,
    `Volume (30d): $${w.volume30dUsd.toLocaleString()}`,
    `Signal: ${w.aiSignal} (${w.signalScore}/100)`,
  ].join("\n");
}

export function formatGenericAlert(a: AppAlert): string {
  const icon = { WHALE: "\uD83D\uDC0B", RISK: "\u26A0\uFE0F", OPPORTUNITY: "\uD83D\uDCA1", TRANSACTION: "\u2705", PORTFOLIO: "\uD83D\uDCCA" }[a.type];
  return `${icon} ${a.title}\n\n${a.detail}`;
}
