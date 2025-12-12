pragma solidity ^0.8.20;
import "@openzeppelin/contracts/utils/Strings.sol";

contract NftCollection {
    using Strings for uint256;

    string private _name;
    string private _symbol;
    uint256 public maxSupply;
    uint256 public totalSupply;

    mapping(uint256 => address) private _owners;
    mapping(address => uint256) private _balances;
    mapping(uint256 => address) private _tokenApprovals;
    mapping(address => mapping(address => bool)) private _operatorApprovals;

    address private _admin;
    bool public mintPaused;
    string private _baseTokenURI;

    event Transfer(address indexed from, address indexed to, uint256 indexed tokenId);
    event Approval(address indexed owner, address indexed approved, uint256 indexed tokenId);
    event ApprovalForAll(address indexed owner, address indexed operator, bool approved);

    modifier onlyAdmin() {
        require(msg.sender == _admin, "Not admin");
        _;
    }

    modifier exists(uint256 tokenId) {
        require(_exists(tokenId), "Nonexistent token");
        _;
    }

    constructor(string memory name_, string memory symbol_, uint256 maxSupply_, string memory baseURI_) {
        _name = name_;
        _symbol = symbol_;
        maxSupply = maxSupply_;
        _baseTokenURI = baseURI_;
        _admin = msg.sender;
        mintPaused = false;
    }

    function name() external view returns (string memory) {
        return _name;
    }

    function symbol() external view returns (string memory) {
        return _symbol;
    }

    function balanceOf(address owner) public view returns (uint256) {
        require(owner != address(0), "Zero address");
        return _balances[owner];
    }

    function ownerOf(uint256 tokenId) public view exists(tokenId) returns (address) {
        return _owners[tokenId];
    }

    function getApproved(uint256 tokenId) public view exists(tokenId) returns (address) {
        return _tokenApprovals[tokenId];
    }

    function isApprovedForAll(address owner, address operator) public view returns (bool) {
        return _operatorApprovals[owner][operator];
    }

    function tokenURI(uint256 tokenId) public view exists(tokenId) returns (string memory) {
        return string(abi.encodePacked(_baseTokenURI, tokenId.toString()));
    }

    function pauseMint() external onlyAdmin {
        mintPaused = true;
    }

    function unpauseMint() external onlyAdmin {
        mintPaused = false;
    }

    function setBaseURI(string calldata newBase) external onlyAdmin {
        _baseTokenURI = newBase;
    }

    function safeMint(address to, uint256 tokenId) external onlyAdmin {
        _safeMint(to, tokenId, "");
    }

    function burn(uint256 tokenId) external {
        address owner = ownerOf(tokenId);
        require(_isApprovedOrOwner(msg.sender, tokenId), "Not approved or owner");
        _approve(address(0), tokenId);
        _balances[owner] -= 1;
        delete _owners[tokenId];
        totalSupply -= 1;
        emit Transfer(owner, address(0), tokenId);
    }

    function _safeMint(address to, uint256 tokenId, bytes memory) internal {
        require(!mintPaused, "Mint paused");
        require(to != address(0), "Zero address");
        require(!_exists(tokenId), "Already minted");
        require(totalSupply < maxSupply, "Max supply");
        require(tokenId > 0 && tokenId <= maxSupply, "Invalid tokenId");
        _owners[tokenId] = to;
        _balances[to] += 1;
        totalSupply += 1;
        emit Transfer(address(0), to, tokenId);
    }

    function approve(address to, uint256 tokenId) external {
        address owner = ownerOf(tokenId);
        require(to != owner, "Approve to owner");
        require(msg.sender == owner || isApprovedForAll(owner, msg.sender), "Not owner nor operator");
        _approve(to, tokenId);
    }

    function setApprovalForAll(address operator, bool approved) external {
        require(operator != msg.sender, "Approve self");
        _operatorApprovals[msg.sender][operator] = approved;
        emit ApprovalForAll(msg.sender, operator, approved);
    }

    function transferFrom(address from, address to, uint256 tokenId) public {
        require(_isApprovedOrOwner(msg.sender, tokenId), "Not approved or owner");
        require(ownerOf(tokenId) == from, "Wrong from");
        require(to != address(0), "Zero address");
        _approve(address(0), tokenId);
        _balances[from] -= 1;
        _balances[to] += 1;
        _owners[tokenId] = to;
        emit Transfer(from, to, tokenId);
    }

    function safeTransferFrom(address from, address to, uint256 tokenId) external {
        safeTransferFrom(from, to, tokenId, "");
    }

    function safeTransferFrom(address from, address to, uint256 tokenId, bytes memory) public {
        transferFrom(from, to, tokenId);
    }

    function _exists(uint256 tokenId) internal view returns (bool) {
        return _owners[tokenId] != address(0);
    }

    function _isApprovedOrOwner(address spender, uint256 tokenId) internal view exists(tokenId) returns (bool) {
        address owner = ownerOf(tokenId);
        return (spender == owner || getApproved(tokenId) == spender || isApprovedForAll(owner, spender));
    }

    function _approve(address to, uint256 tokenId) internal {
        _tokenApprovals[tokenId] = to;
        emit Approval(ownerOf(tokenId), to, tokenId);
    }
}
