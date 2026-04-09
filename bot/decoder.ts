import { ethers } from "ethers";

export enum Action {
    PUSH0 = 0,
    PUSH10 = 1,
    PUSH16 = 2,
    PUSH32 = 3,
    NEG = 4,
    ADD = 5,
    SUB = 6,
    MIN = 7,
    MAX = 8,
    MUL = 9,
    DIV = 10,
    DIV_ROUND_DOWN = 11,
    DIV_ROUND_UP = 12,
    LT = 13,
    EQ = 14,
    LTEQ = 15,
    ISZERO = 16,
    AND = 17,
    OR = 18,
    XOR = 19,
    JUMPDEST = 20,
    JUMP = 21,
    READ_TRANSIENT_BALANCE = 22,
    READ_BALANCE_OF_NATIVE = 23,
    READ_BALANCE_OF_ERC20 = 24,
    READ_BALANCE_OF_MULTITOKEN = 25,
    READ_ALLOWANCE_ERC20 = 26,
    READ_ALLOWANCE_PERMIT2 = 27,
    READ_ALLOWANCE_ERC6909 = 28,
    READ_IS_OPERATOR_ERC6909 = 29,
    READ_IS_APPROVED_FOR_ALL_ERC1155 = 30,
    READ_DOUBLE_BALANCE = 31,
    WRAP_NATIVE = 32,
    UNWRAP_NATIVE = 33,
    PERMIT_PERMIT2 = 34,
    PERMIT_BATCH_PERMIT2 = 35,
    TRANSFER_NATIVE = 36,
    TRANSFER_FROM_PAYER_ERC20 = 37,
    TRANSFER_FROM_PAYER_PERMIT2 = 38,
    TRANSFER_FROM_PAYER_ERC6909 = 39,
    SAFE_TRANSFER_FROM_PAYER_ERC1155 = 40,
    CLEAR = 41,
    TAKE_TOKEN = 42,
    TAKE_ERC6909 = 43,
    TAKE_ERC1155 = 44,
    SYNC_TOKEN = 45,
    SYNC_MULTITOKEN = 46,
    SETTLE = 47,
    TRANSFER_TRANSIENT_BALANCE = 48,
    TRANSFER_TRANSIENT_BALANCE_FROM_PAYER = 49,
    MODIFY_SINGLE_BALANCE = 50,
    MODIFY_DOUBLE_BALANCE = 51,
    SWAP = 52,
    MODIFY_POSITION = 53,
    DONATE = 54,
    QUOTE_SWAP = 55,
    QUOTE_MODIFY_POSITION = 56,
    QUOTE_DONATE = 57,
    QUOTER_TRANSIENT_ACCESS = 58,
    REVERT = 59
}

export interface DecodedSwap {
    amountIn: bigint;
    tokenIn?: string;
    tokenOut?: string;
    poolId?: string;
}

export function decodeUnlockData(data: string): DecodedSwap {
    // Standard unlock(address target, bytes data)
    // selector (4) + target (32) + offset (32) + length (32) + data (...)
    const payload = "0x" + data.slice(138); // Skip selector and metadata
    const bytes = ethers.getBytes(payload);

    let i = 0;
    let amountIn = 0n;
    let tokenIn = "";
    let tokenOut = "";

    while (i < bytes.length) {
        const action = bytes[i];
        i++;

        switch (action) {
            case Action.PUSH32:
                amountIn = ethers.toBigInt(bytes.slice(i, i + 32));
                i += 32;
                break;
            case Action.TRANSFER_FROM_PAYER_ERC20:
                tokenIn = ethers.getAddress("0x" + ethers.hexlify(bytes.slice(i, i + 20)).slice(2));
                i += 22; // address(20) + amountSlot(1) + successSlot(1)
                break;
            case Action.SYNC_TOKEN:
                tokenOut = ethers.getAddress("0x" + ethers.hexlify(bytes.slice(i, i + 20)).slice(2));
                i += 20;
                break;
            case Action.SETTLE:
                break;
            case Action.PUSH0:
                i += 1;
                break;
            // Add other actions as needed for robust decoding
            default:
                // Skip unknown
                break;
        }
    }

    return { amountIn, tokenIn, tokenOut };
}
