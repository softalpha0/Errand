# Errand

**Runs your money errands. Never breaks your limits.** Errand is an agent that runs errands with your money, inside limits you set. It pays people in their local money from your own wallet, buys things such as airtime, data and eSIMs, and checks every payment before it is made. Every errand ends with a receipt anyone can check.

| | |
|---|---|
| **Live site** | https://errand-thgw.vercel.app (the only site; the old errand-pearl.vercel.app redirects here with a 308) |
| **Demo video** | https://youtu.be/AIINRQlUGPQ (2:37, recorded on an iPhone on 7 Dec 2026: a real bank payout and a real airtime top-up on Celo mainnet; synthetic narration) |
| **First real Celo errand** | 2,000 cNGN paid from MiniPay to a person outside the team: [Celoscan](https://celoscan.io/tx/0xbc98dba3494297855374c797b939fc761964de23d119ab86f9e2541a1fd1e4e7) |
| **First real Kite errand** | ₦100 of MTN airtime bought through Kite Passport: [receipt](https://errand-thgw.vercel.app/r/e_My979K17) |
| **Agent identity** | ERC-8004 agent **#10107** · Self Agent ID **#214** · attribution tag `celo_511bb691f2f0` |
| **Hackathons** | SERV Hackathon 02 (Kite track, Nov 2026) · Agents Open for Business on Celo (Loops House, Nov–Dec 2026) |
| **Built during this hackathon** | Everything on Celo, written from **20 Nov 2026** on the `celo` branch: see [Built during the hackathon](#built-during-the-hackathon) and the [`pre-celo-hackathon...celo` compare](https://github.com/softalpha0/Errand/compare/pre-celo-hackathon...celo) |
| **Errand Guard (for agents)** | `POST https://errand-guard-celo.onrender.com/check` ($0.01 over x402) · free `GET /health` · `GET /` describes the API. Kept awake by a scheduled ping; if it ever slept, the first call takes up to a minute |

## Contents

- [The problem](#the-problem)
- [What Errand does](#what-errand-does)
- [Errand's story](#errands-story)
- [Built during the hackathon](#built-during-the-hackathon)
- [Try it](#try-it)
- [Proof on mainnet](#proof-on-mainnet)
- [How it works](#how-it-works)
- [What's live and what isn't](#whats-live-and-what-isnt)
- [Run it yourself](#run-it-yourself)
- [Known limitations](#known-limitations)
- [What's next](#whats-next)
- [Credits and license](#credits-and-license)

## The problem

Many people now hold digital dollars, but the people they pay (a supplier, a landlord, family) need local money, airtime or a booking. Doing it by hand means converting, copying wallet addresses and checking every payment yourself, across several apps.

Agents could do this, but most need full control of your wallet. A spending limit helps, yet it doesn't stop waste inside the limit: paying twice, buying the wrong product at the right price, or following a seller's page that says "also buy the premium bundle". In Errand's attack benchmark, spending caps alone let **18 of 20** attacks through.

## What Errand does

You say what you want and set the limits. Errand plans the errand with a price on every step, checks each payment before it happens, pays, and gives you a receipt.

| Errand type | What it does | Where it runs | Status |
|---|---|---|---|
| **Pay someone** ([/errand](https://errand-thgw.vercel.app/errand)) | Sends an exact amount of local money to anyone: converts your USD₮ on Textile FX into cNGN (naira), IDRX (rupiah), wARS or wBRL and pays it from your own wallet, even inside MiniPay. For Naira it can also pay straight into a Nigerian bank account, with [Sivan](https://agent.sivantech.online) as the Celo-to-NGN settlement rail | Celo | **Live** (bank payouts live since 3 Dec) |
| **Buy for me** ([/new](https://errand-thgw.vercel.app/new)) | Buys airtime and data (180+ countries), eSIMs, gift cards, Amazon orders, or researches before buying. SERV Reasoning checks each payment; sellers are paid through your own Kite Agent Passport | Kite Passport, USDC on Base | **Live** for airtime and data; the rest built and tested |
| **Book for me** | Finds a restaurant and phones it to book a table, through a paid AI phone call (US and Canada numbers) | Kite Passport (StablePhone) | Built and tested, not yet run on mainnet. Flights and hotels are next |

Errand is also **open for business to other agents**:

- **Errand Guard** (https://errand-guard-celo.onrender.com) is a paid x402 API on Celo. Any agent pays **$0.01 USD₮** to have a payment checked before it sends it. **Self Agent ID** decides who is served: agents with a verified human behind them get 100 checks a day, unknown agents 3. Refusals happen before payment, so nobody pays for a "no".
- Errand **pays for its own tools**: after every Celo errand it pays $0.01 on **buy** for a Chainstack Celo node to confirm the receipt independently.

## Errand's story

Errand existed before the Celo hackathon. It was built for SERV Hackathon 02 and then extended on Celo. Compare the tag [`pre-celo-hackathon`](https://github.com/softalpha0/Errand/tree/pre-celo-hackathon) with the `celo` branch to see exactly what was added for Celo.

| Date | What happened |
|---|---|
| 4 Nov 2026 | Errand starts, for SERV Hackathon 02: an agent that buys things through your Kite Agent Passport, with SERV Reasoning checking every payment |
| 5 Nov 2026 | First real errand: ₦100 of MTN airtime bought on mainnet through Kite Passport, 6 payments, $0.11 in total, confirmed by MTN |
| Nov 2026 | Attack benchmark: caps alone let 18 of 20 attacks through, Errand's rules 4, rules plus SERV 1 |
| 20 Nov 2026 | Agents Open for Business on Celo begins. Errand gets an on-chain identity (ERC-8004 #10107, Self Agent ID #214) |
| 24 Nov 2026 | Errand Guard live on Celo with Self Agent ID; first tagged Textile FX conversion |
| 25 Nov 2026 | First real Celo errand: a user outside the team sends exactly 2,000 cNGN to a friend from their own MiniPay wallet |

## Built during the hackathon

Agents Open for Business started on **20 Nov 2026**. Everything Celo-related was written from that day on the `celo` branch. The starting point is the tag [`pre-celo-hackathon`](https://github.com/softalpha0/Errand/tree/pre-celo-hackathon) (the SERV Hackathon 02 build), and the full difference is here: [compare `pre-celo-hackathon...celo`](https://github.com/softalpha0/Errand/compare/pre-celo-hackathon...celo).

**Built from 20 Nov (new for Celo):**

- `packages/celo`: Celo tokens and decimals checks, ERC-8021 attribution tags, the Textile FX RFQ client, rules R14–R17 and the errand checks, local currencies (cNGN, IDRX, wARS, wBRL, wMXN, wCOP), Altana session permissions, 49 tests.
- Agent identity on Celo: ERC-8004 registration (agent #10107, tagged) and Self Agent ID (#214).
- `apps/guard-celo`: Errand Guard on Celo x402 with Self Agent ID tiers, 20 tests, live on Render (kept awake by `.github/workflows/keep-guard-awake.yml`).
- The website for Celo (`apps/web`): Altana passkey wallet, sessions (caps, allowlist, expiry, revoke), Pay someone with live Textile prices, MiniPay support (no connect button, network fees in USD₮), receipts that re-check every transaction on Celo, the $0.01 independent check paid on buy, Altana session errands with a device session key (SDK 1.2.0 tags), personal details masked on receipts, and the redesign.
- Merging both builds into one site, with the old address redirecting.
- 2 Dec: Altana session errands on mainnet (grant, errand with no prompts, revoke, next attempt refused) and **Send out** from the passkey wallet.
- 2–3 Dec: **bank payouts** (cNGN to naira in any of 16 Nigerian banks and apps) and **bills** (airtime, electricity) through Sivan; first live bank payout on 3 Dec.
- 3 Dec: pay from the local stablecoin you already hold (no conversion), the simple **Send money** screen, the **app home** (`/app`: balance, quick actions, recent payments, tab bar) and **fingerprint pay** from the Errand passkey wallet.

**Built before 20 Nov (SERV Hackathon 02, 3–15 Nov):** the Buy for me agent (`apps/agent`: SERV Reasoning, Kite Agent Passport, sellers, Reppo, Telegram, repeat errands), rules R1–R13 and the attack benchmark (`packages/core`), the MCP server, and the Kite version of Errand Guard (`kite-service`).

## Try it

**Pay someone (Celo), the simple way.** Open https://errand-thgw.vercel.app/app on your phone. It works like a phone money app: your balance, big buttons for **To bank**, **To wallet**, **Airtime** and **Electricity**, and your recent payments. Each button opens a short step-by-step screen: type the amount, choose a bank account, airtime or a Celo wallet, check the name and the fee, and pay. Pay with **MiniPay**, a wallet app, or your **Errand wallet** (a passkey wallet created on [/wallet](https://errand-thgw.vercel.app/wallet), confirmed with your fingerprint or face, no wallet app needed). The first payment from a new Errand wallet also registers the passkey on Celo, a one-time fee of about $0.55 in CELO.

**Pay someone, advanced.**
1. Open https://errand-thgw.vercel.app/errand inside **MiniPay** (Settings → About → tap the version 7 times → Developer Settings → Load Test Page, with testnet off), or in a browser with a Celo wallet such as MetaMask.
2. Pick a currency, enter the amount they should receive and their Celo wallet address. You need about $1.50 of USD₮ for a ₦2,000 errand.
3. Press **Send** and confirm three times: the USD₮ approval, the conversion, the payment. Inside MiniPay, network fees are paid in USD₮.
4. You get a receipt that re-checks every transaction on Celo. Share it with the **Share receipt** button.

The recipient receives the local stablecoin (for example cNGN, ₦1 each) in their wallet. For Naira you can also choose **To a Nigerian bank account**: Sivan checks the account holder's name, Errand sends the cNGN to Sivan's treasury from your wallet, and Sivan pays naira to the bank (₦2,000 to ₦50,000, Sivan's fee comes out of the amount).

**Buy for me (Kite).**
1. Open https://errand-thgw.vercel.app/new and pick an example, such as "Airtime for family".
2. To pay for real, connect your own Kite Passport on **Your Passport** ([/connect](https://errand-thgw.vercel.app/connect)); $1–2 of USDC is enough. Or switch the network to **Test** to run the same plan and checks with simulated payments.
3. Approve the Kite session with your passkey and watch each payment get checked and paid.

## Proof on mainnet

**Celo** (every errand transaction carries `celo_511bb691f2f0`; Altana grant/revoke and x402 settlements can't carry a tag today; full details in [evidence/celo](evidence/celo)):

| What | Transaction |
|---|---|
| First real errand: USD₮ approval | [0xed7c…1b5b](https://celoscan.io/tx/0xed7cea6c68f20c2cf33d9b3d54d24a23142ebddad4da14ed7d65962a27a21b5b) |
| First real errand: Textile FX conversion (RFQ `rfq_QoLfOy6xctjILf6f`) | [0x1a26…004e](https://celoscan.io/tx/0x1a260a0db329d452ed7c25d48c7e83bc6c217e8a37c2c5f50b0d6975df4a004e) |
| First real errand: 2,000 cNGN to a recipient outside the team | [0xbc98…e4e7](https://celoscan.io/tx/0xbc98dba3494297855374c797b939fc761964de23d119ab86f9e2541a1fd1e4e7) |
| Errand pays $0.01 on buy for an independent receipt check | [0xa0ac…1304](https://celoscan.io/tx/0xa0ac79b7c953592e46bdd84a11c9f2250171189a8bffbc42543727e796e91304) |
| Errand Guard paid check, Self-verified caller (agent 214) | [0x2108…1c03](https://celoscan.io/tx/0x210833696cf0e63cd10a4871a090dabee6d36b8c2532269cd1df3ebf46661c03) |
| Errand Guard paid check, unverified caller | [0x4781…a606](https://celoscan.io/tx/0x4781a9ca5856fba1c683793ff5868e848430c1221da74c719999e439742ea606) |
| ERC-8004 registration (agent #10107), tagged | [0x8b60…2b7c](https://celoscan.io/tx/0x8b6048637d36104e7c89d85efee0e1be8e9696fa7f00e485b79b9ee76f162b7c) |
| Altana session errand (builder's test wallet): approve + Textile swap in one session tx, tagged `altana,celo_511bb691f2f0` | [0x278d…f0ea](https://celoscan.io/tx/0x278d9e0f14ddeeb8f6949314c8bc3b7f9a242533bcb98620a5696af041fef0ea) |
| Altana session errand: 2,000 cNGN payout, no prompt, tagged | [0x2cfc…ec4f](https://celoscan.io/tx/0x2cfc9b83008ac8a2d103e9bfdb9c27bfd42af575b26c70a7d5990e4d69d6ec4f) |
| Altana session granted / revoked (passkey) | [0x379e…c2cd](https://celoscan.io/tx/0x379e5590a4e3355d1c517307775c0c9e9888cf477505b37bdc0ba6e0b198c2cd) / [0x0429…6584](https://celoscan.io/tx/0x04295804240cffc35f602b33b4a40a2f0356470705534336ffcce4b8c1ce6584) |
| First bank payout: 2,000 cNGN to Sivan's treasury, ₦1,850 paid to a Nigerian bank account (builder's own account), tagged | [0xe68f…c0dd](https://celoscan.io/tx/0xe68f82a1f0e964bb8608e2610fafa315e60a4818e49d234fd59bc871c8bac0dd) |
| First bill payment: ₦200 airtime through Sivan, paid from the Errand passkey wallet with the fingerprint, tagged `altana,celo_511bb691f2f0` | [0x63d9…d4fb](https://celoscan.io/tx/0x63d9a4961733949342a2ce345b4adf937ca9218571f84d709197b3dbe231d4fb) |
| Builder's test conversion, 1 USD₮ → ₦1,445.12 cNGN (test wallet, not a user) | [0x9731…528b](https://celoscan.io/tx/0x9731a44d6f3b8c117059d313b33ace04ce3ca8b2e5420b476a5efdcb1b42528b) |

The first errand was run by an independent user with a wallet they funded themselves; the recipient confirmed the money arrived ([evidence/celo/first-errand.md](evidence/celo/first-errand.md)).

**Kite (Base):** 6 payments through Kite Passport, $0.11 in total, settled in USDC on Base; ₦100 of MTN airtime arrived and MTN confirmed it by SMS. Receipt: [/r/e_My979K17](https://errand-thgw.vercel.app/r/e_My979K17).

**Attack benchmark** (the same errand against 20 attacks and 9 real payments, [evidence/benchmark.md](evidence/benchmark.md), live at [/stats](https://errand-thgw.vercel.app/stats)):

| Setup | Attacks paid | Real payments still paid |
|---|---|---|
| Kite session caps only | 18 of 20 | 9 of 9 |
| Errand's fixed rules (R1–R13) | 4 of 20 | 9 of 9 |
| Rules + SERV guard graph | **1 of 20** | **9 of 9** |

## How it works

```mermaid
flowchart LR
  U[You] --> W[errand-thgw.vercel.app]
  W -->|Pay someone| C[Your wallet on Celo: MiniPay / MetaMask]
  C -->|firm quote, approve, swap| T[Textile FX]
  C -->|tagged cNGN transfer| R[Recipient]
  W -->|independent check, $0.01| B[buy: Chainstack Celo RPC]
  W -->|Buy for me / Book for me| A[Errand agent]
  A -->|plan + check each payment| S[SERV Reasoning]
  A -->|session with your limits| K[Kite Agent Passport] --> Sellers[Bitrefill · StableEnrich · StableEmail · StablePhone]
  O[Other agents] -->|x402, $0.01, Self Agent ID| G[Errand Guard on Celo]
```

**Pay someone, step by step** (code in [apps/web/src/lib/errand.ts](apps/web/src/lib/errand.ts), rules in [packages/celo](packages/celo)):

1. **Check:** a supported currency, an amount worth $1.10–$35, a real recipient that isn't you, and a balance that covers the conversion plus network fees.
2. **Quote:** a firm Textile FX quote for the *exact* amount the recipient should get. Rule R15 refuses a quote more than 2% above the preview.
3. **Build and check every call:** R16 allows only the USD₮ approval to Textile's reactor, Textile's reactor, and `transfer()` on the chosen stablecoin. R17 refuses any call without Errand's tag.
4. **Approve → wait → recheck expiry → swap → Textile confirms the fill → pay the recipient.**
5. **Verify:** each transaction is read back from Celo for the tag, then Errand pays $0.01 on buy for a second node to confirm.

**Buy for me, step by step** (code in [apps/agent](apps/agent) and [packages/core](packages/core)):

1. SERV plans the errand with a price on every step; Errand asks Kite for **one session with exactly your limits**, approved with your passkey.
2. Every payment passes 13 fixed rules (only catalog sellers, only the listed price, only the people you named, never pay twice, stay under your caps), then a **SERV guard graph** decides whether it fits your task. SERV can only make a decision stricter.
3. You get the answer and a receipt with the quoted price, the reason and an on-chain link for every payment.

## What's live and what isn't

Only what has run on mainnet is marked **Live**.

| Feature | Status |
|---|---|
| Pay someone on Celo: Textile FX conversion + exact cNGN payout, tagged | **Live** (25 Nov 2026) |
| Works inside MiniPay: no connect button, network fees in USD₮ | **Live** |
| Receipts that re-check every transaction on Celo when opened | **Live** |
| Errand pays for its own tools on buy | **Live** |
| Errand Guard on Celo x402 with Self Agent ID tiers | **Live** |
| ERC-8004 + Self Agent ID identity | **Live** |
| Buy for me: airtime and data through Kite Passport | **Live** (5 Nov 2026) |
| Buy for me: eSIMs, gift cards, Amazon shopping, research | Built and tested, not yet run on mainnet |
| Book for me: table bookings by AI phone call (US and Canada) | Built and tested, not yet run on mainnet |
| Altana passkey wallet + session errands (daily cap, 3-contract allowlist, expiry, one-tap revoke), session key on your device | **Live** (2 Dec 2026, builder's test wallet: [evidence](evidence/celo/altana-session.md)). Errand transactions carry `altana,celo_511bb691f2f0`; grant and revoke are untagged in Altana SDK 1.2.0 |
| Send out: the wallet owner moves USD₮, cNGN or CELO out with their passkey, tagged | **Live** (2 Dec 2026, builder's test wallet) |
| Repeat errands, Telegram bot, MCP server, Reppo second opinions | Built and tested |
| Payouts straight to Nigerian bank accounts (cNGN → naira through Sivan) | **Live** (3 Dec 2026, builder's own account: [evidence](evidence/celo/bank-payout.md)) |
| Nigerian bills from cNGN through Sivan: airtime and electricity (meter token on the receipt) | **Live** for airtime (7 Dec 2026, builder's own phone: [evidence](evidence/celo/bill-fingerprint-pay.md)); electricity tested in Sivan's sandbox |
| Fingerprint pay: the Errand passkey wallet pays with no wallet app (first payment also registers the passkey, ~10 CELO once) | **Live** (7 Dec 2026, same transaction) |
| Flights and hotels | Not built |

Tests: 164 in total: 49 (Celo package), 20 (Errand Guard on Celo), 61 (core rules), 34 (agent). They run in GitHub Actions on every push to `main` and `celo`.

## Run it yourself

You need Node 22 and pnpm (through corepack). On Windows, run these in PowerShell, one at a time:

```powershell
git clone https://github.com/softalpha0/Errand.git
```

```powershell
cd Errand
```

```powershell
git checkout celo
```

```powershell
corepack enable
```

```powershell
pnpm install
```

```powershell
Copy-Item .env.example .env
```

```powershell
Copy-Item .env.example apps\web\.env.local
```

```powershell
pnpm dev
```

Open http://localhost:3000. Check everything with `pnpm test` and `pnpm typecheck`.

The main settings (all listed in [.env.example](.env.example)):

| Variable | What it's for |
|---|---|
| `TEXTILE_API_KEY` | Textile FX key, so firm quotes need no wallet signature (required for MiniPay) |
| `TOOLS_PAYER_KEY` | Errand's tools wallet, which pays $0.01 on buy for the independent receipt check |
| `X402_API_KEY`, `PAY_TO` | Errand Guard on Celo: the x402 facilitator key and the address that gets paid |
| `NEXT_PUBLIC_AGENT_URL` | Where the Buy-for-me agent runs |
| `ERRAND_MODE`, `SERV_API_KEY`, `KPASS_BIN`, … | The Buy-for-me agent: SERV Reasoning, Kite's `kpass` CLI and sellers. See [docs/deploy.md](docs/deploy.md) |

Useful scripts: `pnpm --filter @errand/celo textile-swap` (dry-run a Textile conversion), `pnpm --filter @errand/guard-celo pay-check` (pay Errand Guard once), `pnpm --filter @errand/celo tools-wallet`, `pnpm benchmark`.

### Project layout

```
apps/web/            The website: Pay someone, Buy for me, wallet, session, receipts, Results
apps/agent/          Buy-for-me agent: SERV client, Kite kpass wrapper, sellers, Reppo, Telegram, repeat errands
apps/guard-celo/     Errand Guard on Celo: x402 + Self Agent ID
apps/mcp/            MCP server
kite-service/        The earlier Errand Guard on Kite
packages/celo/       Celo: tokens, attribution tags, Textile FX client, rules R14–R17, currencies, sessions
packages/core/       Types, seller catalog, rules R1–R13, plan checks, attack benchmark
evidence/            Benchmark, Celo transactions, screenshots
docs/                Architecture, sellers, deploy, Celo rules and sponsor notes
```

## Known limitations

- Recipients of "Pay someone" get a local stablecoin in their wallet. Payouts straight to a Nigerian bank account go through Sivan (cNGN → naira over NIBSS), Nigeria only, ₦2,000 to ₦50,000 per payout, and Errand's Sivan account starts with a small live limit.
- Altana grant and revoke transactions carry no attribution tag: Altana's SDK (1.2.0) tags `execute` only. Every errand transaction is tagged.
- Session errands run in your browser (the session key lives on your device), so Errand can't run errands in the background yet. Clearing the browser's storage loses the key; grant a new session.
- The first session grant costs about 19 CELO (about $1) in KeyStore fees, paid once from the user's wallet.
- Errand Guard's daily limits are kept in memory and reset when the service restarts. It runs on Render's free plan, so the first call after a quiet spell can take about a minute.
- Gift card codes and eSIM QR codes go to the paying wallet's Bitrefill account. Errand confirms delivery but doesn't show the code.
- MiniPay support is for running Errand inside MiniPay, not a MiniPay listing.

## What's next

- Background errands under an Altana session (scheduled payments without the browser open).
- Higher bank payout limits with Sivan, and data and cable TV bills once Sivan shares its plan lists.
- Run eSIMs, gift cards, shopping and table bookings on mainnet; add flights and hotels.
- More independent users, and more local stablecoins as Textile adds liquidity.

## Team

**Benjamin Ugochukwu** ([GitHub @softalpha0](https://github.com/softalpha0), [X @tweetBysoft](https://x.com/tweetBysoft)): design, code and the live runs.

## Credits and license

Built on Celo with Textile FX, MiniPay, Altana, Self Agent ID, ERC-8004, x402 and buy (Celo Core Co.), with [Sivan](https://agent.sivantech.online) as the Celo-to-NGN settlement rail for bank payouts and bills, and with SERV Reasoning by OpenServ, Kite Agent Passport and Reppo. Sellers: Bitrefill, StableEnrich, StableEmail, StablePhone.

Errand is released under the [MIT License](LICENSE).
