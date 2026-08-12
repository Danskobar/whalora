import { config } from "./env";
import type { PortfolioSnapshot } from "../types";

/**
 * Loads a REAL portfolio for a connected address — native + ERC-20
 * balances read live from public RPCs, priced via CoinGecko. There is no
 * fallback to demo numbers here when a wallet is connected: if the
 * backend can't be reached or a chain read fails, that's surfaced
 * honestly (via `failedChains` / a thrown error) rather than silently
 * substituted with the old hardcoded $12,480 demo portfolio.
 */
export async function loadRealPortfolio(address: string): Promise<PortfolioSnapshot> {
  const res = await fetch(`${config.backend.url}/api/onchain/portfolio?address=${address}`);
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error ?? "Couldn't load portfolio.");
  }
  return data as PortfolioSnapshot;
}

export function shorten(addr: string): string {
  if (addr.length < 12) return addr;
  return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
}
