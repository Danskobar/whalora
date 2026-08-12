import { createPublicClient, http, formatUnits, isAddress } from "viem";
import { mainnet, arbitrum, base, optimism } from "viem/chains";

/**
 * Real balance reads — no API key required. Uses each chain's official
 * public RPC and the near-universal Multicall3 contract (same address on
 * every chain below) to batch native + ERC-20 balance calls into one
 * round trip. Token contract addresses were verified against Circle's
 * official docs / block explorers, not guessed.
 */

const MULTICALL3 = "0xcA11bde05977b3631167028862bE2a173976CA11";

const CHAINS = {
  ethereum: {
    chain: mainnet,
    rpc: "https://eth.llamarpc.com",
    tokens: [
      { symbol: "USDC", address: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48", decimals: 6, coingeckoId: "usd-coin" },
      { symbol: "USDT", address: "0xdAC17F958D2ee523a2206206994597C13D831ec7", decimals: 6, coingeckoId: "tether" },
      { symbol: "WBTC", address: "0x2260FAC5E5542a773Aa44fBCfeDf7C193bc2C599", decimals: 8, coingeckoId: "wrapped-bitcoin" },
      { symbol: "DAI", address: "0x6B175474E89094C44Da98b954EedeAC495271d0F", decimals: 18, coingeckoId: "dai" },
      { symbol: "LINK", address: "0x514910771AF9Ca656af840dff83E8264EcF986CA", decimals: 18, coingeckoId: "chainlink" },
    ],
  },
  arbitrum: {
    chain: arbitrum,
    rpc: "https://arb1.arbitrum.io/rpc",
    tokens: [
      { symbol: "USDC", address: "0xaf88d065e77c8cC2239327C5EDb3A432268e5831", decimals: 6, coingeckoId: "usd-coin" },
      { symbol: "ARB", address: "0x912CE59144191C1204E64559FE8253a0e49E6548", decimals: 18, coingeckoId: "arbitrum" },
    ],
  },
  base: {
    chain: base,
    rpc: "https://mainnet.base.org",
    tokens: [{ symbol: "USDC", address: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913", decimals: 6, coingeckoId: "usd-coin" }],
  },
  optimism: {
    chain: optimism,
    rpc: "https://mainnet.optimism.io",
    tokens: [
      { symbol: "USDC", address: "0x0b2C639c533813f4Aa9D7837CAf62653d097Ff85", decimals: 6, coingeckoId: "usd-coin" },
      { symbol: "OP", address: "0x4200000000000000000000000000000000000042", decimals: 18, coingeckoId: "optimism" },
    ],
  },
};

const ERC20_BALANCE_ABI = [
  { name: "balanceOf", type: "function", stateMutability: "view", inputs: [{ name: "account", type: "address" }], outputs: [{ type: "uint256" }] },
];

// Simple in-process price cache — CoinGecko's public tier is rate limited,
// no reason to hit it more than once every 60s for the same asset set.
let priceCache = { at: 0, prices: {} };

async function getPrices(coingeckoIds) {
  const ids = [...new Set(["ethereum", ...coingeckoIds])];
  const now = Date.now();
  if (now - priceCache.at < 60_000 && ids.every((id) => id in priceCache.prices)) {
    return priceCache.prices;
  }
  try {
    const res = await fetch(
      `https://api.coingecko.com/api/v3/simple/price?ids=${ids.join(",")}&vs_currencies=usd`,
    );
    if (!res.ok) throw new Error(`CoinGecko ${res.status}`);
    const data = await res.json();
    const prices = Object.fromEntries(Object.entries(data).map(([id, v]) => [id, v.usd]));
    priceCache = { at: now, prices };
    return prices;
  } catch (err) {
    console.error("CoinGecko price fetch failed:", err.message);
    return priceCache.prices; // stale-but-better-than-nothing, or empty on first failure
  }
}

async function readChainBalances(chainKey, address) {
  const cfg = CHAINS[chainKey];
  const client = createPublicClient({ chain: cfg.chain, transport: http(cfg.rpc) });

  const [nativeBalance, tokenBalances] = await Promise.all([
    client.getBalance({ address }),
    client.multicall({
      contracts: cfg.tokens.map((t) => ({
        address: t.address,
        abi: ERC20_BALANCE_ABI,
        functionName: "balanceOf",
        args: [address],
      })),
      multicallAddress: MULTICALL3,
    }),
  ]);

  return { nativeBalance, tokenBalances, cfg };
}

/**
 * Reads real balances for `address` across all supported chains and
 * returns a portfolio shaped like the rest of the app expects. Any chain
 * whose RPC call fails is simply skipped (with a note) rather than
 * substituting fake data for it.
 */
export async function getRealPortfolio(address) {
  if (!address || !isAddress(address, { strict: false })) {
    throw new Error("A valid EVM address is required.");
  }

  const chainKeys = Object.keys(CHAINS);
  const results = await Promise.allSettled(chainKeys.map((k) => readChainBalances(k, address)));

  const positions = [];
  const failedChains = [];
  const neededIds = [];

  chainKeys.forEach((key, i) => {
    const result = results[i];
    if (result.status === "rejected") {
      failedChains.push(key);
      return;
    }
    const { nativeBalance, tokenBalances, cfg } = result.value;
    const nativeAmount = Number(formatUnits(nativeBalance, 18));
    if (nativeAmount > 0) {
      positions.push({
        symbol: cfg.chain.nativeCurrency.symbol,
        name: cfg.chain.nativeCurrency.name,
        balance: nativeAmount,
        chain: cfg.chain.name,
        coingeckoId: "ethereum",
      });
    }
    cfg.tokens.forEach((t, ti) => {
      const r = tokenBalances[ti];
      if (r.status !== "success") return;
      const amount = Number(formatUnits(r.result, t.decimals));
      if (amount > 0) {
        positions.push({
          symbol: t.symbol,
          name: t.symbol,
          balance: amount,
          chain: cfg.chain.name,
          coingeckoId: t.coingeckoId,
        });
        neededIds.push(t.coingeckoId);
      }
    });
  });

  const prices = await getPrices(neededIds);

  let totalUsd = 0;
  const priced = positions.map((p) => {
    const price = prices[p.coingeckoId] ?? 0;
    const usdValue = p.balance * price;
    totalUsd += usdValue;
    return { ...p, usdValue, price };
  });

  const withAllocation = priced.map((p) => ({
    symbol: p.symbol,
    name: p.name,
    balance: p.balance,
    usdValue: Number(p.usdValue.toFixed(2)),
    allocationPct: totalUsd > 0 ? Number(((p.usdValue / totalUsd) * 100).toFixed(1)) : 0,
    pnlPct24h: 0, // 24h P&L needs historical price data — not faked, just omitted
    chain: p.chain,
  }));

  withAllocation.sort((a, b) => b.usdValue - a.usdValue);

  return {
    address,
    totalUsd: Number(totalUsd.toFixed(2)),
    pnlUsd24h: 0,
    pnlPct24h: 0,
    positions: withAllocation,
    risk: withAllocation.length === 0 ? "LOW" : withAllocation[0].allocationPct >= 45 ? "HIGH" : withAllocation[0].allocationPct >= 30 ? "MEDIUM" : "LOW",
    liquidity: "HIGH",
    yieldPct: 0,
    mode: "REAL",
    failedChains,
    scannedChains: chainKeys.filter((k) => !failedChains.includes(k)),
    scannedTokens: Object.values(CHAINS).flatMap((c) => c.tokens.map((t) => t.symbol)),
  };
}
