# ChronosFocus

A privacy-first time management and focus tracking dApp built with Fully Homomorphic Encryption (FHE) on Ethereum. ChronosFocus enables users to track work time, focus sessions, tasks, and goals while keeping all sensitive data encrypted on-chain using FHEVM.

## Features

- **Encrypted Time Tracking**: Record work time, break time, and task time with full privacy
- **Focus Session Management**: Track focus sessions with interruption monitoring and focus score calculation
- **Task Management**: Create and manage tasks with encrypted priority and time estimates
- **Efficiency Analytics**: Calculate time utilization, task completion rate, and overall efficiency scores
- **Goal Setting**: Set and track daily/weekly goals for time and task completion
- **Privacy-Preserving**: All sensitive data is encrypted using FHEVM, ensuring on-chain privacy

## Architecture

The project consists of two main components:

### Smart Contracts (`fhevm-hardhat-template/`)

- **ChronosFocus.sol**: Main contract implementing encrypted time tracking, focus tracking, task management, efficiency analysis, and goal setting
- Built with FHEVM v0.9 for fully homomorphic encryption
- Deployed on Sepolia testnet

### Frontend (`chronosfocus-frontend/`)

- **Next.js 15**: React-based frontend with static export
- **FHEVM Integration**: Supports both mock mode (local development) and real Relayer SDK (production)
- **Wallet Integration**: MetaMask/EIP-6963 wallet support with persistent connection
- **Modern UI**: Tailwind CSS with design tokens for consistent styling

## Quick Start

### Prerequisites

- Node.js 20+
- npm or yarn
- MetaMask or compatible Web3 wallet
- For local development: Hardhat node running

### Smart Contract Setup

```bash
cd fhevm-hardhat-template
npm install

# Set up environment variables
npx hardhat vars set MNEMONIC
npx hardhat vars set INFURA_API_KEY

# Compile contracts
npm run compile

# Run tests
npm run test

# Deploy to local network
npx hardhat deploy --network localhost

# Deploy to Sepolia
npx hardhat deploy --network sepolia
```

### Frontend Setup

```bash
cd chronosfocus-frontend
npm install

# Development with mock FHEVM (requires local Hardhat node)
npm run dev:mock

# Development with real Relayer SDK
npm run dev

# Build for production
npm run build
```

## Project Structure

```
.
├── fhevm-hardhat-template/    # Smart contracts and Hardhat setup
│   ├── contracts/              # Solidity contracts
│   │   └── ChronosFocus.sol    # Main contract
│   ├── deploy/                 # Deployment scripts
│   ├── test/                   # Contract tests
│   └── hardhat.config.ts       # Hardhat configuration
│
└── chronosfocus-frontend/      # Next.js frontend
    ├── app/                    # Next.js app directory
    ├── components/             # React components
    ├── hooks/                  # Custom React hooks
    ├── fhevm/                  # FHEVM integration layer
    └── abi/                    # Contract ABIs and addresses
```

## Technology Stack

- **Blockchain**: Ethereum (Sepolia testnet)
- **Smart Contracts**: Solidity 0.8.24
- **FHE**: FHEVM v0.9 (latest stable)
- **Frontend**: Next.js 15, React 19, TypeScript
- **Styling**: Tailwind CSS
- **Web3**: Ethers.js v6
- **Development**: Hardhat

## Contract Addresses

- **Sepolia**: See `chronosfocus-frontend/abi/ChronosFocusAddresses.ts`

## Development Modes

### Mock Mode (`dev:mock`)

Uses `@fhevm/mock-utils` for local development without a real relayer. Requires a local Hardhat node running.

### Production Mode (`dev`)

Uses `@zama-fhe/relayer-sdk` for real FHEVM interactions. Requires network configuration and relayer access.

## License

This project is licensed under the BSD-3-Clause-Clear License.

## Support

For issues and questions:
- Check the [FHEVM Documentation](https://docs.zama.ai/fhevm)
- Visit [Zama Discord](https://discord.gg/zama)

---

Built with privacy in mind using FHEVM.


