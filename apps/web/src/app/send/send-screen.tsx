"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { Address } from "viem";
import { LOCAL_CURRENCIES, toAtomic, type LocalCurrency } from "@errand/celo/currencies";
import { formatUnitsExact } from "@errand/celo/tokens";
import { Button, ErrorNote, cx, inputClass } from "@/components/ui";
import { MIN_TIME_LEFT_MS, SANDBOX_TX_HASH, bankConfig, confirmBankIntent, createBankIntent, describeStatus, isPaid, waitForPayout, type BankConfig, type BankIntent } from "@/lib/bank";
import { BANKS, BANK_MAX_NGN, BANK_MIN_NGN, maskAccount } from "@/lib/banks";
import { BILL_RULES, DISCOS, NETWORKS, SANDBOX_BILL_TX, billIntentMatches, billPaid, confirmBillIntent, createBillIntent, describeBillStatus, isNigerianPhone, maskTarget, waitForBill, type BillIntent } from "@/lib/bills";
import {
  connectWallet,
  currencyAvailability,
  formatLocal,
  hasBrowserWallet,
  inMiniPay,
  previewCost,
  readBalances,
  readLocalBalance,
  runDirectPayout,
  runErrand,
  runPasskeyErrand,
  runSessionErrand,
  saveReceipt,
  sessionPayoutToken,
  type Availability,
  type ConnectedWallet,
  type Receipt,
  type StepUpdate,
} from "@/lib/errand";
import { receiptLink } from "@/lib/receipt-link";
import { MiniPayTip } from "@/components/minipay-tip";
import { loadSession, sessionUsable, type StoredSession } from "@/lib/session";
import { loadWallet, readWalletState, type StoredWallet } from "@/lib/wallet";

/**
 * The simple way to send money: one question per screen, plain words, big buttons. Everything
 * technical (tokens, conversion, tags, transaction links) is one tap away under "Details". It runs the
 * same engine as /errand (lib/errand.ts): the same checks, tags, receipts and independent check.
 */

type Step = "amount" | "to" | "check" | "paying" | "done";
type Dest = "bank" | "airtime" | "electricity" | "wallet";
type Method = "minipay" | "session" | "passkey" | "browser";

const METHOD_LABEL: Record<Method, { title: string; sub: string }> = {
  minipay: { title: "MiniPay", sub: "Confirm in MiniPay" },
  session: { title: "Errand wallet, automatic", sub: "No prompts, inside the limits you set" },
  passkey: { title: "Errand wallet", sub: "Confirm with your fingerprint or face" },
  browser: { title: "My wallet app", sub: "Confirm each step in your wallet" },
};

const usd = (atomic: bigint) => `$${Number(formatUnitsExact(atomic, 6)).toFixed(2)}`;

