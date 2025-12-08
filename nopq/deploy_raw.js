const { ethers } = require("ethers");
const fs = require("fs");

async function deployContract() {
  // Connect to the Quorum network
  const provider = new ethers.JsonRpcProvider("http://localhost:8545");
  
  // Validator1 private key
//  const privateKey = "0xe6181caaffff94a09d7e332fc8da9884d99902c7874eb74354bdcadf411929f1";
  const privateKey = "0xc6aaa9679237ca36341c770e9df3318fd0b19c2539a4e97143f272e38ee5f49b";
  const wallet = new ethers.Wallet(privateKey, provider);
  
  console.log("Deploying from address:", wallet.address);
  
  // Read the raw bytecode
  const bytecode = fs.readFileSync("/Users/dev11/work/test-quorum/nopq/artifact/QuorumToken.raw", "utf8").trim();
  
  console.log("Bytecode length:", bytecode.length);
  console.log("Bytecode starts with:", bytecode.substring(0, 50));
  
  // Get network info
  const network = await provider.getNetwork();
  console.log("Chain ID:", network.chainId.toString());
  
  // Get nonce
  const nonce = await provider.getTransactionCount(wallet.address, "latest");
  console.log("Nonce:", nonce);
  
  // Get current balance
  const balance = await provider.getBalance(wallet.address);
  console.log("Balance:", ethers.formatEther(balance), "ETH");
  
  // Estimate gas for contract deployment
  console.log("\nEstimating gas...");
  // try {
  //   const estimatedGas = await provider.estimateGas({
  //     from: wallet.address,
  //     data: bytecode
  //   });
  //   console.log("Estimated gas:", estimatedGas.toString());
  // } catch (e) {
  //   console.log("Gas estimation error:", e.message);
  //   console.log("Using default gas limit of 5000000");
  // }
  
  // Create the deployment transaction
  const tx = {
    nonce: nonce,
//    gasLimit: 5000000,
    gasPrice: '0',
      "gas": "0x2fefd8",        // 충분히 큰 값
      "gasLimit": "0x2fefd8",        // 충분히 큰 값
//    data: '0x'+bytecode,
    data: ''+bytecode,
    chainId: Number(network.chainId)
  };
  
  console.log("\nSending deployment transaction...");
  console.log("Transaction details:", JSON.stringify({
    nonce: tx.nonce,
    gasLimit: tx.gasLimit,
    gasPrice: tx.gasPrice,
    chainId: tx.chainId,
    dataLength: tx.data.length
  }, null, 2));
  
  try {
    // Sign and send transaction
    const txResponse = await wallet.sendTransaction(tx);
    console.log("\nTransaction hash:", txResponse.hash);
    
    console.log("Waiting for confirmation...");
    const receipt = await txResponse.wait();
    
    console.log("\n=== DEPLOYMENT SUCCESSFUL ===");
    console.log("Contract address:", receipt.contractAddress);
    console.log("Block number:", receipt.blockNumber);
    console.log("Gas used:", receipt.gasUsed.toString());
    console.log("Status:", receipt.status === 1 ? "Success" : "Failed");
    
    return receipt.contractAddress;
  } catch (error) {
    console.error("\nDeployment failed!");
    console.error("Error:", error.message);
    if (error.code) console.error("Error code:", error.code);
    if (error.data) console.error("Error data:", error.data);
    if (error.transaction) {
      console.error("Transaction that failed:", JSON.stringify(error.transaction, null, 2));
    }
    throw error;
  }
}

deployContract()
  .then((addr) => {
    console.log("\nDone! Contract deployed at:", addr);
    process.exit(0);
  })
  .catch((err) => {
    console.error("Fatal error:", err);
    process.exit(1);
  });

