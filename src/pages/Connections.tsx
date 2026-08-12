import { useState } from "react";
import { useAccount, useConnect, useDisconnect } from "wagmi";
import { CheckCircle2, Circle, Loader2 } from "lucide-react";
import { DEMO_CONNECTIONS } from "../data/demoData";
import { config } from "../services/env";
import { connectTelegramBot, disconnectTelegramBot } from "../services/telegramConnect";
import { Panel, SecondaryButton, PrimaryButton } from "../components/ui";
import { shorten } from "../services/portfolio";

export default function Connections() {
  const { address, isConnected } = useAccount();
  const { connect, connectors } = useConnect();
  const { disconnect } = useDisconnect();

  const liveStatus: Record<string, "connected" | "available"> = {
    wallet: isConnected ? "connected" : "available",
    keeperhub: config.keeperHub.isConfigured ? "connected" : "available",
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold">Connections</h1>
        <p className="mt-1 text-sm text-graphite">
          Supported platforms WHALORA can read from and execute through. New connectors plug into the same
          abstraction \u2014 nothing here is hardcoded to one platform.
        </p>
      </div>

      <div className="space-y-2">
        {DEMO_CONNECTIONS.filter((c) => c.id !== "telegram").map((c) => {
          const status = liveStatus[c.id] ?? c.status;
          return (
            <Panel key={c.id} className="flex items-center justify-between p-4">
              <div className="flex items-center gap-3">
                {status === "connected" ? (
                  <CheckCircle2 className="h-4 w-4 text-signal-success" />
                ) : (
                  <Circle className="h-4 w-4 text-graphite" />
                )}
                <div>
                  <div className="text-sm text-platinum">{c.name}</div>
                  <div className="text-xs text-graphite">{c.description}</div>
                </div>
              </div>

              {c.id === "wallet" ? (
                isConnected ? (
                  <SecondaryButton onClick={() => disconnect()}>{shorten(address ?? "")}</SecondaryButton>
                ) : (
                  <SecondaryButton onClick={() => connectors[0] && connect({ connector: connectors[0] })}>
                    Connect
                  </SecondaryButton>
                )
              ) : (
                <span className={`text-xs font-mono ${status === "connected" ? "text-signal-success" : "text-graphite"}`}>
                  {status === "connected" ? "Connected" : "Available"}
                </span>
              )}
            </Panel>
          );
        })}
      </div>

      <TelegramConnector walletAddress={address ?? null} />

      <Panel className="p-4 text-xs leading-relaxed text-graphite">
        KeeperHub shows <span className="text-silver">Available</span> rather than{" "}
        <span className="text-silver">Connected</span> until its API keys are set in your environment \u2014 see the
        project README. Until then it runs in clearly-labeled demo mode.
      </Panel>
    </div>
  );
}

type TgState = "idle" | "connecting" | "connected" | "error";

function TelegramConnector({ walletAddress }: { walletAddress: string | null }) {
  const [token, setToken] = useState("");
  const [state, setState] = useState<TgState>("idle");
  const [username, setUsername] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleConnect() {
    if (!token.trim()) return;
    setState("connecting");
    setError(null);
    const result = await connectTelegramBot(token.trim(), walletAddress);
    if (result.connected) {
      setUsername(result.username ?? null);
      setState("connected");
    } else {
      setError(result.error ?? "Could not connect that bot.");
      setState("error");
    }
  }

  async function handleDisconnect() {
    await disconnectTelegramBot(token.trim());
    setState("idle");
    setUsername(null);
    setToken("");
  }

  return (
    <Panel className="p-4">
      <div className="flex items-center gap-3">
        {state === "connected" ? (
          <CheckCircle2 className="h-4 w-4 text-signal-success" />
        ) : (
          <Circle className="h-4 w-4 text-graphite" />
        )}
        <div>
          <div className="text-sm text-platinum">Telegram Agent</div>
          <div className="text-xs text-graphite">
            Connect your own bot \u2014 create one with{" "}
            <a href="https://t.me/BotFather" target="_blank" rel="noreferrer" className="text-signal-info hover:underline">
              @BotFather
            </a>
            , paste its token below. Nobody shares your bot; each user runs their own.
          </div>
        </div>
      </div>

      {state === "connected" ? (
        <div className="mt-4 space-y-2">
          <div className="rounded-md bg-signal-success-dim px-3 py-2.5 text-xs text-signal-success">
            Connected to @{username}. Message it on Telegram \u2014 try "portfolio" or "find whales".
          </div>
          <SecondaryButton onClick={handleDisconnect}>Disconnect</SecondaryButton>
        </div>
      ) : (
        <div className="mt-4 space-y-2">
          <input
            value={token}
            onChange={(e) => setToken(e.target.value)}
            placeholder="Paste your bot token from @BotFather\u2026"
            className="w-full rounded-lg border border-hairline bg-elevated px-3 py-2.5 font-mono text-xs text-platinum placeholder:text-graphite focus:border-graphite-dim focus:outline-none"
          />
          {state === "error" && error && (
            <div className="rounded-md bg-signal-danger-dim px-3 py-2 text-xs text-signal-danger">{error}</div>
          )}
          <PrimaryButton onClick={handleConnect} disabled={state === "connecting" || !token.trim()}>
            {state === "connecting" ? (
              <span className="flex items-center gap-1.5">
                <Loader2 className="h-3.5 w-3.5 animate-spin" /> Connecting\u2026
              </span>
            ) : (
              "Connect Bot"
            )}
          </PrimaryButton>
          <div className="text-[11px] text-graphite">
            Requires the WHALORA backend running (<code className="font-mono">cd server && npm start</code>). Your
            token stays in this server's memory only \u2014 it's never written to disk or sent anywhere else.
          </div>
        </div>
      )}
    </Panel>
  );
}
