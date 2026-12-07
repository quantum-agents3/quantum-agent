require("@nomicfoundation/hardhat-toolbox");
const { subtask } = require("hardhat/config");
const { TASK_COMPILE_SOLIDITY_GET_SOLC_BUILD } = require("hardhat/builtin-tasks/task-names");
const path = require("path");

// Use the solc-js compiler from node_modules when the compiler download
// host is unreachable. Set HARDHAT_NATIVE_SOLC=1 to let Hardhat download
// the native compiler instead (faster).
if (!process.env.HARDHAT_NATIVE_SOLC) {
  subtask(TASK_COMPILE_SOLIDITY_GET_SOLC_BUILD, async (args, hre, runSuper) => {
    const solcVersion = require("solc/package.json").version;
    if (args.solcVersion !== solcVersion) return runSuper();
    return {
      compilerPath: path.join(__dirname, "node_modules", "solc", "soljson.js"),
      isSolcJs: true,
      version: solcVersion,
      longVersion: require("solc").version(),
    };
  });
}

const key = process.env.DEPLOYER_KEY ? [process.env.DEPLOYER_KEY] : [];

// Blockscout explorers; no API key needed.
const etherscan = {
  apiKey: { robinhood: "blockscout", robinhoodTestnet: "blockscout" },
  customChains: [
    {
      network: "robinhood",
      chainId: 4663,
      urls: { apiURL: "https://robinhoodchain.blockscout.com/api", browserURL: "https://robinhoodchain.blockscout.com" },
    },
    {
      network: "robinhoodTestnet",
      chainId: 46630,
      urls: { apiURL: "https://explorer.testnet.chain.robinhood.com/api", browserURL: "https://explorer.testnet.chain.robinhood.com" },
    },
  ],
};

module.exports = {
  etherscan,
  sourcify: { enabled: false },
  solidity: {
    version: "0.8.28",
    settings: { optimizer: { enabled: true, runs: 500 }, evmVersion: "cancun" },
  },
  networks: {
    robinhood: {
      url: process.env.ROBINHOOD_RPC || "https://rpc.mainnet.chain.robinhood.com",
      chainId: 4663,
      accounts: key,
    },
    robinhoodTestnet: {
      url: process.env.ROBINHOOD_TESTNET_RPC || "https://rpc.testnet.chain.robinhood.com",
      chainId: 46630,
      accounts: key,
    },
  },
};
