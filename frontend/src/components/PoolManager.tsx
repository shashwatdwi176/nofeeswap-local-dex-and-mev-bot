import React, { useState } from 'react';
import { ethers } from 'ethers';
import { ContractService } from '../services/contractService';
import mockPoolData from '../contracts/mockPoolData.json';
import { Plus, Database } from 'lucide-react';

interface PoolManagerProps {
  contractService: ContractService;
  address: string;
}

export const PoolManager: React.FC<PoolManagerProps> = ({ contractService, address }) => {
  const [unsaltedPoolId, setUnsaltedPoolId] = useState<string>(Math.floor(Math.random() * 1000000).toString());
  const [tag0, setTag0] = useState<string>('');
  const [tag1, setTag1] = useState<string>('');
  const [status, setStatus] = useState<'idle' | 'pending' | 'success' | 'error'>('idle');

  const deployments = contractService.getDeployments();

  const initializePool = async () => {
    try {
      setStatus('pending');
      const core = contractService.getNofeeswap();
      
      const t0 = tag0 || deployments.token0;
      const t1 = tag1 || deployments.token1;

      const tx = await core.initialize(
        unsaltedPoolId,
        t0,
        t1,
        mockPoolData.poolGrowthPortion,
        mockPoolData.kernelCompactArray,
        mockPoolData.curveArray,
        "0x"
      );
      
      await tx.wait();

      setStatus('success');
      
      // Store pool in local storage for later use in Liquidity Tab
      const pools = JSON.parse(localStorage.getItem('nofeeswap_pools') || '[]');
      pools.push({ id: unsaltedPoolId, t0, t1, owner: address });
      localStorage.setItem('nofeeswap_pools', JSON.stringify(pools));

    } catch (err) {
      console.error(err);
      setStatus('error');
    }
  };

  return (
    <div className="tab-content">
      <div className="swap-card" style={{width: '600px'}}>
        <h2>Pool Initialization</h2>
        
        <div className="input-container">
          <div className="input-label">Unsalted Pool ID</div>
          <input 
            type="text" 
            value={unsaltedPoolId} 
            onChange={(e) => setUnsaltedPoolId(e.target.value)}
            style={{width: '100%'}}
          />
        </div>

        <div className="input-container">
          <div className="input-label">Token 0 (Tag)</div>
          <input 
            type="text" 
            placeholder={deployments.token0}
            value={tag0} 
            onChange={(e) => setTag0(e.target.value)}
            style={{width: '100%', fontSize: '1rem'}}
          />
        </div>

        <div className="input-container">
          <div className="input-label">Token 1 (Tag)</div>
          <input 
            type="text" 
            placeholder={deployments.token1}
            value={tag1} 
            onChange={(e) => setTag1(e.target.value)}
            style={{width: '100%', fontSize: '1rem'}}
          />
        </div>

        <div className="info-section" style={{background: '#334155', padding: '1rem', borderRadius: '0.5rem', marginBottom: '1rem'}}>
          <div style={{display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem'}}>
            <Database size={16} />
            <span style={{fontWeight: 600}}>Mock Kernel Params</span>
          </div>
          <pre style={{fontSize: '0.75rem', overflow: 'auto', maxHeight: '100px', margin: 0}}>
            {JSON.stringify(mockPoolData, null, 2)}
          </pre>
        </div>

        <button onClick={initializePool} disabled={status === 'pending'}>
          {status === 'pending' ? 'Initializing...' : 'Initialize Pool'}
        </button>

        {status === 'success' && (
          <div className="msg success">
            <Plus size={20} />
            <div>Pool initialized! Saved to local history.</div>
          </div>
        )}
      </div>
    </div>
  );
};
