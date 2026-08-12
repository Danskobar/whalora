import { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { Star, ArrowLeft } from "lucide-react";
import type { WhaleWallet } from "../types";
import { getWhale, explainWhale, formatMinsAgo } from "../services/whale";
import { notificationStore } from "../services/notifications";
import { Panel, LoadingState, EmptyState, PrimaryButton, SecondaryButton } from "../components/ui";
import { formatCompact } from "../components/cards";

export default function WhaleProfile() {
  const { address } = useParams<{ address: string }>();
  const navigate = useNavigate();
  const [whale, setWhale] = useState<WhaleWallet | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [followed, setFollowed] = useState(false);
  const [copyOpen, setCopyOpen] = useState(false);

  useEffect(() => {
    if (!address) return;
    getWhale(address).then((w) => {
      if (!w) return setNotFound(true);
      setWhale(w);
      setFollowed(w.followed);
    });
  }, [address]);

  if (notFound) return <EmptyState title="Wallet not found" hint="It may not be in the tracked whale set yet." />;
  if (!whale) return <LoadingState label="Loading wallet profile" />;

  function toggleFollow() {
    if (!whale) return;
    const next = !followed;
    setFollowed(next);
    if (next) {
      notificationStore.push({
        id: `follow-${Date.now()}`,
        type: "WHALE",
        title: "Now following wallet",
        detail: `You'll get alerts when ${whale.address} moves.`,
        minutesAgo: 0,
        severity: "info",
      });
    }
  }

  return (
    <div className="max-w-3xl space-y-6">
      <Link to="/whales" className="flex items-center gap-1.5 text-xs text-graphite hover:text-silver">
        <ArrowLeft className="h-3.5 w-3.5" /> Whale Scout
      </Link>

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="font-mono text-lg text-platinum">{whale.address}</div>
          <div className="mt-0.5 text-xs text-graphite">
            {whale.chain} \u00b7 Last active {formatMinsAgo(whale.lastActiveMinsAgo)}
          </div>
        </div>
        <div className="flex gap-2">
          <SecondaryButton onClick={toggleFollow}>
            <span className="flex items-center gap-1.5">
              <Star className={`h-3.5 w-3.5 ${followed ? "fill-signal-warning text-signal-warning" : ""}`} />
              {followed ? "Following" : "Follow"}
            </span>
          </SecondaryButton>
          <PrimaryButton onClick={() => setCopyOpen(true)}>Build Copy Strategy</PrimaryButton>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Metric label="Activity" value={whale.activity} />
        <Metric label="30d Volume" value={`$${formatCompact(whale.volume30dUsd)}`} />
        <Metric label="Signal Score" value={`${whale.signalScore}/100`} />
        <Metric label="Est. Portfolio" value={whale.estPortfolioUsd ? `$${formatCompact(whale.estPortfolioUsd)}` : "\u2014"} />
      </div>

      <Panel className="p-4">
        <div className="text-[11px] uppercase tracking-wider text-graphite">AI Analysis \u2014 Why is this wallet interesting?</div>
        <p className="mt-2 text-sm leading-relaxed text-silver">{explainWhale(whale)}</p>
        <div className="mt-4">
          <div className="text-[11px] uppercase tracking-wider text-graphite">Contributing signals</div>
          <div className="mt-2 space-y-1.5">
            {whale.signals.map((s) => (
              <div key={s.label} className="flex items-center gap-2">
                <span className="w-40 shrink-0 text-xs text-graphite">{s.label}</span>
                <div className="h-1.5 flex-1 rounded-full bg-elevated">
                  <div className="h-1.5 rounded-full bg-silver" style={{ width: `${s.weight * 100}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </Panel>

      <Panel className="p-4">
        <div className="text-[11px] uppercase tracking-wider text-graphite">Asset allocation</div>
        <div className="mt-2 flex gap-2">
          {whale.assets.map((a) => (
            <span key={a.symbol} className="rounded-md bg-elevated px-2.5 py-1 text-xs font-mono text-silver">
              {a.symbol} {a.pct}%
            </span>
          ))}
        </div>
      </Panel>

      <Panel className="p-4">
        <div className="text-[11px] uppercase tracking-wider text-graphite">Recent transactions</div>
        <div className="mt-1">
          {whale.recentTx.map((tx) => (
            <div key={tx.hash} className="flex items-center justify-between border-b border-hairline-soft py-2.5 text-sm last:border-0">
              <div>
                <span className="text-platinum">{tx.action}</span>{" "}
                <span className="text-graphite">{tx.asset}</span>
                <div className="text-xs text-graphite">{tx.protocol}</div>
              </div>
              <div className="text-right">
                <div className="font-mono text-xs text-silver">${tx.amountUsd.toLocaleString()}</div>
                <div className="font-mono text-[10px] text-graphite">{formatMinsAgo(tx.minutesAgo)}</div>
              </div>
            </div>
          ))}
        </div>
      </Panel>

      {copyOpen && <CopyStrategyPanel whale={whale} onClose={() => setCopyOpen(false)} onSimulate={() => navigate("/strategy")} />}
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <Panel className="p-3.5 text-center">
      <div className="text-[10px] uppercase tracking-wide text-graphite">{label}</div>
      <div className="mt-1 font-mono text-sm text-platinum">{value}</div>
    </Panel>
  );
}

function CopyStrategyPanel({
  whale,
  onClose,
  onSimulate,
}: {
  whale: WhaleWallet;
  onClose: () => void;
  onSimulate: () => void;
}) {
  const lastMove = whale.recentTx[0];
  const maxAllocation = 500;
  const proposed = Math.round(maxAllocation * (whale.signalScore / 100));
  const risk: "LOW" | "MEDIUM" | "HIGH" = whale.signalScore >= 75 ? "MEDIUM" : "LOW";
  const confidence = whale.signalScore;

  return (
    <Panel className="animate-rise p-4">
      <div className="flex items-center justify-between">
        <div className="text-[11px] uppercase tracking-wider text-graphite">Whale Activity</div>
        <button onClick={onClose} className="text-xs text-graphite hover:text-silver">
          Close
        </button>
      </div>
      {lastMove && (
        <p className="mt-2 text-sm text-silver">
          Wallet entered <span className="font-mono text-platinum">${lastMove.amountUsd.toLocaleString()}</span> in{" "}
          {lastMove.asset} via {lastMove.protocol}.
        </p>
      )}
      <p className="mt-2 text-sm text-graphite">Should you follow this move? WHALORA evaluated your portfolio, risk profile, this wallet's behavior, position size, liquidity, and estimated execution cost.</p>

      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Metric label="Max allocation" value={`$${maxAllocation}`} />
        <Metric label="Proposed" value={`$${proposed}`} />
        <Metric label="Risk" value={risk} />
        <Metric label="Confidence" value={`${confidence}%`} />
      </div>

      <div className="mt-4 flex gap-2">
        <PrimaryButton onClick={onSimulate}>Simulate</PrimaryButton>
        <SecondaryButton onClick={onClose}>Cancel</SecondaryButton>
      </div>
      <p className="mt-3 text-[11px] text-graphite">
        Nothing executes automatically \u2014 copy trading only runs if you explicitly enable an automation mode.
      </p>
    </Panel>
  );
}
