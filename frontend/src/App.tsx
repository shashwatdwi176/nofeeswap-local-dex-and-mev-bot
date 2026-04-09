import { useState, useEffect, useMemo } from 'react';
import { ethers } from 'ethers';
import { useWallet } from './hooks/useWallet';
import { ContractService } from './services/contractService';
import { Action, encodeActions } from './utils/encoding';
import { ArrowDownUp, AlertCircle, CheckCircle2, Loader2, LayoutGrid, Droplet, Repeat } from 'lucide-react';
import { PoolManager } from './components/PoolManager';
import { LiquidityManager } from './components/LiquidityManager';
import './App.css';

type Tab = 'swap' | 'pools' | 'liquidity';

function App() {
  const { address, provider, signer, chainId, error, connect } = useWallet();
  const [activeTab, setActiveTab] = useState<Tab>('swap');
  
  // Swap State
  const [amountIn, setAmountIn] = useState<string>('');
  const [tokenIn, setTokenIn] = useState<string>('0'); 
  const [status, setStatus] = useState<'idle' | 'pending' | 'success' | 'error'>('idle');
  const [txHash, setTxHash] = useState<string>('');
  const [estimatedOut, setEstimatedOut] = useState<string>('0.0');

  const contractService = useMemo(() => {
    if (provider && signer) return new ContractService(provider, signer);
    return null;
  }, [provider, signer]);

  const deployments = useMemo(() => contractService?.getDeployments(), [contractService]);

  const handleSwap = async () => {
    if (!contractService || !signer || !amountIn) return;

    try {
      setStatus('pending');
      const tInAddress = tokenIn === '0' ? deployments?.token0 : deployments?.token1;
      const tOutAddress = tokenIn === '0' ? deployments?.token1 : deployments?.token0;
      
      const tIn = contractService.getToken(tInAddress!);
      const amountInWei = ethers.parseEther(amountIn);

      const allowance = await tIn.allowance(address, deployments?.core);
      if (allowance < amountInWei) {
        const tx = await tIn.approve(deployments?.core, ethers.MaxUint256);
        await tx.wait();
      }

      const actions = encodeActions([
        { action: Action.PUSH32, params: [amountInWei] },
        { action: Action.PUSH0, params: [1] }, 
        { action: Action.TRANSFER_FROM_PAYER_ERC20, params: [tInAddress, 1, 2] }, 
        { action: Action.SYNC_TOKEN, params: [tOutAddress] },
        { action: Action.SETTLE, params: [] }
      ]);

      const core = new ethers.Contract(deployments?.core, ["function unlock(address target, bytes data) external returns (bytes)"], signer);
      
      const tx = await core.unlock(deployments?.operator, actions);
      setTxHash(tx.hash);
      await tx.wait();
      
      setStatus('success');
    } catch (err: any) {
      console.error(err);
      setStatus('error');
    }
  };

  useEffect(() => {
    if (amountIn && !isNaN(Number(amountIn))) {
      setEstimatedOut((Number(amountIn) * 0.99).toFixed(6));
    }
  }, [amountIn]);

  return (
    <div className="App">
      <div className="header">
        <div className="logo">NoFeeSwap</div>
        <nav className="tabs">
          <button className={activeTab === 'swap' ? 'active' : ''} onClick={() => setActiveTab('swap')}>
            <Repeat size={18} /> Swap
          </button>
          <button className={activeTab === 'pools' ? 'active' : ''} onClick={() => setActiveTab('pools')}>
            <LayoutGrid size={18} /> Pools
          </button>
          <button className={activeTab === 'liquidity' ? 'active' : ''} onClick={() => setActiveTab('liquidity')}>
            <Droplet size={18} /> Liquidity
          </button>
        </nav>
        <div className="wallet-status">
          {address ? (
            <div className="connected-badge">
              <CheckCircle2 size={16} color="#10b981" />
              <span>{address.slice(0, 6)}...{address.slice(-4)}</span>
            </div>
          ) : (
            <button onClick={connect} className="connect-btn">Connect</button>
          )}
        </div>
      </div>

      <main>
        {activeTab === 'swap' && (
          <div className="swap-card">
            <h2>Swap</h2>
            
            <div className="input-container">
              <div className="input-label">You pay</div>
              <div className="input-row">
                <input 
                  type="number" 
                  placeholder="0" 
                  value={amountIn}
                  onChange={(e) => setAmountIn(e.target.value)}
                />
                <select value={tokenIn} onChange={(e) => setTokenIn(e.target.value)}>
                  <option value="0">TK0</option>
                  <option value="1">TK1</option>
                </select>
              </div>
            </div>

            <div className="arrow-container">
              <button className="icon-btn" onClick={() => setTokenIn(tokenIn === '0' ? '1' : '0')}>
                <ArrowDownUp size={20} />
              </button>
            </div>

            <div className="input-container">
              <div className="input-label">You receive</div>
              <div className="input-row">
                <input type="text" readOnly value={estimatedOut} />
                <div className="token-label">{tokenIn === '0' ? 'TK1' : 'TK0'}</div>
              </div>
            </div>

            <div className="action-button">
              {!address ? (
                <button onClick={connect}>Connect Wallet</button>
              ) : chainId !== 31337 ? (
                <button disabled style={{background: '#ef4444'}}>Switch to Anvil</button>
              ) : (
                <button 
                  disabled={status === 'pending' || !amountIn} 
                  onClick={handleSwap}
                >
                  {status === 'pending' ? <Loader2 className="spinner" /> : 'Swap'}
                </button>
              )}
            </div>

            {status === 'success' && (
              <div className="msg success">
                <CheckCircle2 size={20} />
                <div>Swap successful!</div>
              </div>
            )}
          </div>
        )}

        {contractService && address && (
          <>
            {activeTab === 'pools' && <PoolManager contractService={contractService} address={address} />}
            {activeTab === 'liquidity' && <LiquidityManager contractService={contractService} address={address} />}
          </>
        )}

        {!contractService && activeTab !== 'swap' && (
          <div className="msg info">
             <AlertCircle size={20} />
             <span>Please connect wallet to manage pools and liquidity.</span>
          </div>
        )}
      </main>

      {error && <div className="error-toast">{error}</div>}
    </div>
  );
}

export default App;
