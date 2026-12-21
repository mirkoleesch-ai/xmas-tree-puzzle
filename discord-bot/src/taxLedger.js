#!/usr/bin/env node
/**
 * XMAS26 German Tax & GoBD-Ready Sales Ledger Exporter (.xlsx + DATEV/WISO .csv)
 *
 * Reads verified on-chain Base Mainnet events:
 *   1) XmasTreePuzzle.PieceMinted       -> Primary NFT sales (distinguishes Customer Sales vs. Own Test Mints)
 *   2) XmasTreePuzzle.FundsWithdrawn    -> Payouts from contract to Owner wallet (0x811B...833b)
 *   3) XmasTreeBonus.BonusAirdropped    -> Free bonus airdrops + exact on-chain gas fees (operating expenses)
 *
 * Fetches historical daily ETH/EUR spot rates from Coinbase (cached per YYYY-MM-DD date),
 * persists an append-safe JSON ledger, writes a semicolon UTF-8-BOM CSV backup, and generates
 * a formatted 4-tab Excel workbook (`XMAS26_Steuer_Verkaufsjournal_DE.xlsx`) with live formulas.
 */

const fs = require("fs");
const path = require("path");
const { ethers } = require("ethers");
const ExcelJS = require("exceljs");
const { getPieceTraits } = require("../../generator/traits");
const { getBonusInfoForTreePiece } = require("./bonusAirdropper");

const TREE_CONTRACT_ADDRESS = "0x9956a21bdCD9A7EEa1bab89d81D14aaE65D3Cb72";
const BONUS_CONTRACT_ADDRESS = "0x629A6F458BB83119961a47b0a1A454fEe81F577b";
const OWNER_WALLET = "0x811B8434b8365b48373a4620C1b9C8436Ea9833b";
const OWN_BOT_WALLETS = new Set([
  "0x811b8434b8365b48373a4620c1b9c8436ea9833b", // Owner wallet
  "0x9b448d5f8c94f312e98944f9580134a017f3300f", // Operational bot/deployer wallet (start test mints #1-#3)
]);

// Base Mainnet block right before XmasTreePuzzle deployment on 2026-12-07
const DEPLOY_START_BLOCK = 67408000;
const RPC_URL_DEFAULT = "https://base-rpc.publicnode.com";
const BLOCK_CHUNK_SIZE = 9000;

const TREE_EVENTS_ABI = [
  "event PieceMinted(address indexed minter, uint256 indexed tokenId, uint256 pricePaid, uint256 newTotalSupply)",
  "event FundsWithdrawn(address indexed recipient, uint256 amount)",
  "function totalSupply() view returns (uint256)",
];

const BONUS_EVENTS_ABI = [
  "event BonusAirdropped(address indexed recipient, uint256 indexed bonusTokenId, uint256 indexed linkedTreePieceId)",
];

function formatBerlinDateTime(unixSec) {
  const d = new Date(unixSec * 1000);
  return new Intl.DateTimeFormat("de-DE", {
    timeZone: "Europe/Berlin",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(d);
}

function formatUtcIso(unixSec) {
  return new Date(unixSec * 1000).toISOString().replace("T", " ").replace(".000Z", " UTC");
}

function getBerlinYearMonth(unixSec) {
  const d = new Date(unixSec * 1000);
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Berlin",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(d);
  const y = parts.find((p) => p.type === "year")?.value || "2026";
  const m = parts.find((p) => p.type === "month")?.value || "12";
  const day = parts.find((p) => p.type === "day")?.value || "01";
  return { year: Number(y), monthKey: `${y}-${m}`, dateIso: `${y}-${m}-${day}` };
}

function loadLedger(ledgerPath) {
  if (fs.existsSync(ledgerPath)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(ledgerPath, "utf8"));
      return {
        lastSyncedBlock: Number(parsed.lastSyncedBlock) || DEPLOY_START_BLOCK - 1,
        ethEurRates: parsed.ethEurRates || {},
        mints: Array.isArray(parsed.mints) ? parsed.mints : [],
        withdrawals: Array.isArray(parsed.withdrawals) ? parsed.withdrawals : [],
        bonusAirdrops: Array.isArray(parsed.bonusAirdrops) ? parsed.bonusAirdrops : [],
        updatedAt: parsed.updatedAt || null,
      };
    } catch (_) {}
  }
  return {
    lastSyncedBlock: DEPLOY_START_BLOCK - 1,
    ethEurRates: {},
    mints: [],
    withdrawals: [],
    bonusAirdrops: [],
    updatedAt: null,
  };
}

