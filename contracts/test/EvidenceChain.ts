import { expect } from "chai";
import { network } from "hardhat";

const { ethers } = await network.getOrCreate();

const Role = { None: 0, Admin: 1, Officer: 2, Analyst: 3, Court: 4 };
const hashOf = (text: string) => ethers.sha256(ethers.toUtf8Bytes(text));

async function deploy() {
  const [admin, officer, analyst, court, outsider] = await ethers.getSigners();
  const chain = await ethers.deployContract("EvidenceChain");
  await chain.assignRole(officer.address, Role.Officer, "Officer Rao");
  await chain.assignRole(analyst.address, Role.Analyst, "Analyst Mehta");
  await chain.assignRole(court.address, Role.Court, "Court Clerk");
  await chain.connect(officer).createCase("CYB-2026-041", "Online fraud");
  return { chain, admin, officer, analyst, court, outsider };
}

describe("EvidenceChain", function () {
  it("lets only the admin assign roles", async function () {
    const { chain, outsider } = await deploy();
    await expect(chain.connect(outsider).assignRole(outsider.address, Role.Court, "x"))
      .to.be.revertedWithCustomError(chain, "NotAuthorized");
  });

  it("lets only officers create cases, and rejects duplicates", async function () {
    const { chain, officer, analyst } = await deploy();
    await expect(chain.connect(analyst).createCase("C2", "t")).to.be.revertedWithCustomError(chain, "NotAuthorized");
    await expect(chain.connect(officer).createCase("CYB-2026-041", "again"))
      .to.be.revertedWithCustomError(chain, "CaseAlreadyExists");
    expect(await chain.getCaseIds()).to.deep.equal(["CYB-2026-041"]);
  });

  it("registers evidence and verifies intact vs tampered files", async function () {
    const { chain, officer } = await deploy();
    const original = hashOf("screenshot bytes");
    await expect(chain.connect(officer).registerEvidence("CYB-2026-041", original, "chat.png", "Seized chat", 0))
      .to.emit(chain, "EvidenceRegistered");

    expect(await chain.verify(1, original)).to.equal(true);
    expect(await chain.verify(1, hashOf("screenshot bytes!"))).to.equal(false);
    expect(await chain.evidenceIdByHash(original)).to.equal(1n);

    await expect(chain.connect(officer).registerEvidence("CYB-2026-041", original, "copy.png", "", 0))
      .to.be.revertedWithCustomError(chain, "DuplicateEvidence").withArgs(1n);
  });

  it("runs a two-step custody handover: officer -> analyst -> court", async function () {
    const { chain, officer, analyst, court, outsider } = await deploy();
    await chain.connect(officer).registerEvidence("CYB-2026-041", hashOf("cctv"), "cctv.mp4", "", 0);

    await expect(chain.connect(analyst).initiateTransfer(1, court.address, "")).to.be.revertedWithCustomError(chain, "NotAuthorized");
    await expect(chain.connect(officer).initiateTransfer(1, outsider.address, "")).to.be.revertedWithCustomError(chain, "InvalidRecipient");

    await chain.connect(officer).initiateTransfer(1, analyst.address, "For frame analysis");
    await expect(chain.connect(court).acceptTransfer(1)).to.be.revertedWithCustomError(chain, "NotAuthorized");
    await expect(chain.connect(analyst).acceptTransfer(1)).to.emit(chain, "TransferAccepted");
    expect((await chain.getEvidence(1)).currentHolder).to.equal(analyst.address);

    await chain.connect(analyst).initiateTransfer(1, court.address, "For trial");
    await chain.connect(court).cancelTransfer(1);
    expect((await chain.getEvidence(1)).pendingHolder).to.equal(ethers.ZeroAddress);
  });

  it("lets an analyst register a derived report only for evidence they hold", async function () {
    const { chain, officer, analyst } = await deploy();
    await chain.connect(officer).registerEvidence("CYB-2026-041", hashOf("cctv"), "cctv.mp4", "", 0);
    await expect(chain.connect(analyst).registerEvidence("CYB-2026-041", hashOf("report"), "report.pdf", "", 1))
      .to.be.revertedWithCustomError(chain, "NotAuthorized");

    await chain.connect(officer).initiateTransfer(1, analyst.address, "");
    await chain.connect(analyst).acceptTransfer(1);
    await chain.connect(analyst).registerEvidence("CYB-2026-041", hashOf("report"), "report.pdf", "Frame analysis", 1);
    expect((await chain.getEvidence(2)).parentId).to.equal(1n);
  });

  it("stops a removed user from accepting a pending handover", async function () {
    const { chain, officer, analyst } = await deploy();
    await chain.connect(officer).registerEvidence("CYB-2026-041", hashOf("cctv"), "cctv.mp4", "", 0);
    await chain.connect(officer).initiateTransfer(1, analyst.address, "");
    await chain.assignRole(analyst.address, Role.None, "Analyst Mehta");
    await expect(chain.connect(analyst).acceptTransfer(1)).to.be.revertedWithCustomError(chain, "NotAuthorized");
  });

  it("logs verification attempts on-chain", async function () {
    const { chain, officer, court } = await deploy();
    const h = hashOf("cctv");
    await chain.connect(officer).registerEvidence("CYB-2026-041", h, "cctv.mp4", "", 0);
    await expect(chain.connect(court).logVerification(1, hashOf("edited")))
      .to.emit(chain, "VerificationLogged");
  });
});
