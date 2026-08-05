import { network } from "hardhat";            // Acesso à rede de teste do Hardhat

// Mantendo exatamente a sua estrutura!
const { ethers } = await network.create();

async function main() {
  // Pega a primeira conta gerada pelo node (Account #0)
  const [deployer] = await ethers.getSigners();
  console.log("🚀 Fazendo o deploy com a conta:", deployer.address);

  // 1. Deploy do ERC-20
  console.log("Fazendo deploy do TokenPMissao...");
  // O construtor pede (recipient, initialOwner)
  const token = await ethers.deployContract("TokenPMissao", [deployer.address, deployer.address]);
  await token.waitForDeployment();
  const tokenAddress = await token.getAddress();
  console.log("✅ TokenPMissao (ERC-20) publicado em:", tokenAddress);

  // 2. Deploy do ERC-721
  console.log("\nFazendo deploy do NFTsPMissao...");
  const initialPrice = ethers.parseUnits("100", 18); // Preço de 100 tokens
  // O construtor pede (initialOwner, paymentTokenAddress, initialPrice)
  const nft = await ethers.deployContract("NFTsPMissao", [deployer.address, tokenAddress, initialPrice]);
  await nft.waitForDeployment();
  const nftAddress = await nft.getAddress();
  console.log("✅ NFTsPMissao (ERC-721) publicado em:", nftAddress);

  console.log("\n=======================================================");
  console.log("Copie e cole estes endereços no seu React (index.js):");
  console.log(`export const TOKEN_ADDRESS = "${tokenAddress}";`);
  console.log(`export const NFT_ADDRESS = "${nftAddress}";`);
  console.log("=======================================================");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});