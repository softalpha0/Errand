import { NextResponse } from "next/server";
import { isAddress } from "viem";
import { BANK_MAX_NGN, BANK_MIN_NGN, bankByCode } from "@/lib/banks";
import { SivanError, createPayoutIntent, publicIntent } from "@/lib/sivan-server";

/**
 * Creates a Sivan payout intent: Sivan looks the account up (NIBSS) and answers with the account
 * holder's name, its fee, the treasury wallet and the exact cNGN to send. Nothing is paid here.
 */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { amountNgn?: unknown; bankCode?: unknown; accountNumber?: unknown; senderWallet?: unknown } | null;
  const amountNgn = Number(body?.amountNgn);
  const bankCode = String(body?.bankCode ?? "");
  const accountNumber = String(body?.accountNumber ?? "").replace(/\s/g, "");
  const senderWallet = String(body?.senderWallet ?? "");
  if (!Number.isInteger(amountNgn) || amountNgn < BANK_MIN_NGN || amountNgn > BANK_MAX_NGN) {
    return NextResponse.json({ error: `Bank payouts are ₦${BANK_MIN_NGN.toLocaleString("en-US")} to ₦${BANK_MAX_NGN.toLocaleString("en-US")}, in whole naira.` }, { status: 400 });
  }
  if (!bankByCode(bankCode)) return NextResponse.json({ error: "Pick a bank from the list." }, { status: 400 });
  if (!/^\d{10}$/.test(accountNumber)) return NextResponse.json({ error: "A Nigerian account number has 10 digits." }, { status: 400 });
  if (!isAddress(senderWallet, { strict: false })) return NextResponse.json({ error: "Choose the wallet you pay from first." }, { status: 400 });
  try {
    const answer = await createPayoutIntent({ cngnAmount: amountNgn, bankCode, accountNumber, senderWallet, agentId: "214" });
    return NextResponse.json({ intent: publicIntent(answer.intent) });
  } catch (e) {
    const status = e instanceof SivanError ? e.httpStatus : 502;
    return NextResponse.json({ error: e instanceof Error ? e.message : "Sivan didn't answer." }, { status });
  }
}
