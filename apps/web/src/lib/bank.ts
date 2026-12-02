/**
 * Bank payouts through Sivan, browser side. The Sivan key lives on the server (/api/bank/*).
 *
 * Flow: create an intent (Sivan names the account holder and its fee) → the user confirms →
 * Errand converts USD₮ to exactly `expectedCngnRaw` cNGN and pays it to `treasuryWallet` (a normal,
 * tagged Errand errand) → confirm with that payout tx → ask for the status until it settles.
 * With a sandbox key nothing is sent on Celo: the confirm uses a placeholder hash and Sivan
 * answers SANDBOX_SIMULATED, so a sandbox intent can never take real cNGN.
 */
import type { Hex } from "viem";

export type BankIntent = {
  id: string;
  environment: string;
  treasuryWallet: `0x${string}`;
  expectedCngnRaw: string;
  receivedCngnRaw: string | null;
  grossNgn: number;
  feeNgn: number;
  netNgn: number;
  bankCode: string;
  bankName: string;
  accountNumber: string;
  accountName: string;
  status: string;
  providerReference: string | null;
  refundStatus: string | null;
  refundTxHash: string | null;
  celoTxHash: string | null;
  expiresAt: string;
  completedAt: string | null;
};

export type BankConfig = { enabled: boolean; environment: "sandbox" | "live" | null };

/** Statuses after which nothing more happens (from Sivan, 2 Dec 2026). */
const SETTLED = new Set(["COMPLETED", "PAYOUT_FAILED", "PAYOUT_REVERSED", "SANDBOX_SIMULATED", "EXPIRED"]);
export const isSettled = (status: string) => SETTLED.has(status);
export const isPaid = (status: string) => status === "COMPLETED" || status === "SANDBOX_SIMULATED";

/** Placeholder hash for sandbox confirms: Sivan's sandbox accepts any 66-character hash and checks nothing on chain. */
export const SANDBOX_TX_HASH: Hex = `0x${"5a".repeat(32)}`;

/** Leave enough time to convert and pay before Sivan's 15-minute intent expires. */
export const MIN_TIME_LEFT_MS = 4 * 60_000;

async function call<T>(path: string, body?: unknown): Promise<T> {
  const res = await fetch(path, body ? { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) } : { cache: "no-store" });
  const json = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) throw new Error(json.error ?? `Bank payout service answered ${res.status}.`);
  return json;
}

export const bankConfig = () => call<BankConfig>("/api/bank/config");

export async function createBankIntent(input: { amountNgn: number; bankCode: string; accountNumber: string; senderWallet: string }): Promise<BankIntent> {
  return (await call<{ intent: BankIntent }>("/api/bank/intent", input)).intent;
}

export async function confirmBankIntent(id: string, celoTxHash: Hex): Promise<BankIntent> {
  return (await call<{ intent: BankIntent }>("/api/bank/confirm", { id, celoTxHash })).intent;
}

export async function bankIntentStatus(id: string): Promise<BankIntent> {
  return (await call<{ intent: BankIntent }>(`/api/bank/status?id=${encodeURIComponent(id)}`)).intent;
}

/** Asks every 5 s until the payout settles or `maxMs` passes; returns the last answer. */
export async function waitForPayout(id: string, onUpdate: (i: BankIntent) => void, maxMs = 5 * 60_000): Promise<BankIntent> {
  const until = Date.now() + maxMs;
  let last = await bankIntentStatus(id);
  onUpdate(last);
  while (!isSettled(last.status) && Date.now() < until) {
    await new Promise((r) => setTimeout(r, 5_000));
    last = await bankIntentStatus(id).catch(() => last);
    onUpdate(last);
  }
  return last;
}

/** Plain words for Sivan's statuses. */
export function describeStatus(status: string): string {
  switch (status) {
    case "AWAITING_CNGN":
      return "Waiting for the cNGN";
    case "SANDBOX_SIMULATED":
      return "Paid (sandbox: simulated, no money moved)";
    case "COMPLETED":
      return "Paid to the bank account";
    case "PAYOUT_FAILED":
      return "Bank payout failed: the cNGN is refunded to your wallet";
    case "PAYOUT_REVERSED":
      return "The bank reversed it: the cNGN is refunded to your wallet";
    case "EXPIRED":
      return "Expired before the cNGN arrived";
    default:
      return `Sivan: ${status.toLowerCase().replace(/_/g, " ")}`;
  }
}
