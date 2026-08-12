import type { PortfolioSnapshot, RiskLevel } from "../types";

export interface RiskAssessment {
  level: RiskLevel;
  concentrationPct: number;
  concentrationAsset: string;
  volatilityScore: number;
  recommendation: string | null;
  changed: boolean;
}

/** All numbers here are actually derived from the portfolio's own positions. */
export function assessRisk(portfolio: PortfolioSnapshot): RiskAssessment {
  const top = [...portfolio.positions].sort((a, b) => b.allocationPct - a.allocationPct)[0];
  const concentrationPct = top?.allocationPct ?? 0;

  const volatilityScore = Math.round(
    portfolio.positions.reduce((sum, p) => sum + Math.abs(p.pnlPct24h) * (p.allocationPct / 100), 0) * 10,
  );

  let level: RiskLevel = "LOW";
  if (concentrationPct >= 45 || volatilityScore >= 25) level = "HIGH";
  else if (concentrationPct >= 30 || volatilityScore >= 12) level = "MEDIUM";

  const recommendation =
    level === "HIGH"
      ? `Reduce ${top.symbol} exposure — it makes up ${concentrationPct.toFixed(1)}% of the portfolio.`
      : level === "MEDIUM"
        ? `Watch ${top.symbol} concentration; consider trimming if it grows further.`
        : null;

  return {
    level,
    concentrationPct,
    concentrationAsset: top?.symbol ?? "-",
    volatilityScore,
    recommendation,
    changed: level !== portfolio.risk,
  };
}
