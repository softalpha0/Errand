/**
 * Nigerian bills through Sivan (cNGN utility intents), browser and server shared.
 *
 * Only what Sivan's own schema names (MCP tool `sivan_cngn_utility_intent`, read 2 Dec 2026) and its
 * sandbox confirmed (3 Dec 2026): airtime (₦100 min, no fee) and electricity (₦1,000 min, ₦100 fee
 * added on top; the meter owner's name comes back before paying; a meter token after). Data needs a
 * plan id from a plan list Sivan hasn't shared yet, so it isn't offered.
 */
import type { Hex } from "viem";

export type BillType = "airtime" | "electricity";

/** Networks named in Sivan's schema. */
export const NETWORKS = ["MTN", "Airtel", "Glo", "9mobile"] as const;
/** DisCos named in Sivan's schema (IKEDC confirmed in the sandbox). Others once Sivan lists them. */
export const DISCOS = [
  { code: "IKEDC", name: "Ikeja Electric (IKEDC)" },
  { code: "EKEDC", name: "Eko Electricity (EKEDC)" },
] as const;

export const BILL_RULES: Record<BillType, { min: number; max: number; feeNgn: number; label: string }> = {
  airtime: { min: 100, max: 50_000, feeNgn: 0, label: "Airtime" },
  electricity: { min: 1_000, max: 50_000, feeNgn: 100, label: "Electricity" },
};

export const isNigerianPhone = (s: string) => /^0[789][01]\d{8}$/.test(s);
export const isMeterNumber = (s: string) => /^\d{6,13}$/.test(s);

export type BillInput =
  | { serviceType: "airtime"; amountNgn: number; phoneNumber: string; network: string }
  | { serviceType: "electricity"; amountNgn: number; meterNumber: string; disco: string; meterType: "prepaid" | "postpaid" };

/** Plain-language problem with a bill request, or null. Runs in the browser and again on the server. */
export function checkBill(b: BillInput): string | null {
  const rule = BILL_RULES[b.serviceType];
  if (!rule) return "Pick airtime or electricity.";
  if (!Number.isInteger(b.amountNgn) || b.amountNgn < rule.min || b.amountNgn > rule.max)
    return `${rule.label} is ₦${rule.min.toLocaleString("en-US")} to ₦${rule.max.toLocaleString("en-US")}, in whole naira.`;
  if (b.serviceType === "airtime") {
    if (!isNigerianPhone(b.phoneNumber)) return "Enter an 11-digit Nigerian phone number, like 08012345678.";
    if (!(NETWORKS as readonly string[]).includes(b.network)) return "Pick the network.";
  } else {
    if (!isMeterNumber(b.meterNumber)) return "Enter the meter number (digits only).";
    if (!DISCOS.some((d) => d.code === b.disco)) return "Pick the electricity company.";
    if (b.meterType !== "prepaid" && b.meterType !== "postpaid") return "Pick prepaid or postpaid.";
  }
  return null;
}

export type BillIntent = {
  id: string;
  environment: string;
  serviceType: BillType;
  target: Record<string, string>;
  customerName: string | null;
  billNgn: number;
  feeNgn: number;
  totalCngn: number;
  expectedCngnRaw: string;
  treasuryWallet: `0x${string}`;
  status: string;
  celoTxHash: string | null;
  receiptRef: string | null;
  token: string | null;
  failureReason: string | null;
  expiresAt: string;
  completedAt: string | null;
};

/** Errand pays exactly what it agreed: the bill typed plus Sivan's published fee, 1 cNGN per naira. */
export function billIntentMatches(i: BillIntent, b: BillInput): boolean {
  const fee = BILL_RULES[b.serviceType].feeNgn;
  return i.serviceType === b.serviceType && i.billNgn === b.amountNgn && i.feeNgn === fee && i.expectedCngnRaw === (BigInt(b.amountNgn + fee) * 1_000_000n).toString();
}

/** "08012345678" → "0801•••5678"; meter "45012345678" → "••••5678". */
export function maskTarget(i: Pick<BillIntent, "serviceType" | "target">): string {
  if (i.serviceType === "airtime") {
    const p = i.target.phoneNumber ?? "";
    return `${i.target.network ?? ""} ${p.length > 8 ? `${p.slice(0, 4)}•••${p.slice(-4)}` : p}`.trim();
  }
  const m = i.target.meterNumber ?? "";
  return `${i.target.disco ?? ""} meter ${m.length > 4 ? `••••${m.slice(-4)}` : m}`.trim();
}

const SETTLED = new Set(["COMPLETED", "FAILED", "REFUNDED", "SANDBOX_SIMULATED", "EXPIRED", "PAYOUT_FAILED", "PAYOUT_REVERSED"]);
export const billSettled = (s: string) => SETTLED.has(s);
export const billPaid = (s: string) => s === "COMPLETED" || s === "SANDBOX_SIMULATED";

export const SANDBOX_BILL_TX: Hex = `0x${"5b".repeat(32)}`;

async function call<T>(path: string, body?: unknown): Promise<T> {
  const res = await fetch(path, body ? { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) } : { cache: "no-store" });
  const json = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) throw new Error(json.error ?? `Bill payment service answered ${res.status}.`);
  return json;
}

export async function createBillIntent(b: BillInput & { senderWallet: string }): Promise<BillIntent> {
  return (await call<{ intent: BillIntent }>("/api/bill/intent", b)).intent;
}
export async function confirmBillIntent(id: string, celoTxHash: Hex): Promise<BillIntent> {
  return (await call<{ intent: BillIntent }>("/api/bill/confirm", { id, celoTxHash })).intent;
}
export async function billIntentStatus(id: string): Promise<BillIntent> {
  return (await call<{ intent: BillIntent }>(`/api/bill/status?id=${encodeURIComponent(id)}`)).intent;
}

export async function waitForBill(id: string, onUpdate: (i: BillIntent) => void, maxMs = 5 * 60_000): Promise<BillIntent> {
  const until = Date.now() + maxMs;
  let last = await billIntentStatus(id);
  onUpdate(last);
  while (!billSettled(last.status) && Date.now() < until) {
    await new Promise((r) => setTimeout(r, 5_000));
    last = await billIntentStatus(id).catch(() => last);
    onUpdate(last);
  }
  return last;
}

export function describeBillStatus(status: string): string {
  switch (status) {
    case "AWAITING_CNGN":
      return "Waiting for the cNGN";
    case "SANDBOX_SIMULATED":
      return "Paid (sandbox: simulated, no money moved)";
    case "COMPLETED":
      return "Paid";
    case "EXPIRED":
      return "Expired before the cNGN arrived";
    default:
      return status.includes("FAIL") || status.includes("REFUND") ? "Not paid: Sivan refunds the cNGN to your wallet" : `Sivan: ${status.toLowerCase().replace(/_/g, " ")}`;
  }
}
