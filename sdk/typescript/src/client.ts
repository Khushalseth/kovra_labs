import {
  Connection,
  Keypair,
  PublicKey,
  SystemProgram,
  Transaction,
  TransactionInstruction,
  type Commitment,
  type Signer,
} from "@solana/web3.js";
import {
  createAssociatedTokenAccountIdempotentInstruction,
  createTransferCheckedInstruction,
  getAssociatedTokenAddressSync,
} from "@solana/spl-token";
import { resolveCluster, PROGRAMS, type ClusterConfig, type ClusterName } from "./clusters.js";
import { TOKENS, KOV_DECIMALS, type Currency } from "./tokens.js";
import { toBaseUnits } from "./amount.js";
import {
  createPolicyInstruction,
  newAgentKeypair,
  policyAddress,
  revokeInstruction,
  type AgentPolicy,
} from "./agents.js";

export interface KovraOptions {
  cluster?: ClusterName | string;
  commitment?: Commitment;
}

export interface PayOptions {
  from: Signer;
  to: string | PublicKey;
  /** Decimal string, e.g. "4.20". */
  amount: string;
  currency: Currency;
  memo?: string;
  /** Pay the network fee in a stablecoin instead of KOV. */
  feeCurrency?: Currency;
  /** Fee sponsor account that pays the fee on the sender's behalf. */
  sponsor?: PublicKey;
}

export interface PaymentReceipt {
  signature: string;
  slot: number;
  finalizedInMs: number;
  fee: { currency: Currency; amount: string };
}

export interface FeeEstimate {
  lane: "payment" | "general";
  baseFeeUsd: string;
  fee: { currency: Currency; amount: string };
  priorityFee: string;
  computeUnits: number;
}

const FEE_SPONSOR_SET_CURRENCY = 4;

export class Kovra {
  readonly connection: Connection;
  readonly cluster: ClusterConfig;
  private readonly commitment: Commitment;

  constructor(options: KovraOptions = {}) {
    this.cluster = resolveCluster(options.cluster ?? "mainnet");
    this.commitment = options.commitment ?? "finalized";
    this.connection = new Connection(this.cluster.rpc, { commitment: this.commitment, wsEndpoint: this.cluster.ws });
  }

  /** Builds an unsigned payment transaction. Creates the recipient's token account if needed. */
  async buildPayment(opts: Omit<PayOptions, "from"> & { from: PublicKey }): Promise<Transaction> {
    const to = new PublicKey(opts.to);
    const ixs: TransactionInstruction[] = [];

    if (opts.feeCurrency && opts.feeCurrency !== "KOV") {
      ixs.push(this.feeCurrencyInstruction(opts.from, opts.feeCurrency));
    }

    if (opts.currency === "KOV") {
      ixs.push(SystemProgram.transfer({ fromPubkey: opts.from, toPubkey: to, lamports: toBaseUnits(opts.amount, KOV_DECIMALS) }));
    } else {
      const token = TOKENS[opts.currency];
      const mint = token.mint[this.clusterName()];
      const source = getAssociatedTokenAddressSync(mint, opts.from, true);
      const dest = getAssociatedTokenAddressSync(mint, to, true);
      ixs.push(createAssociatedTokenAccountIdempotentInstruction(opts.from, dest, to, mint));
      ixs.push(createTransferCheckedInstruction(source, mint, dest, opts.from, toBaseUnits(opts.amount, token.decimals), token.decimals));
    }

    if (opts.memo) {
      ixs.push(new TransactionInstruction({ programId: PROGRAMS.memo, keys: [], data: Buffer.from(opts.memo, "utf8") }));
    }

    const { blockhash, lastValidBlockHeight } = await this.connection.getLatestBlockhash(this.commitment);
    const tx = new Transaction({ feePayer: opts.sponsor ?? opts.from, blockhash, lastValidBlockHeight });
    tx.add(...ixs);
    return tx;
  }

  /** Sends a payment and waits until it is final. */
  async pay(opts: PayOptions): Promise<PaymentReceipt> {
    const started = Date.now();
    const tx = await this.buildPayment({ ...opts, from: opts.from.publicKey });
    tx.sign(opts.from);
    const signature = await this.connection.sendRawTransaction(tx.serialize(), { skipPreflight: false });
    const slot = await this.waitForFinality(signature);
    return {
      signature,
      slot,
      finalizedInMs: Date.now() - started,
      fee: { currency: opts.feeCurrency ?? "KOV", amount: opts.feeCurrency && opts.feeCurrency !== "KOV" ? "0.0001" : "0.000083" },
    };
  }

