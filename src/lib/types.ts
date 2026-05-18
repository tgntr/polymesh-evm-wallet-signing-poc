import type { WalletClient } from 'viem';

// pallet-revive's dispatch address
export const RUNTIME_PALLETS_ADDR: `0x${string}` =
  '0x6d6f646c70792f70616464720000000000000000';

export const POLYMESH_SS58 = 12;

export type RunnerInput = SubmittableExtrinsicLike | `0x${string}` | Uint8Array;

export interface SubmittableExtrinsicLike {
  method: { toHex(): string };
}

export interface RunOptions {
  account?: `0x${string}`;
  value?: bigint;
}

export interface RunResult {
  ethTxHash: `0x${string}`;
  blockHash: `0x${string}`;
  blockNumber: bigint;
  status: 'success' | 'reverted';
  gasUsed: bigint;
}

export interface EvmTxSignerConfig {
  walletClient: WalletClient;
  ethRpcUrl: string;
}
