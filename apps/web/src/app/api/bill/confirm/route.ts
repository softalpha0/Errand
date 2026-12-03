import { NextResponse } from "next/server";
import { isHash } from "viem";
import { SivanError, confirmUtilityIntent, publicUtility } from "@/lib/sivan-server";

/** Tells Sivan which Celo transaction carried the cNGN for this bill. */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { id?: unknown; celoTxHash?: unknown } | null;
  const id = String(body?.id ?? "");
  const celoTxHash = String(body?.celoTxHash ?? "");
  if (!/^cngnu_[0-9a-zA-Z]{8,40}$/.test(id)) return NextResponse.json({ error: "Unknown bill." }, { status: 400 });
  if (!isHash(celoTxHash)) return NextResponse.json({ error: "That isn't a Celo transaction hash." }, { status: 400 });
  try {
    return NextResponse.json({ intent: publicUtility((await confirmUtilityIntent(id, celoTxHash)).intent) });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Sivan didn't answer." }, { status: e instanceof SivanError ? e.httpStatus : 502 });
  }
}
