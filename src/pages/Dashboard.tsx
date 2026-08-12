import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import type { WhaleWallet, Opportunity } from "../types";
import { searchWhales } from "../services/whale";
import { findOpportunities } from "../services/opportunities";
import { assessRisk } from "../services/risk";
import { notificationStore } from "../services/notifications";
import { usePortfolio } from "../hooks/usePortfolio";
import { Panel, StatCard, RiskBadge, ModeTag, LoadingState, ConnectWalletPrompt, ErrorState } from "../components/ui";
import { WhaleCard, OpportunityCard, AlertItem } from "../components/cards";

export default function Dashboard() {
  const { portfolio, status, error } = usePortfolio();
  const [whales, setWhales] = useState<WhaleWallet[]>([]);
  const [opps, setOpps] = useState<Opportunity[]>([]);
  const alerts = notificationStore.getAll().slice(0, 4);

  useEffect(() => {
    searchWhales({ query: "" }).then((w) => setWhales(w.slice(0, 2)));
    findOpportunities().then((o) => setOpps(o.slice(0, 2)));
  }, []);

  const risk = portfolio ? assessRisk(portfolio) : null;

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-3 md:flex-row md:items-end">
        <div>
          <div className="text-[11px] uppercase tracking-widest text-graphite">WHALORA</div>
          <h1 className="mt-1 font-display text-2xl font-semibold text-platinum md:text-3xl">
            AI Onchain Intelligence
          </h1>
        </div>
        {portfolio && <ModeTag mode={portfolio.mode} />}
      </div>

      <section>
        <SectionTitle title="Portfolio" to="/portfolio" />
        {status === "no-wallet" && <ConnectWalletPrompt />}
        {status === "loading" && <LoadingState label="Reading live balances from your wallet" />}
        {status === "error" && <ErrorState message={error ?? "Couldn't load your portfolio."} />}
        {status === "ready" && portfolio && risk && (
          <>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              <StatCard
                label="Total"
                value={`$${portfolio.totalUsd.toLocaleString()}`}
                sub={portfolio.positions.length === 0 ? "No balances found" : undefined}
              />
              <StatCard label="Positions" value={String(portfolio.positions.length)} />
              <StatCard
                label="Risk"
                value={risk.level}
                subTone={risk.level === "HIGH" ? "negative" : risk.level === "MEDIUM" ? "neutral" : "positive"}
              />
              <StatCard label="Yield" value={`${portfolio.yieldPct}%`} sub="Requires DeFi position data" />
            </div>
            {portfolio.failedChains && portfolio.failedChains.length > 0 && (
              <div className="mt-2 text-[11px] text-signal-warning">
                Couldn't reach: {portfolio.failedChains.join(", ")}. Balances on those chains aren't reflected above.
              </div>
            )}
          </>
        )}
      </section>

      <section>
        <SectionTitle title="Live Intelligence \u2014 Whale Activity" to="/whales" />
        {whales.length === 0 ? (
          <LoadingState />
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {whales.map((w) => (
              <WhaleCard key={w.address} whale={w} />
            ))}
          </div>
        )}
      </section>

      <section>
        <SectionTitle title="Opportunities" to="/opportunities" />
        {opps.length === 0 ? (
          <LoadingState />
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {opps.map((o) => (
              <OpportunityCard key={o.id} opp={o} />
            ))}
          </div>
        )}
      </section>

      <div className="grid gap-3 md:grid-cols-2">
        <section>
          <SectionTitle title="Recent Onchain Activity" to="/activity" />
          <Panel className="p-2">
            {alerts.map((a) => (
              <div key={a.id} className="px-2">
                <AlertItem alert={a} />
              </div>
            ))}
          </Panel>
        </section>

        <section>
          <SectionTitle title="AI Recommendation" to="/agent" />
          <Panel className="p-4">
            {status !== "ready" ? (
              <p className="text-sm leading-relaxed text-silver">
                Connect a wallet to get a recommendation based on your real portfolio.
              </p>
            ) : risk?.recommendation ? (
              <>
                <RiskBadge level={risk.level} />
                <p className="mt-3 text-sm leading-relaxed text-silver">{risk.recommendation}</p>
              </>
            ) : (
              <p className="text-sm leading-relaxed text-silver">
                Portfolio looks balanced. No immediate action recommended \u2014 ask the agent to scan for new
                opportunities.
              </p>
            )}
            <Link
              to="/agent"
              className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-platinum hover:underline"
            >
              Ask the agent <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Panel>
        </section>
      </div>
    </div>
  );
}

function SectionTitle({ title, to }: { title: string; to: string }) {
  return (
    <div className="mb-3 flex items-center justify-between">
      <h2 className="font-display text-sm font-medium tracking-wide text-silver">{title}</h2>
      <Link to={to} className="flex items-center gap-1 text-[11px] text-graphite hover:text-silver">
        View all <ArrowRight className="h-3 w-3" />
      </Link>
    </div>
  );
}
