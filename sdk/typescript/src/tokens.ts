import { PublicKey } from "@solana/web3.js";
import type { ClusterName } from "./clusters.js";

export type Currency = "KOV" | "USDC" | "USDT" | "EURC";

export interface TokenInfo {
  symbol: Exclude<Currency, "KOV">;
  decimals: number;
  mint: Record<ClusterName, PublicKey>;
}

export const TOKENS: Record<Exclude<Currency, "KOV">, TokenInfo> = {
  USDC: {
    symbol: "USDC",
    decimals: 6,
    mint: {
      mainnet: new PublicKey("KvUsdc8mQ2pX4tR7vB3yH6sD1fG9aJ2eU4cW3zMxN5k"),
      testnet: new PublicKey("KvUsdcTstR2pX4tN7vB3yH6sD1fG5aJ2eU9cW3zK8q"),
      devnet: new PublicKey("KvUsdcDev9mQ2pX4tR8vB3yH6sD1fG5aJ2eU9cW3zA"),
    },
  },
  USDT: {
    symbol: "USDT",
    decimals: 6,
    mint: {
      mainnet: new PublicKey("KvUsdt4kQ9pX2tR8vB3yH6sD1fG5aJ7eU2cW3zNb5r"),
      testnet: new PublicKey("KvUsdtTst8tN2mQ5pX4tR7vB3yH6sD1fG9aJ2eU4cW"),
      devnet: new PublicKey("KvUsdtDev5tRs8mQ2pX4tN7vB3yH6sD1fG5aJ2eU9c"),
    },
  },
  EURC: {
    symbol: "EURC",
    decimals: 6,
    mint: {
      mainnet: new PublicKey("KvEurc7uNk9mQ2pX4tR8vB3yH6sD1fG5aJ2eU9cW3zA"),
      testnet: new PublicKey("KvEurcTst4kQ9pX2tR8vB3yH6sD1fG5aJ7eU2cW3zN"),
      devnet: new PublicKey("KvEurcDev8tN2mQ5pX4tR7vB3yH6sD1fG9aJ2eU4cW"),
    },
  },
};

export const KOV_DECIMALS = 9;
