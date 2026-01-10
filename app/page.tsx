"use client"

import { useEffect, useMemo, useState } from "react"
import { ethers } from "ethers"
import {
  Wallet,
  CheckCircle2,
  LogOut,
  RefreshCw,
  Loader2,
  AlertTriangle,
  Coins,
  User,
} from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Alert, AlertDescription } from "@/components/ui/alert"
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

type StatusKind = "info" | "error" | "success"

type Balances = {
  eth: bigint
  usdc: bigint
}

const BASE_CHAIN_ID = 8453
const BASE_CHAIN_ID_HEX = "0x2105"
const ETH_DECIMALS = 18
const USDC_DECIMALS = 6
const ETH_USD_RATE = 3200

const primaryButton = "bg-[#ea2121] text-white hover:bg-[#c61d1d] shadow-[0_8px_16px_rgba(234,33,33,0.25)]"
const outlineButton = "border-[#eadede] text-[#3a3232] hover:bg-[#f8f1f1]"

export default function Page() {
  const [username, setUsername] = useState("etherknight5647")
  const [account, setAccount] = useState<string>("")
  const [recipientKey, setRecipientKey] = useState<string>("")
  const [balances, setBalances] = useState<Balances>({ eth: 0n, usdc: 0n })
  const [claimAsset, setClaimAsset] = useState<"USDC" | "ETH">("USDC")
  const [claimAmount, setClaimAmount] = useState<string>("")
  const [status, setStatus] = useState<{ kind: StatusKind; message: string } | null>(null)
  const [isConnecting, setIsConnecting] = useState(false)
  const [isChecking, setIsChecking] = useState(false)
  const [isClaiming, setIsClaiming] = useState(false)

  const hasMetaMask = useMemo(() => {
    if (typeof window === "undefined") return false
    return Boolean((window as any).ethereum?.isMetaMask)
  }, [])

  const provider = useMemo(() => {
    if (typeof window === "undefined") return null
    if (!(window as any).ethereum) return null
    return new ethers.BrowserProvider((window as any).ethereum)
  }, [])

  const cleanUsername = username.trim().replace(/^@/, "")
  const isConnected = Boolean(account)
  const claimDecimals = claimAsset === "ETH" ? ETH_DECIMALS : USDC_DECIMALS
  const claimBalance = claimAsset === "ETH" ? balances.eth : balances.usdc
  const claimAmountUnits = parseAmountToUnits(claimAmount, claimDecimals)
  const canClaim =
    isConnected &&
    cleanUsername.length > 0 &&
    claimAmountUnits !== null &&
    claimAmountUnits > 0n &&
    claimAmountUnits <= claimBalance

  useEffect(() => {
    const nextAmount =
      claimAsset === "ETH"
        ? ethers.formatEther(balances.eth)
        : ethers.formatUnits(balances.usdc, USDC_DECIMALS)
    setClaimAmount(nextAmount === "0.0" ? "0" : nextAmount)
  }, [balances, claimAsset])

  async function ensureBase() {
    if (!(window as any).ethereum) throw new Error("MetaMask not found")

    const p = new ethers.BrowserProvider((window as any).ethereum)
    const network = await p.getNetwork()

    if (Number(network.chainId) === BASE_CHAIN_ID) return

    try {
      await (window as any).ethereum.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: BASE_CHAIN_ID_HEX }],
      })
    } catch (err: any) {
      if (err.code === 4902) {
        await (window as any).ethereum.request({
          method: "wallet_addEthereumChain",
          params: [
            {
              chainId: BASE_CHAIN_ID_HEX,
              chainName: "Base",
              rpcUrls: ["https://mainnet.base.org"],
              nativeCurrency: {
                name: "ETH",
                symbol: "ETH",
                decimals: 18,
              },
              blockExplorerUrls: ["https://basescan.org"],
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
      if (!hasMetaMask) {
        setStatus({ kind: "error", message: "MetaMask not detected. Please install it to continue." })
        return
      }

      setIsConnecting(true)
      setStatus({ kind: "info", message: "Connecting to MetaMask..." })
      await ensureBase()

      const accounts = await (window as any).ethereum.request({
        method: "eth_requestAccounts",
      })

      const addr = accounts[0]
      setAccount(addr)
      setStatus({ kind: "success", message: "Wallet connected on Base." })
    } catch (e: any) {
      setStatus({ kind: "error", message: e?.message ?? "Failed to connect wallet." })
    } finally {
      setIsConnecting(false)
    }
  }

  async function changeWallet() {
    try {
      if (!hasMetaMask) {
        setStatus({ kind: "error", message: "MetaMask not detected. Please install it to continue." })
        return
      }

      setIsConnecting(true)
      setStatus({ kind: "info", message: "Select a different MetaMask account..." })
      await ensureBase()

      await (window as any).ethereum.request({
        method: "wallet_requestPermissions",
        params: [{ eth_accounts: {} }],
      })

      const accounts = await (window as any).ethereum.request({
        method: "eth_requestAccounts",
      })

      const addr = accounts[0]
      setAccount(addr)
      setRecipientKey("")
      setBalances({ eth: 0n, usdc: 0n })
      setClaimAmount("")
      setStatus({ kind: "success", message: "Wallet switched." })
    } catch (e: any) {
      setStatus({ kind: "error", message: e?.message ?? "Failed to change wallet." })
    } finally {
      setIsConnecting(false)
    }
  }

  function signOut() {
    setAccount("")
    setRecipientKey("")
    setBalances({ eth: 0n, usdc: 0n })
    setClaimAmount("")
    setStatus({ kind: "info", message: "Wallet disconnected." })
  }

  function tokenAddress() {
    return claimAsset === "ETH" ? ethers.ZeroAddress : USDC_SEPOLIA
  }

  async function fetchRecipientKey() {
    const res = await fetch("/api/get-balance", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: cleanUsername,
        wallet: account,
      }),
    })

    if (!res.ok) throw new Error(await res.text())
    const data: Voucher = await res.json()
    setRecipientKey(data.recipientKey)
    return data.recipientKey
  }

  async function fetchBalances() {
    if (!provider || !account) return

    if (!cleanUsername) {
      setStatus({ kind: "error", message: "Enter your X username to check balances." })
      return
    }

    try {
      setIsChecking(true)
      setStatus({ kind: "info", message: "Checking escrow balances..." })

      await ensureBase()

      const rk = recipientKey || (await fetchRecipientKey())
      const contract = new ethers.Contract(ESCROW_ADDRESS, escrowAbi, provider)
      const [ethBal, usdcBal] = await Promise.all([
        contract.ethEscrow(rk),
        contract.tokenEscrow(rk, USDC_SEPOLIA),
      ])

      setBalances({ eth: ethBal, usdc: usdcBal })
      setStatus({ kind: "success", message: "Balances loaded from escrow." })
    } catch (e: any) {
      setStatus({ kind: "error", message: e?.message ?? "Failed to load balances." })
    } finally {
      setIsChecking(false)
    }
  }

  async function claim() {
    if (!provider || !account) return

    if (!claimAmountUnits) {
      setStatus({ kind: "error", message: "Enter a valid claim amount." })
      return
    }

    try {
      setIsClaiming(true)
      setStatus({ kind: "info", message: "Requesting signed claim voucher..." })
      await ensureBase()

      const res = await fetch("/api/get-voucher", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: cleanUsername,
          wallet: account,
          token: tokenAddress(),
          amount: claimAmountUnits.toString(),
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

      setStatus({ kind: "info", message: `Transaction sent: ${tx.hash}` })
      await tx.wait()

      setStatus({ kind: "success", message: "Claim confirmed. Tokens transferred to your wallet." })
      await fetchBalances()
      setClaimAmount("0")
    } catch (e: any) {
      setStatus({ kind: "error", message: e?.message ?? "Claim failed." })
    } finally {
      setIsClaiming(false)
    }
  }

  const ethAmount = Number(ethers.formatEther(balances.eth))
  const usdcAmount = Number(ethers.formatUnits(balances.usdc, USDC_DECIMALS))
  const ethUsd = formatUsd(ethAmount * ETH_USD_RATE)
  const usdcUsd = formatUsd(usdcAmount)
  const claimBalanceLabel =
    claimAsset === "ETH"
      ? `${formatToken(ethAmount, 4)} ETH`
      : `${formatToken(usdcAmount, 2)} USDC`

  return (
    <div className="min-h-screen bg-[#fbf8f8] text-[#1b1414]">
      <div className="relative isolate overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(1200px_500px_at_top,_rgba(234,33,33,0.12),_transparent_60%)]" />
        <div className="absolute -top-40 right-0 h-72 w-72 rounded-full bg-[#ea2121]/15 blur-[120px]" />
        <div className="absolute bottom-0 left-0 h-64 w-64 rounded-full bg-[#ea2121]/10 blur-[120px]" />

        <div className="relative mx-auto w-full max-w-5xl px-4 pb-16 pt-16 sm:px-6 lg:px-10">
          <header className="space-y-4 text-center">
            <div className="flex flex-wrap items-center justify-center gap-2 text-3xl font-semibold sm:text-4xl">
              <span>Claim your Tip on</span>
              <span className="text-[#ea2121]">Clustly</span>
            </div>
            <p className="mx-auto max-w-2xl text-sm text-[#6b5f5f] sm:text-base">
              @username just sent you 1 USDC via Clustly, sign in to receive the tip.
            </p>
          </header>

          <div className="relative mt-10 grid gap-8 md:grid-cols-[40px_1fr]">
            <div className="hidden md:flex flex-col items-center">
              <div className="h-12 w-1 rounded-full bg-[#ea2121]/20" />
              <div className="flex-1 w-px bg-[#ea2121]/20" />
              <div className="h-12 w-1 rounded-full bg-[#ea2121]/20" />
            </div>

            <div className="space-y-8">
              <section className="relative">
                <div className="absolute -left-12 top-8 hidden h-4 w-4 rounded-full border-2 border-[#ea2121] bg-white md:block" />
                <Card className="border-[#f3e7e7] bg-gradient-to-b from-white via-white to-[rgba(234,33,33,0.08)] shadow-[0_12px_30px_rgba(0,0,0,0.08)]">
                  <CardHeader className="space-y-2">
                    <div className="flex items-center justify-between">
                      <CardTitle className="flex items-center gap-2 text-[#ea2121]">
                        <Wallet className="h-5 w-5" />
                        Wallet Connection
                      </CardTitle>
                      <span className="rounded-full border border-[#f2d4d4] bg-white px-3 py-1 text-xs text-[#a23a3a]">
                        MetaMask only
                      </span>
                    </div>
                    <CardDescription className="text-[#7a6d6d]">
                      Connect your MetaMask wallet to interact with the Base network.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {!isConnected ? (
                      <Button onClick={connectWallet} className={`w-full sm:w-auto ${primaryButton}`} disabled={isConnecting}>
                        {isConnecting ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Connecting...
                          </>
                        ) : (
                          <>
                            <Wallet className="mr-2 h-4 w-4" />
                            Connect Wallet
                          </>
                        )}
                      </Button>
                    ) : (
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex items-center gap-3 rounded-full border border-[#f1e4e4] bg-white px-4 py-2 text-sm">
                          <CheckCircle2 className="h-4 w-4 text-[#2f9b50]" />
                          <span className="text-[#5f5555]">Connected</span>
                          <span className="rounded-full bg-[#f7efef] px-3 py-1 text-xs text-[#2d2525]">
                            {account.slice(0, 6)}...{account.slice(-4)}
                          </span>
                          <span className="text-xs text-[#9b8e8e]">Base</span>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <Button onClick={changeWallet} variant="outline" className={outlineButton} disabled={isConnecting}>
                            <RefreshCw className="mr-2 h-4 w-4" />
                            Change Wallet
                          </Button>
                          <Button onClick={signOut} variant="ghost" className="text-[#7a6d6d] hover:bg-[#f7efef]">
                            <LogOut className="mr-2 h-4 w-4" />
                            Sign Out
                          </Button>
                        </div>
                      </div>
                    )}
                    <p className="text-xs text-[#b0a2a2]">We only support MetaMask at this time.</p>
                  </CardContent>
                </Card>
              </section>

              <section className="relative">
                <div className="absolute -left-12 top-8 hidden h-4 w-4 rounded-full border-2 border-[#ea2121] bg-white md:block" />
                <Card className="border-[#f3e7e7] bg-white shadow-[0_12px_30px_rgba(0,0,0,0.06)]">
                  <CardHeader className="space-y-2">
                    <CardTitle className="flex items-center gap-2 text-[#ea2121]">
                      <User className="h-5 w-5" />
                      Account Details
                    </CardTitle>
                    <CardDescription className="text-[#7a6d6d]">
                      Configure your X username to check your available escrow balance.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div className="space-y-2">
                      <Label htmlFor="username" className="text-[#3a2f2f]">
                        X Username
                      </Label>
                      <Input
                        id="username"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        placeholder="Enter your X username"
                        className="h-11 border-[#eadede] bg-white"
                      />
                    </div>

                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="text-sm text-[#9b8e8e]">Asset Available</div>
                      <Button
                        onClick={fetchBalances}
                        disabled={!isConnected || isChecking}
                        variant="outline"
                        className={`${outlineButton} w-full sm:w-auto`}
                      >
                        {isChecking ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                        Check Balance
                      </Button>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="rounded-xl border border-[#f1e4e4] bg-[#fff7f7] p-4">
                        <div className="flex items-center justify-between">
                          <p className="text-xs text-[#a08f8f]">ETH</p>
                          <span className="rounded-full bg-white px-2 py-1 text-[10px] text-[#c26b6b]">Escrow</span>
                        </div>
                        <p className="mt-3 text-2xl font-semibold text-[#2b2323]">{ethUsd}</p>
                        <p className="text-xs text-[#9b8e8e]">≈ {formatToken(ethAmount, 4)} ETH</p>
                      </div>
                      <div className="rounded-xl border border-[#f1e4e4] bg-[#fff7f7] p-4">
                        <div className="flex items-center justify-between">
                          <p className="text-xs text-[#a08f8f]">USDC</p>
                          <span className="rounded-full bg-white px-2 py-1 text-[10px] text-[#c26b6b]">Escrow</span>
                        </div>
                        <p className="mt-3 text-2xl font-semibold text-[#2b2323]">{usdcUsd}</p>
                        <p className="text-xs text-[#9b8e8e]">≈ {formatToken(usdcAmount, 2)} USDC</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </section>

              <section className="relative">
                <div className="absolute -left-12 top-8 hidden h-4 w-4 rounded-full border-2 border-[#ea2121] bg-white md:block" />
                <Card className="border-[#f3e7e7] bg-gradient-to-b from-white via-white to-[rgba(234,33,33,0.06)] shadow-[0_12px_30px_rgba(0,0,0,0.08)]">
                  <CardHeader className="space-y-2">
                    <CardTitle className="flex items-center gap-2 text-[#ea2121]">
                      <Coins className="h-5 w-5" />
                      Claim Tokens
                    </CardTitle>
                    <CardDescription className="text-[#7a6d6d]">
                      Enter the amount you want to claim from your escrow balance.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-center justify-between text-xs text-[#9b8e8e]">
                      <span>Claim Amount</span>
                      <span>Balance: {claimBalanceLabel}</span>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-[1fr_140px_auto]">
                      <Input
                        value={claimAmount}
                        placeholder="0.00"
                        type="number"
                        min="0"
                        step="any"
                        className="h-11 border-[#eadede] bg-white"
                        disabled
                      />
                      <Select value={claimAsset} onValueChange={(v) => setClaimAsset(v as "USDC" | "ETH")}>
                        <SelectTrigger className="h-11 border-[#eadede] bg-white text-[#ea2121]">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="USDC">USDC</SelectItem>
                          <SelectItem value="ETH">ETH</SelectItem>
                        </SelectContent>
                      </Select>
                      <Button
                        onClick={claim}
                        disabled={!canClaim || isClaiming}
                        className={`h-11 ${primaryButton}`}
                      >
                        {isClaiming ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Claiming...
                          </>
                        ) : (
                          "Claim Token"
                        )}
                      </Button>
                    </div>
                    {!canClaim && (
                      <div className="text-xs text-[#b0a2a2]">
                        Connect wallet, enter a username, and ensure your claim amount does not exceed the escrow
                        balance.
                      </div>
                    )}
                  </CardContent>
                </Card>
              </section>

              {status && (
                <Alert
                  className={
                    status.kind === "error"
                      ? "border-[#f6c8c8] bg-[#fff1f1] text-[#b42323]"
                      : status.kind === "success"
                      ? "border-[#bfe6c9] bg-[#f0fbf4] text-[#1e6b39]"
                      : "border-[#e6e0e0] bg-white"
                  }
                >
                  <AlertTriangle className="h-4 w-4" />
                  <AlertDescription>{status.message}</AlertDescription>
                </Alert>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function parseAmountToUnits(value: string, decimals: number) {
  if (!value) return null
  try {
    const parsed = ethers.parseUnits(value, decimals)
    return parsed
  } catch {
    return null
  }
}

function formatUsd(value: number) {
  if (!Number.isFinite(value)) return "$0.00"
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }).format(value)
}

function formatToken(value: number, digits: number) {
  if (!Number.isFinite(value)) return "0"
  return value.toFixed(digits)
}
