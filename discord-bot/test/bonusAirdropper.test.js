const test = require("node:test");
const assert = require("node:assert/strict");
const { ethers } = require("ethers");
const {
  getBonusInfoForTreePiece,
  createBonusAirdropper,
} = require("../src/bonusAirdropper");

const SILENT_LOGGER = { log() {}, warn() {}, error() {} };
const OWNER_ADDR = "0x811B8434b8365b48373a4620C1b9C8436Ea9833b";
const AIRDROPPER_ADDR = "0x9b448D75F7C5f83e5445E5F47d07C0657E3c300F";
const BUYER_ADDR = "0x1111111111111111111111111111111111111111";
const BONUS_ADDR = "0x629A6F458BB83119961a47b0a1A454fEe81F577b";

function makeMocks({
  signerAddr = AIRDROPPER_ADDR,
  balanceEth = "0.006",
  mintedBonusMap = new Map(),
  delayMs = 0,
} = {}) {
  const calls = [];
  const provider = {
    async getBalance() {
      return ethers.parseEther(balanceEth);
    },
  };
  const signer = {
    async getAddress() {
      return signerAddr;
    },
  };
  let inFlight = 0;
  let maxConcurrent = 0;

  const bonusContract = {
    async owner() {
      return OWNER_ADDR;
    },
    async authorizedAirdropper() {
      return AIRDROPPER_ADDR;
    },
    async totalSupply() {
      return BigInt(mintedBonusMap.size);
    },
    async ownerOf(tokenId) {
      const id = Number(tokenId);
      if (mintedBonusMap.has(id)) return mintedBonusMap.get(id);
      throw new Error("ERC721NonexistentToken");
    },
    async airdropForTreePiece(recipient, treePieceId) {
      inFlight += 1;
      maxConcurrent = Math.max(maxConcurrent, inFlight);
      calls.push({ recipient, treePieceId: Number(treePieceId) });
      const info = getBonusInfoForTreePiece(Number(treePieceId));
      if (delayMs > 0) await new Promise((r) => setTimeout(r, delayMs));
      mintedBonusMap.set(info.bonusTokenId, recipient);
      const txHash = `0x${String(treePieceId).padStart(64, "a")}`;
      return {
        hash: txHash,
        async wait() {
          inFlight -= 1;
          return { hash: txHash };
        },
      };
    },
  };

  const config = {
    bonusAirdropEnabled: true,
    bonusContractAddress: BONUS_ADDR,
    bonusMinGasEth: 0.0002,
    explorerBaseUrl: "https://basescan.org",
    openseaBaseUrl: "https://opensea.io/assets/base",
  };

  return {
    config,
    provider,
    signer,
    bonusContract,
    calls,
    mintedBonusMap,
    getMaxConcurrent: () => maxConcurrent,
  };
}

test("getBonusInfoForTreePiece maps #4..#13 to Nikolaus #1..#10 and #491..#500 to Angel #11..#20", () => {
  assert.equal(getBonusInfoForTreePiece(1), null);
  assert.equal(getBonusInfoForTreePiece(3), null);
  assert.equal(getBonusInfoForTreePiece(14), null);
  assert.equal(getBonusInfoForTreePiece(490), null);
  assert.equal(getBonusInfoForTreePiece(501), null);

  const p4 = getBonusInfoForTreePiece(4);
  assert.equal(p4.bonusTokenId, 1);
  assert.equal(p4.tier, "nikolaus");
  assert.equal(p4.name, "Cyber Neon-Nikolaus #1/10");

  const p13 = getBonusInfoForTreePiece(13);
  assert.equal(p13.bonusTokenId, 10);
  assert.equal(p13.tier, "nikolaus");

  const p491 = getBonusInfoForTreePiece(491);
  assert.equal(p491.bonusTokenId, 11);
  assert.equal(p491.tier, "angel");
  assert.equal(p491.name, "Golden Cyber-Angel #1/10");

  const p500 = getBonusInfoForTreePiece(500);
  assert.equal(p500.bonusTokenId, 20);
  assert.equal(p500.tier, "angel");
});

