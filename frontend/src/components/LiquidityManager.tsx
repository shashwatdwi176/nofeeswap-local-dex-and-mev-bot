import React, { useState, useEffect } from 'react';
import { ethers } from 'ethers';
import { ContractService } from '../services/contractService';
import { Action, encodeActions } from '../utils/encoding';
import { Droplet, Trash2, ArrowRightLeft, Info, Loader2 } from 'lucide-react';

interface LiquidityManagerProps {
  contractService: ContractService;
  address: string;
}

export const LiquidityManager: React.FC<LiquidityManagerProps> = ({ contractService, address }) => {
  const [poolId, setPoolId] = useState<string>('');
  const [logPriceMin, setLogPriceMin] = useState<string>('-1000000');
  const [logPriceMax, setLogPriceMax] = useState<string>('1000000');
  const [shares, setShares] = useState<string>('1000000000000000000'); // 1 LP share
  const [status, setStatus] = useState<'idle' | 'pending' | 'success' | 'error'>('idle');
  const [positions, setPositions] = useState<any[]>([]);

  const deployments = contractService.getDeployments();

  useEffect(() => {
    loadPositions();
  }, []);

  const loadPositions = () => {
    const saved = JSON.parse(localStorage.getItem('nofeeswap_positions') || '[]');
    setPositions(saved);
  };

  const handleModifyPosition = async (isMint: boolean, customShares?: string, customPoolId?: string, customMin?: string, customMax?: string) => {
    try {
      setStatus('pending');
      const targetPoolId = customPoolId || poolId;
      const targetMin = customMin || logPriceMin;
      const targetMax = customMax || logPriceMax;
      const targetShares = customShares || shares;
      
      const sharesBigInt = isMint ? BigInt(targetShares) : -BigInt(targetShares);

      // Using Operator for modifyPosition
      // Actions:
      // 1. PUSH32(shares) -> slot 1
      // 2. MODIFY_POSITION(...) [Note: needs poolId, prices, etc]
      
      const op = contractService.getOperator();
      const actions = encodeActions([
        { action: Action.PUSH32, params: [sharesBigInt] },
        { action: 53 as any, params: [targetPoolId, targetMin, targetMax, 1, 2, 3, 4, 0, "0x"] } // action 53 is MODIFY_POSITION
      ]);

      const core = new ethers.Contract(deployments.core, ["function unlock(address target, bytes data) external returns (bytes)"], contractService.signer);
      
      const tx = await core.unlock(deployments.operator, actions);
      await tx.wait();

      if (isMint && !customShares) {
        const newPos = { poolId: targetPoolId, min: targetMin, max: targetMax, shares: targetShares };
        const updated = [...positions, newPos];
        localStorage.setItem('nofeeswap_positions', JSON.stringify(updated));
        setPositions(updated);
      } else if (!isMint) {
        // Simple logic: remove from list if burning
        const updated = positions.filter(p => p.poolId !== targetPoolId || p.min !== targetMin || p.max !== targetMax);
        localStorage.setItem('nofeeswap_positions', JSON.stringify(updated));
        setPositions(updated);
      }

      setStatus('success');
    } catch (err) {
      console.error(err);
      setStatus('error');
    }
  };

  return (
    <div className="tab-content" style={{display: 'flex', gap: '2rem'}}>
      <div className="swap-card" style={{flex: 1}}>
        <h2>Add Liquidity</h2>
        
        <div className="input-container">
          <div className="input-label">Pool ID (uint256 hex)</div>
          <input 
            type="text" 
            placeholder="0x..."
            value={poolId} 
            onChange={(e) => setPoolId(e.target.value)}
            style={{width: '100%', fontSize: '0.875rem'}}
          />
        </div>

        <div className="input-container">
          <div className="input-label">Log Price Min / Max</div>
          <div style={{display: 'flex', gap: '1rem'}}>
             <input type="text" value={logPriceMin} onChange={(e) => setLogPriceMin(e.target.value)} style={{width: '50%'}} />
             <input type="text" value={logPriceMax} onChange={(e) => setLogPriceMax(e.target.value)} style={{width: '50%'}} />
          </div>
        </div>

        <div className="input-container">
          <div className="input-label">Amount (Shares)</div>
          <input 
            type="text" 
            value={shares} 
            onChange={(e) => setShares(e.target.value)}
            style={{width: '100%'}}
          />
        </div>

        <button onClick={() => handleModifyPosition(true)} disabled={status === 'pending' || !poolId}>
          {status === 'pending' ? 'Processing...' : 'Add Liquidity'}
        </button>
      </div>

      <div className="swap-card" style={{flex: 1.5, background: 'transparent', border: '1px solid #334155', boxShadow: 'none'}}>
        <h2>My Positions</h2>
        {positions.length === 0 ? (
          <div style={{color: '#64748b', textAlign: 'center', marginTop: '2rem'}}>
            No active positions found.
          </div>
        ) : (
          <div style={{display: 'flex', flexDirection: 'column', gap: '1rem'}}>
            {positions.map((pos, i) => (
              <div key={i} className="position-item" style={{background: '#1e293b', padding: '1rem', borderRadius: '0.75rem', border: '1px solid #334155'}}>
                <div style={{display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem'}}>
                  <span style={{fontWeight: 600, fontSize: '0.875rem'}}>Pool {pos.poolId.slice(0,10)}...</span>
                  <button 
                    onClick={() => handleModifyPosition(false, pos.shares, pos.poolId, pos.min, pos.max)}
                    style={{width: 'auto', padding: '0.25rem 0.5rem', background: '#ef4444', fontSize: '0.75rem'}}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
                <div className="info-row">
                  <span>Range</span>
                  <span>{pos.min} to {pos.max}</span>
                </div>
                <div className="info-row">
                  <span>Shares</span>
                  <span>{ethers.formatEther(pos.shares)}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
