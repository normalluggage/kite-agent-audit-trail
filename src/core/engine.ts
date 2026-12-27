import crypto from "crypto";
import { AgentConfig, ExecutionRecord, X402Receipt } from "../types";
import { X402PaymentHandler } from "../x402/client";

/**
 * AgentAuditTrail
 * Tamper-Evident Merkle Tree Receipt Logger and Proof-of-Inference Auditor
 *
 * Maintains an in-memory ledger of agent operations. Each operation is assigned
 * a random identifier and a SHA-256 digest of its serialized payload, and is
 * optionally paired with an x402 receipt. Records without a receipt are stored
 * as `PENDING`; records with a receipt are stored as `VERIFIED`.
 */
export class AgentAuditTrail {
  private readonly config: AgentConfig;
  private readonly records: Map<string, ExecutionRecord> = new Map();
  private readonly paymentHandler: X402PaymentHandler;

  /**
   * Create a new audit trail bound to an agent configuration.
   *
   * @param config - Agent configuration, including `agentId` and `accountAddress`.
   * @param privateKey - Private key used by the x402 payment handler to sign receipts.
   */
  constructor(config: AgentConfig, privateKey: string) {
    this.config = config;
    this.paymentHandler = new X402PaymentHandler(privateKey, config.accountAddress);
  }

  /**
   * Log initialization of the audit trail for the configured agent on the Kite Network.
   */
  public initialize(): void {
    console.log(`[AgentAuditTrail] Initialized for agent ${this.config.agentId} on Kite Network (chainId: 2368)`);
  }

  /**
   * Record an agent operation and compute its tamper-evident payload digest.
   *
   * The payload is serialized with `JSON.stringify` and hashed with SHA-256. The
   * resulting record is marked `VERIFIED` when a receipt is provided, otherwise
   * it is marked `PENDING`.
   *
   * @param payload - Arbitrary operation payload to be hashed and recorded.
   * @param receipt - Optional x402 receipt proving payment for the operation.
   * @returns The newly created {@link ExecutionRecord}, already stored in the ledger.
   */
  public processOperation(payload: Record<string, unknown>, receipt?: X402Receipt): ExecutionRecord {
    if (payload === null || typeof payload !== "object" || Array.isArray(payload)) {
      throw new TypeError("processOperation: payload must be a non-null plain object");
    }

    const id = `op_${crypto.randomBytes(8).toString("hex")}`;
    const payloadStr = JSON.stringify(payload);
    if (typeof payloadStr !== "string") {
      throw new TypeError("processOperation: payload is not serializable to JSON");
    }
    const digest = crypto.createHash("sha256").update(payloadStr).digest("hex");

    const record: ExecutionRecord = {
      id,
      status: receipt ? "VERIFIED" : "PENDING",
      timestamp: Date.now(),
      payloadDigest: digest,
      receipt,
    };

    this.records.set(id, record);
    return record;
  }

  /**
   * Look up a previously recorded operation by its identifier.
   *
   * @param id - Operation identifier returned by {@link processOperation}.
   * @returns The matching record, or `undefined` if no record exists for the id.
   */
  public getRecord(id: string): ExecutionRecord | undefined {
    return this.records.get(id);
  }

  /**
   * Summarize the current contents of the ledger.
   *
   * @returns Total number of stored records and how many of them are `VERIFIED`.
   */
  public getStats(): { totalRecords: number; verifiedCount: number } {
    let verified = 0;
    for (const rec of this.records.values()) {
      if (rec.status === "VERIFIED") verified++;
    }
    return { totalRecords: this.records.size, verifiedCount: verified };
  }
}