function saveLedger(ledgerPath, ledger) {
  fs.mkdirSync(path.dirname(ledgerPath), { recursive: true });
  const tmp = `${ledgerPath}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(ledger, null, 2), "utf8");
  fs.renameSync(tmp, ledgerPath);
}

async function getEthEurRateForDate(dateIso, rateCache) {
  if (rateCache[dateIso] && Number(rateCache[dateIso].rate) > 0) {
    return rateCache[dateIso];
  }
  // 1. Primary: Coinbase Official EUR Spot Price for exact date
  try {
    const res = await fetch(`https://api.coinbase.com/v2/prices/ETH-EUR/spot?date=${encodeURIComponent(dateIso)}`, {
      headers: { "User-Agent": "xmas26-tax-ledger/1.0" },
    });
    if (res.ok) {
      const data = await res.json();
      const amount = Number(data?.data?.amount);
      if (Number.isFinite(amount) && amount > 100) {
        const entry = { rate: Number(amount.toFixed(2)), source: `Coinbase ETH-EUR Spot (${dateIso})` };
        rateCache[dateIso] = entry;
        return entry;
      }
    }
  } catch (_) {}

  // 2. Fallback: Current Coinbase Spot EUR
  try {
    const res = await fetch("https://api.coinbase.com/v2/prices/ETH-EUR/spot", {
      headers: { "User-Agent": "xmas26-tax-ledger/1.0" },
    });
    if (res.ok) {
      const data = await res.json();
      const amount = Number(data?.data?.amount);
      if (Number.isFinite(amount) && amount > 100) {
        const entry = { rate: Number(amount.toFixed(2)), source: "Coinbase ETH-EUR Spot (Live-Fallback)" };
        rateCache[dateIso] = entry;
        return entry;
      }
    }
  } catch (_) {}

  return { rate: 1340.0, source: "Fallback-Schätzkurs (bitte prüfen)" };
}

async function syncLedgerFromChain({
  rpcUrl = process.env.RPC_URL || RPC_URL_DEFAULT,
  ledgerPath,
  logger = console,
}) {
  const ledger = loadLedger(ledgerPath);
  const provider = new ethers.JsonRpcProvider(rpcUrl, 8453, { staticNetwork: true });
  const treeContract = new ethers.Contract(TREE_CONTRACT_ADDRESS, TREE_EVENTS_ABI, provider);
  const bonusContract = new ethers.Contract(BONUS_CONTRACT_ADDRESS, BONUS_EVENTS_ABI, provider);

  const latestBlock = await provider.getBlockNumber();
  const contractBalanceWei = await provider.getBalance(TREE_CONTRACT_ADDRESS);
  const contractBalanceEth = Number(ethers.formatEther(contractBalanceWei));
  const currentRateInfo = await getEthEurRateForDate(
    getBerlinYearMonth(Math.floor(Date.now() / 1000)).dateIso,
    ledger.ethEurRates
  );

  const fromBlock = Math.max(DEPLOY_START_BLOCK, ledger.lastSyncedBlock + 1);
  const mintSeen = new Set(ledger.mints.map((m) => `${m.txHash}:${m.tokenId}`));
  const wdSeen = new Set(ledger.withdrawals.map((w) => `${w.txHash}:${w.logIndex ?? 0}`));
  const bonusSeen = new Set(ledger.bonusAirdrops.map((b) => `${b.txHash}:${b.bonusTokenId}`));
  const blockTsCache = new Map();

  async function getBlockTimestamp(blockNumber) {
    if (blockTsCache.has(blockNumber)) return blockTsCache.get(blockNumber);
    const blk = await provider.getBlock(blockNumber);
    const ts = Number(blk?.timestamp || Math.floor(Date.now() / 1000));
    blockTsCache.set(blockNumber, ts);
    return ts;
  }

  let newMints = 0;
  let newWithdrawals = 0;
  let newBonuses = 0;

  if (fromBlock <= latestBlock) {
    for (let start = fromBlock; start <= latestBlock; start += BLOCK_CHUNK_SIZE) {
      const end = Math.min(latestBlock, start + BLOCK_CHUNK_SIZE - 1);
      const [mintLogs, wdLogs, bonusLogs] = await Promise.all([
        treeContract.queryFilter(treeContract.filters.PieceMinted(), start, end),
        treeContract.queryFilter(treeContract.filters.FundsWithdrawn(), start, end),
        bonusContract.queryFilter(bonusContract.filters.BonusAirdropped(), start, end),
      ]);

      for (const ev of mintLogs) {
        const minter = ev.args[0];
        const tokenId = Number(ev.args[1]);
        const priceWei = ev.args[2];
        const key = `${ev.transactionHash}:${tokenId}`;
        if (mintSeen.has(key)) continue;

        const ts = await getBlockTimestamp(ev.blockNumber);
        const { year, monthKey, dateIso } = getBerlinYearMonth(ts);
        const rateObj = await getEthEurRateForDate(dateIso, ledger.ethEurRates);
        const priceEth = Number(ethers.formatEther(priceWei));
        const traits = getPieceTraits(tokenId);
        const bonusInfo = getBonusInfoForTreePiece(tokenId);
        const isOwnTest = OWN_BOT_WALLETS.has(minter.toLowerCase());

        ledger.mints.push({
          tokenId,
          timestampSec: ts,
          dateBerlin: formatBerlinDateTime(ts),
          dateUtc: formatUtcIso(ts),
          taxYear: year,
          monthKey,
          dateIso,
          nftName: `Weihnachts-Puzzleteil #${tokenId} (${traits.rarity} ${traits.shape.labelDe})`,
          txType: isOwnTest ? "Eigen-Mint / Test (eigene Wallet)" : "Fremdverkauf (Kunde)",
          isCustomerSale: !isOwnTest,
          buyerWallet: minter,
          priceEth,
          ethEurRate: rateObj.rate,
          rateSource: rateObj.source,
          revenueEur: Number((priceEth * rateObj.rate).toFixed(4)),
          bonusLabel: bonusInfo ? bonusInfo.name : "Keiner",
          blockNumber: ev.blockNumber,
          txHash: ev.transactionHash,
          basescanUrl: `https://basescan.org/tx/${ev.transactionHash}`,
        });
        mintSeen.add(key);
        newMints += 1;
      }

      for (const ev of wdLogs) {
        const recipient = ev.args[0];
        const amountWei = ev.args[1];
        const key = `${ev.transactionHash}:${ev.index ?? 0}`;
        if (wdSeen.has(key)) continue;

        const ts = await getBlockTimestamp(ev.blockNumber);
        const { year, monthKey, dateIso } = getBerlinYearMonth(ts);
        const rateObj = await getEthEurRateForDate(dateIso, ledger.ethEurRates);
        const amountEth = Number(ethers.formatEther(amountWei));

        ledger.withdrawals.push({
          timestampSec: ts,
          dateBerlin: formatBerlinDateTime(ts),
          dateUtc: formatUtcIso(ts),
          taxYear: year,
          monthKey,
          category: "Auszahlung (Contract -> Owner-Wallet)",
          recipient,
          amountEth,
          ethEurRate: rateObj.rate,
          rateSource: rateObj.source,
          amountEur: Number((amountEth * rateObj.rate).toFixed(4)),
          blockNumber: ev.blockNumber,
          txHash: ev.transactionHash,
          logIndex: ev.index ?? 0,
          basescanUrl: `https://basescan.org/tx/${ev.transactionHash}`,
        });
        wdSeen.add(key);
        newWithdrawals += 1;
      }

      for (const ev of bonusLogs) {
        const recipient = ev.args[0];
        const bonusTokenId = Number(ev.args[1]);
        const linkedTreePieceId = Number(ev.args[2]);
        const key = `${ev.transactionHash}:${bonusTokenId}`;
        if (bonusSeen.has(key)) continue;

        const ts = await getBlockTimestamp(ev.blockNumber);
        const { year, monthKey, dateIso } = getBerlinYearMonth(ts);
        const rateObj = await getEthEurRateForDate(dateIso, ledger.ethEurRates);

        let gasCostEth = 0;
        try {
          const receipt = await provider.getTransactionReceipt(ev.transactionHash);
          if (receipt && receipt.gasUsed != null) {
            const effPrice = receipt.gasPrice ?? receipt.effectiveGasPrice ?? 0n;
            gasCostEth = Number(ethers.formatEther(receipt.gasUsed * effPrice));
          }
        } catch (_) {}

        const bonusInfo = getBonusInfoForTreePiece(linkedTreePieceId);
        ledger.bonusAirdrops.push({
          bonusTokenId,
          linkedTreePieceId,
          bonusName: bonusInfo ? bonusInfo.name : `Bonus #${bonusTokenId}`,
          timestampSec: ts,
          dateBerlin: formatBerlinDateTime(ts),
          dateUtc: formatUtcIso(ts),
          taxYear: year,
          monthKey,
          category: "Betriebsausgabe (Gas für Bonus-Airdrop)",
          recipient,
          gasCostEth,
          ethEurRate: rateObj.rate,
          rateSource: rateObj.source,
          gasCostEur: Number((gasCostEth * rateObj.rate).toFixed(6)),
          blockNumber: ev.blockNumber,
          txHash: ev.transactionHash,
          basescanUrl: `https://basescan.org/tx/${ev.transactionHash}`,
        });
        bonusSeen.add(key);
        newBonuses += 1;
      }
    }
  }

  ledger.mints.sort((a, b) => a.tokenId - b.tokenId);
  ledger.withdrawals.sort((a, b) => a.timestampSec - b.timestampSec);
  ledger.bonusAirdrops.sort((a, b) => a.bonusTokenId - b.bonusTokenId);
  ledger.lastSyncedBlock = latestBlock;
  ledger.contractBalanceEth = contractBalanceEth;
  ledger.latestEthEurRate = currentRateInfo.rate;
  ledger.updatedAt = new Date().toISOString();

  saveLedger(ledgerPath, ledger);
  logger.log(
    `[TaxLedger] Synced up to block ${latestBlock} | Mints=${ledger.mints.length} (+${newMints}), Withdrawals=${ledger.withdrawals.length} (+${newWithdrawals}), BonusAirdrops=${ledger.bonusAirdrops.length} (+${newBonuses})`
  );
  return { ledger, newMints, newWithdrawals, newBonuses };
}

