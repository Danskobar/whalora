/**
 * Mirrors src/data/demoData.ts and the scoring logic in src/services/whale.ts.
 * Duplicated here (rather than imported) because the frontend module uses
 * Vite/TS-specific resolution the plain Node server doesn't share. For a
 * production build, both should pull from one shared package — see
 * README "Known limitations."
 */

export const DEMO_PORTFOLIO = {
  address: "0x71C7...9a3F",
  totalUsd: 12480.32,
  pnlUsd24h: 214.18,
  pnlPct24h: 1.75,
  risk: "MEDIUM",
  liquidity: "HIGH",
  yieldPct: 6.8,
  mode: "DEMO",
  positions: [
    { symbol: "ETH", name: "Ethereum", balance: 2.41, usdValue: 6180.4, allocationPct: 49.5, pnlPct24h: 2.1, chain: "Ethereum" },
    { symbol: "USDC", name: "USD Coin", balance: 3120, usdValue: 3120, allocationPct: 25.0, pnlPct24h: 0.0, chain: "Base" },
    { symbol: "ARB", name: "Arbitrum", balance: 1840, usdValue: 1472.0, allocationPct: 11.8, pnlPct24h: -3.2, chain: "Arbitrum" },
    { symbol: "wBTC", name: "Wrapped Bitcoin", balance: 0.014, usdValue: 921.6, allocationPct: 7.4, pnlPct24h: 1.4, chain: "Ethereum" },
    { symbol: "LINK", name: "Chainlink", balance: 312, usdValue: 486.7, allocationPct: 3.9, pnlPct24h: 4.8, chain: "Ethereum" },
    { symbol: "OP", name: "Optimism", balance: 210, usdValue: 299.6, allocationPct: 2.4, pnlPct24h: -1.1, chain: "Optimism" },
  ],
};

export const DEMO_WHALES = [
  {
    address: "0x82f1...91Fa",
    chain: "Ethereum",
    activity: "HIGH",
    volume30dUsd: 4_200_000,
    recentAction: "Accumulation",
    lastActiveMinsAgo: 12,
    recentTx: [{ hash: "0x9fa2...1c4d" }, { hash: "0x7bb1...02ee" }, { hash: "0x4a90...ff31" }],
  },
  {
    address: "0x3dE4...77Bc",
    chain: "Arbitrum",
    activity: "MEDIUM",
    volume30dUsd: 1_650_000,
    recentAction: "Rotation",
    lastActiveMinsAgo: 48,
    recentTx: [{ hash: "0x1c88...9d20" }, { hash: "0x66ab...4412" }],
  },
  {
    address: "0xB19a...0eD2",
    chain: "Ethereum",
    activity: "HIGH",
    volume30dUsd: 8_900_000,
    recentAction: "Distribution",
    lastActiveMinsAgo: 6,
    recentTx: [{ hash: "0xaa02...b810" }, { hash: "0xcd44...119a" }],
  },
  {
    address: "0x5f0c...2Ab9",
    chain: "Base",
    activity: "LOW",
    volume30dUsd: 210_000,
    recentAction: "Dormant",
    lastActiveMinsAgo: 5200,
    recentTx: [{ hash: "0x0021...aef3" }],
  },
];

const WEIGHTS = { activity: 0.3, volume: 0.3, recency: 0.2, consistency: 0.2 };
const ACTIVITY_SCORE = { HIGH: 100, MEDIUM: 60, LOW: 20 };

export function computeSignalScore(w) {
  const activityScore = ACTIVITY_SCORE[w.activity];
  const volumeScore = Math.min(100, (w.volume30dUsd / 5_000_000) * 100);
  const recencyScore = Math.max(0, 100 - w.lastActiveMinsAgo / 20);
  const consistencyScore = Math.min(100, w.recentTx.length * 28);
  const score =
    activityScore * WEIGHTS.activity +
    volumeScore * WEIGHTS.volume +
    recencyScore * WEIGHTS.recency +
    consistencyScore * WEIGHTS.consistency;
  return Math.round(Math.min(100, Math.max(0, score)));
}

export function classifySignal(score) {
  if (score >= 75) return "Interesting";
  if (score >= 45) return "Notable";
  return "Neutral";
}

export function getPortfolio(address) {
  return { ...DEMO_PORTFOLIO, address: address || DEMO_PORTFOLIO.address };
}

export function searchWhalesData(query) {
  const q = (query || "").toLowerCase();
  const scored = DEMO_WHALES.map((w) => {
    const signalScore = computeSignalScore(w);
    return { ...w, signalScore, aiSignal: classifySignal(signalScore) };
  });

  const matches = (w) => {
    if (q.includes("accumulat")) return w.recentAction === "Accumulation";
    if (q.includes("sell") || q.includes("distribut")) return w.recentAction === "Distribution";
    if (q.includes("active") || q.includes("recent")) return w.lastActiveMinsAgo < 60;
    if (q.includes("profitable") || q.includes("performance")) return w.signalScore >= 60;
    return true;
  };

  return scored.filter(matches).sort((a, b) => b.signalScore - a.signalScore);
}
