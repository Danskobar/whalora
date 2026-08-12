import { useEffect, useState } from "react";
import { Plus, Trash2, Wallet as WalletIcon, LineChart } from "lucide-react";
import type { WatchlistEntry } from "../services/watchlist";
import { listWatchlist, addToWatchlist, removeFromWatchlist, getWalletBalance, getPolymarketPositions } from "../services/watchlist";
import { Panel, PrimaryButton, SecondaryButton, LoadingState, EmptyState } from "../components/ui";

type Kind = "wallet" | "polymarket";

export default function Accounts() {
  const [entries, setEntries] = useState<WatchlistEntry[] | null>(null);
  const [address, setAddress] = useState("");
  const [label, setLabel] = useState("");
  const [kind, setKind] = useState<Kind>("wallet");
  const [adding, setAdding] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);

  async function refresh() {
    setEntries(await listWatchlist());
  }

  useEffect(() => {
    refresh();
  }, []);

  async function handleAdd() {
    if (!address.trim()) return;
    setAdding(true);
    setAddError(null);
    const result = await addToWatchlist({ address: address.trim(), label: label.trim() || undefined, kind });
    if (result.error) {
      setAddError(result.error);
    } else {
      setAddress("");
      setLabel("");
      await refresh();
    }
    setAdding(false);
  }

  async function handleRemove(id: string) {
    await removeFromWatchlist(id);
    await refresh();
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold">Tracked Accounts</h1>
        <p className="mt-1 text-sm text-graphite">
          Track any wallet or Polymarket account \u2014 your own, or a whale you want to watch. Balances and positions
          are read live, not simulated.
        </p>
      </div>

      <Panel className="p-4">
        <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
          <input
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="0x\u2026 wallet address"
            className="w-full rounded-lg border border-hairline bg-elevated px-3 py-2.5 font-mono text-xs text-platinum placeholder:text-graphite focus:border-graphite-dim focus:outline-none"
          />
          <select
            value={kind}
            onChange={(e) => setKind(e.target.value as Kind)}
            className="rounded-lg border border-hairline bg-elevated px-3 py-2.5 text-xs text-platinum focus:outline-none"
          >
            <option value="wallet">Wallet</option>
            <option value="polymarket">Polymarket account</option>
          </select>
        </div>
        <input
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          placeholder='Label (optional) \u2014 e.g. "My Polymarket account"'
          className="mt-2 w-full rounded-lg border border-hairline bg-elevated px-3 py-2.5 text-xs text-platinum placeholder:text-graphite focus:border-graphite-dim focus:outline-none"
        />
        {addError && <div className="mt-2 rounded-md bg-signal-danger-dim px-3 py-2 text-xs text-signal-danger">{addError}</div>}
        <PrimaryButton onClick={handleAdd} disabled={adding || !address.trim()} className="mt-3">
          <span className="flex items-center gap-1.5">
            <Plus className="h-3.5 w-3.5" /> {adding ? "Adding\u2026" : "Add to watchlist"}
          </span>
        </PrimaryButton>
      </Panel>

      {entries === null ? (
        <LoadingState label="Loading watchlist" />
      ) : entries.length === 0 ? (
        <EmptyState title="No accounts tracked yet" hint="Add a wallet or Polymarket account above." />
      ) : (
        <div className="space-y-3">
          {entries.map((e) => (
            <AccountCard key={e.id} entry={e} onRemove={() => handleRemove(e.id)} />
          ))}
        </div>
      )}
    </div>
  );
}

function AccountCard({ entry, onRemove }: { entry: WatchlistEntry; onRemove: () => void }) {
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState<string | null>(null);
  const [detail, setDetail] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    (async () => {
      if (entry.kind === "wallet") {
        const data = await getWalletBalance(entry.address);
        if (cancelled) return;
        if (data.error) {
          setFailed(true);
          setSummary(data.error);
        } else {
          setSummary(`$${data.totalUsd.toLocaleString()}`);
          setDetail(`${data.positions.length} position${data.positions.length === 1 ? "" : "s"}`);
        }
      } else {
        const data = await getPolymarketPositions(entry.address);
        if (cancelled) return;
        if ("error" in data) {
          setFailed(true);
          setSummary(data.error);
        } else {
          setSummary(`$${data.totalValueUsd.toLocaleString()}`);
          setDetail(`${data.positionCount} open position${data.positionCount === 1 ? "" : "s"}`);
        }
      }
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [entry.address, entry.kind]);

  return (
    <Panel className="flex items-center justify-between p-4">
      <div className="flex items-center gap-3">
        {entry.kind === "wallet" ? (
          <WalletIcon className="h-4 w-4 text-graphite" strokeWidth={1.75} />
        ) : (
          <LineChart className="h-4 w-4 text-graphite" strokeWidth={1.75} />
        )}
        <div>
          <div className="text-sm text-platinum">{entry.label || (entry.kind === "wallet" ? "Wallet" : "Polymarket account")}</div>
          <div className="font-mono text-xs text-graphite">{entry.address}</div>
        </div>
      </div>
      <div className="flex items-center gap-3">
        {loading ? (
          <span className="text-xs text-graphite">Loading\u2026</span>
        ) : failed ? (
          <span className="max-w-[160px] text-right text-[11px] text-signal-danger">{summary}</span>
        ) : (
          <div className="text-right">
            <div className="font-mono text-sm text-platinum">{summary}</div>
            <div className="text-[10px] text-graphite">{detail}</div>
          </div>
        )}
        <SecondaryButton onClick={onRemove} className="!px-2 !py-2">
          <Trash2 className="h-3.5 w-3.5" />
        </SecondaryButton>
      </div>
    </Panel>
  );
}
