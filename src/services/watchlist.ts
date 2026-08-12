import { config } from "./env";

export interface WatchlistEntry {
  id: string;
  address: string;
  label: string | null;
  kind: "wallet" | "polymarket";
  addedAt: number;
}

export interface PolymarketPositionsResult {
  address: string;
  positionCount: number;
  totalValueUsd: number;
  positions: {
    market: string;
    outcome: string | null;
    sizeTokens: number;
    currentValueUsd: number;
    avgPrice: number | null;
    curPrice: number | null;
  }[];
}

export async function listWatchlist(): Promise<WatchlistEntry[]> {
  const res = await fetch(`${config.backend.url}/api/watchlist`);
  if (!res.ok) return [];
  return res.json();
}

export async function addToWatchlist(input: {
  address: string;
  label?: string;
  kind: "wallet" | "polymarket";
}): Promise<{ error?: string } & Partial<WatchlistEntry>> {
  const res = await fetch(`${config.backend.url}/api/watchlist`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  return res.json();
}

export async function removeFromWatchlist(id: string): Promise<void> {
  await fetch(`${config.backend.url}/api/watchlist/${id}`, { method: "DELETE" });
}

export async function getWalletBalance(address: string) {
  const res = await fetch(`${config.backend.url}/api/onchain/portfolio?address=${address}`);
  return res.json();
}

export async function getPolymarketPositions(address: string): Promise<PolymarketPositionsResult | { error: string }> {
  const res = await fetch(`${config.backend.url}/api/polymarket/positions?address=${address}`);
  return res.json();
}
