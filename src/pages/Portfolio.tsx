import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";
import { usePortfolio } from "../hooks/usePortfolio";
import { assessRisk } from "../services/risk";
import { Panel, StatCard, RiskBadge, ModeTag, LoadingState, ConnectWalletPrompt, ErrorState } from "../components/ui";

const COLORS = ["#ededeb", "#b8b8b4", "#7a7a76", "#55554f", "#7fa8c9", "#e8b34d"];

export default function Portfolio() {
  const { portfolio, status, error, address } = usePortfolio();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold">Portfolio</h1>
          {address && <p className="mt-1 font-mono text-xs text-graphite">{address}</p>}
        </div>
        {portfolio && <ModeTag mode={portfolio.mode} />}
      </div>

      {status === "no-wallet" && (
        <ConnectWalletPrompt hint="Balances shown here are read live from your wallet across Ethereum, Arbitrum, Base, and Optimism." />
      )}
      {status === "loading" && <LoadingState label="Reading live balances" />}
      {status === "error" && <ErrorState message={error ?? "Couldn't load your portfolio."} />}
      {status === "ready" && portfolio && <PortfolioBody portfolio={portfolio} />}
    </div>
  );
}

function PortfolioBody({ portfolio }: { portfolio: NonNullable<ReturnType<typeof usePortfolio>["portfolio"]> }) {
  const risk = assessRisk(portfolio);
  const pieData = portfolio.positions.map((p) => ({ name: p.symbol, value: p.allocationPct }));

  if (portfolio.positions.length === 0) {
    return (
      <Panel className="p-8 text-center">
        <div className="font-display text-sm text-silver">No balances found</div>
        <div className="mt-1 text-xs text-graphite">
          Scanned {portfolio.scannedChains?.join(", ") || "Ethereum, Arbitrum, Base, Optimism"} for{" "}
          {portfolio.scannedTokens?.length ?? "several"} known tokens plus native balance. If you hold assets not in
          that list, they won't show up yet.
        </div>
        {portfolio.failedChains && portfolio.failedChains.length > 0 && (
          <div className="mt-3 text-[11px] text-signal-warning">
            Couldn't reach: {portfolio.failedChains.join(", ")}
          </div>
        )}
      </Panel>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard label="Total" value={`$${portfolio.totalUsd.toLocaleString()}`} />
        <StatCard label="Positions" value={String(portfolio.positions.length)} />
        <StatCard label="Liquidity" value={portfolio.liquidity} />
        <StatCard
          label="Risk"
          value={risk.level}
          subTone={risk.level === "HIGH" ? "negative" : risk.level === "MEDIUM" ? "neutral" : "positive"}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-5">
        <Panel className="p-4 lg:col-span-2">
          <div className="text-[11px] uppercase tracking-wider text-graphite">Allocation</div>
          <div className="mt-2 h-56">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={pieData} dataKey="value" nameKey="name" innerRadius={55} outerRadius={80} paddingAngle={2}>
                  {pieData.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} stroke="#0d0d0d" />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ background: "#141414", border: "1px solid #232323", borderRadius: 8, fontSize: 12 }}
                  formatter={(v) => `${Number(v).toFixed(1)}%`}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        <Panel className="p-4 lg:col-span-3">
          <div className="text-[11px] uppercase tracking-wider text-graphite">Positions</div>
          <div className="mt-2">
            {portfolio.positions.map((p) => (
              <div key={`${p.symbol}-${p.chain}`} className="flex items-center justify-between border-b border-hairline-soft py-2.5 text-sm last:border-0">
                <div>
                  <div className="text-platinum">{p.symbol}</div>
                  <div className="text-xs text-graphite">
                    {p.balance.toLocaleString(undefined, { maximumFractionDigits: 5 })} \u00b7 {p.chain}
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-mono text-xs text-silver">${p.usdValue.toLocaleString()}</div>
                  <div className="font-mono text-[10px] text-graphite">{p.allocationPct}%</div>
                </div>
              </div>
            ))}
          </div>
        </Panel>
      </div>

      <Panel className="p-4">
        <div className="flex items-center justify-between">
          <div className="text-[11px] uppercase tracking-wider text-graphite">Risk Guardian</div>
          <RiskBadge level={risk.level} />
        </div>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
          <MiniStat label="Concentration" value={`${risk.concentrationAsset} ${risk.concentrationPct.toFixed(1)}%`} />
          <MiniStat label="Volatility score" value={String(risk.volatilityScore)} />
          <MiniStat label="Liquidity" value={portfolio.liquidity} />
        </div>
        {risk.recommendation && (
          <div className="mt-3 rounded-md bg-signal-warning-dim px-3 py-2.5 text-xs text-signal-warning">
            {risk.recommendation}
          </div>
        )}
      </Panel>

      <div className="text-[11px] text-graphite">
        24h P&L isn't shown \u2014 it needs historical price data this build doesn't fetch yet, so it's left out rather
        than estimated.
      </div>
    </div>
  );
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-[10px] uppercase tracking-wide text-graphite">{label}</div>
      <div className="mt-0.5 font-mono text-sm text-platinum">{value}</div>
    </div>
  );
}
