/**
 * Sivan cNGN → NGN bank payouts (server side; the key never reaches the browser).
 *
 * Endpoints, auth and every field name below come from Sivan's own answers (Samson, Telegram,
 * 2 Dec 2026) and a real sandbox run the same day (intent cngn_d4d1674b…, SANDBOX_SIMULATED):
 *   POST /api/v1/cngn/payout-intents            { cngnAmount, bankCode, accountNumber, senderWallet, agentId }
 *   POST /api/v1/cngn/payout-intents/:id/confirm { celoTxHash }
 *   GET  /api/v1/cngn/payout-intents/:id
 *   Authorization: Bearer sk_test_… | sk_live_…
 * The sender is read from the cNGN Transfer log (works for Altana relayed txs); extra calldata
 * (our ERC-8021 tag) is accepted; a failed or reversed payout is refunded on chain to the sender.
 */

export const SIVAN_BASE = (process.env.SIVAN_API_URL?.trim() || "https://api.sivantech.online").replace(/\/+$/, "");

export type SivanIntent = {
  id: string;
  environment: "sandbox" | "live" | string;
  agentId: string | null;
  merchantTxRef: string;
  celoTxHash: string | null;
  senderWallet: string;
  treasuryWallet: string;
  expectedCngnRaw: string;
  receivedCngnRaw: string | null;
  grossNgn: number;
  unifiedFeeNgn: number;
  netPayoutNgn: number;
  bankCode: string;
  bankName: string;
  accountNumber: string;
  accountName: string;
  status: string;
  providerReference: string | null;
  fraudVerdict?: string;
  refundStatus?: string;
  refundTxHash?: string | null;
  refundError?: string | null;
  createdAt: string;
  expiresAt: string;
  verifiedAt: string | null;
  completedAt: string | null;
};

export type SivanAnswer = { status: string; intent: SivanIntent; instructions?: { treasuryWallet: string; expectedCngnRaw: string; confirmEndpoint: string } };

export class SivanError extends Error {
  constructor(
    message: string,
    readonly httpStatus: number,
  ) {
    super(message);
  }
}

function key(): string | null {
  const k = process.env.SIVAN_API_KEY?.trim();
  return k && /^sk_(test|live)_/.test(k) ? k : null;
}

export function sivanConfigured(): { enabled: boolean; environment: "sandbox" | "live" | null } {
  const k = key();
  return { enabled: Boolean(k), environment: k ? (k.startsWith("sk_live_") ? "live" : "sandbox") : null };
}

async function call(path: string, init: { method: "GET" | "POST"; body?: unknown }): Promise<SivanAnswer> {
  const k = key();
  if (!k) throw new SivanError("Bank payouts aren't set up on this site yet.", 503);
  const res = await fetch(`${SIVAN_BASE}${path}`, {
    method: init.method,
    headers: { authorization: `Bearer ${k}`, ...(init.body ? { "content-type": "application/json" } : {}) },
    ...(init.body ? { body: JSON.stringify(init.body) } : {}),
    signal: AbortSignal.timeout(30_000),
    cache: "no-store",
  });
  const json = (await res.json().catch(() => null)) as (SivanAnswer & { error?: { code?: string; message?: string } | string; message?: string; requestId?: string }) | null;
  if (!res.ok || !json?.intent) {
    // Plain words for the two failures seen live (3 Dec 2026): a key Sivan doesn't accept, and Sivan's own service being down.
    const ref = json?.requestId ? ` (Sivan ref ${json.requestId})` : "";
    // Sivan's own explanation wins when it has one (e.g. a 500 "Bank resolution failed: We could not confirm
    // that account…"); "not responding" only when the service itself is down (503 UPSTREAM_UNAVAILABLE).
    const sivanSays = typeof json?.error === "object" ? json.error.message : undefined;
    const down = res.status === 502 || res.status === 503 || res.status === 504 || json?.error === "UPSTREAM_UNAVAILABLE";
    const msg =
      res.status === 401
        ? "Sivan didn't accept Errand's key, so nothing was sent. The site owner needs to check the Sivan key."
        : down
          ? `Sivan's payout service isn't responding right now, so nothing was sent. Try again in a few minutes${ref}.`
          : (sivanSays?.replace(/^Bank resolution failed:\s*/, "") ?? json?.message ?? `Sivan answered ${res.status}.`) + " Nothing was sent.";
    throw new SivanError(msg, res.status >= 400 && res.status < 500 ? 400 : 502);
  }
  return json;
}

