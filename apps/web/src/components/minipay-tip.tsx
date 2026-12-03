"use client";

import { useState } from "react";
import { cx } from "./ui";

/**
 * MiniPay is the no-setup way to pay: it is a normal Celo wallet, so there is no fingerprint
 * registration (no CELO needed) and network fees come out of USD₮. Errand runs inside MiniPay's
 * test-page browser (how the first real user paid on 25 Nov).
 */
export function MiniPayTip({ className, compact }: { className?: string; compact?: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={cx("rounded-2xl border border-line-strong bg-card p-4 text-[15px]", className)}>
      <p className="font-semibold">No CELO? Use MiniPay instead</p>
      <p className="mt-1 text-muted">
        Open Errand inside MiniPay and pay from your MiniPay balance. No setup and no CELO needed: network fees come out of your dollars (USD₮).
      </p>
      <button type="button" onClick={() => setOpen((o) => !o)} className="mt-2 text-sm text-accent underline underline-offset-4">
        {open ? "Hide the steps" : "How to open Errand in MiniPay"}
      </button>
      {open ? (
        <ol className={cx("mt-3 flex list-decimal flex-col gap-1.5 pl-5 text-sm", compact ? "" : "text-[15px]")}>
          <li>Open MiniPay and make sure you have some USD₮ in it.</li>
          <li>Go to Settings → About, and tap the version number 7 times.</li>
          <li>Go back to Settings → Developer settings → Load test page.</li>
          <li>
            Type <span className="num text-ink">errand-thgw.vercel.app/app</span> and open it.
          </li>
          <li>Errand connects to MiniPay by itself. Tap a button and pay.</li>
        </ol>
      ) : null}
    </div>
  );
}
