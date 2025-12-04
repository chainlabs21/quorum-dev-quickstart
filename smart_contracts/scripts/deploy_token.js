const path = require('path');
const fs = require('fs');
const ethers = require('ethers');

// Connect to validator1 (our single node)
const host = "http://127.0.0.1:8545";

// Use one of the funded accounts from genesis - this one has a known private key
const deployerPrivateKey = "0xc6aaa9679237ca36341c770e9df3318fd0b19c2539a4e97143f272e38ee5f49b";
const deployerAddress = "0xAB599160C5147c22BB753ae2C5747c2eaB2202EC";

// Load compiled contract
const contractJsonPath = path.resolve(__dirname, '../', 'contracts', 'QuorumToken.json');

async function deploy() {
    console.log("Connecting to Quorum node at:", host);
    const provider = new ethers.JsonRpcProvider(host);
    
    // Check connection
    try {
        const blockNumber = await provider.getBlockNumber();
        console.log("Connected! Current block number:", blockNumber);
    } catch (err) {
        console.error("Failed to connect to node:", err.message);
        process.exit(1);
    }
    
    // Check deployer balance
    const balance = await provider.getBalance(deployerAddress);
    console.log("Deployer address:", deployerAddress);
    console.log("Deployer ETH balance:", ethers.formatEther(balance), "ETH");
    
    // Load contract JSON
    if (!fs.existsSync(contractJsonPath)) {
        console.error("Contract JSON not found. Please run 'npm run compile' first.");
        process.exit(1);
    }
    
    const contractJson = JSON.parse(fs.readFileSync(contractJsonPath));
    const contractAbi = contractJson.abi;
    const contractBytecode = contractJson.evm.bytecode.object;
    
    console.log("\nDeploying QuorumToken contract...");
    console.log("Bytecode length:", contractBytecode.length);
    
    const wallet = new ethers.Wallet(deployerPrivateKey, provider);
    
    // Create contract factory
    const factory = new ethers.ContractFactory(contractAbi, contractBytecode, wallet);
    
    try {
        // Deploy with explicit gas settings for Quorum
        console.log("Sending deployment transaction...");
        const contract = await factory.deploy({
            gasLimit: 5000000,
            gasPrice: 0  // Quorum networks typically use 0 gas price
        });
        
        console.log("Transaction hash:", contract.deploymentTransaction().hash);
        console.log("Waiting for deployment confirmation...");
        
        // Wait for deployment
        const deployed = await contract.waitForDeployment();
        const contractAddress = await contract.getAddress();
        
        console.log("\n========================================");
        console.log("QuorumToken deployed successfully!");
        console.log("Contract address:", contractAddress);
        console.log("========================================\n");
        
        // Verify deployment by reading contract state
        console.log("Verifying deployment...");
        const name = await deployed.name();
        const symbol = await deployed.symbol();
        const decimals = await deployed.decimals();
        const totalSupply = await deployed.totalSupply();
        
        console.log("Token Name:", name);
        console.log("Token Symbol:", symbol);
        console.log("Decimals:", decimals.toString());
        console.log("Total Supply:", ethers.formatUnits(totalSupply, 6), "tokens");
        
        // Check balance of first recipient
        const testAddress = "0xAB599160C5147c22BB753ae2C5747c2eaB2202EC";
        const testBalance = await deployed.balanceOf(testAddress);
        console.log(`\nBalance of ${testAddress}:`, ethers.formatUnits(testBalance, 6), "tokens");
        
        // Save deployment info
        const deploymentInfo = {
            contractAddress,
            deployedAt: new Date().toISOString(),
            network: host,
            deployer: deployerAddress
        };
        fs.writeFileSync(
            path.resolve(__dirname, '../', 'contracts', 'QuorumToken_deployment.json'),
            JSON.stringify(deploymentInfo, null, 2)
        );
        console.log("\nDeployment info saved to contracts/QuorumToken_deployment.json");
        
    } catch (err) {
        console.error("\nDeployment failed:", err.message);
        if (err.data) {
            console.error("Error data:", err.data);
        }
        
        // Retry with different approach if needed
        console.log("\nAttempting alternative deployment method...");
        await deployWithRawTx(provider, wallet, contractAbi, contractBytecode);
    }
}

async function deployWithRawTx(provider, wallet, contractAbi, contractBytecode) {
    try {
        const nonce = await provider.getTransactionCount(wallet.address);
        
        const txData = {
            nonce: nonce,
            gasLimit: 5000000,
            gasPrice: 0,
            data: '0x' + contractBytecode,
            chainId: 1337
        };
        
        console.log("Signing transaction...");
        const signedTx = await wallet.signTransaction(txData);
        
        console.log("Sending raw transaction...");
        const txResponse = await provider.broadcastTransaction(signedTx);
        console.log("Transaction hash:", txResponse.hash);
        
        console.log("Waiting for confirmation...");
        const receipt = await txResponse.wait();
        
        console.log("\n========================================");
        console.log("QuorumToken deployed successfully!");
        console.log("Contract address:", receipt.contractAddress);
        console.log("========================================\n");
        
        // Verify
        const contract = new ethers.Contract(receipt.contractAddress, contractAbi, provider);
        const name = await contract.name();
        console.log("Token Name:", name);
        
    } catch (err) {
        console.error("Alternative deployment also failed:", err.message);
        process.exit(1);
    }
}

deploy().catch(console.error);

