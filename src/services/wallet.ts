import { createConfig, http } from "wagmi";
import { mainnet, arbitrum, base, optimism } from "wagmi/chains";
import { injected } from "wagmi/connectors";

/**
 * Real wallet connection — no API key required. Reads the actual connected
 * address and native balance from whatever EVM wallet is injected in the
 * browser (MetaMask, Rabby, Coinbase Wallet, etc). This is genuine REAL
 * mode, not demo: the address and native balance you see after connecting
 * are the real ones from the provider.
 */
export const wagmiConfig = createConfig({
  chains: [mainnet, arbitrum, base, optimism],
  connectors: [injected()],
  transports: {
    [mainnet.id]: http(),
    [arbitrum.id]: http(),
    [base.id]: http(),
    [optimism.id]: http(),
  },
});
