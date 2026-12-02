import { NextResponse } from "next/server";
import { SivanError, getPayoutIntent, publicIntent } from "@/lib/sivan-server";

/** The payout's current state (Sivan has no webhooks for cNGN yet, so the page asks every few seconds). */
export async function GET(req: Request) {
  const id = new URL(req.url).searchParams.get("id") ?? "";
  if (!/^cngn_[0-9a-f-]{36}$/.test(id)) return NextResponse.json({ error: "Unknown payout." }, { status: 400 });
  try {
    const answer = await getPayoutIntent(id);
    return NextResponse.json({ intent: publicIntent(answer.intent) });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Sivan didn't answer." }, { status: e instanceof SivanError ? e.httpStatus : 502 });
  }
}
