# polymesh-evm-wallet-signing-poc

Proof that an EVM wallet (MetaMask, WalletConnect, etc.) can dispatch substrate calls on
Polymesh via `pallet-revive`'s eth-rpc adapter.

## How it works

1. Build a substrate call with `@polkadot/api` (e.g. `api.tx.system.remarkWithEvent('hi')`).
2. Extract the inner Call SCALE bytes (`tx.method.toHex()`).
3. Wrap them in an EIP-1559 transaction with `to = 0x6d6f...0000` (the pallet-revive
   `RUNTIME_PALLETS_ADDR`).
4. Sign + send with MetaMask. eth-rpc decodes the input as a `RuntimeCall` and dispatches it
   from the EVM-mapped origin.

## Prerequisites

A Polymesh dev node + the pallet-revive eth-rpc adapter, both running locally:

```bash
./target/release/polymesh --dev --tmp
cargo run -p pallet-revive-eth-rpc -- --dev
```

In MetaMask, add a custom network: RPC `http://localhost:8545`, chain ID `1641818`. Import a
funded dev account (Charlie's eth address is `0xf24FF3a9CF04c71Dbc94D0b566f7A27B94566cac`).

## Run

```bash
npm install
npm start
```

Open <http://localhost:5173>, click Connect → Detect chain → Send remark.

## Layout

- `src/lib/runner.ts` — `EvmTxSigner.run(tx)`: extracts call bytes, sends EIP-1559 tx via viem,
  waits for receipt.
- `src/lib/address-mapping.ts` — eth address → substrate AccountId32 (`addr20 || 0xee × 12`,
  pallet-revive's mapping for EVM-origin accounts).
- `src/lib/types.ts` — constants and types.
- `src/App.tsx` — the demo UI.

## What's not in scope

- DispatchError decoding (eth-rpc only returns `success` / `reverted`).
- Status events (`InBlock` / `Finalized`) — only final receipt is surfaced.
- polymesh-sdk integration — the SDK's `signAndSend` path doesn't expose a hook for
  side-channel submission. See the architectural notes from the project discussion.
