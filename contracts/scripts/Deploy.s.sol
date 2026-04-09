// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Script} from "forge-std/Script.sol";
import {console2} from "forge-std/console2.sol";
import {Nofeeswap} from "core/Nofeeswap.sol";
import {NofeeswapDelegatee} from "core/NofeeswapDelegatee.sol";
import {Operator} from "operator/Operator.sol";
import {MockQuoter} from "operator/helpers/MockQuoter.sol";
import {MockERC20} from "../mocks/MockERC20.sol";
import {stdJson} from "forge-std/StdJson.sol";

contract MockWETH is MockERC20 {
    constructor() MockERC20("Mock WETH", "WETH") {}
}

contract MockPermit2 {
    fallback() external payable {}
}

contract DeployScript is Script {
    using stdJson for string;

    function run() external {
        uint256 deployerPrivateKey = vm.envUint("PRIVATE_KEY");
        address deployer = vm.addr(deployerPrivateKey);

        vm.startBroadcast(deployerPrivateKey);

        // 1. Deploy Mock Tokens
        MockERC20 token0 = new MockERC20("Token 0", "TK0");
        MockERC20 token1 = new MockERC20("Token 1", "TK1");
        MockWETH weth = new MockWETH();
        MockPermit2 permit2 = new MockPermit2();
        MockQuoter quoter = new MockQuoter();

        // 2. Mint tokens to deployer
        token0.mint(deployer, 1_000_000 * 10**18);
        token1.mint(deployer, 1_000_000 * 10**18);

        // 3. Deploy Nofeeswap (Core)
        // We need to compute the address of Nofeeswap to pass it to Delegatee
        address nofeeswapAddress = vm.computeCreateAddress(deployer, vm.getNonce(deployer) + 1);
        
        NofeeswapDelegatee delegatee = new NofeeswapDelegatee(nofeeswapAddress);
        Nofeeswap core = new Nofeeswap(address(delegatee), deployer);

        require(address(core) == nofeeswapAddress, "Address mismatch");

        // 4. Deploy Operator
        Operator operator = new Operator(
            address(core),
            address(permit2),
            address(weth),
            address(quoter)
        );

        vm.stopBroadcast();

        // Save deployments
        string memory root = "deployments";
        string memory json;
        json = vm.serializeAddress(root, "token0", address(token0));
        json = vm.serializeAddress(root, "token1", address(token1));
        json = vm.serializeAddress(root, "weth", address(weth));
        json = vm.serializeAddress(root, "permit2", address(permit2));
        json = vm.serializeAddress(root, "quoter", address(quoter));
        json = vm.serializeAddress(root, "core", address(core));
        json = vm.serializeAddress(root, "delegatee", address(delegatee));
        json = vm.serializeAddress(root, "operator", address(operator));
        
        vm.writeJson(json, "./contracts/deployments.json");

        console2.log("-------------------------------------");
        console2.log("Deployment Successful!");
        console2.log("Token 0:", address(token0));
        console2.log("Token 1:", address(token1));
        console2.log("Core:", address(core));
        console2.log("Operator:", address(operator));
        console2.log("-------------------------------------");
    }
}
