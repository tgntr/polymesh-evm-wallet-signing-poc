import { useRef, useState } from 'react';
import { createWalletClient, custom, type WalletClient } from 'viem';
import { ApiPromise, WsProvider } from '@polkadot/api';

import { EvmTxSigner, RUNTIME_PALLETS_ADDR, ethAddrToSs58 } from './lib';

declare global {
  interface Window {
    ethereum?: {
      request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
    };
  }
}

type LogClass = 'info' | 'ok' | 'err';
interface LogEntry {
  text: string;
  cls: LogClass;
}

const stringify = (v: unknown) =>
  typeof v === 'string'
    ? v
    : JSON.stringify(v, (_, val) => (typeof val === 'bigint' ? val.toString() : val), 2);

export function App() {
  const [wsUrl, setWsUrl] = useState('ws://localhost:9944');
  const [ethRpc, setEthRpc] = useState('http://localhost:8545');
  const [remark, setRemark] = useState('hello from MetaMask');
  const [account, setAccount] = useState<`0x${string}` | null>(null);
  const [log, setLog] = useState<LogEntry[]>([
    { text: `RUNTIME_PALLETS_ADDR = ${RUNTIME_PALLETS_ADDR}`, cls: 'info' },
  ]);

  const walletRef = useRef<WalletClient | null>(null);
  const runnerRef = useRef<EvmTxSigner | null>(null);
  const apiRef = useRef<ApiPromise | null>(null);

  const append = (text: unknown, cls: LogClass = 'info') =>
    setLog((prev) => [...prev, { text: stringify(text), cls }]);

  const connect = async () => {
    if (!window.ethereum) return append('No window.ethereum — install MetaMask.', 'err');
    const wallet = createWalletClient({ transport: custom(window.ethereum) });
    walletRef.current = wallet;
    runnerRef.current = new EvmTxSigner({ walletClient: wallet, ethRpcUrl: ethRpc });
    const [addr] = (await wallet.requestAddresses()) as `0x${string}`[];
    setAccount(addr);
    append(`Connected ${addr}`, 'ok');
    append(`Mapped substrate SS58: ${ethAddrToSs58(addr)}`);
  };

  const detect = async () => {
    if (!runnerRef.current) return append('Connect first.', 'err');
    const id = await runnerRef.current.getChainId();
    append(`eth-rpc chain id: ${id} (0x${id.toString(16)})`, 'ok');
    if (window.ethereum) {
      const mm = parseInt(
        (await window.ethereum.request({ method: 'eth_chainId' })) as string,
        16
      );
      append(`MetaMask current chain id: ${mm}`);
      if (mm !== id) append('Mismatch — switch MetaMask to the Polymesh dev network.', 'err');
    }
  };

  const send = async () => {
    if (!runnerRef.current) return append('Connect first.', 'err');
    try {
      if (!apiRef.current) {
        append(`Connecting @polkadot/api to ${wsUrl} ...`);
        apiRef.current = await ApiPromise.create({ provider: new WsProvider(wsUrl) });
        append('Connected.', 'ok');
      }
      const tx = apiRef.current.tx.system.remarkWithEvent(remark);
      append(`call bytes: ${tx.method.toHex()}`);
      const r = await runnerRef.current.run(tx);
      append('result:', 'ok');
      append(r);
    } catch (e) {
      append(`failed: ${(e as Error).message}`, 'err');
      console.error(e);
    }
  };

  return (
    <div className="app">
      <h1>Polymesh EVM-wallet signing PoC</h1>
      <p>
        Builds <code>api.tx.system.remarkWithEvent(msg)</code> with polkadot.js, then submits
        it via MetaMask through pallet-revive's eth-rpc adapter.
      </p>

      <div className="row">
        <label>Substrate WS:</label>
        <input value={wsUrl} onChange={(e) => setWsUrl(e.target.value)} />
      </div>
      <div className="row">
        <label>Eth RPC:</label>
        <input value={ethRpc} onChange={(e) => setEthRpc(e.target.value)} />
      </div>

      <div className="row">
        <button onClick={connect}>Connect MetaMask</button>
        <button onClick={detect}>Detect chain</button>
        {account && (
          <span className="muted">
            {' '}
            {account} (SS58: {ethAddrToSs58(account)})
          </span>
        )}
      </div>

      <div className="row">
        <label>Remark:</label>
        <input value={remark} onChange={(e) => setRemark(e.target.value)} />
      </div>
      <button onClick={send} disabled={!account}>
        Send remark
      </button>

      <h2>Log</h2>
      <pre>
        {log.map((entry, i) => (
          <div key={i} className={`log-entry ${entry.cls}`}>
            {entry.text}
          </div>
        ))}
      </pre>
    </div>
  );
}
