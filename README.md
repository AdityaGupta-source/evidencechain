# EvidenceChain: Tamper-Evident Digital Evidence Vault

**HACKDAY 2.0 · Challenge FOR01 (ForensicTech) · Built solo by Aditya Gupta**

EvidenceChain proves that a piece of digital evidence has not changed, and shows who held it at every step. Each file's SHA-256 fingerprint and every custody handover are recorded on a blockchain. The file itself never leaves the user's device.

> **Prototype.** It uses synthetic evidence only and is not for real casework.

---

## Contents

1. [The problem](#the-problem)
2. [How it works](#how-it-works)
3. [Features](#features)
4. [Tech stack](#tech-stack)
5. [Project structure](#project-structure)
6. [Run it locally](#run-it-locally)
7. [How to test](#how-to-test)
8. [Demo script](#demo-script)
9. [Deploying](#deploying)
10. [Limitations](#limitations)
11. [Troubleshooting](#troubleshooting)
12. [Submission](#submission)

---

## The problem

Digital evidence (chat exports, screenshots, CCTV clips) passes from officer to lab to court. Along the way it is copied across drives and apps, and three things go wrong:

- **Silent edits.** A file can be changed with no visible sign.
- **Broken chain of custody.** Nobody can prove who held the file, and when.
- **Editable records.** Whoever controls the database can rewrite the log.

India's Bharatiya Sakshya Adhiniyam, 2023 (Section 63(4)) requires the hash value of an electronic record to be stated in its certificate. EvidenceChain records exactly that fingerprint, along with the custody history. It does not issue the Section 63 certificate itself.

## How it works

```
 Officer                      Analyst                       Court
   │  1. register file          │                             │
   │  (SHA-256 → blockchain)    │                             │
   │── 2. send handover ───────▶│                             │
   │                            │ 3. accept custody           │
   │                            │── send handover ───────────▶│
   │                            │                             │ accept custody
   │                            │                             │ 4. verify file
   ▼                            ▼                             ▼
             Every step is an event on the blockchain
```

1. **Register:** an Officer adds a file to a case. The browser computes its SHA-256 fingerprint and only that fingerprint goes on-chain.
2. **Hand over:** the current holder names a receiver. Custody moves only when the receiver accepts.
3. **Verify:** anyone re-hashes a copy. If even one byte changed, the fingerprint no longer matches.
4. **Report:** download a PDF with the full custody timeline and a QR code.

## Features

| Feature | Where to find it |
|---|---|
| Cases and evidence registration | Cases → open a case |
| Two-step custody handover (send, then accept, refuse or cancel) | Evidence page → Custody actions |
| Visual custody journey (Officer → Analyst → Court) | Top of the evidence page |
| Tamper demo: changes 1 byte and shows the mismatch live | Evidence page → Tamper demo |
| Verify any file, with no wallet or login | **Verify a file** |
| INTACT / TAMPERED / NOT REGISTERED verdict stamp | Verify page |
| Analyst reports linked to the original evidence | Evidence page (Analyst role) |
| Tamper alerts across all cases | Dashboard |
| Charts: evidence per case, intact vs tampered checks | Dashboard |
| Similar image detection for resized or re-saved copies | Verify page and evidence registration |
| Activity log with search and filters | **Activity log** |
| Evidence search by name, case or fingerprint | Dashboard → Find evidence |
| Evidence preview (images and text) | Evidence page |
| Court-ready PDF report with QR code | Evidence page → Download court report |
| Admin panel: add, edit and remove users | **Admin panel** (Admin role) |
| Role switch for demos (Admin, Officer, Analyst, Court) | Top-right of the header |

### Roles

| Role | Can do |
|---|---|
| **Admin** | Add, edit and remove users |
| **Officer** | Open cases, register original evidence, hand evidence over |
| **Analyst** | Accept custody, attach reports linked to evidence they hold, hand over |
| **Court** | Accept custody, verify files, download reports |
| **Anyone** | Verify a file on the Verify page |

The smart contract enforces these rules, not just the screen.

## Tech stack

| Layer | Tools |
|---|---|
| Frontend | React 19, Vite, Tailwind CSS v4, React Router |
| In the browser | Web Crypto (SHA-256), IndexedDB (idb-keyval) for file storage, canvas for image similarity |
| Wallet and reports | ethers.js v6, MetaMask (optional), jsPDF, qrcode |
| Smart contract | Solidity 0.8.28 |
| Blockchain tooling | Hardhat 3, Mocha and Chai tests in TypeScript, Hardhat Ignition |
| Networks | Local Hardhat node (used for the demo); Sepolia testnet config included |

There is no application server or traditional database. The browser talks directly to the contract.

**What goes where**

- **On-chain (public, permanent):** SHA-256 fingerprint, file name, description, case details, user roles, every handover and every logged check.
- **Off-chain (only on the user's device):** the evidence file itself, in the browser's IndexedDB.

## Project structure

```
hackday2.0/
├── contracts/                      Hardhat 3 project
│   ├── contracts/EvidenceChain.sol Smart contract
│   ├── test/EvidenceChain.ts       7 automated tests
│   ├── scripts/deploy-local.ts     Deploys locally, assigns demo roles, writes the web config
│   ├── scripts/measure.ts          Measures gas per action and hashing speed
│   ├── ignition/modules/           Hardhat Ignition deployment module
│   └── hardhat.config.ts           Networks: localhost and sepolia
├── web/                            React app
│   ├── src/pages/                  Dashboard, Case, Evidence, Verify, Activity, Admin
│   ├── src/components/             Custody journey, charts, tamper demo, alerts and more
│   ├── src/lib/                    Hashing, blockchain access, history, PDF, similarity, storage
│   ├── src/contract/deployment.json  Contract address and ABI (written by the deploy script)
│   └── vercel.json                 Single-page app routing for Vercel
├── sample-evidence/                Synthetic files for testing
└── presentation/                   Project deck (PPT)
```

## Run it locally

### Requirements

- **Node.js 22 or newer** (built with Node 24) and npm
- A modern browser (Chrome, Edge or Brave)
- MetaMask is **not** needed locally

### Steps

Use **three terminals**, all starting in the project folder.

**Terminal 1: start a local blockchain** (leave it running)

```powershell
cd contracts
npm install
npx hardhat node
```

**Terminal 2: deploy the contract and set up demo roles**

```powershell
cd contracts
npx hardhat run scripts/deploy-local.ts --network localhost
```

This deploys the contract, gives Hardhat's test accounts the Officer, Analyst and Court roles, and writes `web/src/contract/deployment.json`.

**Terminal 3: start the web app**

```powershell
cd web
npm install
npm run dev
```

Open **http://localhost:5173**.

> **Important:** restarting `npx hardhat node` wipes the chain. After a restart, run Terminal 2 again and refresh the browser.

## How to test

### 1. Automated contract tests

```powershell
cd contracts
npx hardhat test
```

Expected result: **7 passing**. They cover:

- Only the Admin can assign roles
- Only Officers can open cases, and duplicate case IDs are rejected
- Registering evidence, verifying intact and tampered files, rejecting duplicate files
- Two-step handover Officer → Analyst → Court, including cancel and refuse
- Analysts can attach reports only to evidence they hold
- A removed user cannot accept a pending handover
- Verification checks are logged on-chain

### 2. Production build

```powershell
cd web
npm run build
```

It should end with `✓ built in …`.

### 3. Manual test in the browser

Use the role buttons at the top right to switch users. Sample files are in `sample-evidence/`.

| # | Role | Do this | Expected |
|---|---|---|---|
| 1 | Officer | Open a case, e.g. `CYB-2026-041` | Case appears under Cases |
| 2 | Officer | Open the case and register `chat_export_victim_phone.txt` | Fingerprint shown; evidence #1 listed |
| 3 | Officer | Open evidence #1 and send it to the Analyst | "Waiting for … to accept" |
| 4 | Officer | Click **Cancel handover**, then send again | Timeline shows the cancellation |
| 5 | Analyst | Open evidence #1 and click **Accept custody** | Custody journey shows the Analyst node |
| 6 | Analyst | Attach any file as an analysis report | A "Derived from this evidence" link appears |
| 7 | Analyst | Tamper demo → **Simulate tampering** | Red TAMPERED box, about 58 of 64 hash characters change |
| 8 | Analyst | **Record this failed check on-chain** | Red node in the journey; alert on the dashboard |
| 9 | Analyst → Court | Send to Court, then switch to Court and accept | Journey shows Officer → Analyst → Court |
| 10 | Anyone | **Verify a file** → drop the original file | INTACT stamp |
| 11 | Anyone | Verify an edited copy (open the .txt, change one letter, save) | NOT REGISTERED |
| 12 | Anyone | Open `/verify?id=1` and drop the edited copy | TAMPERED stamp, with differing characters highlighted |
| 13 | Officer | Register `fraud_screenshot.png`, then verify `fraud_screenshot_resaved.jpg` | "99% visually similar" warning |
| 14 | Court | Evidence page → **Download court report (PDF)** | PDF with timeline, transaction hashes and QR code |
| 15 | Admin | **Admin panel** → add a wallet as Officer, then remove it | User list updates |
| 16 | Anyone | **Activity log** → search "TAMPERED" | Shows the failed check |

### 4. Measure performance (optional)

```powershell
cd contracts
npx hardhat run scripts/measure.ts
```

This prints the gas used per action and SHA-256 time for 1 to 500 MB files. Measured on the development laptop:

| Action | Gas |
|---|---|
| Register evidence | 304,222 |
| Open case | 118,921 |
| Accept handover | 38,580 |
| Send handover | 37,868 |
| Log a check | 31,002 |

| File size | SHA-256 time |
|---|---|
| 1 MB | about 2 ms |
| 100 MB | about 220 ms |
| 500 MB | about 1.2 s |

## Demo script

About 3 minutes:

1. **Officer:** open case `CYB-2026-041` and register `chat_export_victim_phone.txt`. Point out that only the fingerprint goes on-chain.
2. **Officer → Analyst:** send it; switch to Analyst and accept. Show the custody journey.
3. **Analyst:** click **Simulate tampering**. One byte out of 1,140 changes, and the fingerprint is completely different. Record the failed check, so the node turns red and an alert appears on the dashboard.
4. **Analyst → Court:** send it; switch to Court and accept.
5. **Verify:** drop the original file on the Verify page to show INTACT.
6. Download the court report PDF.

## Deploying

The demo runs on a **local** blockchain. A public deployment needs two parts.

### Part 1: deploy the contract to Sepolia (Ethereum testnet)

You need:

1. A **MetaMask** wallet, used only for testing.
2. Free **Sepolia test ETH** from a faucet.
3. A free **RPC URL** from Alchemy or Infura.

Store the secrets in Hardhat's encrypted keystore (never in code):

```powershell
cd contracts
npx hardhat keystore set SEPOLIA_RPC_URL
npx hardhat keystore set SEPOLIA_PRIVATE_KEY
npx hardhat ignition deploy ignition/modules/EvidenceChain.ts --network sepolia
```

Then:

- Put the deployed address, `chainId: 11155111` and the ABI into `web/src/contract/deployment.json`. The ABI is in `contracts/artifacts/contracts/EvidenceChain.sol/EvidenceChain.json`.
- Give users roles from the **Admin panel**. On Sepolia each role needs its own MetaMask account with a little test ETH.

> The one-click role switch only works on the local chain. On Sepolia users connect with MetaMask.

### Part 2: deploy the website to Vercel

1. Push the repository to GitHub.
2. In Vercel, import the repository and set the **Root Directory** to `web`.
3. Add the environment variable `VITE_RPC_URL` set to your Sepolia RPC URL.
4. Deploy. `web/vercel.json` already handles page routing.

## Limitations

- **Local chain only so far.** History is permanent only on a shared network, not on one laptop.
- **Files stay in one browser.** Another computer can verify a file but cannot open the original.
- **Files are not encrypted** at rest in the browser.
- **Similar image detection** compares only against images stored in the same browser. It is a visual hint, not proof.
- **Demo keys:** `web/src/lib/chain.js` contains Hardhat's public test keys for the role switch. They only work locally and must never hold real funds.
- **Reading history from events** will slow down with thousands of records; an indexer would fix this.
- **No Section 63 certificate:** the app records the hash but does not issue the legal certificate.

## Troubleshooting

| Problem | Fix |
|---|---|
| Red bar "Cannot reach the chain" | Start `npx hardhat node`, then rerun the deploy script |
| Evidence missing after a restart | The local chain was reset. Rerun the deploy script and create the case again |
| "EvidenceNotFound" in the browser console | The page is using an old address. Refresh the browser |
| "nonce has already been used" | Refresh the page and try again |
| Tamper demo asks for the file | The file was registered in another browser. Load the original file again |
| Build crashes with "heap out of memory" | Close other heavy apps and run the build again |
| Port 5173 or 8545 already in use | Stop the old process, or close the old terminal |

## Submission

- **Challenge:** FOR01, EvidenceChain (Tamper-Evident Digital Evidence Vault)
- **Participant:** Aditya Gupta (solo)
- **Repository:** https://github.com/AdityaGupta-source/evidencechain
- **Presentation:** `presentation/EvidenceChain_FOR01_v2.pptx`
- **Deployed link:** not yet. See [Deploying](#deploying).
