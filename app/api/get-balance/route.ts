import { NextResponse } from "next/server"

import { USDC_SEPOLIA } from "@/lib/config"

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const { username, wallet } = body ?? {}

    if (!username || !wallet) {
      return NextResponse.json({ error: "username and wallet are required" }, { status: 400 })
    }

    const wpRes = await fetch("https://clustly.ai/wp-json/xcheck/v1/claim-voucher", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        username,
        wallet,
        token: USDC_SEPOLIA,
        amount: "1",
      }),
    })

    const text = await wpRes.text()

    return new NextResponse(text, {
      status: wpRes.status,
      headers: {
        "Content-Type": "application/json",
      },
    })
  } catch (err) {
    return NextResponse.json({ error: "Proxy failed", details: String(err) }, { status: 500 })
  }
}
