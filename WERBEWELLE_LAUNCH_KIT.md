# 🚀 XMAS26 Werbewelle — Live Launch Kit (`https://xmas.baseguard402.xyz`)

> **Live Mint-URL (eigene Domain, HTTPS):** https://xmas.baseguard402.xyz  
> **Mainnet Contract (`XMAS26`, verified on Sourcify & Blockscout):** `0x9956a21bdCD9A7EEa1bab89d81D14aaE65D3Cb72`  
> **Bonus-Contract (`XMAS26B`, verified on Sourcify):** `0x629A6F458BB83119961a47b0a1A454fEe81F577b`  
> **Aktueller Stand (23.12.2026 — FINAL < 42h: Morgen um 18:00 Uhr MEZ ist Reveal & 50-%-Jackpot-Ziehung!):** `5 / 500` gemintet (`0.003 ETH` im Contract) · Nächstes Teil **`#6`** für **`0.00075 ETH`** (~1,04 € / ~$1.11)  
> **Aktive Sonderaktionen:**
> - 🏆 **50 % Heiligabend-Jackpot (24.12., 18:00 Uhr MEZ / 17:00 UTC):** `50 %` der gesamten Mint-Einnahmen gehen an Heiligabend per verifizierbarer On-Chain-Auslosung ausschließlich an **3 zufällige externe Holder** (Creator-/Bot-Wallets werden automatisch ausgeschlossen, sobald mindestens 1 externer Collector dabei ist — d. h. die nächsten Minter haben aktuell extrem hohe Gewinnchancen)!
> - 🎅 **2-für-1 Nikolaus-Aktion:** Noch **8 von 10** gratis **Cyber Neon-Nikolaus (1/10)** Bonus-NFTs frei (für Teile **`#6–#13`**)!
> - 👑 **Finale-Trophäe:** Die letzten **10 Mints (`#491–#500`)** erhalten zusätzlich gratis den **Golden Cyber-Angel (1/10)**!
> - 💎 **5 Branded-Ornament Sponsor-Slots (`0.05 ETH` ≈ 66 €)** noch frei direkt auf der Seite!

---

## 0. NEU: FINAL 36h / 24h Countdown-Posts für 23.12. & 24.12. (Maximale FOMO durch hohe Gewinnquote)

### X / Twitter & Warpcast (`/base`, `/nft`) — EN Final 36h Call
```text
⏳ FINAL 36 HOURS until our Christmas Eve On-Chain Reveal & 50% Holder Jackpot Draw on @base! (Dec 24, 18:00 CET / 17:00 UTC)

Right now only 5/500 ornaments are lit — and creator/treasury wallets are 100% EXCLUDED from the 50% ETH jackpot draw once external collectors mint! 🏆

🎅 Piece #6 is just 0.00075 ETH (~$1.10) AND still unlocks a FREE 2-for-1 Cyber Neon-Santa (1/10) Bonus NFT (#6–#13).

Light up the next ornament on Base before tomorrow's draw:
👉 https://xmas.baseguard402.xyz

#Base #OnchainChristmas #XMAS26 #BuildOnBase
```

### Deutsch (X / Discord / Telegram) — Heiligabend-Countdown
```text
⏳ LETZTE 36 STUNDEN bis zur Heiligabend-Bescherung auf Base (24.12., 18:00 Uhr MEZ)!

50 % aller Mint-ETH im Contract werden morgen um 18:00 Uhr provably-fair über den Base-Blockhash an 3 externe Holder ausgeschüttet (eigene Creator-Wallets sind im Ziehungs-Skript ausgeschlossen!).

🎅 Teil #6 kostet aktuell nur 0.00075 ETH (~1,04 €) + GRATIS „Cyber Neon-Nikolaus (1/10)“ Bonus-NFT für die Plätze #6–#13:
👉 https://xmas.baseguard402.xyz
```

### Fahrplan für morgen, 24.12. um 18:00 Uhr MEZ (`17:00:00 UTC`, Timestamp `1798131600`)
1. **Automatischer On-Chain-Reveal:** `XmasTreePuzzle.isRevealed()` schaltet exakt ab Sekunde `1798131600` automatisch auf `true` (kein Gas-Call nötig; optional kann `revealTree()` für das `TreeRevealed`-Event aufgerufen werden).
2. **Jackpot-Ziehung trocken prüfen (ab 18:01 Uhr MEZ):**
   ```bash
   cd /Users/mike/.gemini/antigravity/scratch/xmas-tree-puzzle
   node contracts/scripts/drawChristmasEveJackpot.js
   ```
   *(Schreibt den verifizierbaren Ziehungsbeleg nach `generator/output/jackpot_draw_receipt.json`.)*
