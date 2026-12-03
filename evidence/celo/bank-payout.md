# First live bank payout: cNGN → naira through Sivan (3 Dec 2026, Celo mainnet)

**Test run by Benjamin from his own test wallet to his own bank account. Not a user; not counted toward independent users.**

What it shows: Errand paid naira into a Nigerian bank account from the user's own Celo wallet. Errand never
held the money: the wallet sent cNGN straight to Sivan's treasury in one tagged transaction, and Sivan paid
naira over NIBSS. No Textile conversion was needed (paid from cNGN the wallet already held; Textile had no
cNGN liquidity that day).

| | |
|---|---|
| Site | https://errand-thgw.vercel.app/errand → Naira → "To a Nigerian bank account" |
| Payer (test wallet) | `0x58AcE9cB87Db8e5997288023a53f586498a36C36` (MetaMask, one confirmation) |
| Recipient | the builder's own OPay account (••••0352); Sivan's NIBSS name check matched his name before paying |
| Sent | 2,000 cNGN (`expectedCngnRaw` 2000000000) |
| Received in the bank | ₦1,850 (Sivan's fee ₦150 taken from the cNGN) |
| Sivan intent | `cngn_e0d08596-8111-475a-ba33-71385793f474`, status **COMPLETED** |
| Sivan reference | `API-TRANSFER-FE472-2586e25f-c307-42b2-a880-473e1cee1771` |
| Sivan treasury | `0x46eFfe0409BFE99b0435e7bb7219DC6586612345` |

## Transactions

Both `success`. Times UTC. `verifyTx` = `@celo/attribution-tags` 0.6.0 on forno.

| Step | Tx | Time | Checked on Celo |
|---|---|---|---|
| cNGN to Sivan's treasury (Errand payout, tagged) | [`0xe68f82a1…c8bac0dd`](https://celoscan.io/tx/0xe68f82a1f0e964bb8608e2610fafa315e60a4818e49d234fd59bc871c8bac0dd) | 13:09:35 | Transfer 2,000 cNGN `0x58ac…` → `0x46ef…`; `verifyTx` codes `["celo_511bb691f2f0"]` |
| `tool.buy`: $0.01 independent check (tools wallet → buy, x402) | [`0x5d875209…b9b924c9`](https://celoscan.io/tx/0x5d87520935727cf7d9c1b22729727e7c145f3aed23f6bc27ce5e7ebfb9b924c9) | 13:09:39 | 0.01 USD₮ `0x18ae…` → buy; Chainstack confirmed the payout succeeded and carries the tag |

Sivan answered COMPLETED about a minute after the confirm call. The receipt (share link) shows the bank
(masked), Sivan's status and reference, and re-checks the payout on Celo when opened.

## Before this run (same day)

- The first live key copy was the dashboard's masked text (`sk_live_...0f51`) → 401. The live profile was
  then still pending KYC; after approval, a rotated full key worked.
- Sivan's live payout service returned 503 `UPSTREAM_UNAVAILABLE` twice (requestIds
  `siv-req-788eca70…`, `siv-req-4c6b68c8…`); nothing was created or sent. It recovered within minutes.
- Errand now shows Sivan's own error text (e.g. "We could not confirm that account") and "not responding"
  only when Sivan's service is down.
