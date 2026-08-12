import { type ReactNode } from "react";
import { NavLink } from "react-router-dom";
import { useAccount, useConnect, useDisconnect, useBalance } from "wagmi";
import {
  LayoutGrid,
  Search,
  Sparkles,
  Wallet,
  Users,
  FlaskConical,
  ListTree,
  Plug,
  Bot,
} from "lucide-react";
import logo from "../assets/whalora-logo.png";
import { shorten } from "../services/portfolio";

const NAV = [
  { to: "/", label: "Home", icon: LayoutGrid, mobile: true },
  { to: "/whales", label: "Whale Scout", icon: Search, mobile: true },
  { to: "/opportunities", label: "Opportunities", icon: Sparkles, mobile: false },
  { to: "/portfolio", label: "Portfolio", icon: Wallet, mobile: true },
  { to: "/accounts", label: "Tracked Accounts", icon: Users, mobile: false },
  { to: "/strategy", label: "Strategy", icon: FlaskConical, mobile: false },
  { to: "/agent", label: "Agent", icon: Bot, mobile: true },
  { to: "/activity", label: "Activity", icon: ListTree, mobile: true },
  { to: "/connections", label: "Connections", icon: Plug, mobile: false },
];

export default function Shell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-void text-platinum">
      <div className="mx-auto flex max-w-[1440px]">
        <Sidebar />
        <div className="flex min-h-screen flex-1 flex-col">
          <Topbar />
          <main className="flex-1 px-4 pb-24 pt-6 md:px-8 md:pb-10">{children}</main>
        </div>
      </div>
      <MobileNav />
    </div>
  );
}

function Sidebar() {
  return (
    <aside className="sticky top-0 hidden h-screen w-60 shrink-0 border-r border-hairline-soft px-4 py-6 md:flex md:flex-col">
      <div className="flex items-center gap-2.5 px-2">
        <img src={logo} alt="WHALORA" className="h-8 w-8 rounded-full object-cover" />
        <div>
          <div className="font-display text-sm font-semibold tracking-wide">WHALORA</div>
          <div className="text-[10px] uppercase tracking-widest text-graphite">Onchain Intelligence</div>
        </div>
      </div>

      <nav className="mt-8 flex flex-1 flex-col gap-1">
        {NAV.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === "/"}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition ${
                isActive
                  ? "bg-elevated text-platinum"
                  : "text-graphite hover:bg-elevated/60 hover:text-silver"
              }`
            }
          >
            <item.icon className="h-4 w-4" strokeWidth={1.75} />
            {item.label}
          </NavLink>
        ))}
      </nav>

      <div className="rounded-lg border border-hairline-soft px-3 py-3 text-[11px] leading-relaxed text-graphite">
        <span className="text-silver">Watch. Think. Execute.</span>
        <br />
        Execution layer: KeeperHub
      </div>
    </aside>
  );
}

function Topbar() {
  return (
    <header className="sticky top-0 z-20 flex items-center justify-between border-b border-hairline-soft bg-void/85 px-4 py-3.5 backdrop-blur md:px-8">
      <div className="flex items-center gap-2 md:hidden">
        <img src={logo} alt="WHALORA" className="h-6 w-6 rounded-full object-cover" />
        <span className="font-display text-sm font-semibold">WHALORA</span>
      </div>
      <div className="hidden font-mono text-xs text-graphite md:block">
        {new Date().toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" })}
      </div>
      <WalletButton />
    </header>
  );
}

function WalletButton() {
  const { address, isConnected, chain } = useAccount();
  const { connect, connectors, isPending } = useConnect();
  const { disconnect } = useDisconnect();
  const { data: balance } = useBalance({ address });

  if (isConnected && address) {
    return (
      <button
        onClick={() => disconnect()}
        className="group flex items-center gap-2 rounded-lg border border-hairline bg-elevated px-3 py-2 text-xs font-mono transition hover:border-signal-danger/40"
        title="Disconnect"
      >
        <span className="h-1.5 w-1.5 rounded-full bg-signal-success animate-pulse-dot" />
        <span className="text-silver group-hover:hidden">
          {shorten(address)} {chain ? `\u00b7 ${chain.name}` : ""}
        </span>
        <span className="hidden text-signal-danger group-hover:inline">Disconnect</span>
        {balance && (
          <span className="hidden text-graphite md:inline">
            {(Number(balance.value) / 10 ** balance.decimals).toFixed(3)} {balance.symbol}
          </span>
        )}
      </button>
    );
  }

  const injectedConnector = connectors.find((c) => c.id === "injected") ?? connectors[0];

  return (
    <button
      onClick={() => injectedConnector && connect({ connector: injectedConnector })}
      disabled={isPending}
      className="flex items-center gap-2 rounded-lg bg-platinum px-3.5 py-2 text-xs font-medium text-void transition hover:bg-white disabled:opacity-50"
    >
      <Wallet className="h-3.5 w-3.5" strokeWidth={2} />
      {isPending ? "Connecting\u2026" : "Connect Wallet"}
    </button>
  );
}

function MobileNav() {
  const items = NAV.filter((i) => i.mobile);
  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 flex items-stretch justify-around border-t border-hairline-soft bg-void/95 backdrop-blur md:hidden">
      {items.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.to === "/"}
          className={({ isActive }) =>
            `flex flex-1 flex-col items-center gap-1 py-2.5 text-[10px] ${
              isActive ? "text-platinum" : "text-graphite"
            }`
          }
        >
          <item.icon className="h-4.5 w-4.5" strokeWidth={1.75} />
          {item.label}
        </NavLink>
      ))}
    </nav>
  );
}
