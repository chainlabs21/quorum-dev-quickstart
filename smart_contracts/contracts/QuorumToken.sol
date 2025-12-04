// SPDX-License-Identifier: MIT
pragma solidity ^0.8.10;

contract QuorumToken {
    string public name = "Quorum Token";
    string public symbol = "QTK";
    uint8 public decimals = 6;
    uint256 public totalSupply;
    
    mapping(address => uint256) public balanceOf;
    mapping(address => mapping(address => uint256)) public allowance;
    
    event Transfer(address indexed from, address indexed to, uint256 value);
    event Approval(address indexed owner, address indexed spender, uint256 value);
    
    constructor() {
        // 10,000 trillion tokens per account = 10_000_000_000_000_000 tokens
        // With 6 decimals, raw amount = 10_000_000_000_000_000 * 10^6 = 10_000_000_000_000_000_000_000
        uint256 amountPerAccount = 10_000_000_000_000_000_000_000; // 10^22
        
        address[8] memory recipients = [
            0xAB599160C5147c22BB753ae2C5747c2eaB2202EC,
            0x990a46cf549bCA30895005039cb69970658c1F02,
            0x4F717Ef7491384E5A91B8ddeAC1064F5171e8ec6,
            0xc7B45BBcCf0f8a6A7Ec145098801E472785384Bc,
            0x731fe30d47a0c5fB311f834724d666Fee55Fae2F,
            0xa0C20D9C976941F5610BCe0b61f2514FB64C0ef4,
            0xf010606C6c0353F82a37E2042cbfff095BF78407,
            0xFc64D8F9d0b556a83e2CE449e67Bd0ff998f0E0F
        ];
        
        for (uint i = 0; i < 8; i++) {
            balanceOf[recipients[i]] = amountPerAccount;
            totalSupply += amountPerAccount;
            emit Transfer(address(0), recipients[i], amountPerAccount);
        }
    }
    
    function transfer(address to, uint256 value) public returns (bool) {
        require(balanceOf[msg.sender] >= value, "Insufficient balance");
        balanceOf[msg.sender] -= value;
        balanceOf[to] += value;
        emit Transfer(msg.sender, to, value);
        return true;
    }
    
    function approve(address spender, uint256 value) public returns (bool) {
        allowance[msg.sender][spender] = value;
        emit Approval(msg.sender, spender, value);
        return true;
    }
    
    function transferFrom(address from, address to, uint256 value) public returns (bool) {
        require(balanceOf[from] >= value, "Insufficient balance");
        require(allowance[from][msg.sender] >= value, "Insufficient allowance");
        balanceOf[from] -= value;
        balanceOf[to] += value;
        allowance[from][msg.sender] -= value;
        emit Transfer(from, to, value);
        return true;
    }
}