export function SendScreen() {
  const [step, setStep] = useState<Step>("amount");
  const [currency, setCurrency] = useState<LocalCurrency>(LOCAL_CURRENCIES[0]!);
  const [amount, setAmount] = useState("");
  const [avail, setAvail] = useState<Record<string, Availability>>({});
  const [costUsdt, setCostUsdt] = useState<bigint | null>(null);
  const [bankCfg, setBankCfg] = useState<BankConfig | null>(null);

  const [dest, setDest] = useState<Dest | null>(null);
  const [bankCode, setBankCode] = useState("");
  const [account, setAccount] = useState("");
  const [phone, setPhone] = useState("");
  const [network, setNetwork] = useState<string>("MTN");
  const [address, setAddress] = useState("");
  const [meter, setMeter] = useState("");
  const [disco, setDisco] = useState<string>("IKEDC");
  const [meterType, setMeterType] = useState<"prepaid" | "postpaid">("prepaid");

  const [errandWallet, setErrandWallet] = useState<StoredWallet | null>(null);
  const [session, setSession] = useState<(StoredSession & { deviceKey: `0x${string}` }) | null>(null);
  const [connected, setConnected] = useState<ConnectedWallet | null>(null);
  const [method, setMethod] = useState<Method | null>(null);
  const [balances, setBalances] = useState<{ usdt: bigint; local: bigint; celo: bigint; registered: boolean; setupNeed: bigint } | null>(null);

  const [busy, setBusy] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [bankIntent, setBankIntent] = useState<BankIntent | null>(null);
  const [billIntent, setBillIntent] = useState<BillIntent | null>(null);
  const [progress, setProgress] = useState<"check" | "convert" | "pay" | "confirm">("check");
  const [converting, setConverting] = useState(true);
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [payoutStatus, setPayoutStatus] = useState<string | null>(null);
  const [simulated, setSimulated] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [origin, setOrigin] = useState("");

  useEffect(() => {
    setOrigin(window.location.origin);
    currencyAvailability()
      .then((list) => setAvail(Object.fromEntries(list.map((a) => [a.code, a]))))
      .catch(() => undefined);
    bankConfig()
      .then(setBankCfg)
      .catch(() => setBankCfg({ enabled: false, environment: null }));
    const w = loadWallet();
    setErrandWallet(w);
    const s = w ? loadSession(w.address) : null;
    if (sessionUsable(s)) setSession(s);
    const to = new URLSearchParams(window.location.search).get("to");
    if (to === "bank" || to === "airtime" || to === "electricity" || to === "wallet") setDest(to);
    if (inMiniPay()) {
      connectWallet()
        .then(setConnected)
        .catch(() => undefined);
    }
  }, []);

  const isNaira = currency.code === "NGN";
  const amountAtomic = useMemo(() => {
    try {
      const a = toAtomic(amount.trim().replace(/,/g, ""), currency.token.decimals);
      return a > 0n ? a : null;
    } catch {
      return null;
    }
  }, [amount, currency]);
  const naira = Number(amount.replace(/,/g, ""));

  // Live price while typing (indicative, from Textile FX).
  useEffect(() => {
    setCostUsdt(null);
    if (!amountAtomic) return;
    const t = setTimeout(() => {
      previewCost(currency, amountAtomic)
        .then((p) => setCostUsdt(p.status === "preview" && p.takerPays ? BigInt(p.takerPays) : null))
        .catch(() => undefined);
    }, 400);
    return () => clearTimeout(t);
  }, [amountAtomic, currency]);

  // Which ways to pay this browser has, best first.
  const methods: Method[] = useMemo(() => {
    const m: Method[] = [];
    if (inMiniPay()) return ["minipay"];
    if (session && sessionPayoutToken(session)?.toLowerCase() === currency.token.address.toLowerCase()) m.push("session");
    if (errandWallet) m.push("passkey");
    if (hasBrowserWallet()) m.push("browser");
    return m;
  }, [session, errandWallet, currency]);

  const payerAddress: Address | null =
    method === "session" || method === "passkey" ? (errandWallet!.address as Address) : method === "minipay" || method === "browser" ? (connected?.address ?? null) : null;

  // ---- step 1 → 2
  const amountProblem = !amount.trim()
    ? null
    : !amountAtomic
      ? "Type a number, like 2000."
      : isNaira && !Number.isInteger(naira)
        ? "Whole naira only."
        : null;

  // ---- step 2 → 3
  const destProblem =
    dest === "bank"
      ? !bankCode
        ? "Choose the bank."
        : !/^\d{10}$/.test(account)
          ? "The account number has 10 digits."
          : naira < BANK_MIN_NGN || naira > BANK_MAX_NGN
            ? `Bank payouts are ₦${BANK_MIN_NGN.toLocaleString("en-US")} to ₦${BANK_MAX_NGN.toLocaleString("en-US")}. Go back and change the amount.`
            : null
      : dest === "airtime"
        ? !isNigerianPhone(phone)
          ? "Type an 11-digit phone number, like 08012345678."
          : naira < BILL_RULES.airtime.min || naira > BILL_RULES.airtime.max
            ? `Airtime is ₦${BILL_RULES.airtime.min} to ₦${BILL_RULES.airtime.max.toLocaleString("en-US")}. Go back and change the amount.`
            : null
        : dest === "electricity"
          ? !/^\d{6,13}$/.test(meter)
            ? "Type the meter number (digits only)."
            : naira < BILL_RULES.electricity.min || naira > BILL_RULES.electricity.max
              ? `Electricity is ₦${BILL_RULES.electricity.min.toLocaleString("en-US")} to ₦${BILL_RULES.electricity.max.toLocaleString("en-US")}. Go back and change the amount.`
              : null
        : dest === "wallet"
          ? !/^0x[0-9a-fA-F]{40}$/.test(address.trim())
            ? "Paste their Celo wallet address (it starts with 0x)."
            : null
          : "Choose where the money goes.";

  function goCheck() {
    setError(null);
    setBankIntent(null);
    setBillIntent(null);
    setMethod((m) => (m && methods.includes(m) ? m : (methods[0] ?? null)));
    setStep("check");
  }

  // ---- step 3: once we know who pays, read balances and ask Sivan (bank / airtime)
  useEffect(() => {
    if (step !== "check" || !payerAddress || !amountAtomic) return;
    let alive = true;
    (async () => {
      const [b, local, st] = await Promise.all([readBalances(payerAddress), readLocalBalance(payerAddress, currency), method === "passkey" ? readWalletState(payerAddress) : Promise.resolve(null)]);
      if (!alive) return;
      setBalances({ usdt: b.usdt, local, celo: b.celo, registered: st ? st.registered : true, setupNeed: st ? (st.setupFee * 110n) / 100n : 0n });
      if (dest === "bank" && !bankIntent) {
        setBusy("Finding the account…");
        const i = await createBankIntent({ amountNgn: naira, bankCode, accountNumber: account, senderWallet: payerAddress });
        if (i.expectedCngnRaw !== amountAtomic.toString()) throw new Error("The bank service asked for a different amount than you typed. Nothing was sent.");
        if (alive) setBankIntent(i);
      }
      if ((dest === "airtime" || dest === "electricity") && !billIntent) {
        setBusy(dest === "airtime" ? "Checking the number…" : "Finding the meter…");
        const input =
          dest === "airtime"
            ? { serviceType: "airtime" as const, amountNgn: naira, phoneNumber: phone, network }
            : { serviceType: "electricity" as const, amountNgn: naira, meterNumber: meter, disco, meterType };
        const i = await createBillIntent({ ...input, senderWallet: payerAddress });
        if (!billIntentMatches(i, input)) throw new Error("The bill service asked for a different amount or fee than expected. Nothing was sent.");
        if (alive) setBillIntent(i);
      }
    })()
      .catch((e) => alive && setError(e instanceof Error ? e.message : String(e)))
      .finally(() => alive && setBusy(""));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, payerAddress, method]);

  async function onConnect() {
    setError(null);
    try {
      setConnected(await connectWallet());
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }

  // What leaves the wallet, and to where.
  const isBill = dest === "airtime" || dest === "electricity";
  const recipient = (dest === "bank" ? bankIntent?.treasuryWallet : isBill ? billIntent?.treasuryWallet : address.trim()) as Address | undefined;
  const payAtomic = isBill && billIntent ? BigInt(billIntent.expectedCngnRaw) : amountAtomic;
  const useHeld = Boolean(balances && payAtomic && balances.local >= payAtomic);
  const sandbox = (dest === "bank" && bankIntent?.environment === "sandbox") || (isBill && billIntent?.environment === "sandbox");
  // What the Errand wallet still needs before it can pay (checked before the fingerprint prompt, not after).
  const FEE_RESERVE = 100_000n; // $0.10 of USD₮ for Altana's network fees (about $0.005 each)
  const missing: string[] = [];
  if (balances && payAtomic && (method === "passkey" || method === "session")) {
    const needUsdt = FEE_RESERVE + (useHeld ? 0n : ((costUsdt ?? 0n) * payAtomic) / (amountAtomic ?? payAtomic));
    if (balances.usdt < needUsdt) missing.push(`${usd(needUsdt - balances.usdt)} more in dollars (USD₮)${useHeld ? " for the network fee" : ""}`);
    if (method === "passkey" && !balances.registered && balances.celo < balances.setupNeed)
      missing.push(`about ${Math.ceil(Number(formatUnitsExact(balances.setupNeed - balances.celo, 18)))} CELO, once, to set up your fingerprint on Celo (about $0.55)`);
  }
  const ready = Boolean(method && payerAddress && recipient && payAtomic && !busy && missing.length === 0 && (dest === "wallet" || bankIntent || billIntent));
  const label = dest === "bank" && bankIntent ? `${bankIntent.bankName} ${maskAccount(bankIntent.accountNumber)}` : isBill && billIntent ? `${BILL_RULES[billIntent.serviceType].label} ${maskTarget(billIntent)}` : "Sent with Errand";

  function onStepUpdate(u: StepUpdate) {
    if (u.id === "check") setProgress("check");
    else if (u.id === "quote" || u.id === "approve" || u.id === "swap" || u.id === "settle") {
      if (u.state !== "skipped") setProgress("convert");
    } else if (u.id === "pay") setProgress("pay");
    else setProgress("confirm");
  }

  async function onPay() {
    if (!ready || !payAtomic || !recipient || !method) return;
    const intentExpiry = bankIntent?.expiresAt ?? billIntent?.expiresAt;
    if (intentExpiry && new Date(intentExpiry).getTime() - Date.now() < MIN_TIME_LEFT_MS) {
      setBankIntent(null);
      setBillIntent(null);
      setError("That check is about to expire. Go back and continue again to refresh it.");
      return;
    }
    setError(null);
    setConverting(!useHeld);
    setProgress("check");
    setPayoutStatus(null);
    setSimulated(false);
    setStep("paying");
    try {
      if (sandbox) {
        // Sivan sandbox: nothing is sent on Celo; the payout is simulated and labelled so.
        setSimulated(true);
        setProgress("confirm");
        if (bankIntent) setPayoutStatus((await waitForPayout((await confirmBankIntent(bankIntent.id, SANDBOX_TX_HASH)).id, (i) => setPayoutStatus(i.status), 60_000)).status);
        if (billIntent) {
          const last = await waitForBill((await confirmBillIntent(billIntent.id, SANDBOX_BILL_TX)).id, (i) => setPayoutStatus(i.status), 60_000);
          setBillIntent(last);
          setPayoutStatus(last.status);
        }
        setStep("done");
        return;
      }
      const job = { currency, amountAtomic: payAtomic, recipient, label };
      let r: Receipt;
      if (useHeld) {
        const via =
          method === "session" ? ({ kind: "session", wallet: errandWallet!, stored: session! } as const) : method === "passkey" ? ({ kind: "passkey", wallet: errandWallet! } as const) : ({ kind: "wallet", wallet: connected! } as const);
        r = await runDirectPayout(job, via, onStepUpdate);
      } else if (method === "session") r = await runSessionErrand(job, errandWallet!, session!, onStepUpdate);
      else if (method === "passkey") r = await runPasskeyErrand(job, errandWallet!, onStepUpdate);
      else r = await runErrand(job, connected!, onStepUpdate);

      // Hand over to Sivan for a bank payout or airtime.
      if (r.txs.payout && bankIntent) {
        setProgress("confirm");
        await confirmBankIntent(bankIntent.id, r.txs.payout);
        const last = await waitForPayout(bankIntent.id, (i) => setPayoutStatus(i.status));
        r = { ...r, bank: { intentId: bankIntent.id, bankName: bankIntent.bankName, account: maskAccount(bankIntent.accountNumber), netNgn: bankIntent.netNgn, feeNgn: bankIntent.feeNgn, status: last.status, ...(last.providerReference ? { providerReference: last.providerReference } : {}) } };
        saveReceipt(r);
      }
      if (r.txs.payout && billIntent) {
        setProgress("confirm");
        await confirmBillIntent(billIntent.id, r.txs.payout);
        const last = await waitForBill(billIntent.id, (i) => setPayoutStatus(i.status));
        setBillIntent(last);
        r = { ...r, bill: { intentId: billIntent.id, serviceType: billIntent.serviceType, target: maskTarget(billIntent), billNgn: billIntent.billNgn, feeNgn: billIntent.feeNgn, status: last.status, ...(last.receiptRef ? { receiptRef: last.receiptRef } : {}), ...(last.token ? { token: last.token } : {}) } };
        saveReceipt(r);
      }
      setReceipt(r);
      setStep("done");
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      setError(/User rejected|denied|declined|NotAllowedError|cancel/i.test(msg) ? "You cancelled, so nothing more was sent." : msg);
      setStep("check");
      window.scrollTo({ top: 0 });
    }
  }

  function restart() {
    setStep("amount");
    setAmount("");
    setDest(null);
    setBankIntent(null);
    setBillIntent(null);
    setReceipt(null);
    setPayoutStatus(null);
    setError(null);
    setShowDetails(false);
  }

  // ---------------------------------------------------------------- views
  const back = (to: Step) => (
    <button type="button" onClick={() => setStep(to)} className="mb-6 inline-flex h-11 items-center gap-2 rounded-full px-1 text-[15px] text-muted hover:text-ink">
      <span aria-hidden>←</span> Back
    </button>
  );
  const dots = (n: number) => (
    <div className="mb-8 flex gap-1.5" aria-label={`Step ${n} of 3`}>
      {[1, 2, 3].map((i) => (
        <span key={i} className={cx("h-1.5 flex-1 rounded-full", i <= n ? "bg-accent" : "bg-line-strong")} />
      ))}
    </div>
  );

  if (step === "amount") {
    const a = avail[currency.code];
    return (
      <div>
        {dots(1)}
        <h1 className="text-[34px] leading-tight font-bold tracking-tight">How much should they get?</h1>
        <div className="mt-6 flex flex-wrap gap-2" role="radiogroup" aria-label="Currency">
          {LOCAL_CURRENCIES.filter((c) => avail[c.code]?.available !== false || c.code === "NGN").map((c) => (
            <button
              key={c.code}
              type="button"
              role="radio"
              aria-checked={c.code === currency.code}
              onClick={() => {
                setCurrency(c);
                if (c.code !== "NGN") setDest("wallet");
              }}
              className={cx("h-11 rounded-full border px-4 text-[15px]", c.code === currency.code ? "border-accent bg-accent/10 text-ink" : "border-line-strong text-muted")}
            >
              {c.sign} {c.name.replace(/^(Nigerian|Indonesian|Argentine|Brazilian|Mexican|Colombian) /, "")}
            </button>
          ))}
        </div>
        <label htmlFor="amount" className="sr-only">
          Amount
        </label>
        <div className="mt-8 flex items-baseline gap-2 border-b-2 border-line-strong pb-3 focus-within:border-accent">
          <span className="text-4xl font-semibold text-muted">{currency.sign}</span>
          <input
            id="amount"
            inputMode={isNaira ? "numeric" : "decimal"}
            autoFocus
            className="num w-full min-w-0 border-0 bg-transparent text-5xl font-bold tracking-tight text-ink placeholder:text-faint outline-none focus:outline-none focus-visible:outline-none"
            placeholder="0"
            value={amount}
            onChange={(e) => setAmount(e.target.value.replace(/[^\d.,]/g, ""))}
          />
        </div>
        <p className="num mt-3 min-h-6 text-[15px] text-muted">
          {amountProblem ? <span className="text-ask">{amountProblem}</span> : costUsdt ? `Costs about ${usd(costUsdt)} in dollars` : amountAtomic ? "Getting today's price…" : " "}
        </p>
        {isNaira ? (
          <div className="mt-4 flex flex-wrap gap-2">
            {["2000", "5000", "10000", "20000"].map((v) => (
              <button key={v} type="button" onClick={() => setAmount(v)} className="num h-10 rounded-full bg-sunken px-4 text-[15px] text-ink">
                ₦{Number(v).toLocaleString("en-US")}
              </button>
            ))}
          </div>
        ) : null}
        {a && a.available === false && !isNaira ? <p className="mt-4 text-sm text-ask">This currency isn&apos;t available right now.</p> : null}
        <Button size="lg" className="mt-10 h-14 w-full text-[17px]" disabled={!amountAtomic || Boolean(amountProblem)} onClick={() => setStep("to")}>
          Continue
        </Button>
        <p className="mt-6 text-center text-sm text-muted">
          Need more options?{" "}
          <Link href="/errand" className="underline underline-offset-4">
            Advanced
          </Link>
        </p>
      </div>
    );
  }

  if (step === "to") {
    const options: { id: Dest; title: string; sub: string; show: boolean }[] = [
      { id: "bank", title: "Bank account", sub: "Naira straight to their bank (OPay, Moniepoint, PalmPay, GTBank and more)", show: isNaira && Boolean(bankCfg?.enabled) },
      { id: "airtime", title: "Airtime", sub: "Top up a phone on MTN, Airtel, Glo or 9mobile", show: isNaira && Boolean(bankCfg?.enabled) },
      { id: "electricity", title: "Electricity", sub: "Buy power for a prepaid or postpaid meter (Ikeja, Eko)", show: isNaira && Boolean(bankCfg?.enabled) },
      { id: "wallet", title: "Crypto wallet", sub: `${currency.token.symbol} to a Celo wallet, like MiniPay`, show: true },
    ];
    return (
      <div>
        {back("amount")}
        {dots(2)}
        <h1 className="text-[34px] leading-tight font-bold tracking-tight">Where should it go?</h1>
        <p className="num mt-2 text-lg text-muted">{amountAtomic ? formatLocal(currency, amountAtomic) : ""}</p>
        <div className="mt-6 flex flex-col gap-3">
          {options
            .filter((o) => o.show)
            .map((o) => (
              <button
                key={o.id}
                type="button"
                onClick={() => setDest(o.id)}
                aria-pressed={dest === o.id}
                className={cx("rounded-2xl border p-4 text-left", dest === o.id ? "border-accent bg-accent/10" : "border-line-strong bg-card hover:border-ink/40")}
              >
                <span className="block text-[17px] font-semibold">{o.title}</span>
                <span className="mt-0.5 block text-[15px] text-muted">{o.sub}</span>
              </button>
            ))}
        </div>

        {dest === "bank" ? (
          <div className="mt-6 flex flex-col gap-4">
            <label className="flex flex-col gap-1.5 text-[15px] font-medium">
              Bank
              <select className={cx(inputClass, "h-13 text-base")} value={bankCode} onChange={(e) => setBankCode(e.target.value)}>
                <option value="">Choose the bank</option>
                {BANKS.map((b) => (
                  <option key={b.code} value={b.code}>
                    {b.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1.5 text-[15px] font-medium">
              Account number
              <input inputMode="numeric" maxLength={10} className={cx(inputClass, "num h-13 text-lg tracking-wider")} placeholder="10 digits" value={account} onChange={(e) => setAccount(e.target.value.replace(/\D/g, ""))} />
            </label>
          </div>
        ) : dest === "airtime" ? (
          <div className="mt-6 flex flex-col gap-4">
            <label className="flex flex-col gap-1.5 text-[15px] font-medium">
              Phone number
              <input inputMode="numeric" maxLength={11} className={cx(inputClass, "num h-13 text-lg tracking-wider")} placeholder="08012345678" value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))} />
            </label>
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Network">
              {NETWORKS.map((n) => (
                <button key={n} type="button" role="radio" aria-checked={network === n} onClick={() => setNetwork(n)} className={cx("h-11 rounded-full border px-4 text-[15px]", network === n ? "border-accent bg-accent/10" : "border-line-strong text-muted")}>
                  {n}
                </button>
              ))}
            </div>
          </div>
        ) : dest === "electricity" ? (
          <div className="mt-6 flex flex-col gap-4">
            <label className="flex flex-col gap-1.5 text-[15px] font-medium">
              Electricity company
              <select className={cx(inputClass, "h-13 text-base")} value={disco} onChange={(e) => setDisco(e.target.value)}>
                {DISCOS.map((d) => (
                  <option key={d.code} value={d.code}>
                    {d.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1.5 text-[15px] font-medium">
              Meter number
              <input inputMode="numeric" maxLength={13} className={cx(inputClass, "num h-13 text-lg tracking-wider")} placeholder="Meter number" value={meter} onChange={(e) => setMeter(e.target.value.replace(/\D/g, ""))} />
            </label>
            <div className="flex gap-2" role="radiogroup" aria-label="Meter type">
              {(["prepaid", "postpaid"] as const).map((t) => (
                <button key={t} type="button" role="radio" aria-checked={meterType === t} onClick={() => setMeterType(t)} className={cx("h-11 rounded-full border px-4 text-[15px] capitalize", meterType === t ? "border-accent bg-accent/10" : "border-line-strong text-muted")}>
                  {t}
                </button>
              ))}
            </div>
            <p className="text-sm text-muted">Sivan adds a ₦{BILL_RULES.electricity.feeNgn} fee. You&apos;ll see the meter owner&apos;s name before you pay.</p>
          </div>
        ) : dest === "wallet" ? (
          <label className="mt-6 flex flex-col gap-1.5 text-[15px] font-medium">
            Their wallet address
            <input className={cx(inputClass, "num h-13")} placeholder="0x…" spellCheck={false} autoComplete="off" value={address} onChange={(e) => setAddress(e.target.value)} />
            <span className="text-sm font-normal text-muted">Check it with them first. Payments can&apos;t be reversed.</span>
          </label>
        ) : null}

        {dest && destProblem && (account || phone || address || bankCode || meter) ? <p className="mt-4 text-[15px] text-ask">{destProblem}</p> : null}
        <Button size="lg" className="mt-8 h-14 w-full text-[17px]" disabled={Boolean(destProblem)} onClick={goCheck}>
          Continue
        </Button>
      </div>
    );
  }

  if (step === "check") {
    const fee = dest === "bank" && bankIntent ? `₦${bankIntent.feeNgn.toLocaleString("en-US")}` : isBill && billIntent ? (billIntent.feeNgn ? `₦${billIntent.feeNgn}` : "Free") : null;
    const gets = dest === "bank" && bankIntent ? `₦${bankIntent.netNgn.toLocaleString("en-US")}` : amountAtomic ? formatLocal(currency, amountAtomic) : "";
    const who = dest === "bank" ? (bankIntent?.accountName ?? "…") : dest === "electricity" ? (billIntent ? (billIntent.customerName ?? maskTarget(billIntent)) : "…") : dest === "airtime" ? (billIntent ? maskTarget(billIntent) : "…") : `${address.trim().slice(0, 6)}…${address.trim().slice(-4)}`;
    return (
      <div>
        {back("to")}
        {dots(3)}
        <h1 className="text-[34px] leading-tight font-bold tracking-tight">Check and pay</h1>

        <div className="mt-6 rounded-2xl border border-line bg-card p-5">
          <p className="text-[15px] text-muted">{dest === "airtime" ? "Airtime for" : dest === "electricity" ? "Electricity for" : "To"}</p>
          <p className="mt-1 text-[22px] leading-snug font-bold">{busy && !bankIntent && !billIntent ? busy : who}</p>
          {dest === "bank" && bankIntent ? <p className="num text-[15px] text-muted">{bankIntent.bankName} · {maskAccount(bankIntent.accountNumber)}</p> : null}
          {dest === "electricity" && billIntent ? <p className="num text-[15px] text-muted">{maskTarget(billIntent)} · {meterType}</p> : null}
          <div className="mt-5 flex items-baseline justify-between border-t border-line pt-4">
            <span className="text-[15px] text-muted">{dest === "airtime" ? "Airtime" : dest === "electricity" ? "Electricity" : "They get"}</span>
            <span className="num text-[26px] font-bold">{gets}</span>
          </div>
          {fee ? (
            <div className="mt-1 flex items-baseline justify-between">
              <span className="text-[15px] text-muted">Fee</span>
              <span className="num text-[15px]">{fee}</span>
            </div>
          ) : null}
          {payAtomic ? (
            <div className="mt-1 flex items-baseline justify-between">
              <span className="text-[15px] text-muted">You pay</span>
              <span className="num text-[15px]">{useHeld ? `${formatLocal(currency, payAtomic)} from your balance` : costUsdt && amountAtomic ? `about ${usd((costUsdt * payAtomic) / amountAtomic)}` : "…"}</span>
            </div>
          ) : null}
          {dest === "bank" && bankIntent ? <p className="mt-4 text-sm text-ask">Make sure this is the right person. Bank payments can&apos;t be reversed.</p> : null}
          {dest === "electricity" && billIntent ? <p className="mt-4 text-sm text-ask">Make sure this is the right meter before you pay.</p> : null}
          {sandbox ? <p className="mt-4 text-sm text-ask">Test mode: nothing will be sent and no money moves.</p> : null}
        </div>

        <p className="mt-8 text-[15px] font-medium">Pay with</p>
        {methods.length === 0 ? (
          <div className="mt-3 rounded-2xl border border-line-strong p-4 text-[15px]">
            <p>You need a wallet to pay from.</p>
            <Link href="/wallet" className="mt-3 inline-flex h-12 items-center rounded-full bg-accent px-5 font-semibold text-accent-ink">
              Create my Errand wallet
            </Link>
            <p className="mt-3 text-sm text-muted">It takes a minute and uses your fingerprint or face. Or open this page inside MiniPay.</p>
          </div>
        ) : (
          <div className="mt-3 flex flex-col gap-2">
            {methods.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  setMethod(m);
                  setBankIntent(null);
                  setBillIntent(null);
                  setBalances(null);
                }}
                aria-pressed={method === m}
                className={cx("rounded-2xl border p-4 text-left", method === m ? "border-accent bg-accent/10" : "border-line-strong hover:border-ink/40")}
              >
                <span className="block text-[17px] font-semibold">{METHOD_LABEL[m].title}</span>
                <span className="block text-[15px] text-muted">{METHOD_LABEL[m].sub}</span>
              </button>
            ))}
          </div>
        )}
        {method === "browser" && !connected ? (
          <Button variant="secondary" size="lg" className="mt-3 h-13 w-full" onClick={onConnect}>
            Connect my wallet
          </Button>
        ) : null}
        {balances ? (
          <p className="num mt-3 text-sm text-muted">
            Balance: {formatLocal(currency, balances.local)} · {usd(balances.usdt)}
          </p>
        ) : null}

        {missing.length ? (
          <div className="mt-5 rounded-2xl border border-ask/40 bg-ask/10 p-4 text-[15px]">
            <p className="font-semibold">Add this to your Errand wallet first:</p>
            <ul className="mt-2 flex list-disc flex-col gap-1 pl-5">
              {missing.map((m) => (
                <li key={m}>{m}</li>
              ))}
            </ul>
            <Link href="/wallet" className="mt-4 inline-flex h-11 items-center rounded-full bg-accent px-5 font-semibold text-accent-ink">
              + Add money
            </Link>
            <p className="mt-2 text-sm text-muted">Send it on the Celo network to your wallet address (Wallet tab). Then come back and tap Pay.</p>
          </div>
        ) : null}
        {missing.some((m) => m.includes("CELO")) ? <MiniPayTip className="mt-3" compact /> : null}

        {error ? (
          <div className="mt-5">
            <ErrorNote>{error}</ErrorNote>
          </div>
        ) : null}

        <Button size="lg" className="mt-8 h-14 w-full text-[17px]" disabled={!ready} onClick={onPay}>
          {busy || (sandbox ? "Run a test payment" : method === "passkey" ? "Pay with fingerprint" : "Pay")}
        </Button>
      </div>
    );
  }

  if (step === "paying") {
    const rows: { id: typeof progress; text: string; show: boolean }[] = [
      { id: "check", text: "Checking everything", show: true },
      { id: "convert", text: "Changing your dollars", show: converting && !simulated },
      { id: "pay", text: method === "passkey" ? "Paying (confirm with your fingerprint)" : "Paying", show: !simulated },
      { id: "confirm", text: dest === "bank" ? "Sending to the bank" : dest === "airtime" ? "Topping up the phone" : dest === "electricity" ? "Buying the power" : "Confirming", show: true },
    ];
    const order = ["check", "convert", "pay", "confirm"];
    return (
      <div className="pt-6">
        <h1 className="text-[34px] leading-tight font-bold tracking-tight">Sending…</h1>
        <p className="mt-2 text-lg text-muted">Keep this page open. It usually takes under a minute.</p>
        <ol className="mt-8 flex flex-col gap-4">
          {rows
            .filter((r) => r.show)
            .map((r) => {
              const state = order.indexOf(r.id) < order.indexOf(progress) ? "done" : r.id === progress ? "now" : "next";
              return (
                <li key={r.id} className="flex items-center gap-3 text-[17px]">
                  <span className={cx("grid size-7 place-items-center rounded-full text-sm font-bold", state === "done" ? "bg-accent text-accent-ink" : state === "now" ? "pulse-dot bg-ask/30" : "bg-line-strong")} aria-hidden>
                    {state === "done" ? "✓" : ""}
                  </span>
                  <span className={state === "next" ? "text-faint" : ""}>{r.text}</span>
                </li>
              );
            })}
        </ol>
      </div>
    );
  }

  // done
  const paidOk = simulated ? Boolean(payoutStatus && (isPaid(payoutStatus) || billPaid(payoutStatus))) : receipt?.status === "done";
  const bankLine = payoutStatus && dest === "bank" ? describeStatus(payoutStatus) : payoutStatus && isBill ? describeBillStatus(payoutStatus) : null;
  return (
    <div className="pt-6 text-center">
      <div className={cx("mx-auto grid size-20 place-items-center rounded-full text-4xl font-bold", paidOk ? "bg-accent text-accent-ink" : "bg-ask/30")} aria-hidden>
        {paidOk ? "✓" : "…"}
      </div>
      <h1 className="mt-6 text-[34px] leading-tight font-bold tracking-tight">{simulated ? "Test done" : paidOk ? "Sent" : "Sent, still confirming"}</h1>
      <p className="mt-3 text-xl font-medium">
        {dest === "bank" && bankIntent ? `₦${bankIntent.netNgn.toLocaleString("en-US")} to ${bankIntent.accountName}` : isBill && billIntent ? `₦${billIntent.billNgn.toLocaleString("en-US")} ${billIntent.serviceType} for ${maskTarget(billIntent)}` : amountAtomic ? formatLocal(currency, amountAtomic) : ""}
      </p>
      {bankLine ? <p className="mt-2 text-[15px] text-muted">{bankLine}</p> : null}
      {dest === "electricity" && billIntent?.token ? (
        <div className="mx-auto mt-6 max-w-sm rounded-2xl border border-accent/40 bg-accent/10 p-4">
          <p className="text-sm text-muted">Meter token: type this into the meter</p>
          <p className="num mt-1 text-2xl font-bold tracking-wider">{billIntent.token}</p>
        </div>
      ) : null}
      {simulated ? <p className="mt-2 text-[15px] text-ask">Test mode: no money moved.</p> : null}

      <div className="mt-10 flex flex-col gap-3">
        {receipt && origin ? (
          <a href={receiptLink(receipt, origin)} className="inline-flex h-14 items-center justify-center rounded-full bg-accent text-[17px] font-semibold text-accent-ink">
            See receipt
          </a>
        ) : null}
        <Button variant="secondary" size="lg" className="h-14 w-full text-[17px]" onClick={restart}>
          Send another
        </Button>
      </div>

      {receipt ? (
        <div className="mt-8 text-left">
          <button type="button" onClick={() => setShowDetails((v) => !v)} className="text-sm text-muted underline underline-offset-4">
            {showDetails ? "Hide details" : "Details"}
          </button>
          {showDetails ? (
            <dl className="num mt-3 flex flex-col gap-1 text-[13px] text-muted">
              {Object.entries(receipt.txs)
                .filter(([, h]) => h)
                .map(([k, h]) => (
                  <div key={k} className="flex justify-between gap-3">
                    <dt>{k}</dt>
                    <dd>
                      <a href={`https://celoscan.io/tx/${h}`} className="underline" rel="noreferrer">
                        {String(h).slice(0, 10)}…
                      </a>
                    </dd>
                  </div>
                ))}
              <div className="flex justify-between gap-3">
                <dt>Paid with</dt>
                <dd>{useHeld ? `${currency.token.symbol} balance` : "USD₮, converted on Textile FX"}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt>Tag on every transaction</dt>
                <dd>celo_511bb691f2f0</dd>
              </div>
            </dl>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
