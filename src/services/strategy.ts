import type { Opportunity, PortfolioSnapshot, RiskLevel, Strategy, StrategyTrade } from "../types";
import { findOpportunities } from "./opportunities";
import { assessRisk } from "./risk";

export interface StrategyParams {
  capitalUsd: number;
  liquidReserveUsd: number;
  riskTolerance: RiskLevel;
  sourceAsset?: string; // e.g. "USDC" when deploying idle stablecoin
}

/** Builds a deployable allocation from ranked opportunities within risk tolerance. */
export async function generateStrategy(
  portfolio: PortfolioSnapshot,
  params: StrategyParams,
): Promise<Strategy> {
  const deployable = Math.max(0, params.capitalUsd - params.liquidReserveUsd);
  const opportunities = await findOpportunities({ maxRisk: params.riskTolerance });
  const picks = opportunities.slice(0, Math.min(3, opportunities.length));

  const trades: StrategyTrade[] = picks.map((o, i) => {
    const weight = picks.length === 1 ? 1 : i === 0 ? 0.5 : 0.5 / (picks.length - 1);
    const amountUsd = Math.round(deployable * weight);
    return {
      step: i + 1,
      action: o.category === "Lending" ? "Deposit" : "Swap",
      fromAsset: params.sourceAsset ?? "USDC",
      toAsset: o.asset,
      amountUsd,
      estFeeUsd: Math.max(0.5, amountUsd * 0.0009),
      network: guessNetwork(o.protocol),
      protocol: o.protocol,
    };
  });

  const expectedYieldPct = weightedAverage(
    picks.map((o) => o.apyPct ?? 0),
    trades.map((t) => t.amountUsd),
  );

  const riskBefore = assessRisk(portfolio).level;
  const riskAfter = estimatePostRisk(riskBefore, params.riskTolerance);

  const confidencePct = Math.round(
    weightedAverage(
      picks.map((o) => o.aiScore),
      trades.map((t) => t.amountUsd),
    ),
  );

  return {
    id: `strat-${Date.now()}`,
    title: buildTitle(picks, params),
    reasoning: buildReasoning(picks, params, deployable),
    capitalUsd: params.capitalUsd,
    liquidReserveUsd: params.liquidReserveUsd,
    deployedUsd: deployable,
    expectedYieldPct: Number(expectedYieldPct.toFixed(2)),
    riskBefore,
    riskAfter,
    confidencePct: Number.isFinite(confidencePct) ? confidencePct : 0,
    trades,
    status: "DRAFT",
  };
}

export interface SimulationResult {
  currentValueUsd: number;
  projectedValueUsd: number;
  projectedGainUsd: number;
  totalFeesUsd: number;
  riskBefore: RiskLevel;
  riskAfter: RiskLevel;
}

export function simulateStrategy(portfolio: PortfolioSnapshot, strategy: Strategy): SimulationResult {
  const totalFeesUsd = Number(strategy.trades.reduce((s, t) => s + t.estFeeUsd, 0).toFixed(2));
  const annualGain = strategy.deployedUsd * (strategy.expectedYieldPct / 100);
  return {
    currentValueUsd: portfolio.totalUsd,
    projectedValueUsd: Number((portfolio.totalUsd + annualGain / 12).toFixed(2)),
    projectedGainUsd: Number((annualGain / 12).toFixed(2)),
    totalFeesUsd,
    riskBefore: strategy.riskBefore,
    riskAfter: strategy.riskAfter,
  };
}

function buildTitle(picks: Opportunity[], params: StrategyParams): string {
  if (picks.length === 0) return "No suitable strategy found";
  return `Deploy $${params.capitalUsd.toLocaleString()} across ${picks.length} ${picks.length === 1 ? "position" : "positions"}`;
}

function buildReasoning(picks: Opportunity[], params: StrategyParams, deployable: number): string {
  if (picks.length === 0) {
    return "No opportunities matched the requested risk tolerance. Try widening the risk tolerance or lowering the minimum yield.";
  }
  const names = picks.map((p) => `${p.asset} on ${p.protocol}`).join(", ");
  return `Keeping $${params.liquidReserveUsd.toLocaleString()} liquid as requested and deploying $${deployable.toLocaleString()} into ${names} — selected for the best AI score within a ${params.riskTolerance.toLowerCase()}-risk tolerance, factoring in liquidity depth and any related whale activity.`;
}

function estimatePostRisk(before: RiskLevel, tolerance: RiskLevel): RiskLevel {
  const order: RiskLevel[] = ["LOW", "MEDIUM", "HIGH"];
  const beforeIdx = order.indexOf(before);
  const toleranceIdx = order.indexOf(tolerance);
  const idx = Math.round((beforeIdx + toleranceIdx) / 2);
  return order[Math.max(0, Math.min(2, idx - 1 >= 0 && toleranceIdx < beforeIdx ? idx - 1 : idx))];
}

function weightedAverage(values: number[], weights: number[]): number {
  const totalWeight = weights.reduce((s, w) => s + w, 0);
  if (totalWeight === 0) return 0;
  return values.reduce((s, v, i) => s + v * weights[i], 0) / totalWeight;
}

function guessNetwork(protocol: string): string {
  if (["GMX", "Camelot"].includes(protocol)) return "Arbitrum";
  if (protocol === "Polymarket") return "Polygon";
  return "Ethereum";
}
