import { useState, useCallback, useEffect } from 'react';
import { ethers } from 'ethers';

export const useWallet = () => {
    const [address, setAddress] = useState<string | null>(null);
    const [provider, setProvider] = useState<ethers.BrowserProvider | null>(null);
    const [signer, setSigner] = useState<ethers.JsonRpcSigner | null>(null);
    const [chainId, setChainId] = useState<number | null>(null);
    const [error, setError] = useState<string | null>(null);

    const connect = useCallback(async () => {
        if (!window.ethereum) {
            setError("MetaMask not found");
            return;
        }

        try {
            const browserProvider = new ethers.BrowserProvider(window.ethereum);
            const accounts = await browserProvider.send("eth_requestAccounts", []);
            const network = await browserProvider.getNetwork();
            const browserSigner = await browserProvider.getSigner();

            setAddress(accounts[0]);
            setProvider(browserProvider);
            setSigner(browserSigner);
            setChainId(Number(network.chainId));
            setError(null);
        } catch (err: any) {
            setError(err.message);
        }
    }, []);

    useEffect(() => {
        if (window.ethereum) {
            window.ethereum.on('accountsChanged', (accounts: string[]) => {
                if (accounts.length > 0) setAddress(accounts[0]);
                else setAddress(null);
            });

            window.ethereum.on('chainChanged', (cid: string) => {
                setChainId(parseInt(cid, 16));
            });
        }
    }, []);

    return { address, provider, signer, chainId, error, connect };
};
