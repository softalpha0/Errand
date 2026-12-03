import { NextResponse } from "next/server";
import { SivanError, getUtilityIntent, publicUtility } from "@/lib/sivan-server";

/** The bill's current state (no webhooks yet, so the page asks every few seconds). */
export async function GET(req: Request) {
  const id = new URL(req.url).searchParams.get("id") ?? "";
  if (!/^cngnu_[0-9a-zA-Z]{8,40}$/.test(id)) return NextResponse.json({ error: "Unknown bill." }, { status: 400 });
  try {
    return NextResponse.json({ intent: publicUtility((await getUtilityIntent(id)).intent) });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Sivan didn't answer." }, { status: e instanceof SivanError ? e.httpStatus : 502 });
  }
}
