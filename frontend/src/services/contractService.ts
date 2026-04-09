import { ethers } from "ethers";
import deployments from "../contracts/deployments.json";
import OperatorABI from "../contracts/Operator.json";
import MockERC20ABI from "../contracts/MockERC20.json";
import NofeeswapABI from "../contracts/Nofeeswap.json";

export class ContractService {
  provider: ethers.BrowserProvider;
  signer: ethers.JsonRpcSigner;

  constructor(provider: ethers.BrowserProvider, signer: ethers.JsonRpcSigner) {
    this.provider = provider;
    this.signer = signer;
  }

  getOperator() {
    return new ethers.Contract(deployments.operator, OperatorABI.abi, this.signer);
  }

  getToken(address: string) {
    return new ethers.Contract(address, MockERC20ABI.abi, this.signer);
  }

  getNofeeswap() {
    // Note: Nofeeswap.json should contain the combined ABI of Nofeeswap + Delegatee
    // Since we are using Forge artifacts, we might need to merge them or just use the Interface
    return new ethers.Contract(deployments.core, NofeeswapABI.abi, this.signer);
  }

  getDeployments() {
    return deployments;
  }
}
