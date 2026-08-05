// SPDX-License-Identifier: MIT
// Compatible with OpenZeppelin Contracts ^5.7.0
pragma solidity ^0.8.27;

import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {ERC721} from "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import {ERC721URIStorage} from "@openzeppelin/contracts/token/ERC721/extensions/ERC721URIStorage.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";  // 1. Importação da interface do ERC-20

contract NFTsPMissao is ERC721, ERC721URIStorage, Ownable {
    uint256 private _nextTokenId = 1; // Inicializa o ID do próximo token a ser mintado

    // Interface do ERC-20 que será usado como pagamento
    IERC20 public paymentToken;
    
    // Variável pública exigida pelo escopo
    uint256 public price;

    // Construtor recebendo o endereço do ERC-20 e o preço inicial
    constructor(
        address initialOwner,
        address paymentTokenAddress,
        uint256 initialPrice
    )
        ERC721("NFTsPMissao", "TKMSS")
        Ownable(initialOwner)
    {
        paymentToken = IERC20(paymentTokenAddress);
        price = initialPrice; // Ex: 100 * 10**18 (Atenção às casas decimais!)
    }

    // Função setPrice exigida pelo escopo (restrita ao owner)
    function setPrice(uint256 newPrice) external onlyOwner {
        price = newPrice;
    }

    // Função buyNFT exigida pelo escopo (O usuário paga com o token ERC-20 e recebe o NFT)
    // Se você não implementar a função _baseURI() no contrato, o baseURI fica vazio "".
    // Isso significa que você tem a liberdade de enviar o link HTTP completo ou o URI IPFS relativo 
    // diretamente no parâmetro uri da função buyNFT
    function buyNFT(string memory uri) public {
        // 1. Cobra o token ERC-20 e envia direto para o dono do contrato ERC-721
        // O usuário precisa ter aprovado o contrato ERC-721 para gastar seus tokens ERC-20 antes de chamar esta função
        paymentToken.transferFrom(msg.sender, owner(), price);

        // 2. Incrementa o ID e mintar o NFT para quem pagou (msg.sender)
        // ++ indica que o incremento acontece após usar o valor
        uint256 tokenId = _nextTokenId++;
        _safeMint(msg.sender, tokenId);

        // 3. Define os metadados (OpenSea)
        _setTokenURI(tokenId, uri);
    }

    // A extensão ERC721URIStorage do OpenZeppelin mantém um mapa interno (mapping(uint256 => string) private _tokenURIs).
    // Quando você chama _setTokenURI(tokenId, uri) no buyNFT:
    // Ele salva no armazenamento da blockchain que aquele tokenId específico corresponde à string uri que você forneceu.
    // Associa de forma permanente (ou até ser editado) aquele ID ao seu arquivo de metadados.

    // The following functions are overrides required by Solidity.

    function tokenURI(uint256 tokenId)
        public
        view
        override(ERC721, ERC721URIStorage)
        returns (string memory)
    {
        return super.tokenURI(tokenId);
    }

    function supportsInterface(bytes4 interfaceId)
        public
        view
        override(ERC721, ERC721URIStorage)
        returns (bool)
    {
        return super.supportsInterface(interfaceId);
    }

}