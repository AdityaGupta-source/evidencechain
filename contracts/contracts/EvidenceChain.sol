// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

/// @title EvidenceChain - tamper-evident registry and chain of custody for digital evidence
/// @notice Only SHA-256 fingerprints and custody metadata are stored on-chain.
///         The evidence files themselves never leave the user's machine.
contract EvidenceChain {
    enum Role {
        None,
        Admin,
        Officer,
        Analyst,
        Court
    }

    struct Case {
        string title;
        address createdBy;
        uint64 createdAt;
        bool exists;
    }

    struct Evidence {
        uint256 id;
        bytes32 sha256Hash;
        string caseId;
        string fileName;
        string description;
        uint256 parentId; // 0 = original evidence; otherwise derived from (e.g. an analysis report)
        address registeredBy;
        address currentHolder;
        address pendingHolder; // address(0) when no transfer is pending
        uint64 registeredAt;
    }

    address public immutable admin;
    uint256 public evidenceCount;

    mapping(address => Role) public roles;
    mapping(address => string) public displayNames;
    mapping(string => Case) private cases;
    string[] private caseIds;
    mapping(uint256 => Evidence) private evidences;
    mapping(string => uint256[]) private caseEvidence;
    mapping(bytes32 => uint256) public evidenceIdByHash;

    event RoleAssigned(address indexed account, Role role, string displayName);
    event CaseCreated(string caseId, string title, address indexed createdBy, uint64 timestamp);
    event EvidenceRegistered(
        uint256 indexed evidenceId,
        string caseId,
        bytes32 indexed sha256Hash,
        string fileName,
        uint256 parentId,
        address indexed registeredBy,
        uint64 timestamp
    );
    event TransferInitiated(uint256 indexed evidenceId, address indexed from, address indexed to, string note, uint64 timestamp);
    event TransferAccepted(uint256 indexed evidenceId, address indexed from, address indexed to, uint64 timestamp);
    event TransferCancelled(uint256 indexed evidenceId, address indexed by, uint64 timestamp);
    event VerificationLogged(uint256 indexed evidenceId, address indexed verifier, bytes32 submittedHash, bool matched, uint64 timestamp);

    error NotAuthorized();
    error CaseAlreadyExists();
    error CaseNotFound();
    error EvidenceNotFound();
    error DuplicateEvidence(uint256 existingId);
    error InvalidRecipient();
    error TransferPending();
    error NoPendingTransfer();

    modifier onlyAdmin() {
        if (msg.sender != admin) revert NotAuthorized();
        _;
    }

    modifier onlyRole(Role role) {
        if (roles[msg.sender] != role) revert NotAuthorized();
        _;
    }

    modifier evidenceExists(uint256 id) {
        if (id == 0 || id > evidenceCount) revert EvidenceNotFound();
        _;
    }

    constructor() {
        admin = msg.sender;
        roles[msg.sender] = Role.Admin;
        displayNames[msg.sender] = "Admin";
        emit RoleAssigned(msg.sender, Role.Admin, "Admin");
    }

    // ---------------------------------------------------------------- roles

    function assignRole(address account, Role role, string calldata displayName) external onlyAdmin {
        if (account == admin) revert NotAuthorized();
        roles[account] = role;
        displayNames[account] = displayName;
        emit RoleAssigned(account, role, displayName);
    }

    // ---------------------------------------------------------------- cases

    function createCase(string calldata caseId, string calldata title) external onlyRole(Role.Officer) {
        if (cases[caseId].exists) revert CaseAlreadyExists();
        cases[caseId] = Case(title, msg.sender, uint64(block.timestamp), true);
        caseIds.push(caseId);
        emit CaseCreated(caseId, title, msg.sender, uint64(block.timestamp));
    }

    // ---------------------------------------------------------------- evidence

    /// @notice Officers register original evidence (parentId = 0).
    ///         Analysts register derived artefacts such as reports (parentId = an evidence they hold).
    function registerEvidence(
        string calldata caseId,
        bytes32 sha256Hash,
        string calldata fileName,
        string calldata description,
        uint256 parentId
    ) external returns (uint256 id) {
        if (!cases[caseId].exists) revert CaseNotFound();
        uint256 existing = evidenceIdByHash[sha256Hash];
        if (existing != 0) revert DuplicateEvidence(existing);

        Role role = roles[msg.sender];
        if (parentId == 0) {
            if (role != Role.Officer) revert NotAuthorized();
        } else {
            if (parentId > evidenceCount) revert EvidenceNotFound();
            Evidence storage parent = evidences[parentId];
            if (role != Role.Analyst || parent.currentHolder != msg.sender) revert NotAuthorized();
            if (keccak256(bytes(parent.caseId)) != keccak256(bytes(caseId))) revert CaseNotFound();
        }

        id = ++evidenceCount;
        evidences[id] = Evidence({
            id: id,
            sha256Hash: sha256Hash,
            caseId: caseId,
            fileName: fileName,
            description: description,
            parentId: parentId,
            registeredBy: msg.sender,
            currentHolder: msg.sender,
            pendingHolder: address(0),
            registeredAt: uint64(block.timestamp)
        });
        evidenceIdByHash[sha256Hash] = id;
        caseEvidence[caseId].push(id);

        emit EvidenceRegistered(id, caseId, sha256Hash, fileName, parentId, msg.sender, uint64(block.timestamp));
    }

    // ---------------------------------------------------------------- custody

    /// @notice Step 1 of a handover: the current holder names the recipient.
    function initiateTransfer(uint256 id, address to, string calldata note) external evidenceExists(id) {
        Evidence storage ev = evidences[id];
        if (ev.currentHolder != msg.sender) revert NotAuthorized();
        if (ev.pendingHolder != address(0)) revert TransferPending();
        Role toRole = roles[to];
        if (to == msg.sender || toRole == Role.None || toRole == Role.Admin) revert InvalidRecipient();

        ev.pendingHolder = to;
        emit TransferInitiated(id, msg.sender, to, note, uint64(block.timestamp));
    }

    /// @notice Step 2 of a handover: the recipient confirms receipt.
    function acceptTransfer(uint256 id) external evidenceExists(id) {
        Evidence storage ev = evidences[id];
        if (ev.pendingHolder == address(0)) revert NoPendingTransfer();
        if (ev.pendingHolder != msg.sender || roles[msg.sender] == Role.None) revert NotAuthorized();

        address from = ev.currentHolder;
        ev.currentHolder = msg.sender;
        ev.pendingHolder = address(0);
        emit TransferAccepted(id, from, msg.sender, uint64(block.timestamp));
    }

    /// @notice The sender withdraws, or the recipient refuses, a pending handover.
    function cancelTransfer(uint256 id) external evidenceExists(id) {
        Evidence storage ev = evidences[id];
        if (ev.pendingHolder == address(0)) revert NoPendingTransfer();
        if (msg.sender != ev.currentHolder && msg.sender != ev.pendingHolder) revert NotAuthorized();

        ev.pendingHolder = address(0);
        emit TransferCancelled(id, msg.sender, uint64(block.timestamp));
    }

    // ---------------------------------------------------------------- verification

    /// @notice Free, read-only check. Anyone can call it without a wallet.
    function verify(uint256 id, bytes32 submittedHash) external view evidenceExists(id) returns (bool) {
        return evidences[id].sha256Hash == submittedHash;
    }

    /// @notice Records a verification attempt on-chain so it appears in the audit trail.
    function logVerification(uint256 id, bytes32 submittedHash) external evidenceExists(id) returns (bool matched) {
        if (roles[msg.sender] == Role.None) revert NotAuthorized();
        matched = evidences[id].sha256Hash == submittedHash;
        emit VerificationLogged(id, msg.sender, submittedHash, matched, uint64(block.timestamp));
    }

    // ---------------------------------------------------------------- views

    function getCase(string calldata caseId) external view returns (Case memory) {
        if (!cases[caseId].exists) revert CaseNotFound();
        return cases[caseId];
    }

    function getCaseIds() external view returns (string[] memory) {
        return caseIds;
    }

    function getCaseEvidenceIds(string calldata caseId) external view returns (uint256[] memory) {
        return caseEvidence[caseId];
    }

    function getEvidence(uint256 id) external view evidenceExists(id) returns (Evidence memory) {
        return evidences[id];
    }
}
