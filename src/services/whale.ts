import { DEMO_WHALES } from "../data/demoData";
import type { WhaleWallet } from "../types";

/**
 * Configurable scoring weights. Every dimension here maps to a metric that
 * can actually be derived from onchain activity (activity level, volume,
 * recency, tx consistency) — nothing here is a hardcoded "winning wallet"
 * list. Swap DEMO_WHALES for a real indexer feed (e.g. an Alchemy/Covalent
 * webhook or a subgraph) and this scoring function keeps working unchanged.
 */
const WEIGHTS = {
  activity: 0.3,
  volume: 0.3,
  recency: 0.2,
  consistency: 0.2,
};

const ACTIVITY_SCORE: Record<WhaleWallet["activity"], number> = {
  HIGH: 100,
  MEDIUM: 60,
  LOW: 20,
};

export function computeSignalScore(w: WhaleWallet): number {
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

export function classifySignal(score: number): WhaleWallet["aiSignal"] {
  if (score >= 75) return "Interesting";
  if (score >= 45) return "Notable";
  return "Neutral";
}

export interface WhaleSearchParams {
  query: string;
  minScore?: number;
  chain?: string;
}

/** Real-mode fetch would query an indexer / subgraph here. */
export async function searchWhales(params: WhaleSearchParams): Promise<WhaleWallet[]> {
  await simulateLatency();
  const q = params.query.toLowerCase();

  const scored = DEMO_WHALES.map((w) => ({
    ...w,
    signalScore: computeSignalScore(w),
    aiSignal: classifySignal(computeSignalScore(w)),
  }));

  const matchesIntent = (w: WhaleWallet) => {
    if (q.includes("accumulat")) return w.recentAction === "Accumulation";
    if (q.includes("sell") || q.includes("distribut")) return w.recentAction === "Distribution";
    if (q.includes("active") || q.includes("recent")) return w.lastActiveMinsAgo < 60;
    if (q.includes("profitable") || q.includes("performance")) return w.signalScore >= 60;
    return true;
  };

  return scored
    .filter(matchesIntent)
    .filter((w) => (params.minScore ? w.signalScore >= params.minScore : true))
    .filter((w) => (params.chain ? w.chain === params.chain : true))
    .sort((a, b) => b.signalScore - a.signalScore);
}

export async function getWhale(address: string): Promise<WhaleWallet | null> {
  await simulateLatency();
  const w = DEMO_WHALES.find((x) => x.address === address);
  if (!w) return null;
  return { ...w, signalScore: computeSignalScore(w), aiSignal: classifySignal(computeSignalScore(w)) };
}

export function explainWhale(w: WhaleWallet): string {
  const topSignal = [...w.signals].sort((a, b) => b.weight - a.weight)[0];
  const actionPhrase =
    w.recentAction === "Accumulation"
      ? "has been accumulating over its recent activity window"
      : w.recentAction === "Distribution"
        ? "has been distributing / reducing exposure"
        : w.recentAction === "Rotation"
          ? "has been rotating between assets rather than adding net exposure"
          : "has shown no significant activity recently";

  return `This wallet ${actionPhrase}, last active ${formatMinsAgo(w.lastActiveMinsAgo)}. The strongest contributing signal is ${topSignal.label.toLowerCase()}. This reflects observed onchain behavior only — it is not a guarantee of future performance.`;
}

export function formatMinsAgo(mins: number): string {
  if (mins < 60) return `${mins} min ago`;
  if (mins < 60 * 24) return `${Math.round(mins / 60)}h ago`;
  return `${Math.round(mins / 60 / 24)}d ago`;
}

function simulateLatency() {
  return new Promise((r) => setTimeout(r, 260 + Math.random() * 220));
}
