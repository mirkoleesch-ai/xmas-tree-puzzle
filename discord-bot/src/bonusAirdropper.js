const { ethers } = require("ethers");

const BONUS_CONTRACT_ABI = [
  "function owner() view returns (address)",
  "function authorizedAirdropper() view returns (address)",
  "function totalSupply() view returns (uint256)",
  "function ownerOf(uint256 tokenId) view returns (address)",
  "function bonusIdForTreePiece(uint256 treePieceId) pure returns (uint256)",
  "function airdropForTreePiece(address recipient, uint256 treePieceId)",
];

/**
 * Deterministic mapping matching XmasTreeBonus.sol:
 *  - Tree #4..#13   -> Bonus #1..#10  (Cyber Neon-Nikolaus)
 *  - Tree #491..#500 -> Bonus #11..#20 (Golden Cyber-Angel)
 */
function getBonusInfoForTreePiece(treePieceId) {
  const id = Number(treePieceId);
  if (!Number.isInteger(id)) return null;
  if (id >= 4 && id <= 13) {
    const bonusTokenId = id - 3;
    return {
      bonusTokenId,
      editionNumber: bonusTokenId,
      editionTotal: 10,
      tier: "nikolaus",
      emoji: "🎅",
      name: `Cyber Neon-Nikolaus #${bonusTokenId}/10`,
    };
  }
  if (id >= 491 && id <= 500) {
    const editionNumber = id - 490;
    const bonusTokenId = editionNumber + 10;
    return {
      bonusTokenId,
      editionNumber,
      editionTotal: 10,
      tier: "angel",
      emoji: "👑",
      name: `Golden Cyber-Angel #${editionNumber}/10`,
    };
  }
  return null;
}

/**
 * Automated, serialized, idempotent Bonus-NFT Airdropper for XmasTreeBonus (XMAS26B).
 * Safety guarantees:
 *  - FIFO queue prevents concurrent nonce collisions on back-to-back mints.
 *  - On-chain pre-flight `ownerOf(bonusTokenId)` check prevents duplicate TXs / wasted gas.
 *  - Minimum ETH gas reserve check protects operational wallet.
 *  - Startup reconciliation catches any eligible mints that happened while the bot was restarting.
 */