3. **Auszahlung an die 3 Gewinner senden:** Nach `withdraw()` aus dem Contract:
   ```bash
   JACKPOT_PAYER_PRIVATE_KEY=0x... node contracts/scripts/drawChristmasEveJackpot.js --block <REVEAL_BLOCK_NR> --execute
   ```

---

## 1. X / Twitter — Haupt-Launch-Post (Englisch, maximale Base-Reichweite)

**Bild anhängen (vom Mac):**
- Neon-Nikolaus Vorschau: `/Users/mike/.gemini/antigravity/scratch/xmas-tree-puzzle/frontend/public/bonus/images/1.png`
- Golden Cyber-Angel Vorschau: `/Users/mike/.gemini/antigravity/scratch/xmas-tree-puzzle/frontend/public/bonus/images/11.png`

```text
🎄 FINAL 3 DAYS (72h) until Christmas Eve — 500 pieces, 1 living Christmas Tree on @base!

Every mint lights up the next neon ornament from bottom to top — leading into the Dec 24 (18:00 CET / 17:00 UTC) Christmas Eve Reveal & 50% On-Chain Holder Draw ✨

🎅 2-for-1 Final Countdown Special:
5/500 ornaments lit — 8 of 10 FREE Cyber Neon-Santa Bonus NFTs are STILL open for minters #6–#13!
👑 Final 10 (#491–#500) unlock the Golden Cyber-Angel (1/10).
💎 5 Branded Ornament Sponsor Slots (0.05 ETH) open directly on the live tree.

Piece #6 is live right now at 0.00075 ETH (~$1.10) — rises +0.00005 ETH per piece:

👉 https://xmas.baseguard402.xyz

#Base #OnchainChristmas #NFTs #BuildOnBase #XMAS26
```

### X / Twitter — Antwort-Tweet (direkt unter den ersten Post als Thread-Reply)
```text
🔍 Transparency & On-Chain Proof:
• ERC-721 Tree Contract (Sourcify/Blockscout verified):
  https://base.blockscout.com/address/0x9956a21bdCD9A7EEa1bab89d81D14aaE65D3Cb72
• Bonus Collection (20 pieces total):
  https://base.blockscout.com/address/0x629A6F458BB83119961a47b0a1A454fEe81F577b
• Live Countdown + Interactive 500-Slot Tree:
  https://xmas.baseguard402.xyz

Who's claiming Piece #6 + FREE Cyber Neon-Santa Bonus NFT? 🎅🔥
```

---

## 2. Farcaster / Warpcast (Base-Community — nutzt direkt das eingebaute Farcaster Frame v2!)

> **Tipp:** Auf Warpcast einfach in den Channels **`/base`**, **`/nft`**, **`/onchain-summer`** oder **`/build`** posten — die URL `https://xmas.baseguard402.xyz` rendert automatisch die interaktive Live-Baum-Vorschau + Mint-Button!

```text
🎄 Final 72 hours until Christmas Eve — our live 500-piece collaborative Christmas Tree on Base is glowing!

5/500 ornaments lit so far ✨ Each mint unlocks & lights up the next neon ornament in real time — leading up to the Dec 24 (18:00 CET) Reveal + 50% On-Chain Holder Draw.

🎅 2-for-1 Final 3-Day Special:
8 of 10 FREE Cyber Neon-Santa (1/10) Bonus NFTs are STILL open for pieces #6–#13!
👑 Pieces #491–#500 get the Golden Cyber-Angel (1/10).
💎 Base builders/communities: 5 Branded Ornament Sponsor Slots (0.05 ETH) are open right on the tree.

Piece #6 is live at just 0.00075 ETH (~$1.10):
https://xmas.baseguard402.xyz
```

---

## 3. Deutschsprachige Krypto-Gruppen (Discord / Telegram / X DE)

