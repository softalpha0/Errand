"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { Address } from "viem";
import { currencyByCode } from "@errand/celo/currencies";
import { formatUnitsExact } from "@errand/celo/tokens";
import { Icon, Svg } from "@/components/app-tabs";
import { cx } from "@/components/ui";
import { connectWallet, formatLocal, inMiniPay, loadReceipts, readBalances, readLocalBalance, receiptCurrency, type Receipt } from "@/lib/errand";
import { receiptLink } from "@/lib/receipt-link";
import { loadWallet, readWalletState } from "@/lib/wallet";
import { MiniPayTip } from "@/components/minipay-tip";

const NGN = currencyByCode("NGN")!;

const ACTIONS = [
  { href: "/send?to=bank", label: "To bank", icon: Icon.bank },
  { href: "/send?to=wallet", label: "To wallet", icon: Icon.wallet },
  { href: "/send?to=airtime", label: "Airtime", icon: Icon.phone },
  { href: "/send?to=electricity", label: "Electricity", icon: Icon.bolt },
];

function title(r: Receipt): string {
  if (r.bank) return `₦${r.bank.netNgn.toLocaleString("en-US")} to ${r.bank.bankName} ${r.bank.account}`;
  if (r.bill) return `₦${r.bill.billNgn.toLocaleString("en-US")} ${r.bill.serviceType} · ${r.bill.target}`;
  const { currency, amount } = receiptCurrency(r);
  return `${formatLocal(currency, amount)} to ${r.label || `${r.recipient.slice(0, 6)}…${r.recipient.slice(-4)}`}`;
}

