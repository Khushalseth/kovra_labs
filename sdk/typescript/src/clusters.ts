import { PublicKey } from "@solana/web3.js";

export type ClusterName = "mainnet" | "testnet" | "devnet";

export interface ClusterConfig {
  name: ClusterName | "custom";
  rpc: string;
  ws: string;
  genesisHash?: string;
}

export const CLUSTERS: Record<ClusterName, ClusterConfig> = {
  mainnet: {
    name: "mainnet",
    rpc: "https://rpc.kovra.network",
    ws: "wss://rpc.kovra.network",
    genesisHash: "KvMa1nGk3sQ8vR2tYwP9xZb4cN7mH5jL6eF1aD3uT7tQe",
  },
  testnet: {
    name: "testnet",
    rpc: "https://rpc.testnet.kovra.network",
    ws: "wss://rpc.testnet.kovra.network",
    genesisHash: "KvTe5tGk3sQ8vR2tYwP9xZb4cN7mH5jL6eF1aD3u2rLm",
  },
  devnet: {
    name: "devnet",
    rpc: "https://rpc.devnet.kovra.network",
    ws: "wss://rpc.devnet.kovra.network",
    genesisHash: "KvDev9Gk3sQ8vR2tYwP9xZb4cN7mH5jL6eF1aD3uxY4p",
  },
};

export function resolveCluster(cluster: ClusterName | string): ClusterConfig {
  if (cluster in CLUSTERS) return CLUSTERS[cluster as ClusterName];
  if (/^https?:\/\//.test(cluster)) {
    return { name: "custom", rpc: cluster, ws: cluster.replace(/^http/, "ws") };
  }
  throw new Error(`Unknown cluster "${cluster}". Use mainnet, testnet, devnet or an RPC URL.`);
}

/** Native program addresses. Identical on every cluster. */
export const PROGRAMS = {
  pay: new PublicKey("KvPay1111111111111111111111111111111111111"),
  escrow: new PublicKey("KvEscrow11111111111111111111111111111111111"),
  stream: new PublicKey("KvStream1111111111111111111111111111111111"),
  agent: new PublicKey("KvAgent111111111111111111111111111111111111"),
  feeSponsor: new PublicKey("KvSponsor11111111111111111111111111111111"),
  memo: new PublicKey("MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr"),
} as const;
