# First live bill payment, paid with the fingerprint (7 Dec 2026, Celo mainnet)

**Test run by Benjamin from his own Errand wallet to his own phone. Not a user; not counted toward independent users.**

What it shows, in one transaction: Errand paid a Nigerian bill (₦200 Airtel airtime) through Sivan from the
user's own **Errand passkey wallet** (Altana), confirmed with the phone's fingerprint/Face ID, with no wallet app.
The same transaction registered the passkey in Altana's KeyStore (the wallet's first transaction). The cNGN
went straight from the user's wallet to Sivan's treasury; Errand held nothing.

| | |
|---|---|
| Site | https://errand-thgw.vercel.app/app → Airtime (phone browser) |
| Payer | Errand wallet `0x5696Ea6a6B681b42cc009B2F507DDf3ee28DfefC` (passkey), funded by Benjamin |
| Bill | ₦200 Airtel airtime to his own number (masked on the receipt as 0701•••6070); no fee |
| Sivan reference | `API-TOPUP-14B17-23bb8b7b-d311-4d16-b33d-7cdcdc7c8c61`, status Paid; the operator's SMS confirmed the recharge |

## Transactions

| Step | Tx | Time (UTC) | Checked on Celo |
|---|---|---|---|
| 200 cNGN to Sivan's treasury, signed with the passkey (Altana relayed intent; also the KeyStore registration) | [`0x63d9a496…e231d4fb`](https://celoscan.io/tx/0x63d9a4961733949342a2ce345b4adf937ca9218571f84d709197b3dbe231d4fb) | 04:27:25 | success; `verifyTx` codes `["altana","celo_511bb691f2f0"]`, sender `0x5696…dfefc`; network fee 0.009702 USD₮; `KeyStore.getKeys` now lists 1 key |
| `tool.buy`: $0.01 independent check (tools wallet → buy, x402) | [`0x3a034879…b9d84892`](https://celoscan.io/tx/0x3a0348797fcb5996e804dcf1ba9b08e0fb7ac888f3d95f3a95dd7e4935d84892) | 04:27:31 | 0.01 USD₮; Chainstack confirmed the payment |

Before paying, the wallet was funded with 32 CELO and 0.4 USD₮ from Benjamin's own wallet (04:24–04:26 UTC);
the app showed the one-time CELO setup step until the CELO arrived.
