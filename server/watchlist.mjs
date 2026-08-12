import { readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

/**
 * The "add multiple accounts to track" feature. Each entry is a real
 * address the user wants WHALORA to watch — a personal wallet, a
 * Polymarket account, a whale they found. Persisted to a JSON file next
 * to this module so it survives server restarts (in-memory alone would
 * lose the watchlist every time you restart the backend).
 */

const STORE_PATH = fileURLToPath(new URL("./watchlist.json", import.meta.url));

async function readStore() {
  if (!existsSync(STORE_PATH)) return [];
  try {
    const raw = await readFile(STORE_PATH, "utf-8");
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

async function writeStore(entries) {
  await writeFile(STORE_PATH, JSON.stringify(entries, null, 2));
}

export async function listAccounts() {
  return readStore();
}

export async function addAccount({ address, label, kind }) {
  const entries = await readStore();
  if (entries.some((e) => e.address.toLowerCase() === address.toLowerCase() && e.kind === kind)) {
    throw new Error("That account is already on the watchlist.");
  }
  const entry = { id: `${kind}-${address.toLowerCase()}`, address, label: label || null, kind, addedAt: Date.now() };
  entries.push(entry);
  await writeStore(entries);
  return entry;
}

export async function removeAccount(id) {
  const entries = await readStore();
  const next = entries.filter((e) => e.id !== id);
  await writeStore(next);
  return next.length !== entries.length;
}
