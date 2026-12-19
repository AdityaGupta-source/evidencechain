// Measures real gas per operation and SHA-256 time by file size, for the deck.
import { createHash, randomBytes, webcrypto } from "node:crypto";
import { network } from "hardhat";

const { ethers } = await network.getOrCreate();
const [, officer, analyst] = await ethers.getSigners();
const chain: any = await ethers.deployContract("EvidenceChain");
const gas = async (tx: Promise<any>) => Number((await (await tx).wait()).gasUsed);
await (await chain.assignRole(officer.address, 2, "Officer A. Rao")).wait();
await (await chain.assignRole(analyst.address, 3, "Analyst P. Mehta")).wait();

const h = "0x" + createHash("sha256").update("x").digest("hex");
const result = {
  createCase: await gas(chain.connect(officer).createCase("CYB-2026-041", "UPI fraud via fake loan app")),
  register: await gas(chain.connect(officer).registerEvidence("CYB-2026-041", h, "chat_export_victim_phone.txt", "Chat export seized from phone", 0)),
  send: await gas(chain.connect(officer).initiateTransfer(1, analyst.address, "Link analysis")),
  accept: await gas(chain.connect(analyst).acceptTransfer(1)),
  check: await gas(chain.connect(analyst).logVerification(1, h)),
};
console.log(JSON.stringify(result));

for (const mb of [1, 10, 100, 500]) {
  const buf = randomBytes(mb * 1024 * 1024);
  const times: number[] = [];
  for (let i = 0; i < 5; i++) {
    const t = performance.now();
    await webcrypto.subtle.digest("SHA-256", buf);
    times.push(performance.now() - t);
  }
  times.sort((a, b) => a - b);
  console.log(`hash ${mb}MB ${times[2].toFixed(1)}ms`);
}
