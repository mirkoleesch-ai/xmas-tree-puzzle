const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const {
  computeBonusSlots,
  computeCountdown,
  buildDailyPromoContent,
  startDailyPromoScheduler,
} = require("../src/dailyPromo");

const REVEAL_TS = Math.floor(new Date("2026-12-24T18:00:00Z").getTime() / 1000);

function makeStats(overrides = {}) {
  return {
    mintedCount: 3,
    maxSupply: 500,
    remaining: 497,
    soldOut: false,
    currentPriceEth: "0.00065",
    nextPriceEth: "0.00070",
    priceStepEth: "0.00005",
    isRevealed: false,
    revealTimestamp: REVEAL_TS,
    ...overrides,
  };
}

test("computeBonusSlots accurately calculates Santa (#4-#13) and Angel (#491-#500) availability", () => {
  assert.deepEqual(computeBonusSlots(3), {
    santasClaimed: 0,
    santasRemaining: 10,
    angelsClaimed: 0,
    angelsRemaining: 10,
  });
  assert.deepEqual(computeBonusSlots(8), {
    santasClaimed: 5,
    santasRemaining: 5,
    angelsClaimed: 0,
    angelsRemaining: 10,
  });
  assert.deepEqual(computeBonusSlots(25), {
    santasClaimed: 10,
    santasRemaining: 0,
    angelsClaimed: 0,
    angelsRemaining: 10,
  });
  assert.deepEqual(computeBonusSlots(495), {
    santasClaimed: 10,
    santasRemaining: 0,
    angelsClaimed: 5,
    angelsRemaining: 5,
  });
});

test("buildDailyPromoContent keeps X main post link-free, Farcaster <= 320 chars, and gift post compliant", () => {
  const dates = [
    new Date("2026-12-08T17:00:00Z"), // standard (16 days left)
    new Date("2026-12-19T17:00:00Z"), // countdown week (5 days left)
    new Date("2026-12-24T06:00:00Z"), // final hours (12h left)
  ];

  for (const nowDate of dates) {
    for (const mintedCount of [3, 12, 120, 495, 500]) {
      const stats = makeStats({
        mintedCount,
        remaining: 500 - mintedCount,
        soldOut: mintedCount === 500,
        currentPriceEth: (0.0005 + mintedCount * 0.00005).toFixed(5),
      });
      const promo = buildDailyPromoContent({
        stats,
        mintWebsiteUrl: "https://xmas.baseguard402.xyz",
        nowDate,
        ethUsd: 1450,
      });

      assert.equal(promo.xPostMain.includes("http"), false, "X main post must not contain external URL");
      assert.equal(promo.xPostReply.includes("https://xmas.baseguard402.xyz"), true, "X reply must contain mint URL");
      assert.ok(
        promo.farcasterCast.length <= 320,
        `Farcaster cast exceeded 320 chars (${promo.farcasterCast.length}): ${promo.farcasterCast}`
      );
      assert.equal(promo.farcasterCast.includes("https://xmas.baseguard402.xyz"), true);
      assert.equal(/roi|guaranteed|100x|profit/i.test(promo.giftPost), false, "Gift post must not contain financial promises");
    }
  }
});

test("computeCountdown transitions across standard, countdown_week, final_hours, and reveal", () => {
  assert.equal(computeCountdown(REVEAL_TS, new Date("2026-12-08T12:00:00Z")).mode, "standard");
  assert.equal(computeCountdown(REVEAL_TS, new Date("2026-12-19T12:00:00Z")).mode, "countdown_week");
  assert.equal(computeCountdown(REVEAL_TS, new Date("2026-12-24T10:00:00Z")).mode, "final_hours");
  assert.equal(computeCountdown(REVEAL_TS, new Date("2026-12-24T19:00:00Z")).mode, "reveal");
});

test("startDailyPromoScheduler fires once per UTC day at target hour and prevents duplicate posts", async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "xmas-daily-promo-"));
  const statePath = path.join(tmpDir, "state.json");
  let sentCount = 0;

  const mockDiscord = {
    channels: {
      fetch: async () => ({
        isTextBased: () => true,
        send: async (payload) => {
          sentCount += 1;
          assert.equal(payload.embeds.length, 1);
          assert.equal(payload.files.length, 1);
        },
      }),
    },
  };
  const mockContract = {
    getTreeStats: async () => makeStats({ mintedCount: 4, remaining: 496 }),
  };

  let fakeNow = new Date("2026-12-08T16:30:00Z"); // before 17:00 UTC
  const scheduler = startDailyPromoScheduler({
    discordClient: mockDiscord,
    contractClient: mockContract,
    config: {
      dailyPromoEnabled: true,
      dailyPromoHourUtc: 17,
      announcementChannelId: "12345",
      mintWebsiteUrl: "https://xmas.baseguard402.xyz",
    },
    statePath,
    nowFn: () => fakeNow,
    checkIntervalMs: 999_999,
  });

  assert.equal(await scheduler.tick(), false, "Should not post before 17:00 UTC");
  assert.equal(sentCount, 0);

  fakeNow = new Date("2026-12-08T17:01:00Z");
  assert.equal(await scheduler.tick(), true, "Should post once after 17:00 UTC");
  assert.equal(sentCount, 1);

  assert.equal(await scheduler.tick(), false, "Should not double-post same UTC day");
  assert.equal(sentCount, 1);

  fakeNow = new Date("2026-12-09T17:05:00Z");
  assert.equal(await scheduler.tick(), true, "Should post again next UTC day");
  assert.equal(sentCount, 2);

  scheduler.stop();
  fs.rmSync(tmpDir, { recursive: true, force: true });
});
