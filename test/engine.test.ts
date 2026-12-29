import assert from "assert";
import { AgentAuditTrail } from "../src/core/engine";
import { X402PaymentHandler } from "../src/x402/client";
import { X402PaymentRequirement } from "../src/types";

/**
 * Asserts the outcome of verifying an x402 receipt against a payment requirement.
 *
 * @param handler - The x402 payment handler used to verify the receipt.
 * @param receipt - The receipt produced by `handler.generateReceipt`.
 * @param requirement - The payment requirement the receipt is checked against.
 * @param expected - Whether verification is expected to succeed (`true`) or fail (`false`).
 * @param message - Assertion message shown when the expectation is not met.
 */
function assertReceiptVerification(
  handler: X402PaymentHandler,
  receipt: ReturnType<X402PaymentHandler["generateReceipt"]>,
  requirement: X402PaymentRequirement,
  expected: boolean,
  message: string,
): void {
  assert.strictEqual(handler.verifyReceipt(receipt, requirement), expected, message);
}

/**
 * Runs the end-to-end test suite for kite-agent-audit-trail.
 *
 * Covers:
 * 1. Basic operation processing (pending state and generated operation IDs).
 * 2. x402 receipt generation and verification against a matching requirement.
 * 3. Verified operation processing and aggregate engine statistics.
 * 4. Boundary validation for expired receipts and mismatched requirements.
 */
function runTests() {
  console.log("Running test suite for kite-agent-audit-trail...");

  const config = {
    agentId: "test-agent-001",
    accountAddress: "0x1111111111111111111111111111111111111111",
    rpcEndpoint: "https://rpc-testnet.gokite.ai",
    settlementThreshold: 1000000n,
    timeoutMs: 5000,
  };

  const engine = new AgentAuditTrail(config, "mock-private-key-12345");
  engine.initialize();

  // Test 1: Operation processing
  // A newly submitted operation should be recorded as PENDING with a generated op_ ID.
  const op = engine.processOperation({ action: "test_inference", query: "kite-protocol" });
  assert.strictEqual(op.status, "PENDING");
  assert.ok(op.id.startsWith("op_"));

  // Test 2: x402 receipt generation & verification
  // A receipt generated for a valid requirement should verify successfully.
  const handler = new X402PaymentHandler("test-key", config.accountAddress);
  const requirement: X402PaymentRequirement = {
    scheme: "x402",
    network: "kite-testnet",
    chainId: 2368,
    payee: "0x2222222222222222222222222222222222222222",
    amount: 500000n,
    tokenAddress: "0x0000000000000000000000000000000000000000",
    nonce: "nonce-9988",
    expiry: Date.now() + 60000,
  };

  const receipt = handler.generateReceipt(requirement);
  assert.strictEqual(receipt.payer, config.accountAddress);
  assert.ok(handler.verifyReceipt(receipt, requirement));

  // Test 3: Verified operation processing
  // Processing an operation with a valid receipt should mark it VERIFIED and update stats.
  const verifiedOp = engine.processOperation({ action: "paid_execution" }, receipt);
  assert.strictEqual(verifiedOp.status, "VERIFIED");

  const stats = engine.getStats();
  assert.strictEqual(stats.totalRecords, 2);
  assert.strictEqual(stats.verifiedCount, 1);

  // Test 4: Boundary validation for receipt expiry and mismatched requirements
  // Receipts whose requirement has already expired must not verify.
  const expiredRequirement: X402PaymentRequirement = {
    ...requirement,
    nonce: "nonce-expired",
    expiry: Date.now() - 1000,
  };
  const expiredReceipt = handler.generateReceipt(expiredRequirement);
  assertReceiptVerification(
    handler,
    expiredReceipt,
    expiredRequirement,
    false,
    "expired receipts must not verify",
  );

  // A receipt must not verify against a requirement with a different nonce.
  const mismatchedRequirement: X402PaymentRequirement = {
    ...requirement,
    nonce: "nonce-other",
  };
  assertReceiptVerification(
    handler,
    receipt,
    mismatchedRequirement,
    false,
    "receipts must not verify against a different requirement",
  );

  console.log("✅ All kite-agent-audit-trail test assertions passed successfully!");
}

runTests();
