# Altana session errand: grant → errand → revoke (2 Dec 2026, Celo mainnet)

**Test run by Benjamin on his own wallets. Not a user; not counted toward independent users.**

What it shows: Errand ran an errand from a non-custodial Altana passkey wallet under a session the
owner granted (daily caps, 3-call allowlist, expiry), with no prompts during the errand, and every
errand transaction carries `celo_511bb691f2f0`. The owner then revoked the session in one transaction.

| | |
|---|---|
| Altana wallet (test, passkey) | `0xE07Fee336F3a31c0f3Fa7B654f52dc0a561D6276` |
| Session key | created on the owner's device (`lib/session.ts`), never on an Errand server |
| Session limits | ₦7,000/day cNGN, $5/day USD₮ (also pays Altana's network fees), allowlist = USD₮ `approve`, Textile reactor, cNGN `transfer` |
| Recipient (test) | `0x58AcE9cB87Db8e5997288023a53f586498a36C36` (Benjamin's test wallet) |
| Errand | exactly ₦2,000 cNGN, exact output on Textile FX, RFQ `rfq_Yow2kvh7CfTbBFmr` |
| Site | https://errand-thgw.vercel.app (`/session`, `/errand`) |

## Transactions

All `success`. Times UTC. `verifyTx` = `@celo/attribution-tags` 0.6.0 on forno, re-run 2 Dec 2026.

| Step | Tx | Time | `verifyTx` |
|---|---|---|---|
| Grant session (passkey) | [`0x379e5590…98c2cd`](https://celoscan.io/tx/0x379e5590a4e3355d1c517307775c0c9e9888cf477505b37bdc0ba6e0b198c2cd) | 11:18:52 | `null` (Altana SDK 1.2.0 doesn't tag grant) |
| Approve + Textile swap, **one session tx** | [`0x278d9e0f…fef0ea`](https://celoscan.io/tx/0x278d9e0f14ddeeb8f6949314c8bc3b7f9a242533bcb98620a5696af041fef0ea) | 11:29:07 | `codes: ["altana","celo_511bb691f2f0"]`, `sender: 0xe07fee…6276` |
| Payout 2,000 cNGN, **session tx** | [`0x2cfc9b83…d6ec4f`](https://celoscan.io/tx/0x2cfc9b83008ac8a2d103e9bfdb9c27bfd42af575b26c70a7d5990e4d69d6ec4f) | 11:29:19 | `codes: ["altana","celo_511bb691f2f0"]`, `sender: 0xe07fee…6276` |
| `tool.buy`: $0.01 independent check (tools wallet → buy, x402) | [`0xe45186f7…012e03`](https://celoscan.io/tx/0xe45186f77b598dff405c7b93992ef14a67d3004979d8ee0e7671024bc4012e03) | 11:29:26 | `null` (x402 settlement, submitted by the facilitator; can't carry a tag) |
| Revoke session (passkey) | [`0x04295804…ce6584`](https://celoscan.io/tx/0x04295804240cffc35f602b33b4a40a2f0356470705534336ffcce4b8c1ce6584) | 11:40:42 | `null` (Altana SDK 1.2.0 doesn't tag revoke) |

Grant, errand and revoke are Altana relayed intents (`Orchestrator` `0xaf140d04…f09751`), so the
relayer pays gas and `tx.from` is a relayer. `verifyTx` decodes the intent and credits the user's wallet.
Network fees for the errand (both session txs) were paid in USD₮ from the session's USD₮ allowance:
about $0.014 in total. No CELO was needed for the errand itself.

## After the revoke

- `/session` shows **Revoked**, with the revoke tx link (screenshot from Benjamin, 2 Dec, 12:40 Lagos).
- The page no longer offers "Your Errand wallet" on `/errand` (the stored session is marked revoked).
- **Next attempt refused** (2 Dec, after the revoke): `/session` → "Try the revoked session" sent one
  harmless allowlisted call (USD₮ `approve(Textile, 0)`) signed by the revoked session key. Altana's relay
  refused it: `Key hash 0xd0f2f71b8ca05f4ce1df19b19f8eec75332b00dc74cc13b5ac5734fbdcc884e7 is unknown.`
  No transaction was sent, nothing was charged.
- Checked on Celo (forno, 2 Dec): that key hash appears in the logs of both the grant and the revoke
  transaction, and `KeyStore.getKeys(0xE07F…6276)` (`0x83b30935…97cd27c`) now returns only the
  owner's passkey `0xf5b17213dc28b63982466dcfc295cb4e6b594ee8022f57a923e89fc7e6b6a238`. The session key
  is gone from the wallet, so any future use of it is refused.

## Send out: the owner empties the wallet (passkey, admin path)

`/wallet` → Send out (`apps/web/src/lib/send-out.ts`), approved with the owner's passkey, not the session.
Both `success`, both `verifyTx` = `codes: ["altana","celo_511bb691f2f0"]`, `sender: 0xe07fee…6276`.

| Send | Tx | Time (UTC) | Network fee |
|---|---|---|---|
| 3.234806629834254144 CELO (all of it) → test wallet | [`0x760df297…f32ac6e7`](https://celoscan.io/tx/0x760df297100457351d24e521aa9f9a4d0d8dd05da5461ed355bc8e93f32ac6e7) | 14:09:30 | 0.004727 USD₮ |
| 0.537530 USD₮ (Max) → test wallet | [`0xb6d6f5b4…8d5a9b57`](https://celoscan.io/tx/0xb6d6f5b451022a77abebc83e045f7cca5f4531bc6e057a1fb22ab6058d5a9b57) | 14:14:23 | 0.004496 USD₮ |

A plain CELO send has no calldata; Altana's SDK puts the tag in as its data for a wallet-key send, and
`verifyTx` reads it. Max kept back the relay's quoted maximum fee + 10%; the actual fee was lower, so
0.006218 USD₮ stays in the wallet.

## Open

- Grant and revoke are untagged until Altana's SDK passes attribution to them (asked Doris, 27 Nov).