function createBonusAirdropper({
  config,
  provider,
  signer = null,
  bonusContract = null,
  logger = console,
}) {
  const enabled = Boolean(config.bonusAirdropEnabled && config.bonusContractAddress);
  const explorerBaseUrl = (config.explorerBaseUrl || "https://basescan.org").replace(/\/$/, "");
  const openseaBaseUrl = (config.openseaBaseUrl || "https://opensea.io/assets/base").replace(/\/$/, "");
  const minGasWei = ethers.parseEther(String(config.bonusMinGasEth || 0.0002));

  let activeSigner = signer;
  let contract = bonusContract;
  let initialized = false;
  let authorized = false;

  if (enabled && !activeSigner) {
    const pk = (config.bonusAirdropperPrivateKey || "").trim();
    if (!pk) {
      logger.warn("[BonusAirdropper] BONUS_AIRDROP_ENABLED=true but BONUS_AIRDROPPER_PRIVATE_KEY is missing — disabled.");
    } else {
      const normalizedPk = pk.startsWith("0x") ? pk : `0x${pk}`;
      activeSigner = new ethers.Wallet(normalizedPk, provider);
    }
  }

  if (enabled && activeSigner && !contract) {
    contract = new ethers.Contract(config.bonusContractAddress, BONUS_CONTRACT_ABI, activeSigner);
  }

  const isActive = Boolean(enabled && activeSigner && contract);

  // Serialized FIFO promise chain to guarantee clean nonces
  let queueTail = Promise.resolve();
  function enqueue(fn) {
    const run = queueTail.then(fn, fn);
    queueTail = run.catch(() => {});
    return run;
  }

  async function verifyReadiness() {
    if (!isActive) {
      logger.log("[BonusAirdropper] Inactive (set BONUS_AIRDROP_ENABLED=true & BONUS_AIRDROPPER_PRIVATE_KEY to enable).");
      return { ready: false, reason: "disabled" };
    }
    try {
      const signerAddr = await activeSigner.getAddress();
      const [ownerAddr, authAddr, balanceWei, bonusSupply] = await Promise.all([
        contract.owner(),
        contract.authorizedAirdropper(),
        provider.getBalance(signerAddr),
        contract.totalSupply(),
      ]);

      authorized =
        signerAddr.toLowerCase() === ownerAddr.toLowerCase() ||
        signerAddr.toLowerCase() === authAddr.toLowerCase();
      initialized = true;

      if (!authorized) {
        logger.error(
          `[BonusAirdropper] Signer ${signerAddr} is NOT authorizedAirdropper (${authAddr}) or owner (${ownerAddr}) on ${config.bonusContractAddress}!`
        );
        return { ready: false, reason: "unauthorized", signerAddr };
      }

      const ethBal = ethers.formatEther(balanceWei);
      logger.log(
        `[BonusAirdropper] READY on ${config.bonusContractAddress} | Signer=${signerAddr} | Balance=${Number(ethBal).toFixed(5)} ETH | BonusMinted=${bonusSupply}/20`
      );
      if (balanceWei < minGasWei) {
        logger.warn(
          `[BonusAirdropper] LOW GAS WARNING: Signer balance ${ethBal} ETH is below threshold ${ethers.formatEther(minGasWei)} ETH.`
        );
      }
      return { ready: true, signerAddr, balanceEth: ethBal, bonusSupply: Number(bonusSupply) };
    } catch (err) {
      logger.error("[BonusAirdropper] Readiness check failed:", err.message || err);
      return { ready: false, reason: "rpc_error", error: err.message || String(err) };
    }
  }

  async function isAlreadyAirdropped(bonusTokenId) {
    try {
      const existingOwner = await contract.ownerOf(bonusTokenId);
      return Boolean(existingOwner && existingOwner !== ethers.ZeroAddress);
    } catch (_) {
      // OpenZeppelin ERC721 ownerOf reverts with ERC721NonexistentToken when not yet minted
      return false;
    }
  }

  async function executeAirdrop({ recipient, treePieceId }) {
    const info = getBonusInfoForTreePiece(treePieceId);
    if (!info) return { status: "not_eligible", treePieceId: Number(treePieceId) };

    if (!isActive) {
      return { status: "disabled", ...info, treePieceId: Number(treePieceId) };
    }

    if (!initialized) {
      await verifyReadiness();
    }
    if (!authorized) {
      return { status: "unauthorized", ...info, treePieceId: Number(treePieceId) };
    }

    if (!recipient || !ethers.isAddress(recipient) || recipient === ethers.ZeroAddress) {
      return { status: "invalid_recipient", ...info, treePieceId: Number(treePieceId) };
    }

    // Idempotency check on-chain before spending any gas
    if (await isAlreadyAirdropped(info.bonusTokenId)) {
      logger.log(
        `[BonusAirdropper] Bonus #${info.bonusTokenId} (${info.name}) for Tree #${treePieceId} already minted — skipping.`
      );
      return {
        status: "already_airdropped",
        ...info,
        treePieceId: Number(treePieceId),
        recipient,
        openseaUrl: `${openseaBaseUrl}/${config.bonusContractAddress}/${info.bonusTokenId}`,
      };
    }

    // Gas safety check
    const signerAddr = await activeSigner.getAddress();
    const balanceWei = await provider.getBalance(signerAddr);
    if (balanceWei < minGasWei) {
      logger.warn(
        `[BonusAirdropper] Skipping airdrop for Tree #${treePieceId}: signer balance ${ethers.formatEther(
          balanceWei
        )} ETH < ${ethers.formatEther(minGasWei)} ETH`
      );
      return {
        status: "low_gas",
        ...info,
        treePieceId: Number(treePieceId),
        recipient,
      };
    }

    try {
      logger.log(
        `[BonusAirdropper] Sending ${info.name} (Bonus #${info.bonusTokenId}) for Tree #${treePieceId} -> ${recipient}...`
      );
      const tx = await contract.airdropForTreePiece(recipient, BigInt(treePieceId));
      const receipt = await tx.wait(1);
      const txHash = receipt?.hash || tx.hash;
      logger.log(
        `[BonusAirdropper] SUCCESS ${info.name} delivered to ${recipient} (tx: ${txHash})`
      );
      return {
        status: "airdropped",
        ...info,
        treePieceId: Number(treePieceId),
        recipient,
        txHash,
        basescanUrl: `${explorerBaseUrl}/tx/${txHash}`,
        openseaUrl: `${openseaBaseUrl}/${config.bonusContractAddress}/${info.bonusTokenId}`,
      };
    } catch (err) {
      const msg = err?.shortMessage || err?.reason || err?.message || String(err);
      logger.error(`[BonusAirdropper] Failed to airdrop for Tree #${treePieceId}:`, msg);
      return {
        status: "failed",
        ...info,
        treePieceId: Number(treePieceId),
        recipient,
        error: msg,
      };
    }
  }

  function maybeAirdropForPiece({ recipient, treePieceId }) {
    const info = getBonusInfoForTreePiece(treePieceId);
    if (!info) {
      return Promise.resolve({ status: "not_eligible", treePieceId: Number(treePieceId) });
    }
    return enqueue(() => executeAirdrop({ recipient, treePieceId }));
  }

  /**
   * Startup / catch-up reconciliation: ensures any already-minted eligible tree pieces
   * (#4..#13 or #491..#500) that missed an airdrop (e.g. during a restart) get delivered.
   */
  async function reconcileMissedBonuses({ treeContract, onDelivered = null }) {
    if (!isActive || !treeContract) return [];
    const results = [];
    try {
      if (!initialized) {
        const readiness = await verifyReadiness();
        if (!readiness.ready) return results;
      }
      if (!authorized) return results;

      const mintedCount = Number(await treeContract.totalSupply());
      const eligibleIds = [];
      for (let id = 4; id <= Math.min(13, mintedCount); id++) eligibleIds.push(id);
      for (let id = 491; id <= Math.min(500, mintedCount); id++) eligibleIds.push(id);

      if (eligibleIds.length === 0) {
        logger.log(`[BonusAirdropper] Reconcile: ${mintedCount} tree pieces minted — no pending bonus pieces yet.`);
        return results;
      }

      for (const treePieceId of eligibleIds) {
        const info = getBonusInfoForTreePiece(treePieceId);
        if (await isAlreadyAirdropped(info.bonusTokenId)) continue;
        const recipient = await treeContract.ownerOf(treePieceId);
        const res = await maybeAirdropForPiece({ recipient, treePieceId });
        results.push(res);
        if (res.status === "airdropped" && typeof onDelivered === "function") {
          await onDelivered(res).catch(() => {});
        }
      }
    } catch (err) {
      logger.warn("[BonusAirdropper] Reconcile warning:", err.message || err);
    }
    return results;
  }

  return {
    isActive,
    verifyReadiness,
    maybeAirdropForPiece,
    reconcileMissedBonuses,
  };
}

module.exports = {
  BONUS_CONTRACT_ABI,
  getBonusInfoForTreePiece,
  createBonusAirdropper,
};
