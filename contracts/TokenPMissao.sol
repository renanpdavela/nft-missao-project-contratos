// SPDX-License-Identifier: MIT
// Compatible with OpenZeppelin Contracts ^5.7.0
pragma solidity ^0.8.27;

import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {ERC20Pausable} from "@openzeppelin/contracts/token/ERC20/extensions/ERC20Pausable.sol";
import {ERC20Permit} from "@openzeppelin/contracts/token/ERC20/extensions/ERC20Permit.sol";

// Ownable cria a variavel owner
contract TokenPMissao is ERC20, ERC20Pausable, Ownable, ERC20Permit {
    constructor(address recipient, address initialOwner)
        ERC20("TokenPMissao", "PMSS")
        Ownable(initialOwner)
        ERC20Permit("TokenPMissao")
    {
        _mint(recipient, 1000000 * 10 ** decimals());
    }

    function pause() public onlyOwner {
        _pause();
    }

    function unpause() public onlyOwner {
        _unpause();
    }

    function mint(address to, uint256 amount) public onlyOwner {
        _mint(to, amount);
    }

    // The following functions are overrides required by Solidity.
    // override resolve o conflito entre o ERC20 e o ERC20Pausable, que possuem a mesma função _update
    // O super._update meio que é uma forma de dizer que assumimos o controle da função _update aqui neste
    // contrato filho, e que queremos que a implementação do contrato pai (super) seja chamada, garantindo 
    // que a lógica de atualização de saldo seja executada corretamente e de forma segura.

    function _update(address from, address to, uint256 value)
        internal
        override(ERC20, ERC20Pausable)
    {
        super._update(from, to, value);
    }
}
