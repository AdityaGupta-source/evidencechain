import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";

export default buildModule("EvidenceChainModule", (m) => {
  const evidenceChain = m.contract("EvidenceChain");
  return { evidenceChain };
});
