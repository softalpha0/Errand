import { NextResponse } from "next/server";
import { isHash } from "viem";
import { SivanError, confirmPayoutIntent, publicIntent } from "@/lib/sivan-server";

/** Tells Sivan which Celo transaction carried the cNGN. Sivan checks the Transfer log itself. */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { id?: unknown; celoTxHash?: unknown } | null;
  const id = String(body?.id ?? "");
  const celoTxHash = String(body?.celoTxHash ?? "");
  if (!/^cngn_[0-9a-f-]{36}$/.test(id)) return NextResponse.json({ error: "Unknown payout." }, { status: 400 });
  if (!isHash(celoTxHash)) return NextResponse.json({ error: "That isn't a Celo transaction hash." }, { status: 400 });
  try {
    const answer = await confirmPayoutIntent(id, celoTxHash);
    return NextResponse.json({ intent: publicIntent(answer.intent) });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Sivan didn't answer." }, { status: e instanceof SivanError ? e.httpStatus : 502 });
  }
}
