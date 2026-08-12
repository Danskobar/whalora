import { config } from "./env";
import type { ExecutionRecord, ExecutionStage } from "../types";

/**
 * KeeperHub execution service.
 *
 * This is the single choke point WHALORA uses to move from "strategy the
 * user approved" to "transaction submitted onchain." Nothing in the app
 * calls a chain or a DEX router directly — everything routes through here,
 * per the hackathon's core requirement.
 *
 * REAL MODE: activates once VITE_KEEPERHUB_API_URL / VITE_KEEPERHUB_API_KEY
 * are set. The exact request/response contract below (`/v1/execute`) is a
 * placeholder shape — wire it up to KeeperHub's actual documented MCP
 * server / CLI / REST contract before relying on it. Nothing here invents
 * capabilities KeeperHub doesn't document; this is intentionally left as a
 * clearly-marked integration point rather than a guessed API.
 *
 * DEMO MODE: runs a real state machine (PREPARING → SUBMITTED → PENDING →
 * CONFIRMED) with realistic timing, but every result is labeled isDemo and
 * every hash is prefixed DEMO- — never presented as a real transaction.
 */

export interface ExecutionRequest {
  action: string; // e.g. "Swap", "Deposit", "Rebalance"
  network: string;
  amountUsd: number;
  fromAsset?: string;
  toAsset?: string;
  strategyId?: string | null;
}

export type ExecutionListener = (record: ExecutionRecord) => void;

let seq = 0;

export async function executeViaKeeperHub(
  req: ExecutionRequest,
  onUpdate: ExecutionListener,
): Promise<ExecutionRecord> {
  const id = `exec-${Date.now()}-${seq++}`;
  const isDemo = !config.keeperHub.isConfigured;

  let record: ExecutionRecord = {
    id,
    strategyId: req.strategyId ?? null,
    action: req.action,
    network: req.network,
    amountUsd: req.amountUsd,
    stage: "PREPARING",
    txHash: null,
    isDemo,
    createdAtMinsAgo: 0,
    explorerUrl: null,
  };
  onUpdate(record);

  if (!isDemo) {
    return executeReal(req, record, onUpdate);
  }
  return executeDemo(record, onUpdate);
}

async function executeReal(
  req: ExecutionRequest,
  record: ExecutionRecord,
  onUpdate: ExecutionListener,
): Promise<ExecutionRecord> {
  try {
    const res = await fetch(`${config.keeperHub.apiUrl}/v1/execute`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${config.keeperHub.apiKey}`,
      },
      body: JSON.stringify(req),
    });
    if (!res.ok) throw new Error(`KeeperHub responded ${res.status}`);
    record = { ...record, stage: "SUBMITTED" };
    onUpdate(record);

    const data = await res.json();
    // NOTE: field names below are placeholders — align with KeeperHub's
    // actual response schema once available.
    record = {
      ...record,
      stage: data.confirmed ? "CONFIRMED" : "PENDING",
      txHash: data.txHash ?? null,
      explorerUrl: data.explorerUrl ?? null,
    };
    onUpdate(record);
    return record;
  } catch (err) {
    record = { ...record, stage: "FAILED", error: (err as Error).message };
    onUpdate(record);
    return record;
  }
}

async function executeDemo(record: ExecutionRecord, onUpdate: ExecutionListener): Promise<ExecutionRecord> {
  const stages: ExecutionStage[] = ["PREPARING", "SUBMITTED", "PENDING", "CONFIRMED"];
  for (const stage of stages) {
    await wait(stage === "PREPARING" ? 600 : 750 + Math.random() * 500);
    record = { ...record, stage };
    if (stage === "SUBMITTED") {
      record.txHash = `DEMO-0x${randomHex(16)}`;
    }
    if (stage === "CONFIRMED") {
      record.explorerUrl = null; // no explorer link for demo transactions
    }
    onUpdate(record);
  }
  return record;
}

function randomHex(len: number) {
  const chars = "0123456789abcdef";
  return Array.from({ length: len }, () => chars[Math.floor(Math.random() * 16)]).join("");
}

function wait(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}
