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
