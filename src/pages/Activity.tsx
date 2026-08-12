import { useEffect, useState } from "react";
import type { AppAlert, AlertType } from "../types";
import { notificationStore } from "../services/notifications";
import { Panel, EmptyState } from "../components/ui";
import { AlertItem } from "../components/cards";

const TYPES: AlertType[] = ["WHALE", "RISK", "OPPORTUNITY", "TRANSACTION", "PORTFOLIO"];

export default function Activity() {
  const [alerts, setAlerts] = useState<AppAlert[]>(notificationStore.getAll());
  const [filter, setFilter] = useState<AlertType | null>(null);

  useEffect(() => notificationStore.subscribe(setAlerts), []);

  const filtered = filter ? alerts.filter((a) => a.type === filter) : alerts;

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold">Activity</h1>
        <p className="mt-1 text-sm text-graphite">Whale alerts, risk changes, opportunities, and executions.</p>
      </div>

      <div className="flex flex-wrap gap-2">
        <FilterChip label="All" active={filter === null} onClick={() => setFilter(null)} />
        {TYPES.map((t) => (
          <FilterChip key={t} label={t} active={filter === t} onClick={() => setFilter(t)} />
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState title="No activity yet" hint="Alerts will appear here as whales move and strategies execute." />
      ) : (
        <Panel className="p-2">
          {filtered.map((a) => (
            <div key={a.id} className="px-2">
              <AlertItem alert={a} />
            </div>
          ))}
        </Panel>
      )}
    </div>
  );
}

function FilterChip({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={`rounded-full border px-3 py-1.5 text-xs transition ${
        active
          ? "border-graphite-dim bg-elevated text-platinum"
          : "border-hairline-soft text-graphite hover:text-silver"
      }`}
    >
      {label}
    </button>
  );
}
