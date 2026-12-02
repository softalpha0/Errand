/**
 * Nigerian banks for Sivan bank payouts. Only codes Sivan resolved in its sandbox are listed
 * (the name in brackets is Sivan's own `bankName`; checked 2 Dec 2026).
 */
export type Bank = { code: string; name: string };

export const BANKS: Bank[] = [
  { code: "044", name: "Access Bank" },
  { code: "058", name: "GTBank (Guaranty Trust Bank)" },
];

/** Sivan Tier 1 live limits (Samson, 2 Dec 2026): ₦2,000–₦50,000 per payout. */
export const BANK_MIN_NGN = 2_000;
export const BANK_MAX_NGN = 50_000;

export function bankByCode(code: string): Bank | undefined {
  return BANKS.find((b) => b.code === code);
}

/** "0123456789" → "••••6789": the receipt never shows a full account number. */
export function maskAccount(n: string): string {
  return n.length > 4 ? `••••${n.slice(-4)}` : n;
}
