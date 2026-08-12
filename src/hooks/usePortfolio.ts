import { useEffect, useState } from "react";
import { useAccount } from "wagmi";
import type { PortfolioSnapshot } from "../types";
import { loadRealPortfolio } from "../services/portfolio";

export type PortfolioStatus = "no-wallet" | "loading" | "ready" | "error";

export function usePortfolio() {
  const { address, isConnected } = useAccount();
  const [portfolio, setPortfolio] = useState<PortfolioSnapshot | null>(null);
  const [status, setStatus] = useState<PortfolioStatus>("no-wallet");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isConnected || !address) {
      setStatus("no-wallet");
      setPortfolio(null);
      return;
    }
    setStatus("loading");
    setError(null);
    loadRealPortfolio(address)
      .then((p) => {
        setPortfolio(p);
        setStatus("ready");
      })
      .catch((err) => {
        setError(err.message);
        setStatus("error");
      });
  }, [address, isConnected]);

  return { portfolio, status, error, address };
}
