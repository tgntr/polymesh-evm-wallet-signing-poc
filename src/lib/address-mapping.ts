import { hexToU8a, u8aConcat } from '@polkadot/util';
import { encodeAddress } from '@polkadot/util-crypto';

import { POLYMESH_SS58 } from './types';

// pallet-revive AccountId32Mapper for EVM-origin addresses
export function ethAddrToAccountId32(ethAddr: `0x${string}` | string): Uint8Array {
  const addr = hexToU8a(ethAddr);
  if (addr.length !== 20) {
    throw new Error(`expected 20-byte eth address, got ${addr.length} bytes`);
  }
  return u8aConcat(addr, new Uint8Array(12).fill(0xee));
}

export function ethAddrToSs58(
  ethAddr: `0x${string}` | string,
  ss58Format: number = POLYMESH_SS58
): string {
  return encodeAddress(ethAddrToAccountId32(ethAddr), ss58Format);
}
