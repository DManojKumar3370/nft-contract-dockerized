const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("NftCollection", function () {
  async function deployFixture() {
    const [admin, user1, user2, operator] = await ethers.getSigners();
    const Nft = await ethers.getContractFactory("NftCollection");
    const maxSupply = 100;
    const baseURI = "https://example.com/metadata/";
    const nft = await Nft.deploy("MyNFT", "MNFT", maxSupply, baseURI);
    await nft.waitForDeployment();
    return { nft, admin, user1, user2, operator, maxSupply, baseURI };
  }

  describe("Deployment", function () {
    it("sets basic config correctly", async function () {
      const { nft, maxSupply } = await deployFixture();
      expect(await nft.name()).to.equal("MyNFT");
      expect(await nft.symbol()).to.equal("MNFT");
      expect(await nft.maxSupply()).to.equal(maxSupply);
      expect(await nft.totalSupply()).to.equal(0);
      expect(await nft.mintPaused()).to.equal(false);
    });
  });

  describe("Minting", function () {
    it("allows admin to mint", async function () {
      const { nft, admin, user1 } = await deployFixture();
      await nft.connect(admin).safeMint(user1.address, 1);
      expect(await nft.totalSupply()).to.equal(1);
      expect(await nft.balanceOf(user1.address)).to.equal(1);
      expect(await nft.ownerOf(1)).to.equal(user1.address);
    });

    it("reverts non-admin mint", async function () {
      const { nft, user1, user2 } = await deployFixture();
      await expect(nft.connect(user1).safeMint(user2.address, 1)).to.be.revertedWith("Not admin");
    });

    it("reverts mint to zero address", async function () {
      const { nft } = await deployFixture();
      await expect(
        nft.safeMint(ethers.ZeroAddress, 1)
      ).to.be.revertedWith("Zero address");
    });

    it("reverts mint when max supply reached", async function () {
      const { nft, admin, maxSupply } = await deployFixture();
      for (let i = 1; i <= maxSupply; i++) {
        await nft.connect(admin).safeMint(admin.address, i);
      }
      await expect(
        nft.connect(admin).safeMint(admin.address, maxSupply + 1)
      ).to.be.revertedWith("Max supply");
    });

    it("reverts mint when paused", async function () {
      const { nft, admin, user1 } = await deployFixture();
      await nft.connect(admin).pauseMint();
      await expect(
        nft.connect(admin).safeMint(user1.address, 1)
      ).to.be.revertedWith("Mint paused");
    });
  });

  describe("Transfers and approvals", function () {
    it("allows owner transfer", async function () {
      const { nft, admin, user1, user2 } = await deployFixture();
      await nft.connect(admin).safeMint(user1.address, 1);
      await nft.connect(user1).transferFrom(user1.address, user2.address, 1);
      expect(await nft.ownerOf(1)).to.equal(user2.address);
      expect(await nft.balanceOf(user1.address)).to.equal(0);
      expect(await nft.balanceOf(user2.address)).to.equal(1);
    });

    it("allows approved address to transfer", async function () {
      const { nft, admin, user1, user2 } = await deployFixture();
      await nft.connect(admin).safeMint(user1.address, 1);
      await nft.connect(user1).approve(user2.address, 1);
      await nft.connect(user2).transferFrom(user1.address, user2.address, 1);
      expect(await nft.ownerOf(1)).to.equal(user2.address);
    });

    it("allows operator to transfer", async function () {
      const { nft, admin, user1, operator } = await deployFixture();
      await nft.connect(admin).safeMint(user1.address, 1);
      await nft.connect(user1).setApprovalForAll(operator.address, true);
      await nft.connect(operator).transferFrom(user1.address, operator.address, 1);
      expect(await nft.ownerOf(1)).to.equal(operator.address);
    });

    it("reverts transfer to zero address", async function () {
      const { nft, admin, user1 } = await deployFixture();
      await nft.connect(admin).safeMint(user1.address, 1);
      await expect(
        nft.connect(user1).transferFrom(user1.address, ethers.ZeroAddress, 1)
      ).to.be.revertedWith("Zero address");
    });

    it("reverts transfer of nonexistent token", async function () {
      const { nft, user1 } = await deployFixture();
      await expect(
        nft.connect(user1).transferFrom(user1.address, user1.address, 999)
      ).to.be.revertedWith("Nonexistent token");
    });

    it("revokes operator and prevents transfer", async function () {
      const { nft, admin, user1, operator } = await deployFixture();
      await nft.connect(admin).safeMint(user1.address, 1);
      await nft.connect(user1).setApprovalForAll(operator.address, true);
      await nft.connect(user1).setApprovalForAll(operator.address, false);
      await expect(
        nft.connect(operator).transferFrom(user1.address, operator.address, 1)
      ).to.be.revertedWith("Not approved or owner");
    });
  });

  describe("Metadata", function () {
    it("returns correct tokenURI", async function () {
      const { nft, admin, user1, baseURI } = await deployFixture();
      await nft.connect(admin).safeMint(user1.address, 1);
      const uri = await nft.tokenURI(1);
      expect(uri).to.equal(baseURI + "1");
    });

    it("reverts tokenURI for nonexistent token", async function () {
      const { nft } = await deployFixture();
      await expect(nft.tokenURI(1)).to.be.revertedWith("Nonexistent token");
    });
  });

  describe("Burn", function () {
    it("burns and clears ownership", async function () {
      const { nft, admin, user1 } = await deployFixture();
      await nft.connect(admin).safeMint(user1.address, 1);
      await nft.connect(user1).burn(1);
      await expect(nft.ownerOf(1)).to.be.revertedWith("Nonexistent token");
      expect(await nft.totalSupply()).to.equal(0);
      expect(await nft.balanceOf(user1.address)).to.equal(0);
    });
  });

  describe("Gas check", function () {
    it("mint + transfer uses reasonable gas", async function () {
      const { nft, admin, user1, user2 } = await deployFixture();

      const gasMint = await nft.connect(admin).safeMint.estimateGas(user1.address, 1);
      const gasTransfer = await nft
        .connect(user1)
        .transferFrom.estimateGas(user1.address, user2.address, 1);

      const totalGas = gasMint + gasTransfer;
      // Just an arbitrary upper bound for the assignment
      expect(totalGas).to.be.lt(300000n);
    });
  });
});
