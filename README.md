# EvidenceChain: Tamper-Evident Digital Evidence Vault

**HACKDAY 2.0 · Challenge FOR01 (ForensicTech)**

Upload evidence, lock its SHA-256 fingerprint on the blockchain, and prove instantly whether it has been tampered with and who handled it at every step.

> Prototype using synthetic data only. Not for real casework.

## How it works

- **Files never leave the browser.** SHA-256 is computed client-side, and the file is kept in the browser's IndexedDB.
- **Only fingerprints and custody events go on-chain** (`contracts/contracts/EvidenceChain.sol`).
- **Roles:** Admin, Officer, Analyst, Court. Only Officers open cases and register original evidence. Analysts can attach reports derived from evidence they hold.
- **Two-step handover:** the current custodian sends, and the recipient must accept (or refuse).
- **Verification:** anyone can check a file on `/verify` without a wallet. Role holders can log checks on-chain, and failed checks show up in red on the timeline.
- **Tamper alerts:** the dashboard lists every failed check across all cases.
- **Admin panel:** add, edit or remove Officers, Analysts and Court users. Removed users cannot accept pending handovers.
- **Similar image detection:** warns when a file looks like a resized or re-saved copy of registered evidence (a visual hint, not proof). Try `sample-evidence/fraud_screenshot.png`, then verify `fraud_screenshot_resaved.jpg`.
- **Activity log:** a searchable feed of every on-chain action.
- **Evidence search and preview:** find evidence by name, case or fingerprint, and view it in the app.
- **Tamper demo:** flips 1 byte of the original file live and shows the fingerprint mismatch.
- **Court report:** a PDF with the custody timeline, transaction hashes, and a QR code that opens the verify page.

## Project layout

```
contracts/        Hardhat 3 project: EvidenceChain.sol, tests, deploy script
web/              React (Vite) + Tailwind + ethers.js frontend
sample-evidence/  Synthetic files for the demo
```

## Run locally

```powershell
# 1. Start a local blockchain (keep this terminal open)
cd contracts
npm install
npx hardhat node

# 2. In a second terminal: deploy, assign demo roles, write web/src/contract/deployment.json
cd contracts
npx hardhat run scripts/deploy-local.ts --network localhost

# 3. In a third terminal: start the web app at http://localhost:5173
cd web
npm install
npm run dev
```

Use the **Admin / Officer / Analyst / Court** switch in the header to act as each role.
Restarting `hardhat node` wipes the chain, so re-run step 2 afterwards.

## Tests

```powershell
cd contracts
npx hardhat test
```

## Demo script (about 3 minutes)

1. **Officer:** create case `CYB-2026-041`, then register `sample-evidence/chat_export_victim_phone.txt`.
2. **Officer:** hand the evidence over to the Analyst. Then as **Analyst:** accept it.
3. **Analyst:** click *Simulate tampering* to show the red TAMPERED result, then record the failed check on-chain.
4. **Analyst:** hand over to Court. Then as **Court:** accept it and verify the original file on `/verify` (INTACT).
5. Download the court report PDF and scan its QR code.

## Tech

Solidity 0.8.28 · Hardhat 3 · ethers v6 · React 19 · Vite · Tailwind v4 · jsPDF · qrcode · idb-keyval
