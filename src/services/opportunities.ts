import { DEMO_OPPORTUNITIES } from "../data/demoData";
import type { Opportunity } from "../types";

export interface OpportunityFilters {
  category?: Opportunity["category"];
  maxRisk?: "LOW" | "MEDIUM" | "HIGH";
  minApy?: number;
  search?: string;
}

const RISK_RANK: Record<string, number> = { LOW: 0, MEDIUM: 1, HIGH: 2 };

export async function findOpportunities(filters: OpportunityFilters = {}): Promise<Opportunity[]> {
  await simulateLatency();
  return DEMO_OPPORTUNITIES.filter((o) => {
    if (filters.category && o.category !== filters.category) return false;
    if (filters.maxRisk && RISK_RANK[o.risk] > RISK_RANK[filters.maxRisk]) return false;
    if (filters.minApy && (o.apyPct ?? 0) < filters.minApy) return false;
    if (filters.search) {
      const s = filters.search.toLowerCase();
      if (!o.asset.toLowerCase().includes(s) && !o.protocol.toLowerCase().includes(s)) return false;
    }
    return true;
  }).sort((a, b) => b.aiScore - a.aiScore);
}

function simulateLatency() {
  return new Promise((r) => setTimeout(r, 180 + Math.random() * 180));
}
