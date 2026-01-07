# Clustly Claim - Design Mockup

Interactive UI/UX mockup for the Clustly token claiming interface. This application demonstrates the complete user flow for claiming escrowed tips on Sepolia testnet.

## Features

### 🎨 Demo Mode
- Fully simulated wallet interactions with realistic delays
- No MetaMask or blockchain connection required
- Perfect for UI/UX testing, presentations, and design reviews
- Shows step-by-step status messages mimicking real blockchain operations

### ⚡ Real Flow Mode
- Complete testing environment with actual smart contract integration
- Step-by-step testing instructions for simulating the full user journey
- Real MetaMask wallet connection on Sepolia network
- Actual blockchain transactions and balance queries
- UX design considerations and implementation notes

## Getting Started

### Prerequisites
- Node.js 18+ and npm/pnpm
- MetaMask browser extension (for Real Flow mode)
- Sepolia testnet ETH (for gas fees in Real Flow mode)

### Installation

```bash
# Install dependencies
npm install
# or
pnpm install

# Run development server
npm run dev
# or
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) to view the application.

## Usage

### Demo Mode
1. Click "Connect Wallet" to simulate MetaMask connection
2. Enter a Twitter username and select asset type (ETH or USDC)
3. Click "Check Balance" to simulate fetching from smart contract
4. View the auto-populated claim amount
5. Click "Claim Tokens" to simulate the full claim transaction
6. Use "Reset Demo" to start over

### Real Flow Mode
Follow the 7-step testing guide in the interface:

1. **Setup Tipper Wallet** - Connect Wallet A and ensure test tokens
2. **Tip a Non-User** - Send tip to Twitter username via main app
3. **Switch to Recipient Account** - Log into Twitter as recipient
4. **Connect Recipient Wallet** - Connect different Wallet B
5. **Check Available Balance** - Query blockchain for escrow balance
6. **Claim the Tokens** - Execute claim transaction with signed voucher
7. **Verify Completion** - Confirm tokens received in wallet

## Technical Architecture

### Key Components
- **Next.js 14** - React framework with App Router
- **ethers.js v6** - Ethereum library for blockchain interaction
- **shadcn/ui** - UI component library built on Radix UI
- **Tailwind CSS** - Utility-first CSS framework

### Smart Contract Integration
- Escrow contract on Sepolia testnet
- Support for ETH and USDC token claims
- Cryptographically signed vouchers from backend API
- Recipient key generation based on username + wallet

### API Routes
- `/api/claim-voucher` - Proxy to backend API for voucher generation
- Returns signed voucher with recipient key, nonce, and deadline

## Configuration

Key configuration in [`lib/config.ts`](lib/config.ts):
- `ESCROW_ADDRESS` - Smart contract address on Sepolia
- `USDC_SEPOLIA` - USDC token contract address
- `WP_API_BASE` - Backend API endpoint

## UI/UX Features

### Interactive Elements
- Tooltips with implementation details
- Loading states with spinners
- Success/error feedback
- Auto-populated claim amounts
- Network status indicators
- Real-time status messages

### Design Considerations
- MetaMask connection states (loading, connected, error, wrong network)
- Balance loading with realistic delays
- Transaction confirmation feedback with progress
- Error states (insufficient gas, rejected transaction)
- Success celebrations
- Empty states (no balance, already claimed)

### User Journey Variations
- First-time crypto users (MetaMask onboarding needed)
- Mobile wallet browsers (MetaMask mobile, WalletConnect)
- Returning users (claim history)
- Multiple tips (multiple pending claims)

## Development

### Project Structure
```
├── app/
│   ├── page.tsx              # Main claim interface
│   ├── api/
│   │   └── claim-voucher/    # API proxy route
│   └── layout.tsx            # Root layout
├── components/
│   └── ui/                   # shadcn/ui components
├── lib/
│   ├── config.ts             # Configuration constants
│   ├── escrow-abi.ts         # Smart contract ABI
│   └── utils.ts              # Utility functions
└── styles/
    └── globals.css           # Global styles
```

### Key Functions
- `connectWallet()` - MetaMask connection and Sepolia network switching
- `fetchRecipientKey()` - Backend API call for recipient key
- `readEscrowBalance()` - Smart contract balance query
- `claim()` - Execute claim transaction with voucher

### Demo Simulation Functions
- `simulateConnect()` - Mock wallet connection
- `simulateCheckBalance()` - Mock balance query
- `simulateClaim()` - Mock claim transaction

## Testing

### Demo Mode Testing
- No setup required
- Test all UI states and transitions
- Verify responsive design
- Check accessibility
- Review status messages and feedback

### Real Flow Testing
1. Deploy or use existing escrow contract on Sepolia
2. Configure backend API endpoint
3. Fund tipper wallet with test ETH/USDC
4. Follow 7-step testing guide in the interface
5. Verify blockchain transactions on Etherscan

## Design Goals

This mockup demonstrates:
- Clean, intuitive interface for crypto novices
- Clear feedback at every step
- Progressive disclosure of complexity
- Accessible tooltips with technical details
- Comprehensive testing instructions
- Mobile-responsive design
- Error handling and edge cases

## License

MIT

## Support

For issues or questions, please open an issue on the GitHub repository.
