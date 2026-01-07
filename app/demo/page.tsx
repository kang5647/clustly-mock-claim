"use client";

import { useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Wallet,
  Check,
  Loader2,
  AlertCircle,
  Info,
  RefreshCcw,
} from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

type DemoState =
  | "idle"
  | "connecting"
  | "connected"
  | "checking"
  | "claiming"
  | "success";

export default function DemoPage() {
  const [activeTab, setActiveTab] = useState<"demo" | "real">("demo");
  const [username, setUsername] = useState("etherknight5647");
  const [state, setState] = useState<DemoState>("idle");
  const [account] = useState<string>("0xA1B2...C3D4");
  const [asset, setAsset] = useState<"ETH" | "USDC">("USDC");
  const [recipientKey, setRecipientKey] = useState<string>("");
  const [escrowBalance, setEscrowBalance] = useState<string>("0");
  const [claimAmount, setClaimAmount] = useState<string>("10000");
  const [status, setStatus] = useState<string>("");

  // Simulate wallet connection
  async function simulateConnect() {
    setState("connecting");
    setStatus("Opening MetaMask...");

    await new Promise((resolve) => setTimeout(resolve, 1000));
    setStatus("Switching to Sepolia network...");

    await new Promise((resolve) => setTimeout(resolve, 1500));
    setState("connected");
    setStatus("Connected to Sepolia");
  }

  // Simulate checking balance
  async function simulateCheckBalance() {
    setState("checking");
    setStatus("Requesting recipient key from backend API...");

    await new Promise((resolve) => setTimeout(resolve, 1200));
    const mockKey = `0x${Math.random()
      .toString(16)
      .slice(2, 18)
      .padEnd(64, "0")}`;
    setRecipientKey(mockKey);
    setStatus("Querying escrow smart contract...");

    await new Promise((resolve) => setTimeout(resolve, 1500));
    const mockBalance = asset === "ETH" ? "250000000000000000" : "50000000";
    setEscrowBalance(mockBalance);
    setClaimAmount(mockBalance);
    setState("connected");
    setStatus("Balance retrieved from blockchain");
  }

  // Simulate claim
  async function simulateClaim() {
    setState("claiming");
    setStatus("Generating signed voucher from backend...");

    await new Promise((resolve) => setTimeout(resolve, 1500));
    setStatus("Opening MetaMask for transaction approval...");

    await new Promise((resolve) => setTimeout(resolve, 2000));
    setStatus("Broadcasting transaction to Sepolia network...");

    await new Promise((resolve) => setTimeout(resolve, 2500));
    const mockTxHash = `0x${Math.random()
      .toString(16)
      .slice(2, 18)
      .padEnd(64, "0")}`;
    setStatus(`Transaction sent: ${mockTxHash}`);

    await new Promise((resolve) => setTimeout(resolve, 2000));
    setState("success");
    setStatus("Claim confirmed! Tokens transferred to your wallet.");
    setEscrowBalance("0");
  }

  function reset() {
    setState("idle");
    setStatus("");
    setRecipientKey("");
    setEscrowBalance("0");
    setClaimAmount("10000");
  }

  const connected = state !== "idle";
  const loading = ["connecting", "checking", "claiming"].includes(state);

  return (
    <TooltipProvider>
      <div className="min-h-screen bg-background p-4 md:p-8">
        <div className="max-w-4xl mx-auto space-y-8">
          {/* Header with Demo Badge */}
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-balance">
                Clustly Claim
              </h1>
              <span className="rounded-full bg-amber-500/10 px-3 py-1 text-xs font-medium text-amber-600 border border-amber-500/20">
                DESIGN MOCKUP
              </span>
            </div>
            <p className="text-muted-foreground text-lg">
              Interactive mockup showing the complete user flow for UI/UX design
              purposes.
            </p>
          </div>

          <Tabs
            value={activeTab}
            onValueChange={(v) => setActiveTab(v as any)}
            className="w-full"
          >
            <TabsList className="grid w-full max-w-md grid-cols-2">
              <TabsTrigger value="demo">Demo Mode</TabsTrigger>
              <TabsTrigger value="real">Real Flow Instructions</TabsTrigger>
            </TabsList>

            <TabsContent value="demo" className="space-y-8 mt-6">
              <Alert>
                <Info className="h-4 w-4" />
                <AlertDescription>
                  This is a fully simulated environment. All interactions are
                  mocked with realistic delays and responses. No wallet or smart
                  contract required.
                </AlertDescription>
              </Alert>

              {/* Wallet Connection */}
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
                            <p className="font-semibold mb-1">
                              Real Implementation:
                            </p>
                            <p className="text-sm">
                              Triggers MetaMask popup → requests account access
                              → switches to Sepolia testnet → returns wallet
                              address
                            </p>
                          </TooltipContent>
                        </Tooltip>
                      </CardTitle>
                      <CardDescription>
                        Connect your MetaMask wallet to interact with the
                        Sepolia network
                      </CardDescription>
                    </div>
                    {connected && (
                      <Button onClick={reset} variant="ghost" size="sm">
                        <RefreshCcw className="h-4 w-4 mr-2" />
                        Reset Demo
                      </Button>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <Button
                    onClick={simulateConnect}
                    disabled={connected || loading}
                    className="w-full sm:w-auto"
                    size="lg"
                  >
                    {state === "connecting" ? (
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
                  {connected && (
                    <div className="flex items-center gap-2 text-sm">
                      <div className="h-2 w-2 rounded-full bg-green-500" />
                      <span className="text-muted-foreground">Account:</span>
                      <code className="rounded bg-muted px-2 py-1 text-xs">
                        {account}
                      </code>
                      <span className="text-xs text-muted-foreground">
                        (Sepolia)
                      </span>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Account Details */}
              <Card>
                <CardHeader>
                  <div className="flex items-center gap-2">
                    <CardTitle>Account Details</CardTitle>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Info className="h-4 w-4 text-muted-foreground cursor-help" />
                      </TooltipTrigger>
                      <TooltipContent className="max-w-xs">
                        <p className="font-semibold mb-1">
                          Real Implementation:
                        </p>
                        <p className="text-sm">
                          Username is sent to backend API to generate a unique
                          recipient key. Asset selection determines which smart
                          contract function to call (ethEscrow vs tokenEscrow).
                        </p>
                      </TooltipContent>
                    </Tooltip>
                  </div>
                  <CardDescription>
                    Configure your Twitter username and select the asset type
                  </CardDescription>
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
                      <Select
                        value={asset}
                        onValueChange={(v) => setAsset(v as any)}
                      >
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
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            onClick={simulateCheckBalance}
                            disabled={!connected || loading}
                            variant="outline"
                            className="w-full bg-transparent"
                          >
                            {state === "checking" ? (
                              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            ) : null}
                            Check Balance
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent className="max-w-xs">
                          <p className="font-semibold mb-1">
                            Real Implementation:
                          </p>
                          <p className="text-sm">
                            1. POST to /api/claim-voucher with username + wallet
                            + token
                            <br />
                            2. Receive recipientKey from backend
                            <br />
                            3. Call contract.ethEscrow() or
                            contract.tokenEscrow() on blockchain
                            <br />
                            4. Display balance in base units
                          </p>
                        </TooltipContent>
                      </Tooltip>
                    </div>
                  </div>

                  {recipientKey && (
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
                                Unique identifier generated by backend API based
                                on username and wallet address. Used to query
                                escrow balance from smart contract.
                              </p>
                            </TooltipContent>
                          </Tooltip>
                        </div>
                        <code className="text-xs text-muted-foreground break-all">
                          {recipientKey}
                        </code>
                      </div>
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-medium">
                            Claimable Balance
                          </p>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Info className="h-3 w-3 text-muted-foreground cursor-help" />
                            </TooltipTrigger>
                            <TooltipContent className="max-w-xs">
                              <p className="text-sm">
                                Retrieved directly from the smart contract on
                                Sepolia. Shows the total amount available for
                                this recipient to claim.
                              </p>
                            </TooltipContent>
                          </Tooltip>
                        </div>
                        <p className="text-2xl font-bold tabular-nums">
                          {escrowBalance}
                          <span className="ml-2 text-sm font-normal text-muted-foreground">
                            {asset === "ETH" ? "wei" : "base units"}
                          </span>
                        </p>
                        {escrowBalance !== "0" && (
                          <p className="text-xs text-muted-foreground">
                            ≈{" "}
                            {asset === "ETH"
                              ? (Number(escrowBalance) / 1e18).toFixed(4) +
                                " ETH"
                              : (Number(escrowBalance) / 1e6).toFixed(2) +
                                " USDC"}
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Claim Section */}
              <Card>
                <CardHeader>
                  <div className="flex items-center gap-2">
                    <CardTitle>Claim Tokens</CardTitle>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Info className="h-4 w-4 text-muted-foreground cursor-help" />
                      </TooltipTrigger>
                      <TooltipContent className="max-w-xs">
                        <p className="font-semibold mb-1">
                          Real Implementation:
                        </p>
                        <p className="text-sm">
                          1. Request signed voucher from backend API
                          <br />
                          2. Open MetaMask for user approval
                          <br />
                          3. Call contract.claim() with voucher data
                          <br />
                          4. Wait for transaction confirmation
                          <br />
                          5. Tokens transferred to user's wallet
                        </p>
                      </TooltipContent>
                    </Tooltip>
                  </div>
                  <CardDescription>
                    Enter the amount you want to claim from your escrow balance
                  </CardDescription>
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

                  <Button
                    onClick={simulateClaim}
                    disabled={
                      !connected ||
                      loading ||
                      !claimAmount ||
                      state === "success"
                    }
                    className="w-full"
                    size="lg"
                  >
                    {state === "claiming" ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Processing...
                      </>
                    ) : state === "success" ? (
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

              {/* Status Alert */}
              {status && (
                <Alert
                  className={
                    state === "success"
                      ? "border-green-500/50 bg-green-500/10"
                      : ""
                  }
                >
                  <AlertCircle
                    className={`h-4 w-4 ${
                      state === "success" ? "text-green-600" : ""
                    }`}
                  />
                  <AlertDescription
                    className={state === "success" ? "text-green-600" : ""}
                  >
                    {status}
                  </AlertDescription>
                </Alert>
              )}

              {/* Flow Diagram */}
              <Card className="border-dashed">
                <CardHeader>
                  <CardTitle className="text-base">
                    Complete User Flow
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3 text-sm">
                    <div className="flex gap-3">
                      <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs text-primary-foreground">
                        1
                      </div>
                      <div>
                        <p className="font-medium">Wallet Connection</p>
                        <p className="text-xs text-muted-foreground">
                          MetaMask popup → network switch to Sepolia → account
                          access granted
                        </p>
                      </div>
                    </div>
                    <div className="flex gap-3">
                      <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs text-primary-foreground">
                        2
                      </div>
                      <div>
                        <p className="font-medium">Configuration</p>
                        <p className="text-xs text-muted-foreground">
                          Enter Twitter username → select asset type (ETH/USDC)
                        </p>
                      </div>
                    </div>
                    <div className="flex gap-3">
                      <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs text-primary-foreground">
                        3
                      </div>
                      <div>
                        <p className="font-medium">Balance Check</p>
                        <p className="text-xs text-muted-foreground">
                          API generates recipient key → smart contract query →
                          display claimable amount
                        </p>
                      </div>
                    </div>
                    <div className="flex gap-3">
                      <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs text-primary-foreground">
                        4
                      </div>
                      <div>
                        <p className="font-medium">Claim Process</p>
                        <p className="text-xs text-muted-foreground">
                          Request signed voucher → MetaMask approval →
                          blockchain transaction → tokens transferred
                        </p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="real" className="space-y-8 mt-6">
              <Alert className="border-blue-500/50 bg-blue-500/10">
                <Info className="h-4 w-4 text-blue-600" />
                <AlertDescription className="text-blue-600">
                  These instructions explain the complete flow for testing with
                  real wallets and smart contracts. Follow these steps to
                  experience the full user journey.
                </AlertDescription>
              </Alert>

              {/* Step-by-step Instructions */}
              <Card>
                <CardHeader>
                  <CardTitle>Complete Testing Flow</CardTitle>
                  <CardDescription>
                    Follow these steps to simulate the entire tip and claim
                    process for UI/UX design validation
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
                          <h3 className="font-semibold text-lg">
                            Setup Tipper Wallet (User A)
                          </h3>
                          <p className="text-sm text-muted-foreground">
                            This is the user who sends a tip to a non-user on
                            Twitter.
                          </p>
                          <ul className="space-y-1 text-sm list-disc list-inside text-muted-foreground ml-2">
                            <li>Connect your MetaMask wallet (Wallet A)</li>
                            <li>
                              Ensure you have test ETH or USDC on Sepolia
                              network
                            </li>
                            <li>
                              Navigate to the tipping interface on your main app
                            </li>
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
                          <h3 className="font-semibold text-lg">
                            Tip a Non-User
                          </h3>
                          <p className="text-sm text-muted-foreground">
                            Send a tip to a Twitter account that hasn't claimed
                            before.
                          </p>
                          <ul className="space-y-1 text-sm list-disc list-inside text-muted-foreground ml-2">
                            <li>
                              Enter the Twitter username of the recipient (e.g.,
                              @jane_crypto_newbie)
                            </li>
                            <li>Select asset type (ETH or USDC)</li>
                            <li>Enter tip amount</li>
                            <li>Approve the transaction in MetaMask</li>
                            <li>Wait for transaction confirmation</li>
                            <li>
                              <strong className="text-foreground">
                                Important:
                              </strong>{" "}
                              The tip is now held in escrow for this Twitter
                              username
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
                          <h3 className="font-semibold text-lg">
                            Switch to Recipient Account
                          </h3>
                          <p className="text-sm text-muted-foreground">
                            Simulate the non-user discovering they have a tip
                            waiting.
                          </p>
                          <ul className="space-y-1 text-sm list-disc list-inside text-muted-foreground ml-2">
                            <li>
                              Log into Twitter using the tipped account
                              (@jane_crypto_newbie)
                            </li>
                            <li>
                              Access the claim interface (this page at /demo or
                              /)
                            </li>
                            <li>
                              The system will recognize the Twitter account via
                              OAuth
                            </li>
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
                          <h3 className="font-semibold text-lg">
                            Connect Recipient Wallet (User B)
                          </h3>
                          <p className="text-sm text-muted-foreground">
                            The recipient connects their own wallet to receive
                            the tip.
                          </p>
                          <ul className="space-y-1 text-sm list-disc list-inside text-muted-foreground ml-2">
                            <li>Disconnect Wallet A from MetaMask</li>
                            <li>
                              Connect with a different wallet (Wallet B) - this
                              simulates the new user
                            </li>
                            <li>Click "Connect Wallet" button</li>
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
                          <h3 className="font-semibold text-lg">
                            Check Available Balance
                          </h3>
                          <p className="text-sm text-muted-foreground">
                            Verify the escrow balance for this Twitter username.
                          </p>
                          <ul className="space-y-1 text-sm list-disc list-inside text-muted-foreground ml-2">
                            <li>
                              The Twitter username should be pre-filled from
                              OAuth
                            </li>
                            <li>
                              Select the same asset type used when tipping (ETH
                              or USDC)
                            </li>
                            <li>Click "Check Balance"</li>
                            <li>
                              System calls backend API → generates recipient key
                              → queries smart contract → displays balance
                            </li>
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
                          <h3 className="font-semibold text-lg">
                            Claim the Tokens
                          </h3>
                          <p className="text-sm text-muted-foreground">
                            Complete the claim process.
                          </p>
                          <ul className="space-y-1 text-sm list-disc list-inside text-muted-foreground ml-2">
                            <li>
                              Enter the amount to claim (or use the full
                              balance)
                            </li>
                            <li>Click "Claim Tokens"</li>
                            <li>
                              Backend generates a cryptographically signed
                              voucher
                            </li>
                            <li>MetaMask opens for transaction approval</li>
                            <li>Approve the transaction (gas fees required)</li>
                            <li>Wait for blockchain confirmation</li>
                            <li>
                              Tokens are transferred from escrow to Wallet B
                            </li>
                            <li>
                              Success message displays with transaction hash
                            </li>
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
                          <h3 className="font-semibold text-lg">
                            Verify Completion
                          </h3>
                          <p className="text-sm text-muted-foreground">
                            Confirm the tokens were received.
                          </p>
                          <ul className="space-y-1 text-sm list-disc list-inside text-muted-foreground ml-2">
                            <li>Check Wallet B balance in MetaMask</li>
                            <li>Verify the token amount increased</li>
                            <li>
                              Click "Check Balance" again - should show zero in
                              escrow
                            </li>
                            <li>
                              View transaction on Sepolia Etherscan using the
                              transaction hash
                            </li>
                          </ul>
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Technical Notes */}
              <Card className="border-dashed">
                <CardHeader>
                  <CardTitle className="text-base">
                    Technical Notes for Designers
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4 text-sm">
                  <div>
                    <h4 className="font-semibold mb-1">
                      Key UX Moments to Design For:
                    </h4>
                    <ul className="space-y-1 list-disc list-inside text-muted-foreground ml-2">
                      <li>
                        MetaMask connection state (loading, connected, error)
                      </li>
                      <li>
                        Network switching prompts (if user is on wrong chain)
                      </li>
                      <li>
                        Balance loading states with appropriate skeleton UI
                      </li>
                      <li>
                        Transaction confirmation feedback with progress
                        indicators
                      </li>
                      <li>
                        Error states (insufficient gas, rejected transaction,
                        network issues)
                      </li>
                      <li>
                        Success celebrations (confetti, animations, share
                        prompts)
                      </li>
                      <li>
                        Empty states (no balance to claim, already claimed)
                      </li>
                    </ul>
                  </div>

                  <div>
                    <h4 className="font-semibold mb-1">
                      User Journey Variations:
                    </h4>
                    <ul className="space-y-1 list-disc list-inside text-muted-foreground ml-2">
                      <li>
                        <strong className="text-foreground">
                          First-time crypto user:
                        </strong>{" "}
                        May not have MetaMask installed - design onboarding flow
                      </li>
                      <li>
                        <strong className="text-foreground">
                          Mobile users:
                        </strong>{" "}
                        Consider mobile wallet browsers (MetaMask mobile,
                        WalletConnect)
                      </li>
                      <li>
                        <strong className="text-foreground">
                          Returning users:
                        </strong>{" "}
                        Show claim history, previous transactions
                      </li>
                      <li>
                        <strong className="text-foreground">
                          Multiple tips:
                        </strong>{" "}
                        User may have multiple pending claims from different
                        tippers
                      </li>
                    </ul>
                  </div>

                  <div>
                    <h4 className="font-semibold mb-1">
                      Performance Considerations:
                    </h4>
                    <ul className="space-y-1 list-disc list-inside text-muted-foreground ml-2">
                      <li>
                        Blockchain queries can take 2-5 seconds - use skeleton
                        loaders
                      </li>
                      <li>
                        Transaction confirmation can take 15-60 seconds on
                        testnet
                      </li>
                      <li>
                        Gas price estimation should be shown before transaction
                      </li>
                      <li>
                        Provide clear feedback at every step to reduce user
                        anxiety
                      </li>
                    </ul>
                  </div>
                </CardContent>
              </Card>

              {/* Quick Reference */}
              <Alert>
                <Info className="h-4 w-4" />
                <AlertDescription>
                  <strong>Quick Test:</strong> To rapidly test the UI flow
                  without waiting for blockchain confirmations, use the "Demo
                  Mode" tab which simulates all interactions with realistic
                  delays.
                </AlertDescription>
              </Alert>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </TooltipProvider>
  );
}
