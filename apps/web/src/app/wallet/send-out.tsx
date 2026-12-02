"use client";

import { useState } from "react";
import { parseUnits, type Address, type Hex } from "viem";
import { assertTagged } from "@errand/celo/attribution";
import { formatUnitsExact } from "@errand/celo/tokens";
import { Button, Card, CardHeader, ErrorNote, Field, Pill, inputClass } from "@/components/ui";
import { short, txUrl } from "@/lib/celo";
import { SEND_TOKENS, checkSend, maxSendable, quoteSend, sendOut, type Balances, type SendQuote, type SendToken } from "@/lib/send-out";
import { explainError, publicClient, type StoredWallet } from "@/lib/wallet";

type Done = { hash?: Hex; status: string; tagged?: boolean };

function show(value: bigint, decimals: number, max = 6) {
  const [w, f = ""] = formatUnitsExact(value, decimals).split(".");
  const t = f.slice(0, max).replace(/0+$/, "");
  return t ? `${w}.${t}` : w!;
}

/**
 * Send money out of your own wallet, approved with your passkey. This is the owner's action,
 * not Errand's session: you can always take your money out.
 */
export function SendOutCard({ wallet, balances, registered, onSent }: { wallet: StoredWallet; balances: Balances; registered: boolean; onSent: () => void }) {
  const [token, setToken] = useState<SendToken>("CNGN");
  const [to, setTo] = useState("");
  const [amountText, setAmountText] = useState("");
  const [quote, setQuote] = useState<SendQuote | null>(null);
  const [busy, setBusy] = useState<"" | "max" | "quote" | "send">("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<Done | null>(null);

  const meta = SEND_TOKENS[token];
  const have = token === "USDT" ? balances.usdt : token === "CNGN" ? balances.cngn : balances.celo;

  function amountAtomic(): bigint | null {
    try {
      const v = amountText.trim().replace(/,/g, "");
      return v ? parseUnits(v, meta.decimals) : 0n;
    } catch {
      return null;
    }
  }

  function reset() {
    setQuote(null);
    setError(null);
    setDone(null);
  }

  async function onMax() {
    reset();
    setBusy("max");
    try {
      const dest = (to.trim() || wallet.address) as Address; // the fee doesn't depend on the destination
      const max = await maxSendable(wallet, token, dest, balances);
      setAmountText(formatUnitsExact(max, meta.decimals));
    } catch (e) {
      setError(explainError(e));
    } finally {
      setBusy("");
    }
  }

  async function onReview() {
    reset();
    const amount = amountAtomic();
    if (amount === null) return setError("That amount isn't a number.");
    const problem = checkSend({ token, to: to.trim(), amount }, wallet.address, balances);
    if (problem) return setError(problem);
    setBusy("quote");
    try {
      setQuote(await quoteSend(wallet, { token, to: to.trim() as Address, amount }, balances));
    } catch (e) {
      setError(explainError(e));
    } finally {
      setBusy("");
    }
  }

  async function onSend() {
    const amount = amountAtomic();
    if (amount === null || !quote) return;
    setError(null);
    setBusy("send");
    try {
      const r = await sendOut(wallet, { token, to: to.trim() as Address, amount }, balances);
      if (r.status === "FAILED") throw new Error("Altana's relay reported the send as failed. Nothing left the wallet. Check the balance and try again.");
      const tagged = r.transactionHash ? await assertTagged(publicClient as never, r.transactionHash).then(() => true).catch(() => false) : undefined;
      setDone({ ...(r.transactionHash ? { hash: r.transactionHash } : {}), status: r.status, ...(tagged !== undefined ? { tagged } : {}) });
      setQuote(null);
      setAmountText("");
      onSent();
    } catch (e) {
      setError(explainError(e));
    } finally {
      setBusy("");
    }
  }

  return (
    <Card>
      <CardHeader title="Send out" sub="Move money from this wallet to any Celo address. Your passkey approves it." />
      <div className="flex flex-col gap-4 px-5 py-5">
        {!registered ? (
          <p className="text-sm text-ask">
            This wallet hasn&apos;t made its first transaction yet. The first one also registers your passkey on Celo (about $0.50 in CELO).
          </p>
        ) : null}

        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="What to send">
          {(Object.keys(SEND_TOKENS) as SendToken[]).map((k) => (
            <button
              key={k}
              type="button"
              role="radio"
              aria-checked={token === k}
              onClick={() => {
                setToken(k);
                setAmountText("");
                reset();
              }}
              className={`rounded-full border px-3.5 py-1.5 text-sm ${token === k ? "border-accent bg-accent/10 text-ink" : "border-line text-muted hover:text-ink"}`}
            >
              {SEND_TOKENS[k].label}
            </button>
          ))}
        </div>

        <Field label="To (Celo address)" htmlFor="send-to">
          <input
            id="send-to"
            className={inputClass}
            placeholder="0x…"
            autoComplete="off"
            spellCheck={false}
            value={to}
            onChange={(e) => {
              setTo(e.target.value);
              reset();
            }}
          />
        </Field>

        <Field label={`Amount (${meta.symbol})`} htmlFor="send-amount" hint={<span className="num">Available: {show(have, meta.decimals)} {meta.symbol}</span>}>
          <div className="flex gap-2">
            <input
              id="send-amount"
              className={`${inputClass} num`}
              inputMode="decimal"
              placeholder="0.00"
              value={amountText}
              onChange={(e) => {
                setAmountText(e.target.value);
                reset();
              }}
            />
            <Button type="button" variant="secondary" size="sm" onClick={onMax} disabled={busy !== "" || have === 0n}>
              {busy === "max" ? "…" : "Max"}
            </Button>
          </div>
        </Field>

        <p className="text-[13px] leading-snug text-muted">
          The network fee is paid in USD₮ when the wallet has some, otherwise in CELO. To empty the wallet, send cNGN and CELO first, then USD₮ last with Max.
        </p>

        {error ? <ErrorNote>{error}</ErrorNote> : null}

        {quote ? (
          <div className="rounded-2xl border border-line bg-sunken p-4 text-sm">
            <p>
              Send <strong className="num">{amountText} {meta.symbol}</strong> to <span className="num break-all">{to.trim()}</span>
            </p>
            <p className="mt-1 text-muted">
              Network fee: at most <span className="num">{show(quote.fee, quote.feeDecimals)} {quote.feeSymbol}</span>
            </p>
            {quote.short > 0n ? (
              <p className="mt-2 text-block">
                The wallet is short <span className="num">{show(quote.short, quote.feeDecimals)} {quote.feeSymbol}</span> for the fee. Lower the amount or use Max.
              </p>
            ) : null}
            <Button className="mt-4" onClick={onSend} disabled={busy !== "" || quote.short > 0n}>
              {busy === "send" ? "Waiting for your passkey…" : "Send with my passkey"}
            </Button>
          </div>
        ) : (
          <div>
            <Button variant="secondary" onClick={onReview} disabled={busy !== "" || !to.trim() || !amountText.trim()}>
              {busy === "quote" ? "Checking the fee…" : "Review"}
            </Button>
          </div>
        )}

        {done ? (
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <Pill tone={done.status === "CONFIRMED" ? "approve" : "ask"}>{done.status === "CONFIRMED" ? "Sent" : "Sent, still confirming"}</Pill>
            {done.hash ? (
              <a href={txUrl(done.hash)} className="num text-accent underline decoration-accent/30 underline-offset-4" rel="noreferrer">
                {short(done.hash)} ↗
              </a>
            ) : null}
            {done.tagged !== undefined ? <Pill tone={done.tagged ? "approve" : "block"}>{done.tagged ? "Tagged" : "No tag"}</Pill> : null}
          </div>
        ) : null}
      </div>
    </Card>
  );
}
