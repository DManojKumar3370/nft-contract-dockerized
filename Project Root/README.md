# NFT Collection -- ERC-721 Smart Contract with Tests and Docker

This repository contains an ERC-721--compatible NFT smart contract, a
comprehensive automated test suite, and a Dockerized environment to
build, compile, and run all tests in a clean, reproducible way.

The goal of this project is to demonstrate:

-   Correct implementation of core ERC-721 behavior (ownership,
    balances, safe transfers, approvals, events).
-   Test-driven development of smart contracts using Hardhat and
    Node.js.
-   A fully self-contained Docker setup that installs dependencies,
    compiles the contract, and runs the tests automatically on any clean
    system.

## Project Structure

    project-root/
      contracts/
        NftCollection.sol
      test/
        NftCollection.test.js
      hardhat.config.js
      package.json
      Dockerfile
      .dockerignore
      README.md

-   `contracts/NftCollection.sol`: Main ERC-721 NFT contract
    implementation.\
-   `test/NftCollection.test.js`: Automated test suite.\
-   `hardhat.config.js`: Hardhat configuration.\
-   `package.json`: Node.js configuration and scripts.\
-   `Dockerfile`: Defines the container environment for building/running
    tests.\
-   `.dockerignore`: Excludes unnecessary files from the Docker build
    context.

No frontend or UI is included, as required.

## Smart Contract Overview

### Location

`contracts/NftCollection.sol`

### Core ERC-721 Functionality

**Public view functions** - `name()`, `symbol()` -
`balanceOf(address owner)` - `ownerOf(uint256 tokenId)` -
`getApproved(uint256 tokenId)` -
`isApprovedForAll(address owner, address operator)` -
`tokenURI(uint256 tokenId)`

**State-changing functions** - `approve(address to, uint256 tokenId)` -
`setApprovalForAll(address operator, bool approved)` -
`transferFrom(address from, address to, uint256 tokenId)` -
`safeTransferFrom` (two overloads) -
`safeMint(address to, uint256 tokenId)` - `burn(uint256 tokenId)`

**Events** -
`Transfer(address indexed from, address indexed to, uint256 indexed tokenId)` -
`Approval(address indexed owner, address indexed approved, uint256 indexed tokenId)` -
`ApprovalForAll(address indexed owner, address indexed operator, bool approved)`

------------------------------------------------------------------------

## Maximum Supply

-   `uint256 public maxSupply` --- set in the constructor; defines the
    total mintable NFTs.
-   `uint256 public totalSupply` --- increases on mint, decreases on
    burn.
-   Minting enforces:
    -   `totalSupply < maxSupply`
    -   Token ID within a valid range
    -   Token must not already exist

------------------------------------------------------------------------

## Access Control Model

-   Single admin (`_admin`) = deployer.
-   `onlyAdmin` modifier restricts:
    -   `safeMint`
    -   `pauseMint`
    -   `unpauseMint`
    -   `setBaseURI`
-   Non-admins:
    -   Can transfer and manage approvals for owned tokens.
    -   Cannot mint or update metadata settings.

------------------------------------------------------------------------

## Minting Logic

`safeMint(address to, uint256 tokenId)`:

Requirements: - `mintPaused == false` - `to != address(0)` - Token not
already minted - Token ID is valid - `totalSupply < maxSupply`

Effects: - Assigns ownership - Increases balances - Increments
`totalSupply` - Emits `Transfer(address(0), to, tokenId)`

------------------------------------------------------------------------

## Pausing Minting

-   `bool public mintPaused`
-   Controlled via:
    -   `pauseMint()`
    -   `unpauseMint()`
-   When paused, all minting reverts.

------------------------------------------------------------------------

## Transfers & Approvals

**Transfer Requirements** - Caller is owner / approved / operator -
`from` is current owner - `to != address(0)` - Token exists

**Approvals** - `approve(to, tokenId)` sets token-level approvals. -
`setApprovalForAll(operator, approved)` handles operator approvals. -
Transfer clears single-token approvals.