export function createPayoutIntent(input: { cngnAmount: number; bankCode: string; accountNumber: string; senderWallet: string; agentId: string }) {
  return call("/api/v1/cngn/payout-intents", { method: "POST", body: input });
}

export function confirmPayoutIntent(id: string, celoTxHash: string) {
  return call(`/api/v1/cngn/payout-intents/${encodeURIComponent(id)}/confirm`, { method: "POST", body: { celoTxHash } });
}

export function getPayoutIntent(id: string) {
  return call(`/api/v1/cngn/payout-intents/${encodeURIComponent(id)}`, { method: "GET" });
}

/** What the browser gets: everything needed to pay and show, nothing Sivan-internal. */
export function publicIntent(i: SivanIntent) {
  return {
    id: i.id,
    environment: i.environment,
    treasuryWallet: i.treasuryWallet,
    expectedCngnRaw: i.expectedCngnRaw,
    receivedCngnRaw: i.receivedCngnRaw,
    grossNgn: i.grossNgn,
    feeNgn: i.unifiedFeeNgn,
    netNgn: i.netPayoutNgn,
    bankCode: i.bankCode,
    bankName: i.bankName,
    accountNumber: i.accountNumber,
    accountName: i.accountName,
    status: i.status,
    providerReference: i.providerReference,
    refundStatus: i.refundStatus ?? null,
    refundTxHash: i.refundTxHash ?? null,
    celoTxHash: i.celoTxHash,
    expiresAt: i.expiresAt,
    completedAt: i.completedAt,
  };
}

/**
 * Bills (Sivan cNGN utility intents). Route and fields from Sivan's MCP tool schema and a sandbox run
 * from Benjamin's PC on 3 Dec 2026 (cngnu_344d… airtime ₦500 fee 0; cngnu_704d… electricity ₦1,000
 * fee ₦100 added on top, verifiedCustomerName returned):
 *   POST /api/v1/cngn/utility-intents { serviceType, amountNgn, phoneNumber+network | meterNumber+disco+meterType, senderWallet, agentId }
 *   POST /api/v1/cngn/utility-intents/:id/confirm { celoTxHash }
 *   GET  /api/v1/cngn/utility-intents/:id
 */
export type SivanUtilityIntent = {
  id: string;
  environment: string;
  serviceType: string;
  targetPayload: Record<string, string>;
  verifiedCustomerName: string | null;
  billAmountNgn: number;
  feeNgn: number;
  totalCngn: number;
  expectedCngnRaw: string;
  receivedCngnRaw: string | null;
  treasuryWallet: string;
  status: string;
  celoTxHash: string | null;
  utilityReceiptRef: string | null;
  electricityToken: string | null;
  failureReason: string | null;
  expiresAt: string;
  completedAt: string | null;
};

type UtilityAnswer = { status: string; intent: SivanUtilityIntent };

async function utilityCall(path: string, init: { method: "GET" | "POST"; body?: unknown }): Promise<UtilityAnswer> {
  return (await call(path, init)) as unknown as UtilityAnswer;
}

export function createUtilityIntent(input: Record<string, string | number>) {
  return utilityCall("/api/v1/cngn/utility-intents", { method: "POST", body: input });
}

export function confirmUtilityIntent(id: string, celoTxHash: string) {
  return utilityCall(`/api/v1/cngn/utility-intents/${encodeURIComponent(id)}/confirm`, { method: "POST", body: { celoTxHash } });
}

export function getUtilityIntent(id: string) {
  return utilityCall(`/api/v1/cngn/utility-intents/${encodeURIComponent(id)}`, { method: "GET" });
}

export function publicUtility(i: SivanUtilityIntent) {
  return {
    id: i.id,
    environment: i.environment,
    serviceType: i.serviceType,
    target: i.targetPayload,
    customerName: i.verifiedCustomerName,
    billNgn: i.billAmountNgn,
    feeNgn: i.feeNgn,
    totalCngn: i.totalCngn,
    expectedCngnRaw: i.expectedCngnRaw,
    treasuryWallet: i.treasuryWallet,
    status: i.status,
    celoTxHash: i.celoTxHash,
    receiptRef: i.utilityReceiptRef,
    token: i.electricityToken,
    failureReason: i.failureReason,
    expiresAt: i.expiresAt,
    completedAt: i.completedAt,
  };
}
