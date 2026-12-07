const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("XmasTreeBonus (XMAS26B)", function () {
  const BASE_URI = "ipfs://QmBonusMetaTest/";

  async function deployFixture() {
    const [owner, airdropper, buyer1, buyer2, stranger] = await ethers.getSigners();
    const Factory = await ethers.getContractFactory("XmasTreeBonus");
    const bonus = await Factory.deploy(BASE_URI, owner.address, airdropper.address);
    await bonus.waitForDeployment();
    return { bonus, owner, airdropper, buyer1, buyer2, stranger };
  }

  it("maps XMAS26 pieces #4..#13 to Neon-Nikolaus #1..#10 and #491..#500 to Cyber-Angel #11..#20", async function () {
    const { bonus } = await deployFixture();
    expect(await bonus.bonusIdForTreePiece(4)).to.equal(1n);
    expect(await bonus.bonusIdForTreePiece(13)).to.equal(10n);
    expect(await bonus.bonusIdForTreePiece(491)).to.equal(11n);
    expect(await bonus.bonusIdForTreePiece(500)).to.equal(20n);

    await expect(bonus.bonusIdForTreePiece(3)).to.be.revertedWithCustomError(bonus, "InvalidTreePieceForBonus");
    await expect(bonus.bonusIdForTreePiece(14)).to.be.revertedWithCustomError(bonus, "InvalidTreePieceForBonus");
    await expect(bonus.bonusIdForTreePiece(490)).to.be.revertedWithCustomError(bonus, "InvalidTreePieceForBonus");
  });

  it("allows owner & authorizedAirdropper to airdrop once per slot and blocks strangers/duplicates", async function () {
    const { bonus, owner, airdropper, buyer1, buyer2, stranger } = await deployFixture();

    await expect(bonus.connect(stranger).airdropForTreePiece(buyer1.address, 4))
      .to.be.revertedWithCustomError(bonus, "UnauthorizedAirdropper");

    await expect(bonus.connect(airdropper).airdropForTreePiece(buyer1.address, 4))
      .to.emit(bonus, "BonusAirdropped")
      .withArgs(buyer1.address, 1n, 4n);

    expect(await bonus.ownerOf(1n)).to.equal(buyer1.address);
    expect(await bonus.tokenURI(1n)).to.equal(`${BASE_URI}1`);

    await expect(bonus.connect(owner).airdropForTreePiece(buyer2.address, 4))
      .to.be.revertedWithCustomError(bonus, "BonusAlreadyAirdropped");

    await expect(bonus.connect(owner).airdropForTreePiece(buyer2.address, 500))
      .to.emit(bonus, "BonusAirdropped")
      .withArgs(buyer2.address, 20n, 500n);
    expect(await bonus.tokenURI(20n)).to.equal(`${BASE_URI}20`);

    // Owner can revoke airdropper anytime
    await bonus.connect(owner).setAuthorizedAirdropper(ethers.ZeroAddress);
    await expect(bonus.connect(airdropper).airdropForTreePiece(buyer1.address, 5))
      .to.be.revertedWithCustomError(bonus, "UnauthorizedAirdropper");
  });
});