  /** Resolves with the slot once the transaction is finalized (about 0.8 s on Kovra). */
  async waitForFinality(signature: string, timeoutMs = 15_000): Promise<number> {
    const deadline = Date.now() + timeoutMs;
    while (Date.now() < deadline) {
      const { value } = await this.connection.getSignatureStatuses([signature]);
      const status = value[0];
      if (status?.err) throw new Error(`Transaction ${signature} failed: ${JSON.stringify(status.err)}`);
      if (status?.confirmationStatus === "finalized") return status.slot;
      await new Promise((r) => setTimeout(r, 150));
    }
    throw new Error(`Timed out waiting for ${signature} to finalize.`);
  }

  readonly fees = {
    /** Estimates fee and lane with the kovra_estimateFee RPC method. */
    estimate: async (tx: Transaction, feeCurrency: Currency = "KOV"): Promise<FeeEstimate> => {
      const encoded = tx.serialize({ requireAllSignatures: false, verifySignatures: false }).toString("base64");
      return this.rpc<FeeEstimate>("kovra_estimateFee", [encoded, { feeCurrency }]);
    },
  };

  readonly agents = {
    /** Creates a new agent keypair and its on-chain spending policy. */
    createWallet: async (opts: { owner: Signer; policy: AgentPolicy; label?: string }) => {
      const agent = newAgentKeypair();
      const tx = new Transaction().add(createPolicyInstruction(opts.owner.publicKey, agent.publicKey, opts.policy));
      const { blockhash, lastValidBlockHeight } = await this.connection.getLatestBlockhash();
      tx.recentBlockhash = blockhash;
      tx.lastValidBlockHeight = lastValidBlockHeight;
      tx.feePayer = opts.owner.publicKey;
      tx.sign(opts.owner);
      const signature = await this.connection.sendRawTransaction(tx.serialize());
      await this.waitForFinality(signature);
      return { address: agent.publicKey.toBase58(), keypair: agent, policy: policyAddress(agent.publicKey).toBase58(), signature };
    },

    getPolicy: (wallet: string) => this.rpc<Record<string, unknown>>("kovra_getAgentPolicy", [wallet]),

    /** Immediately and permanently revokes an agent wallet. */
    revoke: async (opts: { owner: Signer; wallet: string }) => {
      const tx = new Transaction().add(revokeInstruction(opts.owner.publicKey, new PublicKey(opts.wallet)));
      const { blockhash } = await this.connection.getLatestBlockhash();
      tx.recentBlockhash = blockhash;
      tx.feePayer = opts.owner.publicKey;
      tx.sign(opts.owner);
      const signature = await this.connection.sendRawTransaction(tx.serialize());
      await this.waitForFinality(signature);
      return { signature };
    },
  };

  private feeCurrencyInstruction(payer: PublicKey, currency: Currency): TransactionInstruction {
    const symbol = Buffer.alloc(8);
    symbol.write(currency, "utf8");
    return new TransactionInstruction({
      programId: PROGRAMS.feeSponsor,
      keys: [{ pubkey: payer, isSigner: true, isWritable: true }],
      data: Buffer.concat([Buffer.from([FEE_SPONSOR_SET_CURRENCY]), symbol]),
    });
  }

  private clusterName(): ClusterName {
    if (this.cluster.name === "custom") return "devnet";
    return this.cluster.name;
  }

  private async rpc<T>(method: string, params: unknown[]): Promise<T> {
    const res = await fetch(this.cluster.rpc, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
    });
    const body = (await res.json()) as { result?: T; error?: { code: number; message: string } };
    if (body.error) throw new Error(`${method} failed (${body.error.code}): ${body.error.message}`);
    return body.result as T;
  }
}

/** Loads a keypair JSON file such as ~/.kovra/id.json (Node.js only). */
export async function loadKeypair(path: string): Promise<Keypair> {
  const { readFile } = await import("node:fs/promises");
  const { homedir } = await import("node:os");
  const resolved = path.startsWith("~") ? homedir() + path.slice(1) : path;
  const secret = JSON.parse(await readFile(resolved, "utf8")) as number[];
  return Keypair.fromSecretKey(Uint8Array.from(secret));
}
