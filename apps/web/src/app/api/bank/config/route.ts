import { NextResponse } from "next/server";
import { sivanConfigured } from "@/lib/sivan-server";

/** Whether bank payouts (Sivan) are set up on this site, and in which environment. */
export function GET() {
  return NextResponse.json(sivanConfigured());
}
