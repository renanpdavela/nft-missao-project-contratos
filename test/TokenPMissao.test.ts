import { network } from "hardhat";            // Acesso à rede de teste do Hardhat - Simula a blockchain
import { expect } from "chai";                // Verificação dos resultados dos testes

// Removemos completamente o createRequire e o loadFixture daqui!
const { ethers } = await network.create();    // Objeto de comunicação com a rede de teste do Hardhat

describe("TokenPMissao ERC-20", function () {
  
  // Função de preparação - Cria o estado inicial da blockchain para usar em cada teste
  async function deployContrato() {
    const [ owner, user ] = await ethers.getSigners();
    const TokenPMissaoFactory = await ethers.getContractFactory("TokenPMissao");

    // Parâmetro 1 (recipient)    = owner.address
    // Parâmetro 2 (initialOwner) = owner.address
    const TokenPMissao = await TokenPMissaoFactory.deploy(owner.address, owner.address);

    return { TokenPMissao, owner, user };
  }

  describe("Deployment", function () {
    it("Deve definir o owner corretamente", async function () {
      // Chamamos a fixture diretamente!
      const { TokenPMissao, owner } = await deployContrato();
      expect(await TokenPMissao.owner()).to.equal(owner.address);
    });

    it("O nome do token deve ser 'TokenPMissao' e o símbolo deve ser 'PMSS'", async function () {
      const { TokenPMissao } = await deployContrato();
      expect(await TokenPMissao.name()).to.equal("TokenPMissao");
      expect(await TokenPMissao.symbol()).to.equal("PMSS");
    });

    it("Deve entregar o suprimento inicial para a conta do recipient", async function () {
      const { TokenPMissao, owner } = await deployContrato();
      
      // Verifica se o saldo do owner (que foi o recipient) é igual ao total criado
      const totalSupply = await TokenPMissao.totalSupply();
      expect(await TokenPMissao.balanceOf(owner.address)).to.equal(totalSupply);
    });
  });

  describe("Pausar e Retomar", function () {
    it("Deve pausar e retomar o contrato", async function () {
      const { TokenPMissao, owner } = await deployContrato();
      
      // Pausa o contrato - Obs.: Não escrevemos "connect(owner)" porque o ao fazer o deploy
      // o contrato já é conectado à primeira conta chamada (signer 0), que é o owner
      await TokenPMissao.pause();
      expect(await TokenPMissao.paused()).to.be.true;

      // Retoma o contrato
      await TokenPMissao.unpause();
      expect(await TokenPMissao.paused()).to.be.false;
    });

    it("Não deve pausar se não for o owner", async function () {
      const { TokenPMissao, owner, user } = await deployContrato();
      
      // Tenta pausar o contrato com uma conta que não é o owner
      await expect((TokenPMissao.connect(user) as any).pause())
        .to.be.revertedWithCustomError(TokenPMissao, "OwnableUnauthorizedAccount");
    });
  });

  describe("Transferências", function () {
    it("Deve transferir tokens entre contas", async function () {
      const { TokenPMissao, user } = await deployContrato();
      
      const transferAmount = 50n; // Usamos 'n' para representar BigInt no JavaScript/TypeScript
      
      // Executa a transferência do owner para o user
      await TokenPMissao.transfer(user.address, transferAmount);

      // Verifica se o saldo do user mudou para o valor transferido
      expect(await TokenPMissao.balanceOf(user.address)).to.equal(transferAmount);
    });

    it("Não deve transferir se o contrato estiver pausado", async function () {
      const { TokenPMissao, user } = await deployContrato();
      
      const transferAmount = 50n;

      // Pausa o contrato
      await TokenPMissao.pause();

      // Tenta transferir tokens enquanto o contrato está pausado
      await expect(TokenPMissao.transfer(user.address, transferAmount))
        .to.be.revertedWithCustomError(TokenPMissao, "EnforcedPause");
    });

    it("Não deve transferir se o remetente não tiver saldo suficiente", async function () {
      const { TokenPMissao, owner, user } = await deployContrato();
      
      const transferAmount = 50n;

      // Tenta transferir tokens do user (que não tem saldo) para o owner
      await expect((TokenPMissao.connect(user) as any).transfer(owner.address, transferAmount))
        .to.be.revertedWithCustomError(TokenPMissao, "ERC20InsufficientBalance");
    });
  });

  describe("Aprovações e Transferências por Terceiros", function () {
    it("Deve permitir que um terceiro transfira tokens em nome do dono", async function () {
      const { TokenPMissao, owner, user } = await deployContrato();

      const approveAmount = 100n;
      const transferAmount = 50n;

      // Owner aprova o user para gastar tokens em seu nome
      await TokenPMissao.approve(user.address, approveAmount);

      // User transfere tokens do owner para si mesmo
      await (TokenPMissao.connect(user) as any).transferFrom(owner.address, user.address, transferAmount);

      // Verifica se o saldo do user aumentou corretamente
      expect(await TokenPMissao.balanceOf(user.address)).to.equal(transferAmount);
    });

    it("Deve conseguir verificar o saldo de tokens aprovados para um terceiro", async function () {
      const { TokenPMissao, owner, user } = await deployContrato();

      const approveAmount = 100n;

      // Owner aprova o user para gastar tokens em seu nome
      await TokenPMissao.approve(user.address, approveAmount);

      // Verifica se o saldo aprovado para o user é igual ao valor aprovado
      expect(await TokenPMissao.allowance(owner.address, user.address)).to.equal(approveAmount);
    });

    it("Não deve permitir transferências por terceiros se o contrato estiver pausado", async function () {
      const { TokenPMissao, owner, user } = await deployContrato();

      const approveAmount = 100n;

      // Owner aprova o user para gastar tokens em seu nome
      await TokenPMissao.approve(user.address, approveAmount);

      // Pausa o contrato
      await TokenPMissao.pause();

      // Tenta transferir tokens do owner para o user enquanto o contrato está pausado
      await expect((TokenPMissao.connect(user) as any).transferFrom(owner.address, user.address, 50n))
        .to.be.revertedWithCustomError(TokenPMissao, "EnforcedPause");
    });

    it("Não deve permitir transferências por terceiros se o saldo aprovado for insuficiente", async function () {
      const { TokenPMissao, owner, user } = await deployContrato();

      const approveAmount = 50n;

      // Owner aprova o user para gastar tokens em seu nome
      await TokenPMissao.approve(user.address, approveAmount);

      // Tenta transferir mais tokens do que o aprovado
      await expect((TokenPMissao.connect(user) as any).transferFrom(owner.address, user.address, 100n))
        .to.be.revertedWithCustomError(TokenPMissao, "ERC20InsufficientAllowance");
    });

    it("Não deve permitir transferências por terceiros se o dono não tiver saldo suficiente", async function () {
      const { TokenPMissao, owner, user } = await deployContrato();

      const approveAmount = 100n;

      // Owner aprova o user para gastar tokens em seu nome
      await TokenPMissao.approve(user.address, approveAmount);

      // Owner transfere quase todo o seu saldo para o user, deixando-o com pouco saldo
      const totalSupply = await TokenPMissao.totalSupply();
      await TokenPMissao.transfer(user.address, totalSupply - 10n); // Deixa apenas 10 tokens no owner

      // Tenta transferir mais tokens do que o dono possui
      await expect((TokenPMissao.connect(user) as any).transferFrom(owner.address, user.address, 50n))
        .to.be.revertedWithCustomError(TokenPMissao, "ERC20InsufficientBalance");
    }); 

    it("Não deve permitir transferências por terceiros se não estiver aprovado", async function () {
      const { TokenPMissao , owner, user } = await deployContrato();

      // Tenta transferir tokens do owner para o user sem aprovação
      await expect((TokenPMissao.connect(user) as any).transferFrom(owner.address, user.address, 50n))
        .to.be.revertedWithCustomError(TokenPMissao, "ERC20InsufficientAllowance");
    });
  });

  describe("Eventos", function () {
    it("Deve emitir eventos de Transfer e Approval corretamente", async function () {
      const { TokenPMissao, owner, user } = await deployContrato();

      const transferAmount = 50n;
      const approveAmount = 100n;

      // Testa o evento Transfer
      await expect(TokenPMissao.transfer(user.address, transferAmount))
        .to.emit(TokenPMissao, "Transfer")
        .withArgs(owner.address, user.address, transferAmount);

      // Testa o evento Approval
      await expect(TokenPMissao.approve(user.address, approveAmount))
        .to.emit(TokenPMissao, "Approval")
        .withArgs(owner.address, user.address, approveAmount);
    });
  });
});