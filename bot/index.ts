import { MempoolListener } from "./mempoolListener";

const RPC_URL = "http://127.0.0.1:8545";

async function main() {
    const listener = new MempoolListener(RPC_URL);
    await listener.listen();
}

main().catch((error) => {
    console.error(error);
    process.exit(1);
});
