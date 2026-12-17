# DisputeX

[Open the StudioNet demo](https://dldw1314.github.io/disputex/) · [Contract explorer](https://explorer-studio.genlayer.com/address/0x729ddF86d7e7e412F340d6930fC729A3356f33b6) · [Deployment](network.json)

A test-token escrow for public writing jobs. Buyers define one to five equal-weight requirements. Sellers accept the exact terms. The buyer funds the agreement before delivery. If the parties disagree, GenLayer validators grade the submitted text and the contract computes the split.

**Experimental, StudioNet only.** No real payments, files, external evidence or platform charges. Network fees use test GEN. Never submit personal information.

## Review without a wallet

Open Demo Center and select Partial delivery. The draft contains Ocean but omits Forest. The recorded grades are PF and the 0.001 test GEN deposit is divided equally. Open any timeline step to inspect its transaction. The client reads get_deal, with a labelled saved receipt fallback for demos when the RPC is unavailable.

| Example | Seller | Buyer | Evidence |
| --- | ---: | ---: | --- |
| Buyer approves despite missing word | 100% | 0% | [5 transactions](approve.json) |
| Seller refunds before delivery | 0% | 100% | [4 transactions](refund.json) |
| One criterion met | 50% | 50% | [7 transactions](split.json) |
| Neither met | 0% | 100% | [7 transactions](breach.json) |

## Try a new agreement

1. Use two different StudioNet wallets with test GEN. Select Create deal, enter the seller address, amount, deadline and requirements. Review and sign.
2. Copy the link after finality. Open it with the seller wallet, review and accept.
3. Refresh the buyer view, fund and wait for finality. Refresh the seller view and submit the complete text.
4. The buyer can approve or dispute. After a dispute the seller can submit one response. Either party can request binding review after the reply or the response deadline.
5. Check the closed record and settlement amounts. If a receipt times out, use Check transaction before attempting another write.

## Development

Serve with `python -m http.server 8791 --bind 127.0.0.1 --directory site/dist`. To rebuild run `npm install` then `npm run build` inside site. See [contract rules](CONTRACT.md), [tests](TESTING.md) and [security limits](SECURITY.md).
