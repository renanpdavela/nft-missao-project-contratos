import { network } from "hardhat";            // Acesso à rede de teste do Hardhat
import { expect } from "chai";                // Verificação dos resultados dos testes

// Mantendo exatamente a sua estrutura!
const { ethers } = await network.create();    

describe("Contrato NFTsPMissao (ERC-721)", function () {
  
  // Função de preparação - Cria o estado inicial sem usar loadFixture
  async function deployContratos() {
    const [ owner, user1, user2 ] = await ethers.getSigners();
    
    // 1. Deploy do ERC-20 (TokenPMissao)
    const TokenPMissaoFactory = await ethers.getContractFactory("TokenPMissao");
    const token = await TokenPMissaoFactory.deploy(owner.address, owner.address);

    // Como o owner recebe todo o supply no deploy, transferimos 1000 tokens para o user1 poder testar a compra
    const mintAmount = ethers.parseUnits("1000", 18); 
    await token.transfer(user1.address, mintAmount);

    // 2. Deploy do ERC-721 (NFTsPMissao)
    const NFTFactory = await ethers.getContractFactory("NFTsPMissao");
    const initialPrice = ethers.parseUnits("100", 18); // Preço do NFT: 100 tokens
    const tokenAddress = await token.getAddress();
    
    // Construtor: initialOwner, paymentTokenAddress, initialPrice
    const nft = await NFTFactory.deploy(owner.address, tokenAddress, initialPrice);

    return { token, nft, owner, user1, user2, initialPrice };
  }

  describe("Deployment", function () {
    it("Deve definir o owner, token de pagamento e preço inicial corretamente", async function () {
      const { token, nft, owner, initialPrice } = await deployContratos();

      expect(await nft.owner()).to.equal(owner.address);
      expect(await nft.paymentToken()).to.equal(await token.getAddress());
      expect(await nft.price()).to.equal(initialPrice);
    });
  });

  describe("Alteração de Preço (setPrice)", function () {
    it("Deve permitir que o owner altere o preço", async function () {
      const { nft } = await deployContratos();
      
      const novoPreco = ethers.parseUnits("200", 18);
      
      // Como a conta 0 já é o owner, não precisamos do connect
      await nft.setPrice(novoPreco);
      expect(await nft.price()).to.equal(novoPreco);
    });

    it("Não deve permitir alterar o preço se não for o owner", async function () {
      const { nft, user1 } = await deployContratos();
      const novoPreco = ethers.parseUnits("200", 18);

      // Usando o seu padrão de casting "(nft.connect(user) as any)"
      await expect((nft.connect(user1) as any).setPrice(novoPreco))
        .to.be.revertedWithCustomError(nft, "OwnableUnauthorizedAccount")
        .withArgs(user1.address);
    });
  });

  describe("Fluxo de Compra (buyNFT)", function () {
    it("Não deve permitir a compra se o usuário não aprovar o gasto no ERC-20", async function () {
      const { token, nft, user1 } = await deployContratos();
      const uri = "ipfs://QmSeuHash/1.json";

      // user1 tenta comprar sem dar approve no ERC-20
      await expect((nft.connect(user1) as any).buyNFT(uri))
        .to.be.revertedWithCustomError(token, "ERC20InsufficientAllowance");
    });

    it("Deve permitir a compra com aprovação, mintar o NFT e transferir os tokens para o owner", async function () {
      const { token, nft, owner, user1, initialPrice } = await deployContratos();
      const uri = "ipfs://QmSeuHash/1.json";
      const nftAddress = await nft.getAddress();

      // 1. O user1 aprova o contrato NFT a gastar seus tokens
      await (token.connect(user1) as any).approve(nftAddress, initialPrice);

      // 2. Salva o saldo do owner ANTES da venda
      const saldoOwnerAntes = await token.balanceOf(owner.address);

      // 3. O user1 efetua a compra
      await (nft.connect(user1) as any).buyNFT(uri);

      // 4. Verifica se o NFT foi cunhado para o user1 (ID começa em 1, conforme configuramos no contrato)
      expect(await nft.ownerOf(1)).to.equal(user1.address);

      // 5. Verifica se a URI foi atrelada corretamente
      expect(await nft.tokenURI(1)).to.equal(uri);

      // 6. Verifica se os tokens foram transferidos do user1 para o Owner
      const saldoOwnerDepois = await token.balanceOf(owner.address);
      expect(saldoOwnerDepois - saldoOwnerAntes).to.equal(initialPrice);
    });
  });
});