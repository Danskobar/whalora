import { useEffect, useState } from "react";
import { Search } from "lucide-react";
import type { WhaleWallet } from "../types";
import { searchWhales } from "../services/whale";
import { WhaleCard } from "../components/cards";
import { EmptyState, LoadingState } from "../components/ui";

const SUGGESTIONS = [
  "Find profitable Polymarket traders",
  "Find wallets accumulating ETH",
  "Find whales buying this asset",
  "Show me wallets active recently",
];

export default function WhaleScout() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<WhaleWallet[] | null>(null);
  const [loading, setLoading] = useState(true);

  async function runSearch(q: string) {
    setLoading(true);
    const r = await searchWhales({ query: q });
    setResults(r);
    setLoading(false);
  }

  useEffect(() => {
    runSearch("");
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold">Whale Scout</h1>
        <p className="mt-1 text-sm text-graphite">Search onchain activity for wallets worth watching.</p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          runSearch(query);
        }}
        className="flex items-center gap-2 rounded-lg border border-hairline bg-panel px-3 py-2.5"
      >
        <Search className="h-4 w-4 text-graphite" strokeWidth={1.75} />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Find wallets accumulating XYZ\u2026"
          className="flex-1 bg-transparent text-sm text-platinum placeholder:text-graphite focus:outline-none"
        />
      </form>

      <div className="flex flex-wrap gap-2">
        {SUGGESTIONS.map((s) => (
          <button
            key={s}
            onClick={() => {
              setQuery(s);
              runSearch(s);
            }}
            className="rounded-full border border-hairline-soft px-3 py-1.5 text-xs text-graphite transition hover:border-graphite-dim hover:text-silver"
          >
            {s}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingState label="Scanning onchain activity" />
      ) : !results || results.length === 0 ? (
        <EmptyState title="No whales matched" hint="Try a broader query, like an asset symbol or 'active recently'." />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {results.map((w) => (
            <WhaleCard key={w.address} whale={w} />
          ))}
        </div>
      )}
    </div>
  );
}
