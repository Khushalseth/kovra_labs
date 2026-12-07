import { Keypair, PublicKey, SystemProgram, TransactionInstruction } from "@solana/web3.js";
import { PROGRAMS } from "./clusters.js";
import { parseMoney, toBaseUnits } from "./amount.js";

export interface AgentPolicy {
  /** Maximum per transfer, e.g. "2.00 USDC". Compared in USD at the oracle price. */
  perTransaction: string;
  /** Maximum over a rolling 24 hours. */
  perDay: string;
  /** Optional rolling 30-day cap. */
  perMonth?: string;
  /** Verified merchant domains or raw addresses. Empty = any recipient. */
  allowMerchants?: string[];
  /** Programs the agent may invoke. Defaults to token transfers and Kovra Pay. */
  allowPrograms?: string[];
  /** ISO date after which every transfer fails. */
  expiresAt: string;
  requireMemo?: boolean;
}

const enum AgentIx {
  CreatePolicy = 0,
  UpdatePolicy = 1,
  Revoke = 2,
  Sweep = 3,
}

/** Policy caps are stored on chain as micro-USD (6 decimals). */
const usdMicros = (v: string) => toBaseUnits(parseMoney(v).amount, 6);

export function policyAddress(agent: PublicKey): PublicKey {
  return PublicKey.findProgramAddressSync([Buffer.from("policy"), agent.toBuffer()], PROGRAMS.agent)[0];
}

export function encodePolicy(policy: AgentPolicy): Buffer {
  const merchants = (policy.allowMerchants ?? []).map((m) => Buffer.from(m, "utf8"));
  const programs = (policy.allowPrograms ?? [PROGRAMS.pay.toBase58()]).map((p) => new PublicKey(p).toBuffer());
  const parts: Buffer[] = [];
  const u64 = (n: bigint) => { const b = Buffer.alloc(8); b.writeBigUInt64LE(n); return b; };
  const i64 = (n: bigint) => { const b = Buffer.alloc(8); b.writeBigInt64LE(n); return b; };
  const u8 = (n: number) => Buffer.from([n]);

  parts.push(u64(usdMicros(policy.perTransaction)));
  parts.push(u64(usdMicros(policy.perDay)));
  parts.push(u64(policy.perMonth ? usdMicros(policy.perMonth) : 0n));
  parts.push(i64(BigInt(Math.floor(new Date(policy.expiresAt).getTime() / 1000))));
  parts.push(u8(policy.requireMemo ? 1 : 0));
  parts.push(u8(merchants.length));
  for (const m of merchants) parts.push(u8(m.length), m);
  parts.push(u8(programs.length), ...programs);
  return Buffer.concat(parts);
}

export function createPolicyInstruction(owner: PublicKey, agent: PublicKey, policy: AgentPolicy): TransactionInstruction {
  return new TransactionInstruction({
    programId: PROGRAMS.agent,
    keys: [
      { pubkey: owner, isSigner: true, isWritable: true },
      { pubkey: agent, isSigner: false, isWritable: false },
      { pubkey: policyAddress(agent), isSigner: false, isWritable: true },
      { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
    ],
    data: Buffer.concat([Buffer.from([AgentIx.CreatePolicy]), encodePolicy(policy)]),
  });
}

export function revokeInstruction(owner: PublicKey, agent: PublicKey): TransactionInstruction {
  return new TransactionInstruction({
    programId: PROGRAMS.agent,
    keys: [
      { pubkey: owner, isSigner: true, isWritable: true },
      { pubkey: policyAddress(agent), isSigner: false, isWritable: true },
    ],
    data: Buffer.from([AgentIx.Revoke]),
  });
}

export function newAgentKeypair(): Keypair {
  return Keypair.generate();
}