function csvEscape(val) {
  const s = String(val ?? "");
  if (s.includes(";") || s.includes('"') || s.includes("\n")) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function formatDeNum(val, decimals = 2) {
  return Number(val || 0).toFixed(decimals).replace(".", ",");
}

function writeGermanCsv(csvPath, ledger) {
  fs.mkdirSync(path.dirname(csvPath), { recursive: true });
  const headers = [
    "Beleg-Nr.",
    "Datum_MEZ_MESZ",
    "Datum_UTC",
    "Steuerjahr",
    "Monat",
    "Token_ID",
    "NFT_Bezeichnung",
    "Transaktionstyp",
    "Kaeufer_Wallet",
    "Preis_ETH",
    "ETH_EUR_Kurs",
    "Kursquelle",
    "Erloes_Brutto_EUR",
    "Bonus_NFT_Airdrop",
    "Blockchain",
    "Blocknummer",
    "TX_Hash",
    "BaseScan_Beleg_URL",
  ];
  const lines = [headers.join(";")];
  ledger.mints.forEach((m, idx) => {
    const beleg = `XMAS26-${String(idx + 1).padStart(4, "0")}`;
    lines.push(
      [
        beleg,
        m.dateBerlin,
        m.dateUtc,
        m.taxYear,
        m.monthKey,
        m.tokenId,
        m.nftName,
        m.txType,
        m.buyerWallet,
        formatDeNum(m.priceEth, 5),
        formatDeNum(m.ethEurRate, 2),
        m.rateSource,
        formatDeNum(m.priceEth * m.ethEurRate, 2),
        m.bonusLabel,
        "Base Mainnet (Chain 8453)",
        m.blockNumber,
        m.txHash,
        m.basescanUrl,
      ]
        .map(csvEscape)
        .join(";")
    );
  });
  // UTF-8 BOM so German Excel & WISO Steuer display Umlauts & Euro signs cleanly
  const tmp = `${csvPath}.tmp`;
  fs.writeFileSync(tmp, "\uFEFF" + lines.join("\r\n") + "\r\n", "utf8");
  fs.renameSync(tmp, csvPath);
}

async function writeGermanTaxWorkbook(xlsxPath, ledger) {
  fs.mkdirSync(path.dirname(xlsxPath), { recursive: true });
  const wb = new ExcelJS.Workbook();
  wb.creator = "XMAS26 Base Tax Exporter";
  wb.created = new Date();
  wb.modified = new Date();

  const HEADER_FILL = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0F172A" } };
  const HEADER_FONT = { name: "Calibri", size: 11, bold: true, color: { argb: "FFFFFFFF" } };
  const SECTION_FILL = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE2E8F0" } };
  const CUSTOMER_FILL = { type: "pattern", pattern: "solid", fgColor: { argb: "FFECFDF5" } };
  const TEST_FILL = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFEF3C7" } };
  const TOTAL_FILL = { type: "pattern", pattern: "solid", fgColor: { argb: "FFDBEAFE" } };
  const BORDER_THIN = {
    top: { style: "thin", color: { argb: "FFCBD5E1" } },
    left: { style: "thin", color: { argb: "FFCBD5E1" } },
    bottom: { style: "thin", color: { argb: "FFCBD5E1" } },
    right: { style: "thin", color: { argb: "FFCBD5E1" } },
  };

  // ===========================================================================
  // TAB 2 FIRST (data rows), then TAB 3, TAB 4, and TAB 1 Summary referencing them
  // ===========================================================================
  const wsSummary = wb.addWorksheet("1_Steuer_Uebersicht", {
    views: [{ state: "frozen", ySplit: 3 }],
  });
  const wsMints = wb.addWorksheet("2_Verkaufsjournal_Mints", {
    views: [{ state: "frozen", ySplit: 1 }],
  });
  const wsOps = wb.addWorksheet("3_Auszahlungen_und_Gas", {
    views: [{ state: "frozen", ySplit: 1 }],
  });
  const wsMonthly = wb.addWorksheet("4_Monatsauswertung", {
    views: [{ state: "frozen", ySplit: 1 }],
  });

  // --- TAB 2: Verkaufsjournal (Mints) ---
  wsMints.columns = [
    { header: "Beleg-Nr.", key: "beleg", width: 15 },
    { header: "Datum & Uhrzeit (MEZ/MESZ)", key: "dateBerlin", width: 22 },
    { header: "Datum & Uhrzeit (UTC)", key: "dateUtc", width: 23 },
    { header: "Steuerjahr", key: "taxYear", width: 11 },
    { header: "Monat", key: "monthKey", width: 11 },
    { header: "Token-ID", key: "tokenId", width: 10 },
    { header: "NFT-Bezeichnung & Seltenheit", key: "nftName", width: 38 },
    { header: "Transaktionstyp", key: "txType", width: 32 },
    { header: "Käufer-Wallet (Base)", key: "buyerWallet", width: 45 },
    { header: "Preis (ETH)", key: "priceEth", width: 14 },
    { header: "ETH/EUR-Kurs", key: "ethEurRate", width: 15 },
    { header: "Kursquelle", key: "rateSource", width: 32 },
    { header: "Erlös Brutto (EUR)", key: "revenueEur", width: 18 },
    { header: "Bonus-NFT Airdrop", key: "bonusLabel", width: 28 },
    { header: "Blockchain", key: "chain", width: 24 },
    { header: "Blocknummer", key: "blockNumber", width: 14 },
    { header: "Transaktions-Hash (TX)", key: "txHash", width: 68 },
    { header: "BaseScan-Beleg", key: "basescanUrl", width: 20 },
  ];

  wsMints.getRow(1).eachCell((cell) => {
    cell.fill = HEADER_FILL;
    cell.font = HEADER_FONT;
    cell.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
    cell.border = BORDER_THIN;
  });
  wsMints.getRow(1).height = 28;
  wsMints.autoFilter = "A1:R1";

  ledger.mints.forEach((m, idx) => {
    const rowNum = idx + 2;
    const beleg = `XMAS26-${String(idx + 1).padStart(4, "0")}`;
    const row = wsMints.addRow({
      beleg,
      dateBerlin: m.dateBerlin,
      dateUtc: m.dateUtc,
      taxYear: m.taxYear,
      monthKey: m.monthKey,
      tokenId: m.tokenId,
      nftName: m.nftName,
      txType: m.txType,
      buyerWallet: m.buyerWallet,
      priceEth: Number(m.priceEth),
      ethEurRate: Number(m.ethEurRate),
      rateSource: m.rateSource,
      revenueEur: { formula: `ROUND(J${rowNum}*K${rowNum},2)`, result: Number((m.priceEth * m.ethEurRate).toFixed(2)) },
      bonusLabel: m.bonusLabel,
      chain: "Base Mainnet (Chain 8453)",
      blockNumber: m.blockNumber,
      txHash: m.txHash,
      basescanUrl: { text: "BaseScan öffnen ↗", hyperlink: m.basescanUrl },
    });

    row.getCell("priceEth").numFmt = "0.00000 \"ETH\"";
    row.getCell("ethEurRate").numFmt = "#,##0.00 \"€\"";
    row.getCell("revenueEur").numFmt = "#,##0.00 \"€\"";
    row.getCell("basescanUrl").font = { color: { argb: "FF0284C7" }, underline: true };

    const rowFill = m.isCustomerSale ? CUSTOMER_FILL : TEST_FILL;
    row.eachCell((cell) => {
      cell.border = BORDER_THIN;
      cell.fill = rowFill;
    });
  });

  const mintLastRow = Math.max(2, ledger.mints.length + 1);
  if (ledger.mints.length > 0) {
    const sumRow = wsMints.addRow({
      beleg: "SUMME GESAMT",
      nftName: `${ledger.mints.length} Transaktionen (Fremd + Eigen-Test)`,
      priceEth: { formula: `SUM(J2:J${mintLastRow})` },
      revenueEur: { formula: `SUM(M2:M${mintLastRow})` },
    });
    sumRow.getCell("priceEth").numFmt = "0.00000 \"ETH\"";
    sumRow.getCell("revenueEur").numFmt = "#,##0.00 \"€\"";
    sumRow.eachCell((cell) => {
      cell.fill = TOTAL_FILL;
      cell.font = { bold: true };
      cell.border = BORDER_THIN;
    });
  }

  // --- TAB 3: Auszahlungen & Gas-Kosten ---
  wsOps.columns = [
    { header: "Beleg-Nr.", key: "beleg", width: 15 },
    { header: "Datum & Uhrzeit (MEZ/MESZ)", key: "dateBerlin", width: 22 },
    { header: "Steuerjahr", key: "taxYear", width: 11 },
    { header: "Monat", key: "monthKey", width: 11 },
    { header: "Kategorie", key: "category", width: 38 },
    { header: "Empfänger / Beschreibung", key: "desc", width: 46 },
    { header: "Betrag (ETH)", key: "eth", width: 15 },
    { header: "ETH/EUR-Kurs", key: "rate", width: 15 },
    { header: "Betrag (EUR)", key: "eur", width: 16 },
    { header: "Blocknummer", key: "block", width: 14 },
    { header: "Transaktions-Hash (TX)", key: "txHash", width: 68 },
    { header: "BaseScan-Beleg", key: "link", width: 20 },
  ];

  wsOps.getRow(1).eachCell((cell) => {
    cell.fill = HEADER_FILL;
    cell.font = HEADER_FONT;
    cell.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
    cell.border = BORDER_THIN;
  });
  wsOps.getRow(1).height = 28;
  wsOps.autoFilter = "A1:L1";

  const combinedOps = [
    ...ledger.withdrawals.map((w) => ({
      ts: w.timestampSec,
      dateBerlin: w.dateBerlin,
      taxYear: w.taxYear,
      monthKey: w.monthKey,
      category: w.category,
      desc: `withdraw() -> ${w.recipient}`,
      eth: Number(w.amountEth),
      rate: Number(w.ethEurRate),
      block: w.blockNumber,
      txHash: w.txHash,
      url: w.basescanUrl,
      prefix: "AUSZ",
    })),
    ...ledger.bonusAirdrops.map((b) => ({
      ts: b.timestampSec,
      dateBerlin: b.dateBerlin,
      taxYear: b.taxYear,
      monthKey: b.monthKey,
      category: b.category,
      desc: `${b.bonusName} (Baum #${b.linkedTreePieceId}) -> ${b.recipient}`,
      eth: Number(b.gasCostEth),
      rate: Number(b.ethEurRate),
      block: b.blockNumber,
      txHash: b.txHash,
      url: b.basescanUrl,
      prefix: "GAS",
    })),
  ].sort((a, b) => a.ts - b.ts);

  combinedOps.forEach((op, idx) => {
    const rNum = idx + 2;
    const row = wsOps.addRow({
      beleg: `${op.prefix}-${String(idx + 1).padStart(4, "0")}`,
      dateBerlin: op.dateBerlin,
      taxYear: op.taxYear,
      monthKey: op.monthKey,
      category: op.category,
      desc: op.desc,
      eth: op.eth,
      rate: op.rate,
      eur: { formula: `ROUND(G${rNum}*H${rNum},4)`, result: Number((op.eth * op.rate).toFixed(4)) },
      block: op.block,
      txHash: op.txHash,
      link: { text: "BaseScan öffnen ↗", hyperlink: op.url },
    });
    row.getCell("eth").numFmt = "0.000000 \"ETH\"";
    row.getCell("rate").numFmt = "#,##0.00 \"€\"";
    row.getCell("eur").numFmt = "#,##0.00 \"€\"";
    row.getCell("link").font = { color: { argb: "FF0284C7" }, underline: true };
    row.eachCell((cell) => {
      cell.border = BORDER_THIN;
    });
  });

  const opsLastRow = Math.max(2, combinedOps.length + 1);

  // --- TAB 4: Monatsauswertung (UStVA / EÜR / WISO Steuer) ---
  wsMonthly.columns = [
    { header: "Monat (YYYY-MM)", key: "month", width: 18 },
    { header: "Anzahl Fremdverkäufe", key: "custCount", width: 22 },
    { header: "Umsatz Fremdverkäufe (ETH)", key: "custEth", width: 26 },
    { header: "Erlös Fremdverkäufe (EUR)", key: "custEur", width: 26 },
    { header: "Anzahl Eigen-Tests", key: "testCount", width: 20 },
    { header: "Gas-Ausgaben Airdrops (EUR)", key: "gasEur", width: 26 },
    { header: "Auszahlungen withdraw() (EUR)", key: "wdEur", width: 28 },
  ];

  wsMonthly.getRow(1).eachCell((cell) => {
    cell.fill = HEADER_FILL;
    cell.font = HEADER_FONT;
    cell.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
    cell.border = BORDER_THIN;
  });
  wsMonthly.getRow(1).height = 28;

  const monthSet = new Set(["2026-12"]);
  ledger.mints.forEach((m) => monthSet.add(m.monthKey));
  combinedOps.forEach((o) => monthSet.add(o.monthKey));
  const sortedMonths = Array.from(monthSet).sort();

  sortedMonths.forEach((monthKey, idx) => {
    const r = idx + 2;
    const row = wsMonthly.addRow({
      month: monthKey,
      custCount: {
        formula: `COUNTIFS('2_Verkaufsjournal_Mints'!$E$2:$E$${mintLastRow},A${r},'2_Verkaufsjournal_Mints'!$H$2:$H$${mintLastRow},"Fremdverkauf (Kunde)")`,
      },
      custEth: {
        formula: `SUMIFS('2_Verkaufsjournal_Mints'!$J$2:$J$${mintLastRow},'2_Verkaufsjournal_Mints'!$E$2:$E$${mintLastRow},A${r},'2_Verkaufsjournal_Mints'!$H$2:$H$${mintLastRow},"Fremdverkauf (Kunde)")`,
      },
      custEur: {
        formula: `SUMIFS('2_Verkaufsjournal_Mints'!$M$2:$M$${mintLastRow},'2_Verkaufsjournal_Mints'!$E$2:$E$${mintLastRow},A${r},'2_Verkaufsjournal_Mints'!$H$2:$H$${mintLastRow},"Fremdverkauf (Kunde)")`,
      },
      testCount: {
        formula: `COUNTIFS('2_Verkaufsjournal_Mints'!$E$2:$E$${mintLastRow},A${r},'2_Verkaufsjournal_Mints'!$H$2:$H$${mintLastRow},"Eigen-Mint / Test (eigene Wallet)")`,
      },
      gasEur: {
        formula: `SUMIFS('3_Auszahlungen_und_Gas'!$I$2:$I$${opsLastRow},'3_Auszahlungen_und_Gas'!$D$2:$D$${opsLastRow},A${r},'3_Auszahlungen_und_Gas'!$E$2:$E$${opsLastRow},"Betriebsausgabe (Gas für Bonus-Airdrop)")`,
      },
      wdEur: {
        formula: `SUMIFS('3_Auszahlungen_und_Gas'!$I$2:$I$${opsLastRow},'3_Auszahlungen_und_Gas'!$D$2:$D$${opsLastRow},A${r},'3_Auszahlungen_und_Gas'!$E$2:$E$${opsLastRow},"Auszahlung (Contract -> Owner-Wallet)")`,
      },
    });
    row.getCell("custEth").numFmt = "0.00000 \"ETH\"";
    row.getCell("custEur").numFmt = "#,##0.00 \"€\"";
    row.getCell("gasEur").numFmt = "#,##0.00 \"€\"";
    row.getCell("wdEur").numFmt = "#,##0.00 \"€\"";
    row.eachCell((c) => (c.border = BORDER_THIN));
  });

  // --- TAB 1: Übersicht & Steuer-Summary ---
  wsSummary.columns = [
    { width: 42 },
    { width: 26 },
    { width: 26 },
    { width: 52 },
  ];

  wsSummary.mergeCells("A1:D1");
  wsSummary.getCell("A1").value = "🎄 XMAS26 — Steuer- & Verkaufsjournal (Deutschland / GoBD-Nachweis)";
  wsSummary.getCell("A1").font = { name: "Calibri", size: 15, bold: true, color: { argb: "FFFFFFFF" } };
  wsSummary.getCell("A1").fill = HEADER_FILL;
  wsSummary.getCell("A1").alignment = { vertical: "middle", horizontal: "left", indent: 1 };
  wsSummary.getRow(1).height = 34;

  wsSummary.mergeCells("A2:D2");
  wsSummary.getCell("A2").value = `Stand: ${formatBerlinDateTime(Math.floor(Date.now() / 1000))} (MEZ/MESZ) · Synchronisiert bis Base-Block #${ledger.lastSyncedBlock} · Live-ETH-Kurs: ${ledger.latestEthEurRate ?? 1340} €`;
  wsSummary.getCell("A2").font = { name: "Calibri", size: 10, italic: true, color: { argb: "FF334155" } };
  wsSummary.getRow(2).height = 20;

  const summaryRows = [
    ["KENNZAHLEN (LIVE PER EXCEL-FORMEL)", "ETH / Anzahl", "EUR (Belegkurs)", "Hinweis fürs Finanzamt / Steuerberater"],
    [
      "Steuerpflichtige Fremdverkäufe (Kunden)",
      { formula: `COUNTIF('2_Verkaufsjournal_Mints'!H2:H${mintLastRow},"Fremdverkauf (Kunde)")` },
      { formula: `SUMIF('2_Verkaufsjournal_Mints'!H2:H${mintLastRow},"Fremdverkauf (Kunde)",'2_Verkaufsjournal_Mints'!M2:M${mintLastRow})` },
      "Echte Kunden-Mints — maßgeblich für EÜR / Einkommensteuer & ggf. USt",
    ],
    [
      "Umsatz Fremdverkäufe in ETH",
      { formula: `SUMIF('2_Verkaufsjournal_Mints'!H2:H${mintLastRow},"Fremdverkauf (Kunde)",'2_Verkaufsjournal_Mints'!J2:J${mintLastRow})` },
      { formula: `SUMIF('2_Verkaufsjournal_Mints'!H2:H${mintLastRow},"Fremdverkauf (Kunde)",'2_Verkaufsjournal_Mints'!M2:M${mintLastRow})` },
      "Bewertet zum jeweiligen Coinbase ETH/EUR-Tageskurs am Verkaufsdatum",
    ],
    [
      "Eigen-Mints / Start-Tests (eigene Wallet)",
      { formula: `COUNTIF('2_Verkaufsjournal_Mints'!H2:H${mintLastRow},"Eigen-Mint / Test (eigene Wallet)")` },
      { formula: `SUMIF('2_Verkaufsjournal_Mints'!H2:H${mintLastRow},"Eigen-Mint / Test (eigene Wallet)",'2_Verkaufsjournal_Mints'!M2:M${mintLastRow})` },
      "Kein Fremdumsatz (Teile #1–#3 durch eigene Bot-Wallet 0x9b44…300F getestet)",
    ],
    [
      "Gesamter Contract-Umsatz (alle Mints)",
      { formula: `SUM('2_Verkaufsjournal_Mints'!J2:J${mintLastRow})` },
      { formula: `SUM('2_Verkaufsjournal_Mints'!M2:M${mintLastRow})` },
      "Vollständiger On-Chain-Abgleich mit Smart Contract 0x9956…Cb72",
    ],
    [
      "Abgehobene Auszahlungen (withdraw())",
      { formula: `SUMIF('3_Auszahlungen_und_Gas'!E2:E${opsLastRow},"Auszahlung (Contract -> Owner-Wallet)",'3_Auszahlungen_und_Gas'!G2:G${opsLastRow})` },
      { formula: `SUMIF('3_Auszahlungen_und_Gas'!E2:E${opsLastRow},"Auszahlung (Contract -> Owner-Wallet)",'3_Auszahlungen_und_Gas'!I2:I${opsLastRow})` },
      "Überweisungen vom Smart Contract direkt auf deine Owner-Wallet 0x811B…833b",
    ],
    [
      "Aktuelles Guthaben im Smart Contract",
      Number(ledger.contractBalanceEth || 0),
      { formula: `ROUND(B10*${Number(ledger.latestEthEurRate || 1340)},2)` },
      "Noch nicht per withdraw() abgehobenes ETH-Guthaben im Contract",
    ],
    [
      "Betriebsausgaben: Gas für Bonus-Airdrops",
      { formula: `SUMIF('3_Auszahlungen_und_Gas'!E2:E${opsLastRow},"Betriebsausgabe (Gas für Bonus-Airdrop)",'3_Auszahlungen_und_Gas'!G2:G${opsLastRow})` },
      { formula: `SUMIF('3_Auszahlungen_und_Gas'!E2:E${opsLastRow},"Betriebsausgabe (Gas für Bonus-Airdrop)",'3_Auszahlungen_und_Gas'!I2:I${opsLastRow})` },
      "Tatsächliche On-Chain-Gasgebühren für gratis Nikolaus- & Engel-Airdrops",
    ],
  ];

  wsSummary.addRow([]); // row 3 spacer
  summaryRows.forEach((vals, idx) => {
    const r = wsSummary.addRow(vals);
    if (idx === 0) {
      r.eachCell((c) => {
        c.fill = SECTION_FILL;
        c.font = { bold: true };
        c.border = BORDER_THIN;
      });
    } else {
      r.eachCell((c) => (c.border = BORDER_THIN));
      if (idx === 1 || idx === 2) r.getCell(1).font = { bold: true, color: { argb: "FF065F46" } };
      if (idx === 2 || idx === 4 || idx === 5 || idx === 6 || idx === 7) {
        r.getCell(2).numFmt = "0.00000 \"ETH\"";
      } else {
        r.getCell(2).numFmt = "#,##0 \"Stück\"";
      }
      r.getCell(3).numFmt = "#,##0.00 \"€\"";
    }
  });

  wsSummary.addRow([]);
  const metaHeader = wsSummary.addRow(["VERIFIZIERTE ON-CHAIN-STAMMDATEN", "Adresse / Wert", "", "Prüflink"]);
  metaHeader.eachCell((c) => {
    c.fill = SECTION_FILL;
    c.font = { bold: true };
    c.border = BORDER_THIN;
  });

  const metaEntries = [
    ["Projekt & Website", "XMAS26 — The Growing Christmas Tree", "", "https://xmas.baseguard402.xyz"],
    ["Blockchain / Netzwerk", "Base Mainnet (EVM Chain-ID 8453)", "", "https://basescan.org"],
    ["Smart Contract (Haupt-NFT XMAS26)", TREE_CONTRACT_ADDRESS, "", `https://base.blockscout.com/address/${TREE_CONTRACT_ADDRESS}`],
    ["Bonus-Contract (XMAS26B)", BONUS_CONTRACT_ADDRESS, "", `https://base.blockscout.com/address/${BONUS_CONTRACT_ADDRESS}`],
    ["Owner-Wallet (Empfänger withdraw())", OWNER_WALLET, "", `https://basescan.org/address/${OWNER_WALLET}`],
    ["Bot-Wallet (Deployer & Auto-Airdrop)", "0x9b448D5F8c94f312e98944F9580134A017F3300F", "", "https://basescan.org/address/0x9b448D5F8c94f312e98944F9580134A017F3300F"],
  ];
  metaEntries.forEach(([k, v, empty, link]) => {
    const r = wsSummary.addRow([k, v, empty, { text: link, hyperlink: link }]);
    r.getCell(4).font = { color: { argb: "FF0284C7" }, underline: true };
    r.eachCell((c) => (c.border = BORDER_THIN));
  });

  wsSummary.addRow([]);
  const notesHeader = wsSummary.addRow(["STEUER- & GOBD-HINWEISE (DEUTSCHLAND)", "", "", ""]);
  wsSummary.mergeCells(`A${notesHeader.number}:D${notesHeader.number}`);
  notesHeader.getCell(1).fill = SECTION_FILL;
  notesHeader.getCell(1).font = { bold: true };

  const taxNotes = [
    "1. Belegnachweis (GoBD): Jeder Verkauf enthält eine fortlaufende Beleg-Nr. (XMAS26-0001…), den exakten Block-Zeitstempel (MEZ/MESZ & UTC), Käufer-Wallet, TX-Hash und klickbaren BaseScan-Nachweis.",
    "2. Währungsumrechnung: Gemäß BMF-Schreiben zu virtuellen Währungen wird jeder ETH-Zufluss am Tag des Verkaufs mit dem nachprüfbaren Coinbase ETH/EUR-Tageskurs in Euro dokumentiert.",
    "3. Trennung Eigen-Tests vs. Kunden: Die ersten 3 Start-Mints (#1–#3) erfolgten durch deine eigene Bot-Wallet (0x9b44…300F) und sind klar als Eigen-Test getrennt, damit sie nicht versehentlich doppelt versteuert werden.",
    "4. Späterer Verkauf der ETH (§ 23 EStG): Der dokumentierte ETH/EUR-Kurs am Verkaufstag dient zugleich als Anschaffungskurs, falls du die erhaltenen ETH später in Euro umtauschst.",
    "5. Wichtiger Hinweis: Diese Aufstellung dient der lückenlosen Dokumentation für WISO Steuer / deinen Steuerberater (ersetzt keine individuelle Steuerberatung — z. B. zu § 19 UStG Kleinunternehmerregelung oder Gewerbeanmeldung).",
  ];
  taxNotes.forEach((txt) => {
    const r = wsSummary.addRow([txt]);
    wsSummary.mergeCells(`A${r.number}:D${r.number}`);
    r.getCell(1).alignment = { wrapText: true };
    r.height = 30;
  });

  const tmp = `${xlsxPath}.tmp.xlsx`;
  await wb.xlsx.writeFile(tmp);
  fs.renameSync(tmp, xlsxPath);
}

async function exportGermanTaxFiles({
  rpcUrl = process.env.RPC_URL || RPC_URL_DEFAULT,
  ledgerPath,
  xlsxPath,
  csvPath,
  logger = console,
}) {
  const { ledger, newMints, newWithdrawals, newBonuses } = await syncLedgerFromChain({
    rpcUrl,
    ledgerPath,
    logger,
  });
  await writeGermanTaxWorkbook(xlsxPath, ledger);
  if (csvPath) {
    writeGermanCsv(csvPath, ledger);
  }
  logger.log(`[TaxLedger] Exported XLSX -> ${xlsxPath}`);
  return { ledger, newMints, newWithdrawals, newBonuses, xlsxPath, csvPath };
}

if (require.main === module) {
  const desktopDir = process.env.TAX_OUTPUT_DIR || "/Users/mike/Desktop/XMAS26_Weihnachtsbaum_NFTs";
  const ledgerPath =
    process.env.TAX_LEDGER_PATH ||
    path.resolve(__dirname, "../data/xmas26_tax_ledger.json");
  const xlsxPath = path.join(desktopDir, "XMAS26_Steuer_Verkaufsjournal_DE.xlsx");
  const csvPath = path.join(desktopDir, "XMAS26_Steuer_Verkaufsjournal_DE.csv");

  exportGermanTaxFiles({ ledgerPath, xlsxPath, csvPath })
    .then(({ ledger }) => {
      console.log(
        `OK: ${ledger.mints.length} Mints, ${ledger.withdrawals.length} Auszahlungen, ${ledger.bonusAirdrops.length} Bonus-Airdrops exportiert.`
      );
    })
    .catch((err) => {
      console.error("[TaxLedger] Fatal:", err);
      process.exitCode = 1;
    });
}

module.exports = {
  syncLedgerFromChain,
  writeGermanTaxWorkbook,
  writeGermanCsv,
  exportGermanTaxFiles,
};
