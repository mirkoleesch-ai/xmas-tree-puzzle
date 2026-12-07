# 🎄 The Growing Christmas Tree (`XMAS26`)

Produktionsreifes Full-Stack-Web3-Projekt für ein interaktives **500-Teile-Weihnachts-Puzzle-NFT-Event** auf **Base (Ethereum L2)** mit One-Way Dynamic Pricing, prozeduralem Neon-NFT- & Live-Tree-Generator sowie Echtzeit-Discord-Bot.

---

## Architektur & Compliance

- **Einzigartige ERC-721 Sammel-NFTs:** 500 deterministische, einzigartige Puzzleteile (`XmasTreePuzzle`, Symbol `XMAS26`) — keine fungiblen Anteile.
- **One-Way Dynamic Pricing:** Startpreis `0.0005 ETH`, linearer Anstieg um `+0.00005 ETH` pro gemintetem Token (`getCurrentPrice() = BASE_PRICE + totalSupply() * PRICE_STEP`). Teil `#500` kostet `0.02545 ETH`.
- **Keine Rückkauf- oder Pool-Logik:** Reiner Primärverkauf digitaler Sammel-Items; Überzahlungen innerhalb von `mintPiece()` werden sofort an den Käufer erstattet.
- **Exklusive Owner-Auszahlung:** 100 % der Einnahmen fließen über `withdraw()` ausschließlich an die Owner-Wallet.
- **Automatischer & Owner-Reveal:** Schaltet via `revealTree()` oder automatisch ab **`1798131600` (24. Dez 2026, 18:00 UTC)** auf die finale Reveal-URI um.

---

## Projektstruktur

```text
xmas-tree-puzzle/
├── .env.example                         # Vorlage für alle RPC-, Contract- & Discord-Variablen
├── package.json                         # Root-Skripte für alle 4 Module
├── contracts/                           # MODUL 1: Solidity Smart Contract (Hardhat + OZ v5)
│   ├── abi/XmasTreePuzzle.json          # Zentrale Contract-ABI (geteilt von Frontend & Discord-Bot)
│   ├── contracts/XmasTreePuzzle.sol     # ERC721Enumerable, Ownable, ReentrancyGuard
│   ├── scripts/deploy.js                # Deploy-Skript für Base Sepolia & Base Mainnet (+ ABI-Sync)
│   ├── test/XmasTreePuzzle.test.js      # Hardhat/Chai Unit-Tests (Preiskurve, 500 Cap, Reveal, Withdraw)
│   └── hardhat.config.js                # Solidity 0.8.24 (Cancun EVM), Base Sepolia & Base Mainnet
├── generator/                           # MODUL 2: Neon-NFT- & Live-Tree-Generator (sharp)
│   ├── traits.js                        # Deterministisches 500-Teile-Baumraster & Trait-System
│   ├── generateCollection.js            # Generiert 500x 1000x1000 PNGs + OpenSea JSON (1.json..500.json)
│   └── renderLiveTree.js                # renderTreeState(mintedCount) -> 1400x1680 Live-Baum-PNG
├── discord-bot/                         # MODUL 3: Discord.js v14 + Ethers v6 Bot
│   └── src/
│       ├── index.js                     # Bot-Entrypoint & Command-Router
│       ├── config.js                    # Env-Validierung & Netzwerk-Links
│       ├── contract.js                  # On-Chain-Client (totalSupply, getCurrentPrice, Enumerable)
│       ├── deploy-commands.js           # Registriert /tree, /mint, /my-pieces bei Discord
│       ├── commands/
│       │   ├── tree.js                  # /tree — Live-Fortschritt, Preis & frisches Baum-PNG
│       │   ├── mint.js                  # /mint — Preis, Website- & Coinbase-Wallet-Deep-Link
│       │   └── my-pieces.js             # /my-pieces [wallet] — On-Chain-Bestand via ERC721Enumerable
│       └── listeners/
│           └── mintListener.js          # Echtzeit PieceMinted Listener (WSS + HTTP-Polling-Fallback)
└── frontend/                            # MODUL 4: 1-Click-Mint-Webseite (Next.js, Tailwind, wagmi, RainbowKit)
    ├── .env.example                     # Frontend Env-Vorlage (Contract, WalletConnect, Chain-ID)
    ├── next.config.mjs                  # Aktiviert direkten ABI-Import aus ../contracts/abi/
    └── src/
        ├── app/                         # Next.js App Router (layout.tsx, page.tsx, globals.css)
        ├── lib/                         # contract.ts (ABI-Import), wagmi.ts, treeData.ts
        └── components/                  # Header, LiveTreeCanvas, MintBox, CountdownTimer, MyPiecesGallery, FaqSection
```

