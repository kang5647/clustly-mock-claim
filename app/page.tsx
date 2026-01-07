"use client"

import { useMemo, useState } from "react"
import { ethers } from "ethers"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Wallet, Check, Loader2, AlertCircle, Info, RefreshCcw } from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { escrowAbi } from "@/lib/escrow-abi"
import { ESCROW_ADDRESS, USDC_SEPOLIA } from "@/lib/config"

type Voucher = {
  recipientKey: string
  to: string
  token: string
  amount: string
  nonce: string
  deadline: number
  signature: string
}

const SEPOLIA_CHAIN_ID = 11155111
const SEPOLIA_CHAIN_ID_HEX = "0xaa36a7"

type DemoState = "idle" | "connecting" | "connected" | "checking" | "claiming" | "success"

export default function Page() {
  const [activeTab, setActiveTab] = useState<"demo" | "real">("demo")

  const [demoState, setDemoState] = useState<DemoState>("idle")
  const [demoStatus, setDemoStatus] = useState<string>("")
  const [demoRecipientKey, setDemoRecipientKey] = useState<string>("")
  const [demoEscrowBalance, setDemoEscrowBalance] = useState<string>("0")

  // Real mode states
  const [username, setUsername] = useState("etherknight5647")
  const [connected, setConnected] = useState(false)
  const [account, setAccount] = useState<string>("")
  const [asset, setAsset] = useState<"ETH" | "USDC">("USDC")
  const [recipientKey, setRecipientKey] = useState<string>("")
  const [escrowBalance, setEscrowBalance] = useState<string>("0")
  const [claimAmount, setClaimAmount] = useState<string>("10000")
  const [status, setStatus] = useState<string>("")
  const [loading, setLoading] = useState(false)

  const provider = useMemo(() => {
    if (typeof window === "undefined") return null
    if (!(window as any).ethereum) return null
    return new ethers.BrowserProvider((window as any).ethereum)
  }, [])

  async function simulateConnect() {
    setDemoState("connecting")
    setDemoStatus("Opening MetaMask...")
    await new Promise((resolve) => setTimeout(resolve, 1000))
    setDemoStatus("Switching to Sepolia network...")
    await new Promise((resolve) => setTimeout(resolve, 1500))
    setDemoState("connected")
    setDemoStatus("Connected to Sepolia")
  }

  async function simulateCheckBalance() {
    setDemoState("checking")
    setDemoStatus("Requesting recipient key from backend API...")
    await new Promise((resolve) => setTimeout(resolve, 1200))
    const mockKey = `0x${Math.random().toString(16).slice(2, 18).padEnd(64, "0")}`
    setDemoRecipientKey(mockKey)
    setDemoStatus("Querying escrow smart contract...")
    await new Promise((resolve) => setTimeout(resolve, 1500))
    const mockBalance = asset === "ETH" ? "250000000000000000" : "50000000"
    setDemoEscrowBalance(mockBalance)
    setClaimAmount(mockBalance)
    setDemoState("connected")
    setDemoStatus("Balance retrieved from blockchain")
  }

  async function simulateClaim() {
    setDemoState("claiming")
    setDemoStatus("Generating signed voucher from backend...")
    await new Promise((resolve) => setTimeout(resolve, 1500))
    setDemoStatus("Opening MetaMask for transaction approval...")
    await new Promise((resolve) => setTimeout(resolve, 2000))
    setDemoStatus("Broadcasting transaction to Sepolia network...")
    await new Promise((resolve) => setTimeout(resolve, 2500))
    const mockTxHash = `0x${Math.random().toString(16).slice(2, 18).padEnd(64, "0")}`
    setDemoStatus(`Transaction sent: ${mockTxHash}`)
    await new Promise((resolve) => setTimeout(resolve, 2000))
    setDemoState("success")
    setDemoStatus("Claim confirmed! Tokens transferred to your wallet.")
    setDemoEscrowBalance("0")
  }

  function resetDemo() {
    setDemoState("idle")
    setDemoStatus("")
    setDemoRecipientKey("")
    setDemoEscrowBalance("0")
  }

  // Real mode functions
  async function ensureSepolia() {
    if (!(window as any).ethereum) throw new Error("MetaMask not found")

    const p = new ethers.BrowserProvider((window as any).ethereum)
    const network = await p.getNetwork()

    if (Number(network.chainId) === SEPOLIA_CHAIN_ID) return

    try {
      await (window as any).ethereum.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: SEPOLIA_CHAIN_ID_HEX }],
      })
    } catch (err: any) {
      if (err.code === 4902) {
        await (window as any).ethereum.request({
          method: "wallet_addEthereumChain",
          params: [
            {
              chainId: SEPOLIA_CHAIN_ID_HEX,
              chainName: "Sepolia",
              rpcUrls: ["https://rpc.sepolia.org"],
              nativeCurrency: {
                name: "ETH",
                symbol: "ETH",
                decimals: 18,
              },
              blockExplorerUrls: ["https://sepolia.etherscan.io"],
            },
          ],
        })
      } else {
        throw err
      }
    }
  }

  async function connectWallet() {
    try {
      setLoading(true)
      await ensureSepolia()

      const accounts = await (window as any).ethereum.request({
        method: "eth_requestAccounts",
      })

      const addr = accounts[0]
      setAccount(addr)
      setConnected(true)
      setStatus("Wallet connected")
    } catch (e: any) {
      setStatus(e.message)
    } finally {
      setLoading(false)
    }
  }

  function tokenAddress() {
    return asset === "ETH" ? ethers.ZeroAddress : USDC_SEPOLIA
  }

  async function fetchRecipientKey() {
    const res = await fetch("/api/claim-voucher", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username,
        wallet: account,
        token: tokenAddress(),
        amount: "1",
      }),
    })

    if (!res.ok) throw new Error(await res.text())
    const data: Voucher = await res.json()
    setRecipientKey(data.recipientKey)
    return data.recipientKey
  }

  async function readEscrowBalance() {
    if (!provider || !account) return

    try {
      setLoading(true)
      setStatus("Reading escrow balance...")

      const rk = recipientKey || (await fetchRecipientKey())
      const contract = new ethers.Contract(ESCROW_ADDRESS, escrowAbi, provider)

      const bal =
        asset === "ETH"
          ? await contract.ethEscrow(rk)
          : await contract.tokenEscrow(rk, USDC_SEPOLIA)

      const raw = bal.toString()
      setEscrowBalance(raw)
      setClaimAmount(raw)
      setStatus("Balance loaded")
    } catch (e: any) {
      setStatus(e.message)
    } finally {
      setLoading(false)
    }
  }

  async function claim() {
    if (!provider || !account || !claimAmount) return

    try {
      setLoading(true)
      setStatus("Requesting signed voucher...")

      const res = await fetch("/api/claim-voucher", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username,
          wallet: account,
          token: tokenAddress(),
          amount: claimAmount,
        }),
      })

      if (!res.ok) throw new Error(await res.text())
      const voucher: Voucher = await res.json()

      const signer = await provider.getSigner()
      const contract = new ethers.Contract(ESCROW_ADDRESS, escrowAbi, signer)

      const tx = await contract.claim({
        recipientKey: voucher.recipientKey,
        to: voucher.to,
        token: voucher.token,
        amount: BigInt(voucher.amount),
        nonce: BigInt(voucher.nonce),
        deadline: BigInt(voucher.deadline),
        signature: voucher.signature,
      })

      setStatus(`Tx sent: ${tx.hash}`)
      await tx.wait()

      setStatus("Claim successful")
      await readEscrowBalance()
    } catch (e: any) {
      setStatus(e.message)
    } finally {
      setLoading(false)
    }
  }

  const demoConnected = demoState !== "idle"
  const demoLoading = ["connecting", "checking", "claiming"].includes(demoState)

  return (
    <TooltipProvider>
      <div className="min-h-screen bg-background p-4 md:p-8">
        <div className="max-w-4xl mx-auto space-y-8">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-balance">Clustly Claim</h1>
              <span className="rounded-full bg-amber-500/10 px-3 py-1 text-xs font-medium text-amber-600 border border-amber-500/20">
                DESIGN MOCKUP
              </span>
            </div>
            <p className="text-muted-foreground text-lg">
              Interactive mockup showing the complete user flow for UI/UX design purposes.
            </p>
          </div>

          <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as any)} className="w-full">
            <TabsList className="grid w-full max-w-md grid-cols-2">
              <TabsTrigger value="demo">Demo Mode</TabsTrigger>
              <TabsTrigger value="real">Real Flow</TabsTrigger>
            </TabsList>

            {/* Demo Mode Tab */}
            <TabsContent value="demo" className="space-y-8 mt-6">
              <Alert>
                <Info className="h-4 w-4" />
                <AlertDescription>
                  This is a fully simulated environment. All interactions are mocked with realistic delays. No wallet or
                  smart contract required.
                </AlertDescription>
              </Alert>

              {/* Demo Wallet Connection */}
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div className="space-y-1">
                      <CardTitle className="flex items-center gap-2">
                        <Wallet className="h-5 w-5" />
                        Wallet Connection
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Info className="h-4 w-4 text-muted-foreground cursor-help" />
                          </TooltipTrigger>
                          <TooltipContent className="max-w-xs">
                            <p className="font-semibold mb-1">Real Implementation:</p>
                            <p className="text-sm">
                              Triggers MetaMask popup → requests account access → switches to Sepolia testnet → returns
                              wallet address
                            </p>
                          </TooltipContent>
                        </Tooltip>
                      </CardTitle>
                      <CardDescription>
                        Connect your MetaMask wallet to interact with the Sepolia network
                      </CardDescription>
                    </div>
                    {demoConnected && (
                      <Button onClick={resetDemo} variant="ghost" size="sm">
                        <RefreshCcw className="h-4 w-4 mr-2" />
                        Reset Demo
                      </Button>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <Button
                    onClick={simulateConnect}
                    disabled={demoConnected || demoLoading}
                    className="w-full sm:w-auto"
                    size="lg"
                  >
                    {demoState === "connecting" ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Connecting...
                      </>
                    ) : demoConnected ? (
                      <>
                        <Check className="mr-2 h-4 w-4" />
                        Connected
                      </>
                    ) : (
                      <>
                        <Wallet className="mr-2 h-4 w-4" />
                        Connect Wallet
                      </>
                    )}
                  </Button>
                  {demoConnected && (
                    <div className="flex items-center gap-2 text-sm">
                      <div className="h-2 w-2 rounded-full bg-green-500" />
                      <span className="text-muted-foreground">Account:</span>
                      <code className="rounded bg-muted px-2 py-1 text-xs">0xA1B2...C3D4</code>
                      <span className="text-xs text-muted-foreground">(Sepolia)</span>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Demo Account Details */}
              <Card>
                <CardHeader>
                  <div className="flex items-center gap-2">
                    <CardTitle>Account Details</CardTitle>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Info className="h-4 w-4 text-muted-foreground cursor-help" />
                      </TooltipTrigger>
                      <TooltipContent className="max-w-xs">
                        <p className="font-semibold mb-1">Real Implementation:</p>
                        <p className="text-sm">
                          Username is sent to backend API to generate a unique recipient key. Asset selection determines
                          which smart contract function to call.
                        </p>
                      </TooltipContent>
                    </Tooltip>
                  </div>
                  <CardDescription>Configure your Twitter username and select the asset type</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="space-y-2">
                    <Label htmlFor="demo-username">Twitter Username</Label>
                    <Input
                      id="demo-username"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="Enter your Twitter username"
                    />
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="demo-asset">Asset Type</Label>
                      <Select value={asset} onValueChange={(v) => setAsset(v as any)}>
                        <SelectTrigger id="demo-asset">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="USDC">USDC</SelectItem>
                          <SelectItem value="ETH">ETH</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="flex items-end">
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            onClick={simulateCheckBalance}
                            disabled={!demoConnected || demoLoading}
                            variant="outline"
                            className="w-full bg-transparent"
                          >
                            {demoState === "checking" ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                            Check Balance
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent className="max-w-xs">
                          <p className="font-semibold mb-1">Real Implementation:</p>
                          <p className="text-sm">
                            1. POST to /api/claim-voucher
                            <br />
                            2. Receive recipientKey from backend
                            <br />
                            3. Call contract.ethEscrow() or contract.tokenEscrow()
                            <br />
                            4. Display balance
                          </p>
                        </TooltipContent>
                      </Tooltip>
                    </div>
                  </div>

                  {demoRecipientKey && (
                    <div className="space-y-3 rounded-lg border bg-muted/50 p-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-medium">Recipient Key</p>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Info className="h-3 w-3 text-muted-foreground cursor-help" />
                            </TooltipTrigger>
                            <TooltipContent className="max-w-xs">
                              <p className="text-sm">
                                Unique identifier generated by backend API based on username and wallet address.
                              </p>
                            </TooltipContent>
                          </Tooltip>
                        </div>
                        <code className="text-xs text-muted-foreground break-all">{demoRecipientKey}</code>
                      </div>
                      <div className="space-y-1">
                        <p className="text-sm font-medium">Claimable Balance</p>
                        <p className="text-2xl font-bold tabular-nums">
                          {demoEscrowBalance}
                          <span className="ml-2 text-sm font-normal text-muted-foreground">
                            {asset === "ETH" ? "wei" : "base units"}
                          </span>
                        </p>
                        {demoEscrowBalance !== "0" && (
                          <p className="text-xs text-muted-foreground">
                            ≈{" "}
                            {asset === "ETH"
                              ? (Number(demoEscrowBalance) / 1e18).toFixed(4) + " ETH"
                              : (Number(demoEscrowBalance) / 1e6).toFixed(2) + " USDC"}
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Demo Claim Section */}
              <Card>
                <CardHeader>
                  <div className="flex items-center gap-2">
                    <CardTitle>Claim Tokens</CardTitle>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Info className="h-4 w-4 text-muted-foreground cursor-help" />
                      </TooltipTrigger>
                      <TooltipContent className="max-w-xs">
                        <p className="font-semibold mb-1">Real Implementation:</p>
                        <p className="text-sm">
                          1. Request signed voucher
                          <br />
                          2. Open MetaMask
                          <br />
                          3. Call contract.claim()
                          <br />
                          4. Wait for confirmation
                          <br />
                          5. Tokens transferred
                        </p>
                      </TooltipContent>
                    </Tooltip>
                  </div>
                  <CardDescription>Enter the amount you want to claim from your escrow balance</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="demo-amount">Claim Amount (raw units)</Label>
                    <Input
                      id="demo-amount"
                      value={claimAmount}
                      onChange={(e) => setClaimAmount(e.target.value)}
                      placeholder="Enter amount to claim"
                      type="number"
                    />
                    <p className="text-xs text-muted-foreground">
                      {asset === "ETH"
                        ? "For ETH, use wei units (1 ETH = 10¹⁸ wei)"
                        : "For USDC, use base units (1 USDC = 10⁶ units)"}
                    </p>
                  </div>

                  <Button
                    onClick={simulateClaim}
                    disabled={!demoConnected || demoLoading || !claimAmount || demoState === "success"}
                    className="w-full"
                    size="lg"
                  >
                    {demoState === "claiming" ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Processing...
                      </>
                    ) : demoState === "success" ? (
                      <>
                        <Check className="mr-2 h-4 w-4" />
                        Claimed Successfully
                      </>
                    ) : (
                      "Claim Tokens"
                    )}
                  </Button>
                </CardContent>
              </Card>

              {/* Demo Status */}
              {demoStatus && (
                <Alert className={demoState === "success" ? "border-green-500/50 bg-green-500/10" : ""}>
                  <AlertCircle className={`h-4 w-4 ${demoState === "success" ? "text-green-600" : ""}`} />
                  <AlertDescription className={demoState === "success" ? "text-green-600" : ""}>
                    {demoStatus}
                  </AlertDescription>
                </Alert>
              )}
            </TabsContent>

            {/* Real Flow Tab */}
            <TabsContent value="real" className="space-y-8 mt-6">
              <Alert className="border-blue-500/50 bg-blue-500/10">
                <Info className="h-4 w-4 text-blue-600" />
                <AlertDescription className="text-blue-600">
                  <strong>Use the interface below to test with real wallets and smart contracts.</strong> Make sure
                  you've completed Steps 1-3 above first.
                </AlertDescription>
              </Alert>

              <Card>
                <CardHeader>
                  <CardTitle>Testing Instructions</CardTitle>
                  <CardDescription>
                    Complete flow for simulating a non-user receiving and claiming a tip
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-6">
                    {/* Step 1 */}
                    <div className="space-y-3">
                      <div className="flex items-start gap-3">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">
                          1
                        </div>
                        <div className="space-y-2 flex-1">
                          <h3 className="font-semibold text-lg">Setup Tipper Wallet (Wallet A)</h3>
                          <p className="text-sm text-muted-foreground">
                            The user who sends a tip to a non-user on Twitter.
                          </p>
                          <ul className="space-y-1 text-sm list-disc list-inside text-muted-foreground ml-2">
                            <li>Connect your MetaMask wallet (Wallet A)</li>
                            <li>Ensure you have test ETH or USDC on Sepolia network</li>
                            <li>Navigate to the tipping interface on your main app</li>
                          </ul>
                        </div>
                      </div>
                    </div>

                    {/* Step 2 */}
                    <div className="space-y-3">
                      <div className="flex items-start gap-3">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">
                          2
                        </div>
                        <div className="space-y-2 flex-1">
                          <h3 className="font-semibold text-lg">Tip a Non-User</h3>
                          <p className="text-sm text-muted-foreground">
                            Send a tip to a Twitter account that hasn't claimed before.
                          </p>
                          <ul className="space-y-1 text-sm list-disc list-inside text-muted-foreground ml-2">
                            <li>Enter the Twitter username of the recipient (e.g., @jane_crypto_newbie)</li>
                            <li>Select asset type (ETH or USDC)</li>
                            <li>Enter tip amount</li>
                            <li>Approve the transaction in MetaMask</li>
                            <li>Wait for transaction confirmation</li>
                            <li>
                              <strong className="text-foreground">Important:</strong> The tip is now held in escrow for
                              this Twitter username
                            </li>
                          </ul>
                        </div>
                      </div>
                    </div>

                    {/* Step 3 */}
                    <div className="space-y-3">
                      <div className="flex items-start gap-3">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">
                          3
                        </div>
                        <div className="space-y-2 flex-1">
                          <h3 className="font-semibold text-lg">Switch to Recipient Account</h3>
                          <p className="text-sm text-muted-foreground">
                            Simulate the non-user discovering they have a tip waiting.
                          </p>
                          <ul className="space-y-1 text-sm list-disc list-inside text-muted-foreground ml-2">
                            <li>Log into Twitter using the tipped account (@jane_crypto_newbie)</li>
                            <li>Access the claim interface (this page)</li>
                            <li>The system will recognize the Twitter account via OAuth</li>
                          </ul>
                        </div>
                      </div>
                    </div>

                    {/* Step 4 */}
                    <div className="space-y-3">
                      <div className="flex items-start gap-3">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">
                          4
                        </div>
                        <div className="space-y-2 flex-1">
                          <h3 className="font-semibold text-lg">Connect Recipient Wallet (Wallet B)</h3>
                          <p className="text-sm text-muted-foreground">
                            The recipient connects their own wallet to receive the tip.
                          </p>
                          <ul className="space-y-1 text-sm list-disc list-inside text-muted-foreground ml-2">
                            <li>Disconnect Wallet A from MetaMask</li>
                            <li>Connect with a different wallet (Wallet B) - this simulates the new user</li>
                            <li>Click "Connect Wallet" button below</li>
                            <li>Approve MetaMask connection</li>
                            <li>Ensure Sepolia network is selected</li>
                          </ul>
                        </div>
                      </div>
                    </div>

                    {/* Step 5 */}
                    <div className="space-y-3">
                      <div className="flex items-start gap-3">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">
                          5
                        </div>
                        <div className="space-y-2 flex-1">
                          <h3 className="font-semibold text-lg">Check Available Balance</h3>
                          <p className="text-sm text-muted-foreground">
                            Verify the escrow balance for this Twitter username.
                          </p>
                          <ul className="space-y-1 text-sm list-disc list-inside text-muted-foreground ml-2">
                            <li>The Twitter username should be pre-filled from OAuth</li>
                            <li>Select the same asset type used when tipping</li>
                            <li>Click "Check Balance" below</li>
                            <li>System calls backend API → generates recipient key → queries smart contract</li>
                            <li>You should see the tip amount from Step 2</li>
                          </ul>
                        </div>
                      </div>
                    </div>

                    {/* Step 6 */}
                    <div className="space-y-3">
                      <div className="flex items-start gap-3">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">
                          6
                        </div>
                        <div className="space-y-2 flex-1">
                          <h3 className="font-semibold text-lg">Claim the Tokens</h3>
                          <p className="text-sm text-muted-foreground">Complete the claim process.</p>
                          <ul className="space-y-1 text-sm list-disc list-inside text-muted-foreground ml-2">
                            <li>Enter the amount to claim (or use the full balance)</li>
                            <li>Click "Claim Tokens" below</li>
                            <li>Backend generates a cryptographically signed voucher</li>
                            <li>MetaMask opens for transaction approval</li>
                            <li>Approve the transaction (gas fees required)</li>
                            <li>Wait for blockchain confirmation (15-60 seconds)</li>
                            <li>Tokens are transferred from escrow to Wallet B</li>
                          </ul>
                        </div>
                      </div>
                    </div>

                    {/* Step 7 */}
                    <div className="space-y-3">
                      <div className="flex items-start gap-3">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">
                          7
                        </div>
                        <div className="space-y-2 flex-1">
                          <h3 className="font-semibold text-lg">Verify Completion</h3>
                          <p className="text-sm text-muted-foreground">Confirm the tokens were received.</p>
                          <ul className="space-y-1 text-sm list-disc list-inside text-muted-foreground ml-2">
                            <li>Check Wallet B balance in MetaMask</li>
                            <li>Verify the token amount increased</li>
                            <li>Click "Check Balance" again - should show zero in escrow</li>
                            <li>View transaction on Sepolia Etherscan using the transaction hash</li>
                          </ul>
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* UX Design Notes */}
              <Card className="border-dashed">
                <CardHeader>
                  <CardTitle className="text-base">UX Design Considerations</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4 text-sm">
                  <div>
                    <h4 className="font-semibold mb-1">Key Moments to Design:</h4>
                    <ul className="space-y-1 list-disc list-inside text-muted-foreground ml-2">
                      <li>MetaMask connection states (loading, connected, error, wrong network)</li>
                      <li>Balance loading with skeleton UI (can take 2-5 seconds)</li>
                      <li>Transaction confirmation feedback with progress (15-60 seconds)</li>
                      <li>Error states (insufficient gas, rejected transaction, network issues)</li>
                      <li>Success celebrations (confetti, share prompts)</li>
                      <li>Empty states (no balance, already claimed)</li>
                    </ul>
                  </div>

                  <div>
                    <h4 className="font-semibold mb-1">User Journey Variations:</h4>
                    <ul className="space-y-1 list-disc list-inside text-muted-foreground ml-2">
                      <li>
                        <strong className="text-foreground">First-time crypto user:</strong> May not have MetaMask -
                        needs onboarding
                      </li>
                      <li>
                        <strong className="text-foreground">Mobile users:</strong> Consider mobile wallet browsers
                        (MetaMask mobile, WalletConnect)
                      </li>
                      <li>
                        <strong className="text-foreground">Returning users:</strong> Show claim history
                      </li>
                      <li>
                        <strong className="text-foreground">Multiple tips:</strong> User may have multiple pending
                        claims
                      </li>
                    </ul>
                  </div>
                </CardContent>
              </Card>

              {/* Real Interface Below */}
              <Alert>
                <Info className="h-4 w-4" />
                <AlertDescription>
                  <strong>Use the interface below to test with real wallets and smart contracts.</strong> Make sure
                  you've completed Steps 1-3 above first.
                </AlertDescription>
              </Alert>

              {/* Real Wallet Connection */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Wallet className="h-5 w-5" />
                    Wallet Connection
                  </CardTitle>
                  <CardDescription>Connect your MetaMask wallet to interact with the Sepolia network</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <Button
                    onClick={connectWallet}
                    disabled={connected || loading}
                    className="w-full sm:w-auto"
                    size="lg"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Connecting...
                      </>
                    ) : connected ? (
                      <>
                        <Check className="mr-2 h-4 w-4" />
                        Connected
                      </>
                    ) : (
                      <>
                        <Wallet className="mr-2 h-4 w-4" />
                        Connect Wallet
                      </>
                    )}
                  </Button>
                  {account && (
                    <div className="flex items-center gap-2 text-sm">
                      <div className="h-2 w-2 rounded-full bg-green-500" />
                      <span className="text-muted-foreground">Account:</span>
                      <code className="rounded bg-muted px-2 py-1 text-xs">
                        {account.slice(0, 6)}...{account.slice(-4)}
                      </code>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Real Account Details */}
              <Card>
                <CardHeader>
                  <CardTitle>Account Details</CardTitle>
                  <CardDescription>Configure your Twitter username and select the asset type</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="space-y-2">
                    <Label htmlFor="username">Twitter Username</Label>
                    <Input
                      id="username"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="Enter your Twitter username"
                    />
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="asset">Asset Type</Label>
                      <Select value={asset} onValueChange={(v) => setAsset(v as any)}>
                        <SelectTrigger id="asset">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="USDC">USDC</SelectItem>
                          <SelectItem value="ETH">ETH</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="flex items-end">
                      <Button
                        onClick={readEscrowBalance}
                        disabled={!connected || loading}
                        variant="outline"
                        className="w-full bg-transparent"
                      >
                        {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                        Check Balance
                      </Button>
                    </div>
                  </div>

                  {recipientKey && (
                    <div className="space-y-3 rounded-lg border bg-muted/50 p-4">
                      <div className="space-y-1">
                        <p className="text-sm font-medium">Recipient Key</p>
                        <code className="text-xs text-muted-foreground break-all">{recipientKey}</code>
                      </div>
                      <div className="space-y-1">
                        <p className="text-sm font-medium">Claimable Balance</p>
                        <p className="text-2xl font-bold tabular-nums">
                          {escrowBalance}
                          <span className="ml-2 text-sm font-normal text-muted-foreground">
                            {asset === "ETH" ? "wei" : "base units"}
                          </span>
                        </p>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Real Claim Section */}
              <Card>
                <CardHeader>
                  <CardTitle>Claim Tokens</CardTitle>
                  <CardDescription>Enter the amount you want to claim from your escrow balance</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="amount">Claim Amount (raw units)</Label>
                    <Input
                      id="amount"
                      value={claimAmount}
                      onChange={(e) => setClaimAmount(e.target.value)}
                      placeholder="Enter amount to claim"
                      type="number"
                    />
                    <p className="text-xs text-muted-foreground">
                      {asset === "ETH"
                        ? "For ETH, use wei units (1 ETH = 10¹⁸ wei)"
                        : "For USDC, use base units (1 USDC = 10⁶ units)"}
                    </p>
                  </div>

                  <Button onClick={claim} disabled={!connected || loading || !claimAmount} className="w-full" size="lg">
                    {loading ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Processing...
                      </>
                    ) : (
                      "Claim Tokens"
                    )}
                  </Button>
                </CardContent>
              </Card>

              {/* Real Status Alert */}
              {status && (
                <Alert>
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>{status}</AlertDescription>
                </Alert>
              )}
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </TooltipProvider>
  )
}
