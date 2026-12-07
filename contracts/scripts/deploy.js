const fs = require("fs");
const path = require("path");
const hre = require("hardhat");

async function main() {
  const [deployer] = await hre.ethers.getSigners();
  const network = await hre.ethers.provider.getNetwork();

  const preRevealBaseURI =
    process.env.PRE_REVEAL_BASE_URI || "ipfs://REPLACE_WITH_PRE_REVEAL_CID/";
  const revealedBaseURI =
    process.env.REVEALED_BASE_URI || "ipfs://REPLACE_WITH_REVEALED_CID/";
  const ownerAddress = (process.env.OWNER_ADDRESS || deployer.address).trim();

  console.log("========================================================");
  console.log(" Deploying XmasTreePuzzle (XMAS26)");
  console.log("========================================================");
  console.log(`Network          : ${hre.network.name} (chainId ${network.chainId})`);
  console.log(`Deployer         : ${deployer.address}`);
  console.log(`Owner            : ${ownerAddress}`);
  console.log(`Pre-Reveal URI   : ${preRevealBaseURI}`);
  console.log(`Revealed URI     : ${revealedBaseURI}`);

  const balance = await hre.ethers.provider.getBalance(deployer.address);
  console.log(`Deployer Balance : ${hre.ethers.formatEther(balance)} ETH`);

  const Factory = await hre.ethers.getContractFactory("XmasTreePuzzle");
  const contract = await Factory.deploy(preRevealBaseURI, revealedBaseURI, ownerAddress);
  await contract.waitForDeployment();

  const deployedAddress = await contract.getAddress();
  const initialPrice = await contract.getCurrentPrice();

  console.log("--------------------------------------------------------");
  console.log(`Deployed Address : ${deployedAddress}`);
  console.log(`Initial Price    : ${hre.ethers.formatEther(initialPrice)} ETH`);
  console.log(`Max Supply       : ${await contract.MAX_SUPPLY()}`);
  console.log(`Reveal Timestamp : ${await contract.REVEAL_TIMESTAMP()} (2026-12-24T18:00:00Z)`);
  console.log("--------------------------------------------------------");

  // Export canonical ABI to contracts/abi/XmasTreePuzzle.json (shared by frontend & discord-bot)
  const artifact = await hre.artifacts.readArtifact("XmasTreePuzzle");
  const abiDir = path.resolve(__dirname, "../abi");
  fs.mkdirSync(abiDir, { recursive: true });
  const abiOutPath = path.join(abiDir, "XmasTreePuzzle.json");
  fs.writeFileSync(abiOutPath, JSON.stringify(artifact.abi, null, 2) + "\n", "utf8");
  console.log(`Synced ABI       : ${abiOutPath}`);

  // Automatic BaseScan verification when deploying on live Base networks with API key
  if ((hre.network.name === "baseSepolia" || hre.network.name === "base") && process.env.BASESCAN_API_KEY) {
    console.log("Waiting 5 confirmations before BaseScan verification...");
    const tx = contract.deploymentTransaction();
    if (tx) await tx.wait(5);
    try {
      await hre.run("verify:verify", {
        address: deployedAddress,
        constructorArguments: [preRevealBaseURI, revealedBaseURI, ownerAddress],
      });
      console.log("BaseScan verification succeeded!");
    } catch (err) {
      console.warn("BaseScan verification skipped/failed:", err.message || err);
    }
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
