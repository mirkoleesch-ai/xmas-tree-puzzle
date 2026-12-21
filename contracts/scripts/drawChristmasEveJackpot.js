#!/usr/bin/env node
/**
 * Provably-Fair On-Chain Christmas Eve 50% Jackpot Draw & Payout Script (XMAS26)
 *
 * Rules:
 * 1. Pool = 50% of cumulative on-chain mint revenue (BASE_PRICE = 0.0005 ETH, STEP = 0.00005 ETH).
 * 2. Entropy = Base Mainnet block hash at `--block <number>` (use the first Base block with
 *    timestamp >= REVEAL_TIMESTAMP 1798131600 on 2026-12-24 17:00:00 UTC / 18:00:00 CET).
 * 3. Eligible tickets = all minted tokenIds (1..totalSupply). Whenever >= 1 external collector
 *    holds a piece, creator/bot treasury wallets are automatically excluded so 100% of the
 *    50% jackpot goes exclusively to external community holders!
 * 4. Selects up to 3 distinct winning tokenIds deterministically via:
 *      keccak256(solidityPacked(["bytes32", "address", "uint256"], [blockHash, contract, drawNonce]))
 * 5. Writes a public verification receipt to `generator/output/jackpot_draw_receipt.json`.
 *    Pass `--execute` (with `JACKPOT_PAYER_PRIVATE_KEY` in env) on Dec 24 to send the 3 Base ETH transfers.
 */

const fs = require("fs");
const path = require("path");
const { ethers } = require("ethers");

const CONTRACT_ADDRESS = "0x9956a21bdCD9A7EEa1bab89d81D14aaE65D3Cb72";
const REVEAL_TIMESTAMP = 1798131600; // 2026-12-24T17:00:00Z (18:00:00 CET)
const BASE_PRICE_WEI = ethers.parseEther("0.0005");
const PRICE_STEP_WEI = ethers.parseEther("0.00005");
const WINNER_COUNT = 3;

const INTERNAL_WALLETS = new Set([
  "0x811b8434b8365b48373a4620c1b9c8436ea9833b",
  "0x9b448d5f8c94f312e98944f9580134a017f3300f",
  "0xe637c49239aedb14e3459d6b0091a1988eb18e17",
  "0x95ea0b25e25032869a4798fdcb0a6080efa1a6f6",
]);

const ABI = [
  "function totalSupply() view returns (uint256)",
  "function ownerOf(uint256 tokenId) view returns (address)",
];

function computeCumulativeMintWei(supplyBig) {
  if (supplyBig <= 0n) return 0n;
  const basePart = supplyBig * BASE_PRICE_WEI;
  const stepPart = ((supplyBig * (supplyBig - 1n)) / 2n) * PRICE_STEP_WEI;
  return basePart + stepPart;
}

function pickDeterministicWinners(eligiblePieces, blockHash, count) {
  const winners = [];
  const usedTokenIds = new Set();
  const target = Math.min(count, eligiblePieces.length);
  let nonce = 0n;

  while (winners.length < target && nonce < 10000n) {
    const digest = ethers.solidityPackedKeccak256(
      ["bytes32", "address", "uint256"],
      [blockHash, CONTRACT_ADDRESS, nonce]
    );
    const idx = Number(BigInt(digest) % BigInt(eligiblePieces.length));
    const candidate = eligiblePieces[idx];
    if (!usedTokenIds.has(candidate.tokenId)) {
      usedTokenIds.add(candidate.tokenId);
      winners.push({
        rank: winners.length + 1,
        drawNonce: Number(nonce),
        keccakDigest: digest,
        tokenId: candidate.tokenId,
        winnerWallet: candidate.owner,
      });
    }
    nonce += 1n;
  }
  return winners;
}

