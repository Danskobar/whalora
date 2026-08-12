import { Link } from "react-router-dom";
import { TrendingUp, TrendingDown, Repeat, MoonStar, ArrowUpRight } from "lucide-react";
import type { WhaleWallet, Opportunity, AppAlert } from "../types";
import { formatMinsAgo } from "../services/whale";
import { Panel, RiskBadge, SeverityDot } from "./ui";
import Sonar from "./Sonar";

const ACTION_ICON: Record<WhaleWallet["recentAction"], typeof TrendingUp> = {
  Accumulation: TrendingUp,
  Distribution: TrendingDown,
  Rotation: Repeat,
  Dormant: MoonStar,
};

const SIGNAL_STYLE: Record<WhaleWallet["aiSignal"], string> = {
  Interesting: "text-signal-success",
  Notable: "text-signal-info",
  Neutral: "text-graphite",
};

export function WhaleCard({ whale }: { whale: WhaleWallet }) {
  const ActionIcon = ACTION_ICON[whale.recentAction];
  const isLive = whale.lastActiveMinsAgo < 30;
  return (
    <Link to={`/whales/${whale.address}`} className="block">
      <Panel className="animate-rise p-4 transition hover:border-graphite-dim">
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-2 font-mono text-sm text-platinum">
              {isLive && <Sonar tone="success" />}
              {whale.address}
            </div>
            <div className="mt-0.5 text-[11px] text-graphite">{whale.chain}</div>
          </div>
          <span className={`text-[11px] font-mono ${SIGNAL_STYLE[whale.aiSignal]}`}>{whale.aiSignal}</span>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2 text-center">
          <div>
            <div className="text-[10px] uppercase tracking-wide text-graphite">Activity</div>
            <div className="mt-0.5 text-xs font-mono text-silver">{whale.activity}</div>
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-wide text-graphite">Volume</div>
            <div className="mt-0.5 text-xs font-mono text-silver">${formatCompact(whale.volume30dUsd)}</div>
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-wide text-graphite">Signal</div>
            <div className="mt-0.5 text-xs font-mono text-silver">{whale.signalScore}/100</div>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-hairline-soft pt-3 text-[11px]">
          <span className="flex items-center gap-1.5 text-graphite">
            <ActionIcon className="h-3.5 w-3.5" strokeWidth={1.75} />
            {whale.recentAction}
          </span>
          <span className="font-mono text-graphite">{formatMinsAgo(whale.lastActiveMinsAgo)}</span>
        </div>
      </Panel>
    </Link>
  );
}

export function OpportunityCard({ opp }: { opp: Opportunity }) {
  return (
    <Panel className="animate-rise p-4">
      <div className="flex items-start justify-between">
        <div>
          <div className="font-display text-sm font-medium text-platinum">{opp.asset}</div>
          <div className="mt-0.5 text-[11px] text-graphite">
            {opp.protocol} \u00b7 {opp.category}
          </div>
        </div>
        <RiskBadge level={opp.risk} />
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2">
        <Metric label="APY" value={opp.apyPct !== null ? `${opp.apyPct}%` : "\u2014"} />
        <Metric label="TVL" value={opp.tvlUsd !== null ? `$${formatCompact(opp.tvlUsd)}` : "\u2014"} />
        <Metric label="AI Score" value={`${opp.aiScore}/100`} />
      </div>

      {opp.relatedWhaleActivity && (
        <div className="mt-3 rounded-md bg-elevated px-2.5 py-2 text-[11px] text-signal-info">
          {opp.relatedWhaleActivity}
        </div>
      )}
    </Panel>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-[10px] uppercase tracking-wide text-graphite">{label}</div>
      <div className="mt-0.5 font-mono text-xs text-silver">{value}</div>
    </div>
  );
}

export function AlertItem({ alert }: { alert: AppAlert }) {
  return (
    <div className="flex items-start gap-3 border-b border-hairline-soft py-3 last:border-0">
      <div className="mt-1.5">
        <SeverityDot severity={alert.severity} />
      </div>
      <div className="flex-1">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm text-platinum">{alert.title}</span>
          <span className="shrink-0 font-mono text-[10px] text-graphite">{formatMinsAgo(alert.minutesAgo)}</span>
        </div>
        <div className="mt-0.5 text-xs text-graphite">{alert.detail}</div>
      </div>
    </div>
  );
}

export function TxRow({
  action,
  detail,
  amountUsd,
  status,
  hash,
}: {
  action: string;
  detail: string;
  amountUsd: number;
  status: string;
  hash: string | null;
}) {
  return (
    <div className="flex items-center justify-between border-b border-hairline-soft py-3 text-sm last:border-0">
      <div>
        <div className="text-platinum">{action}</div>
        <div className="mt-0.5 text-xs text-graphite">{detail}</div>
      </div>
      <div className="text-right">
        <div className="font-mono text-xs text-silver">${amountUsd.toLocaleString()}</div>
        <div className="mt-0.5 flex items-center justify-end gap-1 font-mono text-[10px] text-graphite">
          {status}
          {hash && <ArrowUpRight className="h-3 w-3" />}
        </div>
      </div>
    </div>
  );
}

export function formatCompact(n: number): string {
  if (n >= 1_000_000_000) return `${(n / 1_000_000_000).toFixed(1)}B`;
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return n.toFixed(0);
}
