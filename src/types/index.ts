export type RiskLevel = "LOW" | "MEDIUM" | "HIGH";
export type LiquidityLevel = "LOW" | "MEDIUM" | "HIGH";
export type DataMode = "DEMO" | "REAL";

export interface TokenPosition {
  symbol: string;
  name: string;
  balance: number;
  usdValue: number;
  allocationPct: number;
  pnlPct24h: number;
  chain: string;
}

export interface PortfolioSnapshot {
  address: string | null;
  totalUsd: number;
  pnlUsd24h: number;
  pnlPct24h: number;
  positions: TokenPosition[];
  risk: RiskLevel;
  liquidity: LiquidityLevel;
  yieldPct: number;
  mode: DataMode;
  failedChains?: string[];
  scannedChains?: string[];
  scannedTokens?: string[];
}

export interface WhaleSignal {
  label: string;
  weight: number; // 0-1 contribution to AI signal score
}

export interface WhaleWallet {
  address: string;
  chain: string;
  activity: "LOW" | "MEDIUM" | "HIGH";
  volume30dUsd: number;
  recentAction: "Accumulation" | "Distribution" | "Rotation" | "Dormant";
  lastActiveMinsAgo: number;
  aiSignal: "Interesting" | "Notable" | "Neutral";
  signalScore: number; // 0-100, derived from configurable scoring dimensions
  signals: WhaleSignal[];
  followed: boolean;
  estPortfolioUsd: number | null;
  assets: { symbol: string; pct: number }[];
  recentTx: WhaleTransaction[];
}

export interface WhaleTransaction {
  hash: string;
  action: string;
  asset: string;
  amountUsd: number;
  minutesAgo: number;
  protocol: string;
}

export interface Opportunity {
  id: string;
  asset: string;
  protocol: string;
  category: "Yield" | "Lending" | "Liquidity" | "Swap" | "Prediction Market" | "RWA";
  apyPct: number | null;
  tvlUsd: number | null;
  liquidity: LiquidityLevel;
  risk: RiskLevel;
  volume24hUsd: number | null;
  aiScore: number; // 0-100
  relatedWhaleActivity: string | null;
  change24hPct: number | null;
}

export type AlertType = "WHALE" | "RISK" | "OPPORTUNITY" | "TRANSACTION" | "PORTFOLIO";

export interface AppAlert {
  id: string;
  type: AlertType;
  title: string;
  detail: string;
  minutesAgo: number;
  severity: "info" | "warning" | "danger" | "success";
}

export interface StrategyTrade {
  step: number;
  action: "Swap" | "Deposit" | "Withdraw" | "Approve";
  fromAsset?: string;
  toAsset?: string;
  amountUsd: number;
  estFeeUsd: number;
  network: string;
  protocol: string;
}

export interface Strategy {
  id: string;
  title: string;
  reasoning: string;
  capitalUsd: number;
  liquidReserveUsd: number;
  deployedUsd: number;
  expectedYieldPct: number;
  riskBefore: RiskLevel;
  riskAfter: RiskLevel;
  confidencePct: number;
  trades: StrategyTrade[];
  status: "DRAFT" | "SIMULATED" | "APPROVED" | "EXECUTING" | "EXECUTED" | "REJECTED";
}

export type ExecutionStage =
  | "IDLE"
  | "PREPARING"
  | "SUBMITTED"
  | "PENDING"
  | "CONFIRMED"
  | "FAILED";

export interface ExecutionRecord {
  id: string;
  strategyId: string | null;
  action: string;
  network: string;
  amountUsd: number;
  stage: ExecutionStage;
  txHash: string | null;
  isDemo: boolean;
  createdAtMinsAgo: number;
  explorerUrl: string | null;
  error?: string;
}

export interface ConnectionStatus {
  id: string;
  name: string;
  status: "connected" | "available" | "unavailable";
  description: string;
}
