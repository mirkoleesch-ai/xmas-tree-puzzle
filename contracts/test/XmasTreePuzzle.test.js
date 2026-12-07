const { expect } = require("chai");
const { ethers } = require("hardhat");
const { time } = require("@nomicfoundation/hardhat-toolbox/network-helpers");

describe("XmasTreePuzzle (XMAS26)", function () {
  const PRE_REVEAL_URI = "ipfs://QmPreRevealMetadata/";
  const REVEALED_FOLDER_URI = "ipfs://QmRevealedTreeMetadata/";
  const REVEALED_SINGLE_URI = "ipfs://QmRevealedTree/reveal.json";
  const BASE_PRICE = ethers.parseEther("0.0005");
  const PRICE_STEP = ethers.parseEther("0.00005");
  const MAX_SUPPLY = 500n;
  const REVEAL_TIMESTAMP = 1798131600n; // 2026-12-24T18:00:00Z

  async function deployFixture(revealedUri = REVEALED_FOLDER_URI) {
    const [owner, alice, bob, charlie] = await ethers.getSigners();
    const Factory = await ethers.getContractFactory("XmasTreePuzzle");
    const contract = await Factory.deploy(PRE_REVEAL_URI, revealedUri, owner.address);
    await contract.waitForDeployment();
    return { contract, owner, alice, bob, charlie };
  }

  describe("Deployment & Compliance Parameters", function () {
    it("sets ERC-721 metadata, supply cap, pricing constants, and owner correctly", async function () {
      const { contract, owner } = await deployFixture();
      expect(await contract.name()).to.equal("XmasTreePuzzle");
      expect(await contract.symbol()).to.equal("XMAS26");
      expect(await contract.owner()).to.equal(owner.address);
      expect(await contract.MAX_SUPPLY()).to.equal(MAX_SUPPLY);
      expect(await contract.BASE_PRICE()).to.equal(BASE_PRICE);
      expect(await contract.PRICE_STEP()).to.equal(PRICE_STEP);
      expect(await contract.REVEAL_TIMESTAMP()).to.equal(REVEAL_TIMESTAMP);
      expect(await contract.totalSupply()).to.equal(0n);
      expect(await contract.getCurrentPrice()).to.equal(BASE_PRICE);
    });

    it("does NOT expose any buyback, refund-pool, or burn-for-ETH methods", async function () {
      const { contract } = await deployFixture();
      const fnNames = contract.interface.fragments
        .filter((f) => f.type === "function")
        .map((f) => f.name.toLowerCase());
      for (const forbidden of ["buyback", "sell", "redeem", "burnforeth", "pool", "refundall"]) {
        expect(fnNames).to.not.include(forbidden);
      }
    });
  });

  describe("One-Way Dynamic Pricing & Minting", function () {
    it("increases price linearly by 0.00005 ETH after every minted piece", async function () {
      const { contract, alice, bob } = await deployFixture();

      for (let i = 0n; i < 5n; i++) {
        const expectedPrice = BASE_PRICE + i * PRICE_STEP;
        expect(await contract.getCurrentPrice()).to.equal(expectedPrice);

        const minter = i % 2n === 0n ? alice : bob;
        await expect(contract.connect(minter).mintPiece({ value: expectedPrice }))
          .to.emit(contract, "PieceMinted")
          .withArgs(minter.address, i + 1n, expectedPrice, i + 1n);

        expect(await contract.ownerOf(i + 1n)).to.equal(minter.address);
      }

      // 6th piece (totalSupply = 5) costs 0.0005 + 5 * 0.00005 = 0.00075 ETH
      expect(await contract.getCurrentPrice()).to.equal(ethers.parseEther("0.00075"));
      expect(await contract.balanceOf(alice.address)).to.equal(3n);
      expect(await contract.balanceOf(bob.address)).to.equal(2n);
      expect(await contract.tokenOfOwnerByIndex(alice.address, 0)).to.equal(1n);
      expect(await contract.tokenOfOwnerByIndex(alice.address, 1)).to.equal(3n);
      expect(await contract.tokenOfOwnerByIndex(alice.address, 2)).to.equal(5n);
    });

    it("reverts if msg.value is below getCurrentPrice()", async function () {
      const { contract, alice } = await deployFixture();
      const tooLow = BASE_PRICE - 1n;

      await expect(contract.connect(alice).mintPiece({ value: tooLow }))
        .to.be.revertedWithCustomError(contract, "InsufficientPayment")
        .withArgs(BASE_PRICE, tooLow);
    });

    it("refunds exact overpayment back to the minter and keeps only getCurrentPrice()", async function () {
      const { contract, alice } = await deployFixture();
      const sentValue = ethers.parseEther("0.01"); // 20x overpayment
      const balBefore = await ethers.provider.getBalance(alice.address);

      const tx = await contract.connect(alice).mintPiece({ value: sentValue });
      const receipt = await tx.wait();
      const gasCost = receipt.gasUsed * receipt.gasPrice;

      const balAfter = await ethers.provider.getBalance(alice.address);
      expect(balBefore - balAfter).to.equal(BASE_PRICE + gasCost);
      expect(await ethers.provider.getBalance(await contract.getAddress())).to.equal(BASE_PRICE);
    });
  });

  describe("Max Supply Enforcement (500 pieces)", function () {
    it("allows minting all 500 pieces with exact final price and reverts on the 501st", async function () {
      this.timeout(60000);
      const { contract, alice } = await deployFixture();

      // Ensure alice has plenty of test ETH for 500 linearly-priced mints (~6.4875 ETH total)
      for (let i = 0n; i < MAX_SUPPLY; i++) {
        const expectedPrice = BASE_PRICE + i * PRICE_STEP;
        await contract.connect(alice).mintPiece({ value: expectedPrice });
      }

      expect(await contract.totalSupply()).to.equal(MAX_SUPPLY);
      // Verify total accumulated ETH = sum_{i=0}^{499} (0.0005 + i*0.00005) = 6.4875 ETH
      const expectedTotalEth = ethers.parseEther("6.4875");
      expect(await ethers.provider.getBalance(await contract.getAddress())).to.equal(expectedTotalEth);

      // 501st mint must fail
      const nextPrice = await contract.getCurrentPrice();
      await expect(
        contract.connect(alice).mintPiece({ value: nextPrice })
      ).to.be.revertedWithCustomError(contract, "MaxSupplyReached");
    });
  });

  describe("Reveal Logic (Owner & Automatic Christmas Eve Timestamp)", function () {
    it("serves extensionless pre-reveal URI (baseURI + tokenId) before reveal and blocks non-owner early reveal", async function () {
      const { contract, alice } = await deployFixture();
      await contract.connect(alice).mintPiece({ value: BASE_PRICE });

      expect(await contract.isRevealed()).to.equal(false);
      expect(await contract.tokenURI(1n)).to.equal(`${PRE_REVEAL_URI}1`);

      await expect(contract.connect(alice).revealTree()).to.be.revertedWithCustomError(
        contract,
        "RevealNotAvailableYet"
      );
    });

    it("allows the owner to trigger revealTree() early and blocks duplicate reveals", async function () {
      const { contract, owner, alice } = await deployFixture();
      await contract.connect(alice).mintPiece({ value: BASE_PRICE });

      await expect(contract.connect(owner).revealTree()).to.emit(contract, "TreeRevealed");

      expect(await contract.revealed()).to.equal(true);
      expect(await contract.isRevealed()).to.equal(true);
      expect(await contract.tokenURI(1n)).to.equal(`${REVEALED_FOLDER_URI}1`);

      await expect(contract.connect(owner).revealTree()).to.be.revertedWithCustomError(
        contract,
        "AlreadyRevealed"
      );
    });

    it("supports single unified reveal.json URI when revealedBaseURI does not end with /", async function () {
      const { contract, owner, alice } = await deployFixture(REVEALED_SINGLE_URI);
      await contract.connect(alice).mintPiece({ value: BASE_PRICE });
      await contract.connect(owner).revealTree();

      expect(await contract.tokenURI(1n)).to.equal(REVEALED_SINGLE_URI);
    });

    it("automatically activates reveal at timestamp 1798131600 (24 Dec 2026 18:00 UTC) and allows anyone to finalize", async function () {
      const { contract, alice, bob } = await deployFixture();
      await contract.connect(alice).mintPiece({ value: BASE_PRICE });

      expect(await contract.isRevealed()).to.equal(false);

      // Advance Hardhat chain time to exact Christmas Eve 2026 18:00 UTC
      await time.increaseTo(REVEAL_TIMESTAMP);

      // Even before calling revealTree(), isRevealed() & tokenURI() automatically switch!
      expect(await contract.isRevealed()).to.equal(true);
      expect(await contract.tokenURI(1n)).to.equal(`${REVEALED_FOLDER_URI}1`);

      // Any community member (bob) can also emit the official TreeRevealed event now
      await expect(contract.connect(bob).revealTree()).to.emit(contract, "TreeRevealed");
      expect(await contract.revealed()).to.equal(true);
    });
  });

  describe("Owner Withdrawals", function () {
    it("restricts withdraw() strictly to owner and transfers 100% of contract balance", async function () {
      const { contract, owner, alice } = await deployFixture();

      await expect(contract.connect(owner).withdraw()).to.be.revertedWithCustomError(
        contract,
        "NothingToWithdraw"
      );

      await contract.connect(alice).mintPiece({ value: BASE_PRICE });
      const secondPrice = await contract.getCurrentPrice();
      await contract.connect(alice).mintPiece({ value: secondPrice });

      await expect(contract.connect(alice).withdraw()).to.be.revertedWithCustomError(
        contract,
        "OwnableUnauthorizedAccount"
      );

      const expectedBalance = BASE_PRICE + secondPrice;
      const ownerBalBefore = await ethers.provider.getBalance(owner.address);

      const tx = await contract.connect(owner).withdraw();
      const receipt = await tx.wait();
      const gasCost = receipt.gasUsed * receipt.gasPrice;

      await expect(tx).to.emit(contract, "FundsWithdrawn").withArgs(owner.address, expectedBalance);

      const ownerBalAfter = await ethers.provider.getBalance(owner.address);
      expect(ownerBalAfter - ownerBalBefore + gasCost).to.equal(expectedBalance);
      expect(await ethers.provider.getBalance(await contract.getAddress())).to.equal(0n);
    });
  });
});
