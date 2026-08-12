import type { ReactNode } from "react";
import { Loader2, Wallet, AlertTriangle } from "lucide-react";
import { useConnect } from "wagmi";

export function Panel({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`rounded-xl border border-hairline bg-panel/80 backdrop-blur-sm ${className}`}>
      {children}
    </div>
  );
}

const RISK_STYLES: Record<string, string> = {
  LOW: "text-signal-success bg-signal-success-dim",
  MEDIUM: "text-signal-warning bg-signal-warning-dim",
  HIGH: "text-signal-danger bg-signal-danger-dim",
};

export function RiskBadge({ level }: { level: "LOW" | "MEDIUM" | "HIGH" }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-mono font-medium tracking-wide ${RISK_STYLES[level]}`}>
      {level}
    </span>
  );
}

const SEVERITY_DOT: Record<string, string> = {
  info: "bg-signal-info",
  success: "bg-signal-success",
  warning: "bg-signal-warning",
  danger: "bg-signal-danger",
};

export function SeverityDot({ severity }: { severity: "info" | "success" | "warning" | "danger" }) {
  return <span className={`inline-block h-1.5 w-1.5 rounded-full ${SEVERITY_DOT[severity]}`} />;
}

export function StatCard({
  label,
  value,
  sub,
  subTone = "neutral",
}: {
  label: string;
  value: string;
  sub?: string;
  subTone?: "positive" | "negative" | "neutral";
}) {
  const subColor =
    subTone === "positive" ? "text-signal-success" : subTone === "negative" ? "text-signal-danger" : "text-graphite";
  return (
    <Panel className="p-4">
      <div className="text-[11px] uppercase tracking-wider text-graphite font-mono">{label}</div>
      <div className="mt-2 font-display text-2xl font-semibold text-platinum">{value}</div>
      {sub && <div className={`mt-1 text-xs font-mono ${subColor}`}>{sub}</div>}
    </Panel>
  );
}

export function EmptyState({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-hairline py-14 text-center">
      <div className="font-display text-sm text-silver">{title}</div>
      {hint && <div className="mt-1 max-w-xs text-xs text-graphite">{hint}</div>}
    </div>
  );
}

export function ConnectWalletPrompt({ hint }: { hint?: string }) {
  const { connect, connectors } = useConnect();
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-hairline py-16 text-center">
      <Wallet className="h-6 w-6 text-graphite" strokeWidth={1.5} />
      <div className="mt-3 font-display text-sm text-silver">Connect your wallet to see your real portfolio</div>
      <div className="mt-1 max-w-xs text-xs text-graphite">
        {hint ?? "WHALORA reads live balances from your wallet \u2014 nothing shown here is simulated."}
      </div>
      <button
        onClick={() => connectors[0] && connect({ connector: connectors[0] })}
        className="mt-4 rounded-lg bg-platinum px-4 py-2 text-xs font-medium text-void transition hover:bg-white"
      >
        Connect Wallet
      </button>
    </div>
  );
}

export function ErrorState({ message }: { message: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-signal-danger/30 bg-signal-danger-dim py-10 text-center">
      <AlertTriangle className="h-5 w-5 text-signal-danger" />
      <div className="max-w-sm text-xs text-signal-danger">{message}</div>
    </div>
  );
}

export function LoadingState({ label = "Loading" }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-2 py-14 text-graphite">
      <Loader2 className="h-4 w-4 animate-spin" />
      <span className="font-mono text-xs">{label}\u2026</span>
    </div>
  );
}

export function ModeTag({ mode }: { mode: "DEMO" | "REAL" }) {
  return (
    <span
      className={`rounded-full border px-2 py-0.5 text-[10px] font-mono tracking-wide ${
        mode === "DEMO"
          ? "border-signal-warning/30 text-signal-warning"
          : "border-signal-success/30 text-signal-success"
      }`}
    >
      {mode} MODE
    </span>
  );
}

export function PrimaryButton({
  children,
  onClick,
  disabled,
  className = "",
}: {
  children: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`rounded-lg bg-platinum px-4 py-2.5 text-sm font-medium text-void transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-40 ${className}`}
    >
      {children}
    </button>
  );
}

export function SecondaryButton({
  children,
  onClick,
  disabled,
  className = "",
}: {
  children: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`rounded-lg border border-hairline bg-elevated px-4 py-2.5 text-sm font-medium text-platinum transition hover:border-graphite-dim hover:bg-elevated-2 disabled:cursor-not-allowed disabled:opacity-40 ${className}`}
    >
      {children}
    </button>
  );
}