```text
🎄 72h-ENDSPURT (noch 3 Tage bis Heiligabend!) auf Base: „The Growing Christmas Tree“ (XMAS26)

500 einzigartige Neon-Weihnachts-Puzzleteile als verifiziertes ERC-721 auf Base — jeder Mint lässt das nächste Ornament live am Baum aufleuchten, bis zur großen Reveal-Bescherung am 24.12. um 18:00 Uhr! ✨

🏆 50 % Heiligabend-Jackpot: 50 % aller Mint-ETH gehen am 24.12. (18:00 MEZ) on-chain an 3 zufällige externe Holder!
🎅 2-für-1 Endspurt-Bonus (noch 8 von 10 frei für Teile #6–#13):
Jeder erhält zusätzlich GRATIS ein limitiertes „Cyber Neon-Nikolaus (1/10)“ Bonus-NFT!
👑 Und die letzten 10 Vollender (#491–#500) bekommen gratis die „Golden Cyber-Angel (1/10)“ Trophäe.

Aktueller Preis für Teil #6: nur 0.00075 ETH (~1,04 €) — steigt mit jedem Mint um +0.00005 ETH.

👉 Live-Baum & 1-Klick-Mint: https://xmas.baseguard402.xyz
```

---

## 4. Base / NFT Subreddits (`r/BASE`, `r/NFT`, `r/ethereum`)

**Titel:** `Built a 500-piece live interactive Christmas Tree NFT on Base — each mint lights up the next ornament until Dec 24 (0.00075 ETH)`

```text
Hey everyone! Just launched an interactive holiday on-chain project on Base Mainnet: **The Growing Christmas Tree (XMAS26)**.

How it works:
- **500 unique ERC-721 ornaments** forming a live glowing Christmas tree from bottom (#1) to the Golden Star (#500)
- **Transparent one-way step pricing**: starts at 0.0005 ETH and increases by +0.00005 ETH per mint (currently at **0.00075 ETH** for piece #6, with 5/500 lit)
- **Christmas Eve Reveal & 50% Holder Draw (Dec 24, 18:00 CET)** — 50% of mint proceeds distributed provably on-chain to 3 random holders
- **Launch Bonus (`XMAS26B`, 20 total):**
  - Pieces `#6–#13` (8 of 10 left) receive a free **Cyber Neon-Santa (1/10)** Bonus NFT
  - Pieces `#491–#500` receive a free **Golden Cyber-Angel (1/10)** Finale Trophy
- Contracts verified on Sourcify & Blockscout (pure digital collectibles, no financial promises).

Live tree & 1-click mint: https://xmas.baseguard402.xyz
Feedback very welcome! 🎄
```

---

## 5. OpenSea & Trust-Checkliste (2 Minuten für maximale Conversion)

1. **OpenSea Metadaten-Refresh für `#1` bis `#5`:**
   - https://opensea.io/assets/base/0x9956a21bdCD9A7EEa1bab89d81D14aaE65D3Cb72/1 → oben rechts auf **„Refresh metadata“** klicken (damit OpenSea sofort die neuen Cloudflare-Bilder + `xmas.baseguard402.xyz` zieht!).
2. **OpenSea Collection-Branding (mit Owner-Wallet `0x811B…833b` einloggen):**
   - Collection-Logo: `500.png` (goldener Stern)
   - Collection-Banner: `tree_final.png`
   - Website: `https://xmas.baseguard402.xyz`
   - Creator Earnings (Royalty): `5%` an `0x811B8434b8365b48373a4620C1b9C8436Ea9833b`
3. **Kostenlose WalletConnect Project ID (für reibungslosen Mobile-Mint aus Discord/X):**
   - Auf https://cloud.reown.com in 60 Sekunden kostenlose Project ID anlegen → in Vercel unter **Umgebungsvariablen** als `NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID` eintragen.


---

## 6. Global Wave — Asien (`🇯🇵 JA`, `🇰🇷 KO`, `🌏 ZH`) & USA Market-Open (`🇺🇸 EN`)

### 🇯🇵 Japan (X / Twitter — `<= 256` X-Zeichen, Direkt-Link `?lang=ja`)
```text
🎄 Base上の500ピース共同クリスマスツリー「XMAS26」日本語対応！
🏆 ミントETHの50%を12/24に保有者3名へ還元(最大3.24 ETH)
🎅 #6〜#13は無料サンタNFT特典付(0.00075 ETH)
🎁 RT+Baseアドレスリプで先着10名に無料VIP NFT！
https://xmas.baseguard402.xyz/?lang=ja
#Base #NFT #仮想通貨
```

