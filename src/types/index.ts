/**
 * Core Type Definitions for kite-agent-audit-trail
 * Compatible with KiteAI x402 Protocol Specifications (eip155:2368)
 */

export interface X402PaymentRequirement {
  scheme: "x402";
  network: "kite-testnet" | "kite-mainnet";
  chainId: number; // 2368 for Kite Testnet
  payee: string;
  amount: bigint;
  tokenAddress: string;
  nonce: string;
  expiry: number;
}

export interface X402Receipt {
  receiptId: string;
  payer: string;
  payee: string;
  amount: bigint;
  signature: string;
  timestamp: number;
  blockNumber?: number;
}

export interface AgentConfig {
  agentId: string;
  accountAddress: string;
  rpcEndpoint: string;
  settlementThreshold: bigint;
  timeoutMs: number;
}

export interface ExecutionRecord {
  id: string;
  status: "PENDING" | "VERIFIED" | "FAILED";
  timestamp: number;
  payloadDigest: string;
  receipt?: X402Receipt;
}

// Compile-time type assertions to guard against accidental widening of core unions.
type AssertTrue<T extends true> = T;
type IsEqual<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2
  ? true
  : false;

export type _ExecutionRecordStatusIsUnion = AssertTrue<
  IsEqual<ExecutionRecord["status"], "PENDING" | "VERIFIED" | "FAILED">
>;
export type _ExecutionRecordReceiptIsOptional = AssertTrue<
  IsEqual<ExecutionRecord["receipt"], X402Receipt | undefined>
>;
export type _X402PaymentRequirementSchemeIsLiteral = AssertTrue<
  IsEqual<X402PaymentRequirement["scheme"], "x402">
>;

// ---------------------------------------------------------------------------
// Runtime boundary validation
// ---------------------------------------------------------------------------

const isNonEmptyString = (value: unknown): value is string =>
  typeof value === "string" && value.trim().length > 0;

const isFiniteNumber = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value);

const isNonNegativeBigint = (value: unknown): value is bigint =>
  typeof value === "bigint" && value >= BigInt(0);

/**
 * Runtime guard for X402PaymentRequirement.
 * Rejects missing/empty identifiers, non-bigint or negative amounts,
 * unknown networks, and non-positive expiry timestamps.
 */
export function isValidX402PaymentRequirement(
  value: unknown
): value is X402PaymentRequirement {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const candidate = value as Partial<X402PaymentRequirement>;

  return (
    candidate.scheme === "x402" &&
    (candidate.network === "kite-testnet" || candidate.network === "kite-mainnet") &&
    isFiniteNumber(candidate.chainId) &&
    candidate.chainId > 0 &&
    isNonEmptyString(candidate.payee) &&
    isNonNegativeBigint(candidate.amount) &&
    isNonEmptyString(candidate.tokenAddress) &&
    isNonEmptyString(candidate.nonce) &&
    isFiniteNumber(candidate.expiry) &&
    candidate.expiry > 0
  );
}

/**
 * Runtime guard for X402Receipt.
 * Rejects missing/empty identifiers, non-bigint or negative amounts,
 * and invalid optional block numbers.
 */
export function isValidX402Receipt(value: unknown): value is X402Receipt {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const candidate = value as Partial<X402Receipt>;

  return (
    isNonEmptyString(candidate.receiptId) &&
    isNonEmptyString(candidate.payer) &&
    isNonEmptyString(candidate.payee) &&
    isNonNegativeBigint(candidate.amount) &&
    isNonEmptyString(candidate.signature) &&
    isFiniteNumber(candidate.timestamp) &&
    candidate.timestamp > 0 &&
    (candidate.blockNumber === undefined ||
      (isFiniteNumber(candidate.blockNumber) && candidate.blockNumber >= 0))
  );
}

/**
 * Assert that a value is a valid X402PaymentRequirement, throwing a
 * descriptive TypeError otherwise. Useful at trust boundaries without
 * altering any public API signature.
 */
export function assertValidX402PaymentRequirement(
  value: unknown
): asserts value is X402PaymentRequirement {
  if (!isValidX402PaymentRequirement(value)) {
    throw new TypeError(
      "Invalid X402PaymentRequirement: expected scheme 'x402', known network, positive chainId, non-empty payee/tokenAddress/nonce, non-negative bigint amount, and positive expiry"
    );
  }
}

/**
 * Assert that a value is a valid X402Receipt, throwing a descriptive
 * TypeError otherwise. Useful at trust boundaries without altering any
 * public API signature.
 */
export function assertValidX402Receipt(
  value: unknown
): asserts value is X402Receipt {
  if (!isValidX402Receipt(value)) {
    throw new TypeError(
      "Invalid X402Receipt: expected non-empty receiptId/payer/payee/signature, non-negative bigint amount, positive timestamp, and optional non-negative blockNumber"
    );
  }
}