/** The app home: balance, the main actions as big round buttons, recent errands. Phone first. */
export function AppHome() {
  const [address, setAddress] = useState<Address | null>(null);
  const [source, setSource] = useState<"errand" | "minipay" | null>(null);
  const [bal, setBal] = useState<{ ngn: bigint; usdt: bigint } | null>(null);
  const [setupCelo, setSetupCelo] = useState<number | null>(null);
  const [hidden, setHidden] = useState(false);
  const [recent, setRecent] = useState<Receipt[]>([]);
  const [origin, setOrigin] = useState("");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setOrigin(window.location.origin);
    setRecent(loadReceipts().slice(0, 5));
    try {
      setHidden(localStorage.getItem("errand.app.hideBalance") === "1");
    } catch {
      /* storage blocked: show the balance */
    }
    (async () => {
      let a: Address | null = null;
      if (inMiniPay()) {
        a = (await connectWallet().catch(() => null))?.address ?? null;
        if (a) setSource("minipay");
      } else {
        const w = loadWallet();
        if (w) {
          a = w.address as Address;
          setSource("errand");
        }
      }
      setAddress(a);
      setReady(true);
      if (a) {
        const [b, ngn] = await Promise.all([readBalances(a), readLocalBalance(a, NGN)]);
        setBal({ ngn, usdt: b.usdt });
        if (!inMiniPay()) {
          const st = await readWalletState(a);
          const need = (st.setupFee * 110n) / 100n;
          if (!st.registered && st.celo < need) setSetupCelo(Math.ceil(Number(formatUnitsExact(need - st.celo, 18))) + 1);
        }
      }
    })().catch(() => setReady(true));
  }, []);

  function toggleHidden() {
    setHidden((h) => {
      try {
        localStorage.setItem("errand.app.hideBalance", h ? "0" : "1");
      } catch {
        /* not remembered */
      }
      return !h;
    });
  }

  const money = (s: string) => (hidden ? "****" : s);

  return (
    <div>
      <p className="text-[22px] font-semibold">Hi there</p>

      {/* Balance card */}
      <section className="mt-5 rounded-[24px] bg-gradient-to-br from-[#1f8f57] to-[#0f5c37] p-5 text-white shadow-[0_10px_40px_-12px_rgba(53,208,127,0.45)]">
        <div className="flex items-center justify-between">
          <button type="button" onClick={toggleHidden} className="inline-flex items-center gap-2 text-[15px] opacity-90" aria-label={hidden ? "Show balance" : "Hide balance"}>
            {source === "minipay" ? "MiniPay balance" : "Errand wallet"}
            <Svg d={hidden ? Icon.eyeOff : Icon.eye} className="size-5" />
          </button>
          {address ? (
            <Link href="/wallet" className="inline-flex h-10 items-center rounded-full border border-white/40 px-4 text-[15px] font-semibold">
              + Add money
            </Link>
          ) : null}
        </div>
        {!ready ? (
          <p className="mt-4 h-10 w-40 animate-pulse rounded-lg bg-white/15" />
        ) : address ? (
          <>
            <p className="num mt-3 text-[40px] leading-none font-bold tracking-tight">{bal ? money(formatLocal(NGN, bal.ngn)) : "…"}</p>
            <p className="num mt-2 text-[15px] opacity-90">{bal ? money(`$${Number(formatUnitsExact(bal.usdt, 6)).toFixed(2)} in dollars (USD₮)`) : " "}</p>
          </>
        ) : (
          <div className="mt-3">
            <p className="text-[17px] leading-snug opacity-95">Create your Errand wallet to send money. It takes a minute and uses your fingerprint or face.</p>
            <Link href="/wallet" className="mt-4 inline-flex h-12 items-center rounded-full bg-white px-5 text-[16px] font-semibold text-[#0f5c37]">
              Create my wallet
            </Link>
          </div>
        )}
      </section>
      {ready && !address ? <MiniPayTip className="mt-4" compact /> : null}

      {setupCelo !== null ? (
        <section className="mt-4 rounded-[24px] border border-ask/40 bg-ask/10 p-5 text-[15px]">
          <p className="text-[17px] font-semibold">One step before your first payment</p>
          <p className="mt-1">
            Add about <strong className="num">{setupCelo} CELO</strong> to your Errand wallet, once. It sets up your fingerprint on Celo (about $0.55). After that, payments only
            take a tiny fee in dollars.
          </p>
          <Link href="/wallet" className="mt-3 inline-flex h-11 items-center rounded-full bg-accent px-5 font-semibold text-accent-ink">
            + Add CELO
          </Link>
          <MiniPayTip className="mt-4" compact />
        </section>
      ) : null}

      {/* Main actions */}
      <section className="mt-5 rounded-[24px] border border-line bg-card px-2 py-5">
        <ul className="grid grid-cols-4 gap-1">
          {ACTIONS.map((a) => (
            <li key={a.href}>
              <Link href={a.href} className="flex flex-col items-center gap-2 rounded-2xl py-1 text-center">
                <span className="grid size-14 place-items-center rounded-full bg-accent text-accent-ink">
                  <Svg d={a.icon} className="size-7" />
                </span>
                <span className="text-[13px] leading-tight font-medium">{a.label}</span>
              </Link>
            </li>
          ))}
        </ul>
        <div className="mt-5 flex justify-center gap-6 border-t border-line pt-4 text-[14px]">
          <Link href="/send" className="text-muted hover:text-ink">
            Other currencies
          </Link>
          <Link href="/errand" className="text-muted hover:text-ink">
            Advanced
          </Link>
          <Link href="/session" className="text-muted hover:text-ink">
            Spending limits
          </Link>
        </div>
      </section>

      {/* Recent */}
      <section className="mt-5 rounded-[24px] border border-line bg-card">
        <div className="flex items-center justify-between px-5 pt-4 pb-2">
          <h2 className="text-[17px] font-semibold">Recent</h2>
        </div>
        {recent.length === 0 ? (
          <p className="px-5 pb-5 text-[15px] text-muted">Your payments will show here.</p>
        ) : (
          <ul className="divide-y divide-line">
            {recent.map((r) => (
              <li key={r.id}>
                <a href={r.status === "done" && origin ? receiptLink(r, origin) : undefined} className="flex items-center gap-3 px-5 py-3.5">
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-sunken text-muted">
                    <Svg d={r.bank ? Icon.bank : r.bill ? (r.bill.serviceType === "electricity" ? Icon.bolt : Icon.phone) : Icon.wallet} className="size-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px]">{title(r)}</span>
                    <span className="block text-[13px] text-muted">{new Date(r.createdAt).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</span>
                  </span>
                  <span className={cx("shrink-0 text-[13px] font-semibold", r.status === "done" ? "text-accent" : "text-block")}>{r.status === "done" ? "Paid" : "Stopped"}</span>
                </a>
              </li>
            ))}
          </ul>
        )}
      </section>

      <p className="mt-6 text-center text-[13px] text-muted">You keep your keys. Errand never holds your money.</p>
    </div>
  );
}
