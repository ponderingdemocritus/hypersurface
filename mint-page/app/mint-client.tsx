'use client';
import {useCallback, useEffect, useState} from 'react';
import {createWalletClient, custom, formatEther} from 'viem';
import {chain} from '../lib/chain';
import {readSaleConfig, type SaleConfig} from '@artblocks/abx-sdk';
import {CHAIN_ID, CHAIN_NAME, COLLECTION_NAME, EXPLORER, MINTER, PAGE_SIZE, TOKEN} from '../lib/config';
import {minterAbi, tokenAbi} from '../lib/abi';
import {publicClient, resolverMeta, type TokenMeta} from '../lib/meta';
import {tokenBase} from '../lib/config';

const ZERO = '0x0000000000000000000000000000000000000000';

export default function Mint() {
  const [sale, setSale] = useState<SaleConfig | null>(null);
  const [supply, setSupply] = useState(0);
  const [maxInv, setMaxInv] = useState(0);
  const [paused, setPaused] = useState(false);
  const [account, setAccount] = useState<string>('');
  const [page, setPage] = useState(0);
  const [tiles, setTiles] = useState<TokenMeta[]>([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  const refresh = useCallback(async () => {
    setSale(await readSaleConfig(publicClient, MINTER, TOKEN));
    const [ts, mx, pz] = await Promise.all([
      publicClient.readContract({address: TOKEN, abi: tokenAbi, functionName: 'totalSupply'}),
      publicClient.readContract({address: TOKEN, abi: tokenAbi, functionName: 'maxInvocations'}),
      publicClient.readContract({address: TOKEN, abi: tokenAbi, functionName: 'paused'}),
    ]);
    setSupply(Number(ts));
    setMaxInv(Number(mx));
    setPaused(Boolean(pz));
  }, []);

  useEffect(() => {
    refresh().catch((e) => setMsg(String(e)));
  }, [refresh]);

  // Load the visible page of minted tokens (newest first). Only this page's tokenURIs are fetched.
  useEffect(() => {
    let live = true;
    (async () => {
      const ids: number[] = [];
      const start = page * PAGE_SIZE;
      for (let i = 0; i < PAGE_SIZE; i++) {
        const id = supply - 1 - start - i;
        if (id < 0) break;
        ids.push(id);
      }
      const metas = ids.map(resolverMeta);
      if (live) setTiles(metas);
    })();
    return () => {
      live = false;
    };
  }, [page, supply]);

  async function connect() {
    const eth = (window as any).ethereum;
    if (!eth) {
      setMsg('No injected wallet found — install MetaMask (or another browser wallet).');
      return;
    }
    const accts = (await eth.request({method: 'eth_requestAccounts'})) as string[];
    setAccount(accts[0] || '');
    try {
      await eth.request({method: 'wallet_switchEthereumChain', params: [{chainId: '0x' + CHAIN_ID.toString(16)}]});
    } catch (e) {
      /* user can switch manually; the mint call will surface a wrong-network error */
    }
  }

  async function mint() {
    if (!sale) return;
    const eth = (window as any).ethereum;
    if (!eth || !account) return connect();
    setBusy(true);
    setMsg('');
    try {
      const wallet = createWalletClient({account: account as any, chain, transport: custom(eth)});
      // The buyer's terms guard: the tx commits to the terms this page is SHOWING
      // (paymentToken + price). If the owner re-configures the sale in between, the minter reverts
      // SaleTermsChanged instead of charging the new price / pulling a different token.
      const hash = await wallet.writeContract({address: MINTER, abi: minterAbi, functionName: 'purchase', args: [TOKEN, sale.paymentToken, sale.price], value: sale.price, account: account as any, chain});
      setMsg('Minting… tx ' + hash.slice(0, 10) + '…');
      await publicClient.waitForTransactionReceipt({hash});
      setMsg('Minted ✦ ' + (EXPLORER ? EXPLORER + '/tx/' + hash : hash));
      setPage(0);
      await refresh();
    } catch (e: any) {
      const text = e && e.shortMessage ? e.shortMessage : String(e && e.message ? e.message : e);
      // Refresh on EITHER stale-terms signal. SaleTermsChanged is the guard firing (the price rose,
      // or the payment token changed). WrongPayment is the ETH lane's exact-value check firing, which
      // is what a price CUT looks like: the guard is a ceiling so it passes, then the exact-value
      // equality fails because V1 has no refunds. Matching only the first left this page wedged after
      // a price cut — every retry failed until the buyer reloaded.
      if (/SaleTermsChanged|WrongPayment/.test(String(e && (e.message || e)))) {
        await refresh().catch(() => {});
        setMsg('The sale terms changed — nothing was charged. The price above is refreshed; review it and mint again.');
      } else {
        setMsg(text);
      }
    } finally {
      setBusy(false);
    }
  }

  const isEth = !sale || sale.paymentToken === ZERO;
  const soldOut = !!sale && (sale.sold >= sale.allocation || (maxInv > 0 && supply >= maxInv));
  const pages = Math.max(1, Math.ceil(supply / PAGE_SIZE));
  const canMint = !!sale && sale.configured && !paused && !soldOut && isEth && !busy;

  return (
    <main className="wrap">
      <section className="hero">
        <div className="piece">
          <iframe src={tokenBase(0) + '/data/animation_url'} title={COLLECTION_NAME + ' #0, live'} allow="autoplay" loading="lazy" />
        </div>
        <div className="about">
          <p className="kicker">Free mint · Base · 16 max</p>
          <h1>{COLLECTION_NAME}</h1>
          <p>A looping slice through 4D simplex noise, drawn as contour lines and heard as a drone. Probe points drift through the field; each one is a voice. Crossing a contour plays a note.</p>
          <p className="muted">Click the piece to listen. Every token's seed picks its palette, scale, contour count, warp and loop length. The whole program lives onchain.</p>
          <p className="muted small"><a href="https://github.com/ponderingdemocritus/hypersurface" target="_blank" rel="noreferrer">source ↗</a></p>
        </div>
      </section>

      <div className="row" style={{marginBottom: 20}}>
        <div>
          <div className="muted">
            {EXPLORER ? <a href={EXPLORER + '/address/' + TOKEN} target="_blank" rel="noreferrer">contract ↗</a> : TOKEN}
            {' · '}
            {CHAIN_NAME}
          </div>
        </div>
        {account ? <span className="muted">{account.slice(0, 6) + '…' + account.slice(-4)}</span> : <button className="ghost" onClick={connect}>Connect wallet</button>}
      </div>

      <div className="card">
        <div className="row">
          <div className="stat">
            {sale ? <>Price <b>{isEth ? formatEther(sale.price) + ' ETH' : sale.price.toString() + ' units'}</b></> : 'Loading…'}
            {sale ? <> &nbsp;·&nbsp; Sold <b>{sale.sold.toString()}/{sale.allocation.toString()}</b></> : null}
            {maxInv > 0 ? <> &nbsp;·&nbsp; Supply <b>{supply}/{maxInv}</b></> : null}
            {' '}
            <span className={'pill ' + (paused || soldOut ? 'closed' : 'open')}>{soldOut ? 'sold out' : paused ? 'paused' : 'open'}</span>
          </div>
          <button onClick={mint} disabled={!canMint}>
            {busy ? 'Minting…' : soldOut ? 'Sold out' : paused ? 'Paused' : !isEth ? 'ERC-20 — see README' : account ? 'Mint' : 'Connect & mint'}
          </button>
        </div>
        {msg ? <div className="muted" style={{marginTop: 12}}>{msg}</div> : null}
        {sale && !sale.configured ? <div className="muted" style={{marginTop: 12}}>No sale configured yet for this collection.</div> : null}
      </div>

      <div className="grid">
        {tiles.map((t) => (
          <a className="tile" key={t.id} href={t.live} target="_blank" rel="noreferrer">
            {t.image ? <img src={t.image} alt={t.name} loading="lazy" /> : <div style={{aspectRatio: '1', background: '#0e0e13'}} />}
            <div className="label">{t.name} <span className="muted">live ↗</span></div>
          </a>
        ))}
      </div>
      {supply === 0 ? <p className="muted" style={{textAlign: 'center', marginTop: 24}}>No tokens minted yet — be the first.</p> : null}

      {pages > 1 ? (
        <div className="pager">
          <button className="ghost" onClick={() => setPage((p) => Math.max(0, p - 1))} disabled={page === 0}>Prev</button>
          <span className="muted">Page {page + 1} / {pages}</span>
          <button className="ghost" onClick={() => setPage((p) => Math.min(pages - 1, p + 1))} disabled={page >= pages - 1}>Next</button>
        </div>
      ) : null}
    </main>
  );
}
