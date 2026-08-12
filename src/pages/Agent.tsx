import { useState, useRef, useEffect } from "react";
import { useAccount } from "wagmi";
import { Send, Loader2, AlertTriangle } from "lucide-react";
import { chat, getAgentStatus, type AgentStatus } from "../services/ai";
import { ModeTag } from "../components/ui";

interface Turn {
  role: "user" | "agent";
  text: string;
  pending?: boolean;
}

const PROMPTS = [
  "Analyze my portfolio",
  "Find whales accumulating ETH",
  "Find new opportunities",
  "Why is my risk high?",
  "Build a $2,000 strategy",
  "Show me what changed today",
];

export default function Agent() {
  const { address } = useAccount();
  const [status, setStatus] = useState<AgentStatus | null>(null);
  const [turns, setTurns] = useState<Turn[]>([{ role: "agent", text: "What do you want to do?" }]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    getAgentStatus().then(setStatus);
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [turns]);

  async function send(text: string) {
    if (!text.trim() || busy) return;
    setInput("");
    setBusy(true);
    setTurns((t) => [...t, { role: "user", text }, { role: "agent", text: "", pending: true }]);

    const reply = await chat(text, address ?? null);

    setTurns((t) => {
      const copy = [...t];
      copy[copy.length - 1] = { role: "agent", text: reply.message };
      return copy;
    });
    setBusy(false);
  }

  const mode: "REAL" | "DEMO" = status?.configured ? "REAL" : "DEMO";

  return (
    <div className="flex h-[calc(100vh-160px)] max-w-2xl flex-col md:h-[calc(100vh-110px)]">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold">AI Command Center</h1>
          <p className="mt-1 text-sm text-graphite">A real Claude-backed agent, not keyword matching.</p>
        </div>
        <ModeTag mode={mode} />
      </div>

      {status && !status.configured && (
        <div className="mb-4 flex items-start gap-2 rounded-lg border border-signal-warning/30 bg-signal-warning-dim px-3.5 py-3 text-xs text-signal-warning">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>
            {status.reachable
              ? "ANTHROPIC_API_KEY isn't set on the backend yet \u2014 add it to server/.env and restart the server to enable real replies."
              : "Backend not reachable. Run \"npm start\" inside /server."}
          </span>
        </div>
      )}

      <div className="flex-1 space-y-4 overflow-y-auto pr-1">
        {turns.map((t, i) => (
          <TurnBubble key={i} turn={t} />
        ))}
        <div ref={endRef} />
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        {PROMPTS.map((p) => (
          <button
            key={p}
            onClick={() => send(p)}
            disabled={busy}
            className="rounded-full border border-hairline-soft px-3 py-1.5 text-xs text-graphite transition hover:border-graphite-dim hover:text-silver disabled:opacity-40"
          >
            {p}
          </button>
        ))}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
        className="mt-3 flex items-center gap-2 rounded-lg border border-hairline bg-panel px-3 py-2.5"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="What do you want to do?"
          className="flex-1 bg-transparent text-sm text-platinum placeholder:text-graphite focus:outline-none"
        />
        <button
          type="submit"
          disabled={busy}
          className="rounded-md bg-platinum p-1.5 text-void transition hover:bg-white disabled:opacity-40"
        >
          <Send className="h-3.5 w-3.5" />
        </button>
      </form>
    </div>
  );
}

function TurnBubble({ turn }: { turn: Turn }) {
  if (turn.role === "user") {
    return (
      <div className="flex justify-end">
        <div className="max-w-[85%] rounded-xl rounded-tr-sm bg-elevated px-3.5 py-2.5 text-sm text-platinum">
          {turn.text}
        </div>
      </div>
    );
  }

  return (
    <div className="flex justify-start">
      {turn.pending ? (
        <div className="flex items-center gap-2 rounded-xl rounded-tl-sm border border-hairline bg-panel px-3.5 py-2.5 text-xs text-graphite">
          <Loader2 className="h-3.5 w-3.5 animate-spin" /> Thinking\u2026
        </div>
      ) : (
        <div className="max-w-[90%] rounded-xl rounded-tl-sm bg-elevated px-3.5 py-2.5 text-sm leading-relaxed text-platinum">
          {turn.text}
        </div>
      )}
    </div>
  );
}