### 🇰🇷 Südkorea (X / Twitter — `<= 269` X-Zeichen, Direkt-Link `?lang=ko`)
```text
🎄 Base 체인 협동 크리스마스 트리 「XMAS26」 한국어 오픈!
🏆 민팅 ETH의 50%를 12/24 홀더 3명에게 온체인 추첨 분배
🎅 #6~#13 민팅 시 무료 산타 보너스 NFT 지급(0.00075 ETH)
🎁 RT+Base 주소 댓글 선착순 10명 무료 VIP NFT 에어드랍!
https://xmas.baseguard402.xyz/?lang=ko
#Base #베이스 #NFT
```

### 🌏 Chinesisch / HK / Singapur / Taiwan (X / Twitter — `<= 260` X-Zeichen, Direkt-Link `?lang=zh`)
```text
🎄 Base 链 500 碎片圣诞树「XMAS26」中文版上线！
🏆 铸造 ETH 的 50% 将于 12/24 链上随机分给 3 位持有者(最高 3.24 ETH)
🎅 #6–#13 额外获赠免费圣诞老人 NFT(仅 0.00075 ETH)
🎁 转发+留 Base 地址，前 10 名空投免费 VIP NFT！
https://xmas.baseguard402.xyz/?lang=zh
#Base链 #NFT #空投
```

### 🇺🇸 USA Prime-Time Push — Final 72 Hours (X & Farcaster — `<= 258` X-Zeichen)
```text
🇺🇸 Final 72 hours till Christmas Eve! XMAS26 is live on @base (~$1.10 · 0.00075 ETH for Piece #6):

🏆 50% of mint ETH goes to 3 random holders on Dec 24
🎅 Next 8 (#6–#13) get a FREE 2-for-1 Cyber Neon-Santa
🎁 RT + drop your Base 0x for a FREE BaseGuard VIP NFT!

https://xmas.baseguard402.xyz
```

---

## 7. 💎 72h-Endspurt Sponsor-DM (für die 5 freien `0.05 ETH` Branded-Ornament-Slots)

```text
Hey! Final 72 hours until our Dec 24 Christmas Eve Reveal on Base Mainnet (https://xmas.baseguard402.xyz — live interactive 500-piece neon tree in 5 languages).
We still have Branded Ornament Sponsor Slots open at 0.05 ETH (~$74) — instant on-chain booking pins your logo, badge & clickable link directly on the live tree through Christmas Eve and beyond.
Would love to feature a [PROJECT NAME] ornament on the tree for the finale! 🎄🔵
```

---

## 8. 🎁 Heiligabend-Fahrplan (24.12.2026 ab 18:00 Uhr MEZ / `17:00:00 UTC`, Timestamp `1798131600`)

1. **Automatischer Reveal (`18:00:00 MEZ`):**
   - `isRevealed()` im Contract `0x9956a21bdCD9A7EEa1bab89d81D14aaE65D3Cb72` schaltet ab Unix-Timestamp `1798131600` **automatisch ohne Gas** auf `https://x402.baseguard402.xyz/xmas26/reveal/reveal.json` (`tree_final.png`) um. Optional kann danach `revealTree()` aufgerufen werden, um auch das `TreeRevealed`-Event permanent on-chain zu loggen.
2. **Offiziellen Entropie-Block & Gewinner prüfen (Dry-Run ohne Auszahlung):**
   ```bash
   PATH="/Users/mike/.gemini/antigravity/scratch/node22/bin:$PATH" \
     node contracts/scripts/drawChristmasEveJackpot.js
   ```
   *(Schreibt den kryptografisch verifizierbaren Beleg nach `generator/output/jackpot_draw_receipt.json`; interne Bot-/Owner-Wallets werden automatisch ausgeschlossen, sobald mindestens 1 externer Sammler gemintet hat.)*
3. **Einnahmen abheben & 50-%-Jackpot auszahlen:**
   - Mit der Owner-Wallet (`0x811B8434b8365b48373a4620C1b9C8436Ea9833b`) `withdraw()` auf dem Contract ausführen.
   - Anschließend mit festgesetzter Blocknummer (`--block <ERSTER_BLOCK_AB_1798131600>`) auszahlen:
   ```bash
   JACKPOT_PAYER_PRIVATE_KEY="0x..." \
   PATH="/Users/mike/.gemini/antigravity/scratch/node22/bin:$PATH" \
     node contracts/scripts/drawChristmasEveJackpot.js --block <BLOCKNUMMER> --execute
   ```
