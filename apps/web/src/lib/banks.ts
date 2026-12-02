/**
 * Nigerian banks for Sivan bank payouts. Only codes Sivan resolved in its sandbox are listed
 * (each code returned Sivan's own `bankName` in a sandbox run on 2 Dec 2026; 076, 082, 101 and
 * 301 came back unresolved and are left out).
 */
export type Bank = { code: string; name: string };

export const BANKS: Bank[] = [
  { code: "999992", name: "OPay" },
  { code: "50515", name: "Moniepoint" },
  { code: "999991", name: "PalmPay" },
  { code: "50211", name: "Kuda" },
  { code: "044", name: "Access Bank" },
  { code: "050", name: "Ecobank" },
  { code: "070", name: "Fidelity Bank" },
  { code: "011", name: "First Bank" },
  { code: "214", name: "FCMB (First City Monument Bank)" },
  { code: "058", name: "GTBank (Guaranty Trust Bank)" },
  { code: "221", name: "Stanbic IBTC Bank" },
  { code: "232", name: "Sterling Bank" },
  { code: "032", name: "Union Bank" },
  { code: "033", name: "UBA (United Bank for Africa)" },
  { code: "035", name: "Wema Bank" },
  { code: "057", name: "Zenith Bank" },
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
