/**
 * Lightweight persistent JSON state store for viral Discord mechanics:
 * - Multi-Server Battle leaderboard (/top-servers)
 * - Wallet -> Discord user & server links (/invite)
 * - Referral tracking (3 friends -> "Weihnachts-Elf" role)
 * - Cross-post milestone deduplication (10%, 25%, 50%, 75%, 90%, 100%)
 */

const fs = require("fs");
const path = require("path");

const STATE_FILE = path.resolve(__dirname, "../data/viral_state.json");

function defaultState() {
  return {
    walletLinks: {},      // walletLower -> { discordUserId, discordTag, guildId, guildName, referrerWallet }
    serverScores: {},     // guildId -> { guildName, mintedCount, tokenIds: [] }
    referrals: {},        // referrerWalletLower -> { discordUserId, count, mintedTokenIds: [], elfAwarded: false }
    postedMilestones: [], // e.g. [10, 25, 50]
  };
}

function loadState() {
  try {
    if (fs.existsSync(STATE_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(STATE_FILE, "utf8"));
      return { ...defaultState(), ...parsed };
    }
  } catch (err) {
    console.warn("[StateStore] Failed reading state, using defaults:", err.message || err);
  }
  return defaultState();
}

function saveState(state) {
  fs.mkdirSync(path.dirname(STATE_FILE), { recursive: true });
  fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2) + "\n", "utf8");
}

function linkWallet({ wallet, discordUserId, discordTag, guildId, guildName, referrerWallet = "" }) {
  const state = loadState();
  const key = wallet.toLowerCase();
  const prev = state.walletLinks[key] || {};
  state.walletLinks[key] = {
    discordUserId: discordUserId || prev.discordUserId || "",
    discordTag: discordTag || prev.discordTag || "",
    guildId: guildId || prev.guildId || "",
    guildName: guildName || prev.guildName || "",
    referrerWallet:
      referrerWallet && referrerWallet.toLowerCase() !== key
        ? referrerWallet.toLowerCase()
        : prev.referrerWallet || "",
  };
  if (guildId && !state.serverScores[guildId]) {
    state.serverScores[guildId] = { guildName: guildName || guildId, mintedCount: 0, tokenIds: [] };
  }
  if (!state.referrals[key]) {
    state.referrals[key] = {
      discordUserId: discordUserId || "",
      count: 0,
      mintedTokenIds: [],
      elfAwarded: false,
    };
  } else if (discordUserId) {
    state.referrals[key].discordUserId = discordUserId;
  }
  saveState(state);
  return state.walletLinks[key];
}

function recordMintAttribution({ minter, tokenId }) {
  const state = loadState();
  const key = (minter || "").toLowerCase();
  const link = state.walletLinks[key] || null;
  let serverName = "";
  let referralUnlock = null;

  if (link && link.guildId) {
    serverName = link.guildName || link.guildId;
    const entry = state.serverScores[link.guildId] || {
      guildName: serverName,
      mintedCount: 0,
      tokenIds: [],
    };
    if (!entry.tokenIds.includes(tokenId)) {
      entry.tokenIds.push(tokenId);
      entry.mintedCount = entry.tokenIds.length;
    }
    state.serverScores[link.guildId] = entry;
  }

  if (link && link.referrerWallet) {
    const refKey = link.referrerWallet;
    const ref = state.referrals[refKey] || {
      discordUserId: "",
      count: 0,
      mintedTokenIds: [],
      elfAwarded: false,
    };
    if (!ref.mintedTokenIds.includes(tokenId)) {
      ref.mintedTokenIds.push(tokenId);
      ref.count = ref.mintedTokenIds.length;
      if (ref.count >= 3 && !ref.elfAwarded) {
        ref.elfAwarded = true;
        referralUnlock = { referrerWallet: refKey, discordUserId: ref.discordUserId, count: ref.count };
      }
    }
    state.referrals[refKey] = ref;
  }

  saveState(state);
  return { link, serverName, referralUnlock };
}

function getTopServers(limit = 10) {
  const state = loadState();
  return Object.entries(state.serverScores)
    .map(([guildId, info]) => ({ guildId, ...info }))
    .sort((a, b) => b.mintedCount - a.mintedCount)
    .slice(0, limit);
}

function getReferralStats(wallet) {
  const state = loadState();
  const ref = state.referrals[(wallet || "").toLowerCase()];
  return ref || { count: 0, mintedTokenIds: [], elfAwarded: false };
}

function markMilestoneIfNew(pctInt) {
  const state = loadState();
  if (state.postedMilestones.includes(pctInt)) return false;
  state.postedMilestones.push(pctInt);
  saveState(state);
  return true;
}

module.exports = {
  linkWallet,
  recordMintAttribution,
  getTopServers,
  getReferralStats,
  markMilestoneIfNew,
};