test("delivers Nikolaus #1 on Tree #4 and skips duplicate idempotently", async () => {
  const m = makeMocks();
  const dropper = createBonusAirdropper({ ...m, logger: SILENT_LOGGER });

  const r1 = await dropper.maybeAirdropForPiece({ recipient: BUYER_ADDR, treePieceId: 4 });
  assert.equal(r1.status, "airdropped");
  assert.equal(r1.bonusTokenId, 1);
  assert.equal(r1.openseaUrl, `https://opensea.io/assets/base/${BONUS_ADDR}/1`);
  assert.equal(m.calls.length, 1);

  // Second call for #4 must skip on-chain without sending a second TX
  const r2 = await dropper.maybeAirdropForPiece({ recipient: BUYER_ADDR, treePieceId: 4 });
  assert.equal(r2.status, "already_airdropped");
  assert.equal(m.calls.length, 1);
});

test("blocks airdrop when gas balance is below safety floor", async () => {
  const m = makeMocks({ balanceEth: "0.00005" });
  const dropper = createBonusAirdropper({ ...m, logger: SILENT_LOGGER });

  const res = await dropper.maybeAirdropForPiece({ recipient: BUYER_ADDR, treePieceId: 4 });
  assert.equal(res.status, "low_gas");
  assert.equal(m.calls.length, 0);
});

test("blocks airdrop when signer is not authorizedAirdropper or owner", async () => {
  const m = makeMocks({ signerAddr: "0x2222222222222222222222222222222222222222" });
  const dropper = createBonusAirdropper({ ...m, logger: SILENT_LOGGER });

  const res = await dropper.maybeAirdropForPiece({ recipient: BUYER_ADDR, treePieceId: 4 });
  assert.equal(res.status, "unauthorized");
  assert.equal(m.calls.length, 0);
});

test("serializes concurrent airdrops to prevent nonce collisions", async () => {
  const m = makeMocks({ delayMs: 25 });
  const dropper = createBonusAirdropper({ ...m, logger: SILENT_LOGGER });

  const [r4, r5, r6] = await Promise.all([
    dropper.maybeAirdropForPiece({ recipient: BUYER_ADDR, treePieceId: 4 }),
    dropper.maybeAirdropForPiece({ recipient: BUYER_ADDR, treePieceId: 5 }),
    dropper.maybeAirdropForPiece({ recipient: BUYER_ADDR, treePieceId: 6 }),
  ]);

  assert.equal(r4.status, "airdropped");
  assert.equal(r5.status, "airdropped");
  assert.equal(r6.status, "airdropped");
  assert.equal(m.getMaxConcurrent(), 1);
  assert.deepEqual(
    m.calls.map((c) => c.treePieceId),
    [4, 5, 6]
  );
});

test("reconcileMissedBonuses catches up un-delivered eligible tree pieces", async () => {
  const mintedBonusMap = new Map([[1, BUYER_ADDR]]); // Bonus #1 (for Tree #4) already delivered
  const m = makeMocks({ mintedBonusMap });
  const dropper = createBonusAirdropper({ ...m, logger: SILENT_LOGGER });

  const treeContract = {
    async totalSupply() {
      return 5n; // Pieces #1..#5 minted -> #4 already delivered, #5 missed!
    },
    async ownerOf(id) {
      assert.equal(Number(id), 5);
      return BUYER_ADDR;
    },
  };

  const delivered = [];
  const results = await dropper.reconcileMissedBonuses({
    treeContract,
    onDelivered: async (res) => delivered.push(res),
  });

  assert.equal(results.length, 1);
  assert.equal(results[0].status, "airdropped");
  assert.equal(results[0].treePieceId, 5);
  assert.equal(results[0].bonusTokenId, 2);
  assert.equal(delivered.length, 1);
});
