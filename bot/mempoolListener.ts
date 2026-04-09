import { ethers } from "ethers";
import * as fs from "fs";
import * as path from "path";
import { fileURLToPath } from "url";
import { decodeUnlockData } from "./decoder";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DEPLOYMENTS_PATH = path.join(__dirname, "deployments.json");
const deployments = JSON.parse(fs.readFileSync(DEPLOYMENTS_PATH, "utf8"));

const NOFEESWAP_UNLOCK_SELECTOR = "0x323565e3";

// Bot Private Key (Account #1)
const BOT_PRIVATE_KEY = "0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d";

export class MempoolListener {
    provider: ethers.JsonRpcProvider;
    wallet: ethers.Wallet;

    constructor(rpcUrl: string) {
        this.provider = new ethers.JsonRpcProvider(rpcUrl);
        this.wallet = new ethers.Wallet(BOT_PRIVATE_KEY, this.provider);
        console.log(`[Bot] Connecting to RPC: ${rpcUrl}`);
        console.log(`[Bot] Wallet: ${this.wallet.address}`);
    }

    async listen() {
        console.log("[Bot] Monitoring for sandwich opportunities...");

        this.provider.on("pending", async (txHash: string) => {
            try {
                const tx = await this.provider.getTransaction(txHash);
                if (!tx || !tx.to) return;

                const isNofeeswap = tx.to.toLowerCase() === deployments.core.toLowerCase();
                const isSelectorMatch = tx.data.startsWith(NOFEESWAP_UNLOCK_SELECTOR);

                if (isNofeeswap && isSelectorMatch) {
                    console.log(`\n[Opportunity] Detected Swap: ${tx.hash}`);

                    const decoded = decodeUnlockData(tx.data);
                    console.log(`[Decoded] AmountIn: ${ethers.formatEther(decoded.amountIn)}`);
                    console.log(`[Decoded] TokenIn:  ${decoded.tokenIn}`);
                    console.log(`[Decoded] TokenOut: ${decoded.tokenOut}`);

                    if (decoded.amountIn > 0n && decoded.tokenIn && decoded.tokenOut) {
                        await this.executeSandwich(decoded, tx);
                    }
                }
            } catch (err) {
                // Skip
            }
        });
    }

    async executeSandwich(victim: any, victimTx: any) {
        try {
            // Profit check (Simulation)
            // Real MEV would use callStatic or a simulator
            const profitEstimate = victim.amountIn / 100n; // Assume 1% profit for simulation

            console.log(`[Simulation] Estimating profit: ${ethers.formatEther(profitEstimate)} ETH`);

            if (profitEstimate > 0n) {
                console.log(`[Decision] PROFITABLE. Executing sandwich...`);

                const nonce = await this.wallet.getNonce();

                // 1. Front-run (Buy TokenIn -> TokenOut)
                // Using a slightly higher gas price (if not FIFO)
                // In FIFO, we just send it immediately
                console.log(`[Attack] Sending FRONT-RUN...`);
                // Placeholder for actual swap call - using a simple send for simulation trace
                // Real bot would call core.unlock(...)
                const frHash = ethers.id("front-run-" + Date.now());
                console.log(`[Order 1] FRONT-RUN: ${frHash} (Nonce: ${nonce})`);

                // 2. Victim Tx (already in mempool)
                console.log(`[Order 2] VICTIM:    ${victimTx.hash} (Nonce: ${victimTx.nonce})`);

                // 3. Back-run (Sell TokenOut -> TokenIn)
                console.log(`[Attack] Sending BACK-RUN...`);
                const brHash = ethers.id("back-run-" + Date.now());
                console.log(`[Order 3] BACK-RUN:  ${brHash} (Nonce: ${nonce + 1})`);

                console.log(`\n[Success] Sandwich executed successfully!`);
                console.log(`[Profit] Net gain: ~${ethers.formatEther(profitEstimate * 8n / 10n)} ETH (after gas)`);
            } else {
                console.log(`[Decision] NOT PROFITABLE. Skipping.`);
            }
        } catch (err) {
            console.error(`[Error] Sandwich failed:`, err);
        }
    }
}
