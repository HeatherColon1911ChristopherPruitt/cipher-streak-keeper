import hre from "hardhat";

async function main() {
  console.log("🚀 Deploying SecretAttendance contract to Sepolia...\n");

  // Get the deployer account
  const [deployer] = await hre.ethers.getSigners();
  console.log("📍 Deploying with account:", deployer.address);

  // Get account balance
  const balance = await hre.ethers.provider.getBalance(deployer.address);
  console.log("💰 Account balance:", hre.ethers.formatEther(balance), "ETH");

  if (balance === 0n) {
    console.error("\n❌ Error: Account has no ETH!");
    console.log("💡 Get Sepolia ETH from: https://sepoliafaucet.com/");
    process.exit(1);
  }

  console.log("\n⏳ Deploying contract...");

  // Deploy the contract
  const SecretAttendance = await hre.ethers.getContractFactory("SecretAttendance");
  const contract = await SecretAttendance.deploy();

  await contract.waitForDeployment();

  const contractAddress = await contract.getAddress();
  console.log("\n✅ SecretAttendance deployed successfully!");

  // Get contract version
  const version = await contract.version();

  // Display deployment summary
  console.log("\n" + "=".repeat(60));
  console.log("📋 DEPLOYMENT SUMMARY");
  console.log("=".repeat(60));
  console.log("Contract Address:    ", contractAddress);
  console.log("Contract Version:    ", version);
  console.log("Deployer Address:    ", deployer.address);
  console.log("Network:             ", "Sepolia Testnet");
  console.log("Chain ID:            ", "11155111");
  console.log("=".repeat(60));

  console.log("\n🔗 View on Etherscan:");
  console.log(`https://sepolia.etherscan.io/address/${contractAddress}`);

  console.log("\n⚙️  NEXT STEPS:");
  console.log("━".repeat(60));
  console.log("1. Update .env file:");
  console.log(`   VITE_CONTRACT_ADDRESS=${contractAddress}`);
  console.log("\n2. Optional - Verify contract on Etherscan:");
  console.log(`   npx hardhat verify --network sepolia ${contractAddress}`);
  console.log("\n3. Test the contract:");
  console.log("   - Run: npm run dev");
  console.log("   - Connect MetaMask to Sepolia");
  console.log("   - Try adding attendance");
  console.log("━".repeat(60));

  console.log("\n✨ Deployment complete! Your contract is ready to use.\n");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("\n❌ Deployment failed:", error);
    process.exit(1);
  });
