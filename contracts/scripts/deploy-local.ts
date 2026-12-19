// Deploys EvidenceChain to the local Hardhat node, assigns demo roles to the
// default Hardhat accounts, and writes the address + ABI into the web app.
//
//   npx hardhat node                                         (terminal 1)
//   npx hardhat run scripts/deploy-local.ts --network localhost   (terminal 2)
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { network } from "hardhat";

const { ethers } = await network.getOrCreate();
const [admin, officer, analyst, court] = await ethers.getSigners();

const chain = await ethers.deployContract("EvidenceChain");
const deployReceipt = await chain.deploymentTransaction()!.wait();
const address = await chain.getAddress();
const deployBlock = deployReceipt!.blockNumber;

const Role = { Officer: 2, Analyst: 3, Court: 4 };
await (await chain.assignRole(officer.address, Role.Officer, "Officer A. Rao")).wait();
await (await chain.assignRole(analyst.address, Role.Analyst, "Analyst P. Mehta")).wait();
await (await chain.assignRole(court.address, Role.Court, "Court Clerk S. Iyer")).wait();

const artifact = JSON.parse(
  readFileSync("artifacts/contracts/EvidenceChain.sol/EvidenceChain.json", "utf8"),
);
const { chainId } = await ethers.provider.getNetwork();

const outDir = "../web/src/contract";
mkdirSync(outDir, { recursive: true });
writeFileSync(
  `${outDir}/deployment.json`,
  JSON.stringify({ address, chainId: Number(chainId), deployBlock, abi: artifact.abi }, null, 2),
);

console.log(`EvidenceChain deployed to ${address} (chainId ${chainId})`);
console.log(`Admin   ${admin.address}`);
console.log(`Officer ${officer.address}`);
console.log(`Analyst ${analyst.address}`);
console.log(`Court   ${court.address}`);
console.log(`Wrote ${outDir}/deployment.json`);
