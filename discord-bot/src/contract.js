const fs = require("fs");
const path = require("path");
const { ethers } = require("ethers");

const ABI_PATH = path.resolve(__dirname, "../../contracts/abi/XmasTreePuzzle.json");
const CONTRACT_ABI = JSON.parse(fs.readFileSync(ABI_PATH, "utf8"));

function formatEth(weiBigInt, decimals = 5) {
  const num = Number(ethers.formatEther(weiBigInt));
  return num.toFixed(decimals);
}

function shortenAddress(address) {
  if (!address || address.length < 10) return address || "Unknown";
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

function buildProgressBar(current, total, width = 20) {
  const safeTotal = Math.max(1, Number(total) || 500);
  const clamped = Math.max(0, Math.min(safeTotal, Number(current) || 0));
  const filled = Math.round((clamped / safeTotal) * width);
  return `${"🟩".repeat(Math.min(filled, width))}${"⬛".repeat(Math.max(0, width - filled))}`;
}

class XmasTreeContractClient {
  constructor(config) {
    this.config = config;
    if (!ethers.isAddress(config.contractAddress)) {
      throw new Error(`Invalid CONTRACT_ADDRESS in .env: "${config.contractAddress}"`);
    }
    this.httpProvider = new ethers.JsonRpcProvider(config.rpcUrl);
    this.contract = new ethers.Contract(config.contractAddress, CONTRACT_ABI, this.httpProvider);
    this.wsProvider = null;
    this.wsContract = null;
  }

  async getTreeStats() {
    const [totalSupply, maxSupply, currentPriceWei, priceStepWei, isRevealed, revealTimestamp] =
      await Promise.all([
        this.contract.totalSupply(),
        this.contract.MAX_SUPPLY(),
        this.contract.getCurrentPrice(),
        this.contract.PRICE_STEP(),
        this.contract.isRevealed(),
        this.contract.REVEAL_TIMESTAMP(),
      ]);

    const mintedCount = Number(totalSupply);
    const maxCount = Number(maxSupply);
    const soldOut = mintedCount >= maxCount;
    const nextPriceWei = soldOut ? 0n : currentPriceWei + priceStepWei;

    return {
      mintedCount,
      maxSupply: maxCount,
      remaining: Math.max(0, maxCount - mintedCount),
      soldOut,
      currentPriceWei,
      currentPriceEth: formatEth(currentPriceWei),
      nextPriceWei,
      nextPriceEth: soldOut ? null : formatEth(nextPriceWei),
      priceStepEth: formatEth(priceStepWei),
      isRevealed: Boolean(isRevealed),
      revealTimestamp: Number(revealTimestamp),
    };
  }

  async getWalletPieces(walletAddress) {
    if (!ethers.isAddress(walletAddress)) {
      throw new Error("Ungültige Ethereum/Base Wallet-Adresse.");
    }
    const checksum = ethers.getAddress(walletAddress);
    const balance = Number(await this.contract.balanceOf(checksum));
    if (balance === 0) {
      return { wallet: checksum, balance: 0, tokenIds: [] };
    }

    // Batch tokenOfOwnerByIndex queries in chunks of 20 to avoid RPC rate spikes
    const tokenIds = [];
    const chunkSize = 20;
    for (let start = 0; start < balance; start += chunkSize) {
      const end = Math.min(balance, start + chunkSize);
      const batch = [];
      for (let i = start; i < end; i++) {
        batch.push(this.contract.tokenOfOwnerByIndex(checksum, i));
      }
      const ids = await Promise.all(batch);
      for (const id of ids) tokenIds.push(Number(id));
    }
    tokenIds.sort((a, b) => a - b);

    return { wallet: checksum, balance, tokenIds };
  }

  async close() {
    if (this.wsContract) {
      try {
        await this.wsContract.removeAllListeners();
      } catch (_) {}
      this.wsContract = null;
    }
    if (this.wsProvider) {
      try {
        await this.wsProvider.destroy();
      } catch (_) {}
      this.wsProvider = null;
    }
  }
}

module.exports = {
  CONTRACT_ABI,
  XmasTreeContractClient,
  formatEth,
  shortenAddress,
  buildProgressBar,
};
