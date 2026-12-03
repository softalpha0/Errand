import { NextResponse } from "next/server";
import { isAddress } from "viem";
import { checkBill, type BillInput } from "@/lib/bills";
import { SivanError, createUtilityIntent, publicUtility } from "@/lib/sivan-server";

/** Creates a Sivan bill intent (airtime or electricity). Sivan answers with its fee, the exact cNGN and, for electricity, the meter owner's name. Nothing is paid here. */
export async function POST(req: Request) {
  const raw = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const senderWallet = String(raw?.senderWallet ?? "");
  const serviceType = String(raw?.serviceType ?? "");
  const amountNgn = Number(raw?.amountNgn);
  const bill: BillInput =
    serviceType === "electricity"
      ? { serviceType, amountNgn, meterNumber: String(raw?.meterNumber ?? ""), disco: String(raw?.disco ?? ""), meterType: raw?.meterType === "postpaid" ? "postpaid" : "prepaid" }
      : { serviceType: "airtime", amountNgn, phoneNumber: String(raw?.phoneNumber ?? ""), network: String(raw?.network ?? "") };
  if (serviceType !== "airtime" && serviceType !== "electricity") return NextResponse.json({ error: "Pick airtime or electricity." }, { status: 400 });
  const problem = checkBill(bill);
  if (problem) return NextResponse.json({ error: problem }, { status: 400 });
  if (!isAddress(senderWallet, { strict: false })) return NextResponse.json({ error: "Choose the wallet you pay from first." }, { status: 400 });
  try {
    const answer = await createUtilityIntent({ ...bill, senderWallet, agentId: "214" });
    return NextResponse.json({ intent: publicUtility(answer.intent) });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Sivan didn't answer." }, { status: e instanceof SivanError ? e.httpStatus : 502 });
  }
}
