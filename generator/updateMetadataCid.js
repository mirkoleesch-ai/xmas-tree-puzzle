#!/usr/bin/env node
/**
 * Updates all 500 extensionless OpenSea metadata files (`1` .. `500`) in milliseconds
 * after uploading the `images/` folder to Pinata IPFS — without re-rendering PNGs.
 * Also optionally generates `reveal/reveal.json` for the Dec 24 tree_final.png reveal!
 *
 * Usage:
 *   node generator/updateMetadataCid.js QmYourImagesFolderCid
 *   node generator/updateMetadataCid.js ipfs://QmYourImagesFolderCid/
 *   node generator/updateMetadataCid.js QmYourImagesFolderCid --reveal-image=ipfs://QmTreeFinalPngCid
 */

const fs = require("fs");
const path = require("path");
const { TOTAL_PIECES, getPieceTraits } = require("./traits");
const { buildMetadataJson } = require("./generateCollection");

function normalizeFolderIpfsUri(input) {
  const clean = (input || "").trim();
  if (!clean) {
    throw new Error("Bitte eine CID oder HTTPS-URL angeben, z. B.: node generator/updateMetadataCid.js QmXoyp...");
  }
  const withPrefix =
    clean.startsWith("ipfs://") || clean.startsWith("https://") || clean.startsWith("http://")
      ? clean
      : `ipfs://${clean}`;
  return withPrefix.endsWith("/") ? withPrefix : `${withPrefix}/`;
}

function normalizeFileIpfsUri(input) {
  const clean = (input || "").trim();
  if (!clean) return "ipfs://DEINE_TREE_FINAL_PNG_CID";
  return clean.startsWith("ipfs://") || clean.startsWith("https://") || clean.startsWith("http://")
    ? clean
    : `ipfs://${clean}`;
}

function updateAllMetadata(cidOrUri, options = {}) {
  const outputDir = options.outputDir || path.resolve(__dirname, "output");
  const baseImageUri = normalizeFolderIpfsUri(cidOrUri);
  const metadataDir = path.join(outputDir, "metadata");
  const revealDir = path.join(outputDir, "reveal");

  fs.mkdirSync(metadataDir, { recursive: true });
  fs.mkdirSync(revealDir, { recursive: true });

  // Clean any legacy `.json` files in metadata/ so Pinata folder upload contains ONLY `1`..`500`
  for (const entry of fs.readdirSync(metadataDir)) {
    if (entry.endsWith(".json")) {
      fs.unlinkSync(path.join(metadataDir, entry));
    }
  }

  for (let id = 1; id <= TOTAL_PIECES; id++) {
    const traits = getPieceTraits(id);
    const meta = buildMetadataJson(traits, baseImageUri);
    fs.writeFileSync(
      path.join(metadataDir, `${id}`),
      JSON.stringify(meta, null, 2) + "\n",
      "utf8"
    );
  }

  // Create/update single-file Heiligabend reveal.json
  const revealImageUri = normalizeFileIpfsUri(options.revealImage);
  const revealJson = {
    name: "The Growing Christmas Tree (XMAS26) — Heiligabend Reveal",
    description:
      "Das vollendete Community-Weihnachtsbaum-Kunstwerk aus allen 500 einzigartigen Neon-Puzzleteilen auf Base — enthüllt an Heiligabend 2026!",
    image: revealImageUri,
    external_url: process.env.MINT_WEBSITE_URL || "https://xmas-tree-puzzle.example.com",
    attributes: [
      { trait_type: "Event", value: "The Growing Christmas Tree 2026" },
      { trait_type: "Status", value: "Heiligabend Revealed" },
      { trait_type: "Blockchain", value: "Base" },
      { display_type: "number", trait_type: "Total Pieces", value: TOTAL_PIECES },
    ],
  };
  const revealJsonPath = path.join(revealDir, "reveal.json");
  fs.writeFileSync(revealJsonPath, JSON.stringify(revealJson, null, 2) + "\n", "utf8");

  return { count: TOTAL_PIECES, baseImageUri, metadataDir, revealJsonPath };
}

if (require.main === module) {
  const args = process.argv.slice(2);
  const positional = args.find((a) => !a.startsWith("--"));
  const revealArg = args.find((a) => a.startsWith("--reveal-image="));
  const revealImage = revealArg ? revealArg.split("=", 2)[1] : undefined;

  try {
    const res = updateAllMetadata(positional, { revealImage });
    console.log(`[Metadata] Updated ${res.count} extensionless files (1..500) -> ${res.metadataDir}`);
    console.log(`[Metadata] Sample image URI: ${res.baseImageUri}1.png`);
    console.log(`[Metadata] Reveal JSON ready: ${res.revealJsonPath}`);
  } catch (err) {
    console.error(`[Metadata] ${err.message}`);
    process.exitCode = 1;
  }
}

module.exports = { updateAllMetadata, normalizeFolderIpfsUri };
