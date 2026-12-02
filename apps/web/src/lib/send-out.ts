/**
 * "Send out": the wallet owner moves money out of their own Altana wallet, approved with their passkey.
 *
 * This is the admin path (`execute({ wallet, signer: passkey })`), not Errand's session: the owner can
 * always take their money out, whatever the session allows. Every send carries the ERC-8021 tag
 * `altana,celo_511bb691f2f0` (Altana SDK 1.2.0 `appCode`; a plain CELO send gets the tag as its data).
 *
 * The network fee is paid in USD₮ when the wallet holds some, otherwise in CELO (both are accepted
 * fee tokens on Celo, `client.feeCurrencies()`, checked 2 Dec 2026). Altana returns FAILED instead
 * of throwing, so the status is always checked.
 */
import { encodeFunctionData, isAddress, zeroAddress, type Address, type Hex } from "viem";
import { attributionCode } from "@errand/celo/attribution";
import { CNGN, USDT, FORBIDDEN_ADAPTERS } from "@errand/celo/tokens";
import type { StoredWallet } from "@/lib/wallet";

export type SendToken = "USDT" | "CNGN" | "CELO";

export const SEND_TOKENS: Record<SendToken, { label: string; symbol: string; decimals: number; address: Address | null }> = {
  CNGN: { label: "Naira (cNGN)", symbol: "cNGN", decimals: CNGN.decimals, address: CNGN.address },
  USDT: { label: "Dollars (USD₮)", symbol: "USD₮", decimals: USDT.decimals, address: USDT.address },
  CELO: { label: "CELO", symbol: "CELO", decimals: 18, address: null },
};

/** Below this much USD₮ (0.02), the fee is paid in CELO instead. */
const MIN_USDT_FOR_FEES = 20_000n;

const transferAbi = [
  { type: "function", name: "transfer", stateMutability: "nonpayable", inputs: [{ name: "to", type: "address" }, { name: "amount", type: "uint256" }], outputs: [{ type: "bool" }] },
] as const;

export type SendInput = { token: SendToken; to: Address; amount: bigint };
export type Balances = { usdt: bigint; cngn: bigint; celo: bigint };

/** Checks a send before anything is quoted. Returns a plain-language problem, or null. */
export function checkSend(input: { token: SendToken; to: string; amount: bigint }, from: Address, balances: Balances): string | null {
  if (!isAddress(input.to, { strict: false })) return "That isn't a Celo address. It should start with 0x and have 42 characters.";
  if (input.to.toLowerCase() === from.toLowerCase()) return "That's this wallet's own address.";
  if (input.to.toLowerCase() === zeroAddress || FORBIDDEN_ADAPTERS.some((a) => a.toLowerCase() === input.to.toLowerCase())) return "That address can't receive money.";
  if (input.amount <= 0n) return "Enter an amount above zero.";
  const have = input.token === "USDT" ? balances.usdt : input.token === "CNGN" ? balances.cngn : balances.celo;
  if (input.amount > have) return "That's more than the wallet holds.";
  return null;
}

/** Which token pays the network fee for this send. */
export function feeTokenFor(token: SendToken, balances: Balances): Address {
  if (token === "USDT") return USDT.address;
  return balances.usdt >= MIN_USDT_FOR_FEES ? USDT.address : zeroAddress;
}

function callFor(input: SendInput): { to: Address; value?: bigint; data?: Hex } {
  const t = SEND_TOKENS[input.token];
  if (!t.address) return { to: input.to, value: input.amount };
  return { to: t.address, data: encodeFunctionData({ abi: transferAbi, functionName: "transfer", args: [input.to, input.amount] }) };
}

async function setup(wallet: StoredWallet) {
  const sdk = await import("@altananetwork/sdk");
  const client = sdk.createClient({ chains: [sdk.CELO], agentIdentity: false, appCode: attributionCode() });
  return { client, signer: sdk.signerFromPasskey(wallet.credential), w: { address: wallet.address } };
}

export type SendQuote = { fee: bigint; feeToken: Address; feeSymbol: string; feeDecimals: number; short: bigint };

/** The most the relay may charge for this send. Nothing is signed or sent. */
export async function quoteSend(wallet: StoredWallet, input: SendInput, balances: Balances): Promise<SendQuote> {
  const { client, signer, w } = await setup(wallet);
  const feeToken = feeTokenFor(input.token, balances);
  const q = await client.quoteExecute({ wallet: w, signer, calls: [callFor(input)], feeToken });
  const native = q.feeToken.toLowerCase() === zeroAddress;
  return { fee: q.fee, feeToken: q.feeToken, feeSymbol: native ? "CELO" : "USD₮", feeDecimals: native ? 18 : 6, short: q.feeTokenDeficit };
}

/**
 * The most that can be sent when the fee comes out of the same token (all USD₮, or all CELO when the
 * wallet has no USD₮ for fees). The relay's fee is a maximum; 10% more is kept back for price moves.
 */
export async function maxSendable(wallet: StoredWallet, token: SendToken, to: Address, balances: Balances): Promise<bigint> {
  const have = token === "USDT" ? balances.usdt : token === "CNGN" ? balances.cngn : balances.celo;
  const feeToken = feeTokenFor(token, balances);
  const paysOwnFee = (token === "USDT" && feeToken === USDT.address) || (token === "CELO" && feeToken === zeroAddress);
  if (!paysOwnFee || have === 0n) return have;
  const q = await quoteSend(wallet, { token, to, amount: have / 2n || 1n }, balances);
  const keep = (q.fee * 110n) / 100n;
  return have > keep ? have - keep : 0n;
}

export type SendResult = { status: "CONFIRMED" | "FAILED" | "PENDING"; transactionHash?: Hex };

/** One passkey prompt. Sends the money out of the wallet. */
export async function sendOut(wallet: StoredWallet, input: SendInput, balances: Balances): Promise<SendResult> {
  const { client, signer, w } = await setup(wallet);
  const result = await client.execute({ wallet: w, signer, calls: [callFor(input)], feeToken: feeTokenFor(input.token, balances) });
  return { status: result.status, ...(result.transactionHash ? { transactionHash: result.transactionHash } : {}) };
}
