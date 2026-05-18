import { createPublicClient, http, type PublicClient } from 'viem';

import {
  RUNTIME_PALLETS_ADDR,
  type EvmTxSignerConfig,
  type RunOptions,
  type RunResult,
  type RunnerInput,
  type SubmittableExtrinsicLike,
} from './types';

export async function extractCallBytes(tx: RunnerInput): Promise<`0x${string}`> {
  if (typeof tx === 'string' && tx.startsWith('0x')) return tx as `0x${string}`;
  if (tx instanceof Uint8Array) return ('0x' + bytesToHex(tx)) as `0x${string}`;

  const sub = tx as SubmittableExtrinsicLike;
  if (sub?.method && typeof sub.method.toHex === 'function') {
    return sub.method.toHex() as `0x${string}`;
  }

  throw new Error(
    'EvmTxSigner: unrecognized tx shape. Pass a polkadot.js SubmittableExtrinsic or raw call hex/bytes.'
  );
}

function bytesToHex(u8: Uint8Array): string {
  let s = '';
  for (const b of u8) s += b.toString(16).padStart(2, '0');
  return s;
}

// Submits a substrate dispatchable via an EVM wallet (MetaMask, WalletConnect, etc.),
// routed through pallet-revive's eth_transact.
export class EvmTxSigner {
  private readonly walletClient: EvmTxSignerConfig['walletClient'];
  private readonly publicClient: PublicClient;

  constructor({ walletClient, ethRpcUrl }: EvmTxSignerConfig) {
    this.walletClient = walletClient;
    this.publicClient = createPublicClient({ transport: http(ethRpcUrl) });
  }

  async run(tx: RunnerInput, options: RunOptions = {}): Promise<RunResult> {
    const data = await extractCallBytes(tx);
    const account = options.account ?? (await this.walletClient.getAddresses())[0];
    if (!account) throw new Error('No wallet account connected.');

    const ethTxHash = await this.walletClient.sendTransaction({
      account,
      to: RUNTIME_PALLETS_ADDR,
      data,
      value: options.value ?? 0n,
      chain: null,
    });

    const receipt = await this.publicClient.waitForTransactionReceipt({ hash: ethTxHash });

    return {
      ethTxHash,
      blockHash: receipt.blockHash,
      blockNumber: receipt.blockNumber,
      status: receipt.status,
      gasUsed: receipt.gasUsed,
    };
  }

  getChainId(): Promise<number> {
    return this.publicClient.getChainId();
  }
}