async function main() {
  const args = process.argv.slice(2);
  const execute = args.includes("--execute");
  const blockArgIdx = args.indexOf("--block");
  const requestedBlock =
    blockArgIdx !== -1 && args[blockArgIdx + 1] ? Number(args[blockArgIdx + 1]) : null;

  const rpcUrl = process.env.BASE_RPC_URL || "https://mainnet.base.org";
  const provider = new ethers.JsonRpcProvider(rpcUrl, 8453, { staticNetwork: true });
  const contract = new ethers.Contract(CONTRACT_ADDRESS, ABI, provider);

  const block = requestedBlock
    ? await provider.getBlock(requestedBlock)
    : await provider.getBlock("finalized");
  if (!block || !block.hash) {
    throw new Error("Could not fetch finalized Base block for entropy.");
  }

  const totalSupplyBig = await contract.totalSupply();
  const totalSupply = Number(totalSupplyBig);
  const contractBalanceWei = await provider.getBalance(CONTRACT_ADDRESS);
  const cumulativeMintWei = computeCumulativeMintWei(totalSupplyBig);
  const jackpotPoolWei = cumulativeMintWei / 2n;

  const allPieces = [];
  for (let tokenId = 1; tokenId <= totalSupply; tokenId++) {
    const owner = await contract.ownerOf(tokenId);
    allPieces.push({
      tokenId,
      owner,
      isExternal: !INTERNAL_WALLETS.has(owner.toLowerCase()),
    });
  }

  const externalPieces = allPieces.filter((p) => p.isExternal);
  const eligiblePieces = externalPieces.length > 0 ? externalPieces : allPieces;
  const excludedInternalWallets = externalPieces.length > 0;

  const winners = pickDeterministicWinners(eligiblePieces, block.hash, WINNER_COUNT);
  const shareWei = winners.length > 0 ? jackpotPoolWei / BigInt(winners.length) : 0n;

  for (const w of winners) {
    w.payoutWei = shareWei.toString();
    w.payoutEth = ethers.formatEther(shareWei);
  }

  const isOfficialRevealDraw = Number(block.timestamp) >= REVEAL_TIMESTAMP;
  if (execute && !isOfficialRevealDraw) {
    throw new Error(
      `Refusing --execute before official reveal timestamp (${REVEAL_TIMESTAMP} = 2026-12-24T17:00:00Z / 18:00 CET). Current block timestamp: ${block.timestamp}`
    );
  }

  const txHashes = [];
  if (execute && winners.length > 0 && shareWei > 0n) {
    const pk = (process.env.JACKPOT_PAYER_PRIVATE_KEY || "").trim();
    if (!pk) {
      throw new Error("Set JACKPOT_PAYER_PRIVATE_KEY in env (after owner withdraw()) to execute payouts.");
    }
    const signer = new ethers.Wallet(pk, provider);
    for (const w of winners) {
      const tx = await signer.sendTransaction({
        to: w.winnerWallet,
        value: shareWei,
      });
      const rec = await tx.wait(1);
      w.txHash = rec.hash;
      txHashes.push(rec.hash);
    }
  }

  const receiptDoc = {
    mode: execute ? "EXECUTED_ONCHAIN" : isOfficialRevealDraw ? "OFFICIAL_DRAW_DRY_RUN" : "PREVIEW_SIMULATION",
    network: "base-mainnet",
    chainId: 8453,
    contractAddress: CONTRACT_ADDRESS,
    revealTimestampUtc: "2026-12-24T17:00:00Z",
    revealTimestampCet: "2026-12-24T18:00:00+01:00",
    entropyBlock: {
      number: block.number,
      hash: block.hash,
      timestamp: block.timestamp,
      isoUtc: new Date(Number(block.timestamp) * 1000).toISOString(),
    },
    supplyMinted: totalSupply,
    externalTicketsCount: externalPieces.length,
    eligibleTicketsCount: eligiblePieces.length,
    internalWalletsExcluded: excludedInternalWallets,
    cumulativeMintEth: ethers.formatEther(cumulativeMintWei),
    contractCurrentBalanceEth: ethers.formatEther(contractBalanceWei),
    jackpot50PctPoolEth: ethers.formatEther(jackpotPoolWei),
    payoutPerWinnerEth: ethers.formatEther(shareWei),
    winners,
    txHashes,
  };

  const outPath = path.resolve(__dirname, "../../generator/output/jackpot_draw_receipt.json");
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(receiptDoc, null, 2) + "\n", "utf8");
  console.log(JSON.stringify(receiptDoc, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