---

## Schritt-für-Schritt-Anleitung

### 1. Voraussetzungen & Installation

Benötigt **Node.js >= 18.18** (empfohlen Node.js 22 LTS):

```bash
cd xmas-tree-puzzle
cp .env.example .env
npm run install:all
```

*(Falls du das portable Node 22 aus diesem Setup nutzt: `export PATH="/Users/mike/.gemini/antigravity/scratch/node22/bin:$PATH"` vorab setzen.)*

---

### 2. Modul 1: Smart Contract kompilieren, testen & deployen

**Kompilieren & alle 11 Unit-Tests ausführen** (prüft u. a. alle 500 Mints, exakte Summe `6.4875 ETH`, 501.-Revert, Überzahlungs-Erstattung, automatischen Reveal bei `1798131600` und `withdraw()`):

```bash
npm run compile
npm test
```

**Deployment auf Base Sepolia (Testnet):**
1. In `.env` mindestens `PRIVATE_KEY`, `BASE_SEPOLIA_RPC_URL`, `PRE_REVEAL_BASE_URI` und `REVEALED_BASE_URI` eintragen.
2. Deploy starten:
   ```bash
   npm run deploy:sepolia
   ```
3. Die ausgegebene `Deployed Address` in `.env` als `CONTRACT_ADDRESS` eintragen.

**Deployment auf Base Mainnet:**
```bash
npm run deploy:base
```
*(Mit gesetztem `BASESCAN_API_KEY` wird der Contract automatisch auf BaseScan verifiziert und die zentrale ABI in `contracts/abi/XmasTreePuzzle.json` für Frontend & Discord-Bot aktualisiert.)*

---

### 3. Modul 2: 500 NFT-Puzzleteile & Live-Weihnachtsbaum generieren

**Schneller Vorschau-Test (12 Teile):**
```bash
npm run generate:sample
```

**Komplette 500-Teile-Kollektion (1000×1000 komprimierte PNGs, ca. 161 MB + OpenSea-Metadaten ohne `.json`-Endung `1`–`500`):**
```bash
npm run generate:collection
```
Ausgabe landet in:
- `generator/output/images/` (`1.png` bis `500.png`, ~161 MB — direkt für Pinata `Upload -> Folder`)
- `generator/output/metadata/` (`1` bis `500` ohne `.json`-Endung — passend zum OpenZeppelin-Standard `baseURI + tokenId`)
- `generator/output/reveal/` (`tree_final.png` + `reveal.json` für den Heiligabend-Reveal)

**Pinata-IPFS-Workflow (nur 2 Pins + 2 Reveal-Dateien):**
1. Ordner `generator/output/images` bei https://pinata.cloud via **Upload → Folder** hochladen → ergibt `BILDER_CID`.
2. Alle 500 Metadaten-Dateien (`1`–`500`) in 0,1 Sekunden mit deiner echten `BILDER_CID` aktualisieren (ohne Bilder neu zu rendern):
   ```bash
   node generator/updateMetadataCid.js DEINE_BILDER_CID
   ```
   *(Optional mit Heiligabend-Bild: `--reveal-image=ipfs://DEINE_TREE_FINAL_PNG_CID`)*
3. Ordner `generator/output/metadata` als zweiten Pin via **Upload → Folder** bei Pinata hochladen → ergibt `METADATEN_CID`.
4. Im Smart Contract bzw. in `.env` das native `ipfs://`-Format mit abschließendem Schrägstrich eintragen:
   - `PRE_REVEAL_BASE_URI=ipfs://DEINE_METADATEN_CID/`
   - `REVEALED_BASE_URI=ipfs://DEINE_REVEAL_JSON_CID` *(einzelne `reveal.json`-Datei — ohne `/` am Ende!)*