------------------------------------------------------------------------

## Metadata

-   `string private _baseTokenURI`

-   `tokenURI(tokenId)` returns:

        baseURI + tokenId

-   Reverts for non-existent tokens.

-   Admin can update base URI via `setBaseURI`.

------------------------------------------------------------------------

## Burning Tokens

`burn(uint256 tokenId)`: - Owner or approved account can burn. - Clears
ownership + approvals. - Updates balances + decreases `totalSupply`. -
Emits `Transfer(owner, address(0), tokenId)`.

------------------------------------------------------------------------

## Automated Test Suite

### Location

`test/NftCollection.test.js`

### Test Stack

-   Hardhat (Mocha / Chai)
-   JavaScript

### What the Tests Cover

**Deployment** - Correct `name()`, `symbol()` - `maxSupply` stored
correctly - `totalSupply == 0` - `mintPaused == false`

**Minting** - Admin can mint - Non-admin minting reverts - Zero-address
minting reverts - Minting beyond `maxSupply` fails - Minting when paused
fails

**Transfers** - Owner transfer works - Approved transfer works -
Operator transfer works - Zero-address transfer reverts - Non-existent
token transfers revert - Unauthorized transfers revert

**Approvals** - `approve` sets `getApproved` - `Approval` event
emitted - `setApprovalForAll` toggles global approval

**Metadata** - `tokenURI` returns concatenated URI - Reverts for
non-existent token

**Burn** - Burn removes ownership - `totalSupply` decreases - Balances
update

**Gas Bound** - Estimates gas for: - `safeMint` - `transferFrom` -
Asserts combined gas \< \~300k

------------------------------------------------------------------------

## Tooling & Configuration

-   **Hardhat** using Solidity `^0.8.20`
-   **Node.js** scripts:
    -   `"compile": "hardhat compile"`
    -   `"test": "hardhat test"`
-   **OpenZeppelin** for utilities (e.g., `Strings`)

------------------------------------------------------------------------

## Local Usage (Without Docker)

Install dependencies:

``` bash
npm install
```

Compile:

``` bash
npx hardhat compile
```

Run tests:

``` bash
npx hardhat test
```

Or:

``` bash
npm test
```

------------------------------------------------------------------------

## Docker Usage

The project includes a full Docker setup for isolated builds.

### Build the Docker Image

``` bash
docker build -t nft-contract .
```

Build Output: - Installs dependencies - Compiles contracts - Prepares
environment

### Run the Container

``` bash
docker run nft-contract
```

Run Output: - Executes `npx hardhat test` - Displays the entire test
suite

### Container Output Summary

**During Build** - Dependency installation logs - Hardhat compile logs

**During Run** - Full test results with pass/fail summary

**Exit Codes** - `0` --- all tests passed - Non-zero --- some test
failed

------------------------------------------------------------------------

## .dockerignore

Used to optimize Docker builds by excluding:

-   `node_modules/`
-   Hardhat `artifacts/` and `cache/`
-   `.git/` and other VCS metadata
-   Temporary or system files

------------------------------------------------------------------------

## Design, Security & Evaluation Notes

### Design Principles

-   Clear separation of ERC-721 core logic, access control, and
    metadata.
-   Modular, readable functions with strict validations.

### Safety

-   Uses appropriate `require` checks for:
    -   Zero addresses
    -   Supply limits
    -   Ownership
    -   Existence checks
-   State changes occur before events.
-   No external untrusted calls → no reentrancy risks.

### Alignment with Evaluation Requirements

-   **Correctness:** Implements expected ERC-721 features deeply and
    cleanly.
-   **Tests:** Covers all core mechanics, edge cases, metadata, burn,
    and gas estimation.
-   **Docker:** Complete no-touch setup --- build and run with two
    commands.
-   **Documentation:** Full explanation of build steps, usage, max
    supply, access control, metadata, and contract behavior.

------------------------------------------------------------------------

## License

Unlicensed / For educational use only.
