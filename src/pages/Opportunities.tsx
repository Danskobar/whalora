import { useEffect, useState } from "react";
import type { Opportunity } from "../types";
import { findOpportunities, type OpportunityFilters } from "../services/opportunities";
import { OpportunityCard } from "../components/cards";
import { EmptyState, LoadingState } from "../components/ui";

const CATEGORIES: Opportunity["category"][] = ["Yield", "Lending", "Liquidity", "Swap", "Prediction Market", "RWA"];
const RISK_LEVELS: Array<"LOW" | "MEDIUM" | "HIGH"> = ["LOW", "MEDIUM", "HIGH"];

export default function Opportunities() {
  const [filters, setFilters] = useState<OpportunityFilters>({});
  const [opps, setOpps] = useState<Opportunity[] | null>(null);

  useEffect(() => {
    setOpps(null);
    findOpportunities(filters).then(setOpps);
  }, [filters]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold">Opportunities</h1>
        <p className="mt-1 text-sm text-graphite">AI-scanned yield, lending, liquidity, and prediction markets.</p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <input
          value={filters.search ?? ""}
          onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value || undefined }))}
          placeholder="Search asset or protocol\u2026"
          className="rounded-lg border border-hairline bg-panel px-3 py-2 text-sm text-platinum placeholder:text-graphite focus:outline-none"
        />
        <select
          value={filters.category ?? ""}
          onChange={(e) => setFilters((f) => ({ ...f, category: (e.target.value || undefined) as Opportunity["category"] | undefined }))}
          className="rounded-lg border border-hairline bg-panel px-3 py-2 text-sm text-platinum focus:outline-none"
        >
          <option value="">All categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <select
          value={filters.maxRisk ?? ""}
          onChange={(e) => setFilters((f) => ({ ...f, maxRisk: (e.target.value || undefined) as "LOW" | "MEDIUM" | "HIGH" | undefined }))}
          className="rounded-lg border border-hairline bg-panel px-3 py-2 text-sm text-platinum focus:outline-none"
        >
          <option value="">Max risk</option>
          {RISK_LEVELS.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
      </div>

      {opps === null ? (
        <LoadingState label="Scanning protocols" />
      ) : opps.length === 0 ? (
        <EmptyState title="No opportunities matched" hint="Try widening your risk or category filters." />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {opps.map((o) => (
            <OpportunityCard key={o.id} opp={o} />
          ))}
        </div>
      )}
    </div>
  );
}