**Live-Weihnachtsbaum-Vorschau rendern (z. B. 42 von 500 gemintet):**
```bash
node generator/renderLiveTree.js 42
```
Erzeugt `generator/output/live-tree-42.png` (`1400×1680 px`).

---

### 4. Modul 3: Discord-Bot konfigurieren & starten

1. Im [Discord Developer Portal](https://discord.com/developers/applications) eine App + Bot erstellen und den Bot mit den Scopes `bot` & `applications.commands` (Berechtigungen: *Send Messages*, *Embed Links*, *Attach Files*) auf deinen Server einladen.
2. In `.env` die Felder `RPC_URL` (optional `WSS_RPC_URL` für Echtzeit-WebSocket), `CONTRACT_ADDRESS`, `DISCORD_TOKEN`, `DISCORD_CLIENT_ID`, `DISCORD_GUILD_ID` (optional für sofortiges Command-Sync), `ANNOUNCEMENT_CHANNEL_ID` und `MINT_WEBSITE_URL` ausfüllen.
3. Slash-Commands (`/tree`, `/mint`, `/my-pieces`) registrieren:
   ```bash
   npm run bot:deploy-commands
   ```
4. Bot starten:
   ```bash
   npm run bot:start
   ```

Sobald ein `PieceMinted`-Event auf Base auftritt, rendert der Bot in Sekundenbruchteilen das neue Baum-Bild via `renderTreeState(newTotalSupply)` und postet automatisch die feierliche Ankündigung im `ANNOUNCEMENT_CHANNEL_ID`.

---

### 5. Modul 4: 1-Click-Mint-Frontend lokal starten & kostenlos auf Vercel deployen

Das Frontend (`/frontend`) bindet die ABI direkt aus `contracts/abi/XmasTreePuzzle.json` ein (keine Duplikate) und unterstützt **Coinbase Smart Wallet, MetaMask, Phantom, Rainbow & WalletConnect** mit automatischem **„Auf Base wechseln“**-Button.

#### A) Lokal starten (Entwicklung)

```bash
cp frontend/.env.example frontend/.env.local
```

Trage in `frontend/.env.local` folgende Werte ein:
- `NEXT_PUBLIC_CONTRACT_ADDRESS`: Adresse deines deployed `XmasTreePuzzle`-Contracts
- `NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID`: kostenlose Project-ID von https://cloud.reown.com (wichtig für Mobile-Wallets aus der Discord-App)
- `NEXT_PUBLIC_CHAIN_ID`: `8453` (Base Mainnet) oder `84532` (Base Sepolia Testnet)

Danach starten:
```bash
npm run frontend:dev
```
Öffne `http://localhost:3000` im Browser *(ohne gesetzte Contract-Adresse läuft automatisch ein Demo-Vorschau-Modus mit 42/500 leuchtenden Teilen)*.

#### B) Kostenlos mit 1 Klick auf Vercel live schalten

1. Pushe das Projekt in ein GitHub-Repository (z. B. `xmas-tree-puzzle`).
2. Öffne https://vercel.com/new und importiere dein Repository.
3. Stelle unter **Root Directory** auf **`frontend`** *(wichtig: Vercel aktiviert für Monorepos automatisch das Einlesen der übergeordneten `contracts/abi/XmasTreePuzzle.json` über `next.config.mjs` → `experimental.externalDir: true`; alternativ unter *Project Settings → General → Root Directory* die Option **Include source files outside of the Root Directory** aktivieren)*.
4. Hinterlege unter **Environment Variables** genau die 3 Variablen:
   - `NEXT_PUBLIC_CONTRACT_ADDRESS`
   - `NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID`
   - `NEXT_PUBLIC_CHAIN_ID` (`8453` für Base Mainnet oder `84532` für Base Sepolia)
5. Klicke auf **Deploy** — in ~45 Sekunden erhältst du deine HTTPS-URL (z. B. `https://xmas26-puzzle.vercel.app`).
6. Trage diese Live-URL direkt in die Root-`.env` als `MINT_WEBSITE_URL=https://xmas26-puzzle.vercel.app` ein und starte den Discord-Bot neu — ab sofort öffnen `/mint` und alle Live-Ankündigungen direkt deine 1-Click-Mint-Seite!
