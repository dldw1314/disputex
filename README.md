# DisputeX Marketplace

[Open the StudioNet demo](https://dldw1314.github.io/disputex/) · [Legacy contract](https://explorer-studio.genlayer.com/address/0x729ddF86d7e7e412F340d6930fC729A3356f33b6) · [Legacy deployment](network.json)

## Public tasks

[Marketplace contract](market.py) · [Deployment](market-network.json) · [Explorer](https://explorer-studio.genlayer.com/address/0x46c9bc78280a2c9335759aaD60b6ed87ebD1eAF6)

Connect a StudioNet browser wallet. Choose a tweet or translation template and edit its public brief, reward, requirements and delivery window. Post a task locks the reward immediately. Any other wallet may claim first within seven days. Only the owner can cancel an unclaimed listing, even after expiry. Delivery time starts on claim. The marketplace reads paginated onchain listings. My tasks and My listings filter by connected wallet.

Submit public text only. No X posting or attachments required. The buyer has 48 hours to dispute before a timeout release can be requested. The seller has 48 hours to reply. Either party may then request consensus. Each passed requirement earns an equal share. See CONTRACT.md for unresolved outcomes. All settlements require a transaction.

Sample listings use disposable publishers with no manual review. Submit text, then return after 48 hours and trigger Pay seller. An expired unclaimed sample may remain locked. Do not send real assets or private data.

[Translation approval](market-translation.json) · [Tweet dispute](market-tweet.json) · [Cancellation](market-cancel.json)

Run python test_market.py for offline policy tests. Rebuild the site after updating its bundled market.json or network.json. The following describes the original invite-only deployment retained for historical links. New listings use the public contract.

## Legacy agreement flow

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
