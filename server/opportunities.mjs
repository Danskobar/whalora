const OPPORTUNITIES = [
  { id: "op-1", asset: "USDC", protocol: "Aave V3", category: "Lending", apyPct: 5.4, tvlUsd: 812_000_000, liquidity: "HIGH", risk: "LOW", aiScore: 78, relatedWhaleActivity: "2 tracked whales deposited USDC here in the last 6h" },
  { id: "op-2", asset: "ETH/USDC", protocol: "Uniswap V3", category: "Liquidity", apyPct: 11.2, tvlUsd: 340_000_000, liquidity: "HIGH", risk: "MEDIUM", aiScore: 82, relatedWhaleActivity: "Whale 0x82f1...91Fa accumulating ETH nearby this range" },
  { id: "op-3", asset: "ARB", protocol: "GMX", category: "Yield", apyPct: 14.8, tvlUsd: 96_000_000, liquidity: "MEDIUM", risk: "MEDIUM", aiScore: 61, relatedWhaleActivity: null },
  { id: "op-4", asset: "Election markets", protocol: "Polymarket", category: "Prediction Market", apyPct: null, tvlUsd: null, liquidity: "MEDIUM", risk: "HIGH", aiScore: 54, relatedWhaleActivity: null },
  { id: "op-5", asset: "wBTC", protocol: "Compound V3", category: "Lending", apyPct: 2.9, tvlUsd: 410_000_000, liquidity: "HIGH", risk: "LOW", aiScore: 58, relatedWhaleActivity: null },
];

export function findOpportunitiesData() {
  return [...OPPORTUNITIES].sort((a, b) => b.aiScore - a.aiScore);
}
