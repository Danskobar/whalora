import { useState, type ReactNode } from "react";
import { CheckCircle2, Circle, Loader2, ExternalLink } from "lucide-react";
import type { Strategy as StrategyT, ExecutionRecord, ExecutionStage } from "../types";
import { usePortfolio } from "../hooks/usePortfolio";
import { generateStrategy, simulateStrategy, type SimulationResult } from "../services/strategy";
import { executeViaKeeperHub } from "../services/keeperhub";
import { notificationStore } from "../services/notifications";
import { Panel, PrimaryButton, SecondaryButton, ModeTag, LoadingState, ConnectWalletPrompt, ErrorState } from "../components/ui";

const STAGES: ExecutionStage[] = ["PREPARING", "SUBMITTED", "PENDING", "CONFIRMED"];

export default function Strategy() {
  const { portfolio, status, error } = usePortfolio();
  const [capital, setCapital] = useState(2000);
  const [reserve, setReserve] = useState(600);
  const [risk, setRisk] = useState<"LOW" | "MEDIUM" | "HIGH">("MEDIUM");

  const [strategy, setStrategy] = useState<StrategyT | null>(null);
  const [sim, setSim] = useState<SimulationResult | null>(null);
  const [generating, setGenerating] = useState(false);
  const [exec, setExec] = useState<ExecutionRecord | null>(null);

  async function handleGenerate() {
    if (!portfolio) return;
    setGenerating(true);
    setExec(null);
    setSim(null);
    const s = await generateStrategy(portfolio, { capitalUsd: capital, liquidReserveUsd: reserve, riskTolerance: risk });
    setStrategy({ ...s, status: "DRAFT" });
    setGenerating(false);
  }

  function handleSimulate() {
    if (!portfolio || !strategy) return;
    setSim(simulateStrategy(portfolio, strategy));
    setStrategy({ ...strategy, status: "SIMULATED" });
  }

  async function handleApprove() {
    if (!strategy) return;
    setStrategy({ ...strategy, status: "EXECUTING" });
    const trade = strategy.trades[0];
    await executeViaKeeperHub(
      {
        action: trade?.action ?? "Rebalance",
        network: trade?.network ?? "Ethereum",
        amountUsd: strategy.deployedUsd,
        fromAsset: trade?.fromAsset,
        toAsset: trade?.toAsset,
        strategyId: strategy.id,
      },
      (record) => setExec({ ...record }),
    );
    setStrategy((s) => (s ? { ...s, status: "EXECUTED" } : s));
    notificationStore.push({
      id: `tx-${Date.now()}`,
      type: "TRANSACTION",
      title: "Strategy executed",
      detail: `${trade?.action ?? "Rebalance"} of $${strategy.deployedUsd.toLocaleString()} routed through KeeperHub`,
      minutesAgo: 0,
      severity: "success",
    });
  }

  if (status === "no-wallet") {
    return <ConnectWalletPrompt hint="Connect a wallet to build a strategy from your real holdings." />;
  }
  if (status === "loading") return <LoadingState label="Loading portfolio" />;
  if (status === "error") return <ErrorState message={error ?? "Couldn't load your portfolio."} />;
  if (!portfolio) return <LoadingState label="Loading portfolio" />;

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold">Strategy</h1>
        <p className="mt-1 text-sm text-graphite">Build \u2192 Simulate \u2192 Approve \u2192 KeeperHub Execution</p>
      </div>

      <Panel className="p-4">
        <div className="text-[11px] uppercase tracking-wider text-graphite">Build a strategy</div>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          <Field label="Capital ($)">
            <input type="number" value={capital} onChange={(e) => setCapital(Number(e.target.value))} className="input" />
          </Field>
          <Field label="Keep liquid ($)">
            <input type="number" value={reserve} onChange={(e) => setReserve(Number(e.target.value))} className="input" />
          </Field>
          <Field label="Risk tolerance">
            <select value={risk} onChange={(e) => setRisk(e.target.value as "LOW" | "MEDIUM" | "HIGH")} className="input">
              <option value="LOW">Low</option>
              <option value="MEDIUM">Medium</option>
              <option value="HIGH">High</option>
            </select>
          </Field>
        </div>
        <PrimaryButton onClick={handleGenerate} disabled={generating} className="mt-4">
          {generating ? "Generating\u2026" : "Generate Strategy"}
        </PrimaryButton>
      </Panel>

      {strategy && (
        <Panel className="animate-rise p-4">
          <div className="flex items-center justify-between">
            <div className="font-display text-sm font-medium text-platinum">{strategy.title}</div>
            <StatusPill status={strategy.status} />
          </div>
          <p className="mt-2 text-sm leading-relaxed text-silver">{strategy.reasoning}</p>

          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <MiniStat label="Deployed" value={`$${strategy.deployedUsd.toLocaleString()}`} />
            <MiniStat label="Expected yield" value={`${strategy.expectedYieldPct}%`} />
            <MiniStat label="Confidence" value={`${strategy.confidencePct}%`} />
            <MiniStat label="Risk" value={`${strategy.riskBefore} \u2192 ${strategy.riskAfter}`} />
          </div>

          {strategy.trades.length > 0 && (
            <div className="mt-4">
              <div className="text-[11px] uppercase tracking-wider text-graphite">Transaction plan</div>
              <div className="mt-2 space-y-1.5">
                {strategy.trades.map((t) => (
                  <div key={t.step} className="flex items-center justify-between rounded-md bg-elevated px-3 py-2 text-xs">
                    <span className="text-silver">
                      {t.step}. {t.action} {t.fromAsset} \u2192 {t.toAsset} on {t.protocol} ({t.network})
                    </span>
                    <span className="font-mono text-graphite">${t.amountUsd.toLocaleString()}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {!sim && strategy.trades.length > 0 && (
            <PrimaryButton onClick={handleSimulate} className="mt-4">
              Simulate
            </PrimaryButton>
          )}

          {sim && strategy.status === "SIMULATED" && (
            <div className="mt-4 space-y-3">
              <div className="rounded-lg border border-hairline-soft p-3">
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <MiniStat label="Current" value={`$${sim.currentValueUsd.toLocaleString()}`} />
                  <MiniStat label="Est. monthly gain" value={`$${sim.projectedGainUsd.toLocaleString()}`} />
                  <MiniStat label="Fees" value={`$${sim.totalFeesUsd}`} />
                  <MiniStat label="Risk" value={`${sim.riskBefore} \u2192 ${sim.riskAfter}`} />
                </div>
              </div>
              <div className="flex gap-2">
                <PrimaryButton onClick={handleApprove}>Approve & Execute</PrimaryButton>
                <SecondaryButton onClick={() => setStrategy((s) => (s ? { ...s, status: "REJECTED" } : s))}>
                  Reject
                </SecondaryButton>
              </div>
            </div>
          )}
        </Panel>
      )}

      {exec && <ExecutionPanel exec={exec} />}
    </div>
  );
}

function ExecutionPanel({ exec }: { exec: ExecutionRecord }) {
  const stageIdx = STAGES.indexOf(exec.stage === "FAILED" ? "CONFIRMED" : exec.stage);
  return (
    <Panel className="animate-rise p-4">
      <div className="flex items-center justify-between">
        <div className="text-[11px] uppercase tracking-wider text-graphite">KeeperHub Execution</div>
        <ModeTag mode={exec.isDemo ? "DEMO" : "REAL"} />
      </div>

      <div className="mt-4 flex items-center gap-2">
        {STAGES.map((s, i) => (
          <div key={s} className="flex flex-1 items-center gap-2">
            <StageDot active={i <= stageIdx} current={s === exec.stage} failed={exec.stage === "FAILED" && i === stageIdx} />
            {i < STAGES.length - 1 && <div className={`h-px flex-1 ${i < stageIdx ? "bg-signal-success" : "bg-hairline"}`} />}
          </div>
        ))}
      </div>
      <div className="mt-2 flex justify-between text-[10px] font-mono text-graphite">
        {STAGES.map((s) => (
          <span key={s}>{s}</span>
        ))}
      </div>

      {exec.stage === "CONFIRMED" && (
        <div className="mt-4 rounded-lg bg-signal-success-dim px-3 py-3">
          <div className="text-sm font-medium text-signal-success">
            {exec.isDemo ? "DEMO TRANSACTION SUCCESSFUL" : "TRANSACTION SUCCESSFUL"}
          </div>
          <div className="mt-1 flex items-center gap-1.5 font-mono text-xs text-silver">
            {exec.txHash}
            {exec.explorerUrl && <ExternalLink className="h-3 w-3" />}
          </div>
          {exec.isDemo && (
            <div className="mt-1 text-[11px] text-graphite">
              This is a simulated hash for demo mode \u2014 no real funds moved. Connect a real KeeperHub API key to
              execute live.
            </div>
          )}
        </div>
      )}

      {exec.stage === "FAILED" && (
        <div className="mt-4 rounded-lg bg-signal-danger-dim px-3 py-3 text-sm text-signal-danger">
          Execution failed: {exec.error}
        </div>
      )}

      {exec.stage !== "CONFIRMED" && exec.stage !== "FAILED" && (
        <div className="mt-4 flex items-center gap-2 text-xs text-graphite">
          <Loader2 className="h-3.5 w-3.5 animate-spin" /> {exec.stage.charAt(0) + exec.stage.slice(1).toLowerCase()}\u2026
        </div>
      )}
    </Panel>
  );
}

function StageDot({ active, current, failed }: { active: boolean; current: boolean; failed?: boolean }) {
  if (failed) return <Circle className="h-4 w-4 text-signal-danger" fill="currentColor" />;
  if (active) return <CheckCircle2 className={`h-4 w-4 ${current ? "text-signal-info" : "text-signal-success"}`} />;
  return <Circle className="h-4 w-4 text-hairline" />;
}

function StatusPill({ status }: { status: StrategyT["status"] }) {
  const tone =
    status === "EXECUTED" ? "success" : status === "REJECTED" ? "danger" : status === "EXECUTING" ? "warning" : "info";
  const style = {
    success: "text-signal-success bg-signal-success-dim",
    danger: "text-signal-danger bg-signal-danger-dim",
    warning: "text-signal-warning bg-signal-warning-dim",
    info: "text-signal-info bg-elevated",
  }[tone];
  return <span className={`rounded-full px-2.5 py-1 text-[10px] font-mono ${style}`}>{status}</span>;
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-[10px] uppercase tracking-wide text-graphite">{label}</div>
      <div className="mt-0.5 font-mono text-sm text-platinum">{value}</div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="text-[11px] text-graphite">{label}</span>
      <div className="mt-1">{children}</div>
    </label>
  );
}
