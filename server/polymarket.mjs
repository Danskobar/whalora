/**
 * Polymarket's Data API (data-api.polymarket.com) is public and read-only —
 * no API key or auth required for positions/activity by address. This is
 * genuine onchain/protocol data, not simulated.
 */

const DATA_API = "https://data-api.polymarket.com";

export async function getPolymarketPositions(address) {
  const res = await fetch(`${DATA_API}/positions?user=${address}`);
  if (!res.ok) throw new Error(`Polymarket API error ${res.status}`);
  const positions = await res.json();

  const totalUsd = positions.reduce((sum, p) => sum + (Number(p.currentValue) || 0), 0);

  return {
    address,
    positionCount: positions.length,
    totalValueUsd: Number(totalUsd.toFixed(2)),
    positions: positions.map((p) => ({
      market: p.title ?? p.market ?? "Unknown market",
      outcome: p.outcome ?? null,
      sizeTokens: Number(p.size) || 0,
      currentValueUsd: Number(p.currentValue) || 0,
      avgPrice: Number(p.avgPrice) || null,
      curPrice: Number(p.curPrice) || null,
    })),
  };
}

export async function getPolymarketActivity(address, limit = 10) {
  const res = await fetch(`${DATA_API}/activity?user=${address}&limit=${limit}`);
  if (!res.ok) throw new Error(`Polymarket API error ${res.status}`);
  const activity = await res.json();

  return activity.map((a) => ({
    type: a.type,
    market: a.title ?? a.market ?? "Unknown market",
    side: a.side ?? null,
    usdcSize: Number(a.usdcSize) || 0,
    timestamp: a.timestamp,
  }));
}
